from unittest import mock
import importlib.machinery, importlib.util, json, os, socket, sys, tempfile, threading, time, unittest
sys.dont_write_bytecode = True
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "outdoor-brightness")
spec = importlib.util.spec_from_loader("ob", importlib.machinery.SourceFileLoader("ob", path))
ob = importlib.util.module_from_spec(spec); spec.loader.exec_module(ob)


def frame(data, first=0x81):
    n = len(data)
    return bytes([first]) + (bytes([n]) if n < 126 else b"\x7e" + n.to_bytes(2, "big") if n < 65536 else b"\x7f" + n.to_bytes(8, "big")) + data


class Tests(unittest.TestCase):
    def page(self):
        p = ob.Page.__new__(ob.Page)
        p.sock, peer = socket.socketpair(); p.buf, p.ids, p.results = b"", 0, {}
        self.addCleanup(p.sock.close); self.addCleanup(peer.close)
        return p, peer

    def panel(self, sysfs):
        """Panel with a fake clock; returns (panel, clock, Steam level, writes)."""
        clock, level, writes = [100.0], [sysfs], []
        p = mock.patch.multiple(ob, steam_level=lambda: level[0], sdr_mode=lambda: True, write_panel=writes.append,
                                time=type("T", (), {"monotonic": staticmethod(lambda: clock[0])}))
        p.start(); self.addCleanup(p.stop)
        return ob.Panel(), clock, level, writes

    def test_curves(self):
        # Levels from sysfs on a real Deck OLED; above TOP, the target Steam itself reports.
        for v, level in ((0.1, 3411), (0.3, 27131), (0.5, 215783), (0.7, 362903), (0.85, 535945), (0.92, 522330), (1, 600000)):
            self.assertAlmostEqual(ob.steam_curve(v) / level, 1, delta=0.002)
        self.assertEqual(ob.outdoor_curve(0.4), ob.steam_curve(0.4))
        self.assertAlmostEqual(ob.outdoor_curve(1), 1_000_000, delta=1)
        for v in (0.1, 0.45, 0.6, 0.85):
            self.assertAlmostEqual(ob.position(ob.steam_curve(v)), v, places=3)
        steps = [ob.outdoor_curve(i / 100) for i in range(101)]
        self.assertEqual(steps, sorted(steps))

    def test_normal_mode_never_writes(self):
        p, clock, level, writes = self.panel(300000)
        p.change(False, 0.95)
        for _ in range(50):
            p.tick(); clock[0] += 0.1
        self.assertEqual(writes, [])
        self.assertFalse(p.settling())

    def test_outdoor_dims_and_wakes_with_steam(self):
        p, clock, level, writes = self.panel(535945)
        def later(sysfs=None):
            clock[0] += 3
            level[0] = sysfs or level[0]
            p.tick()
            return p.current
        p.change(True, 1.0)
        p.tick()
        self.assertEqual(p.current, 1_000_000)
        level[0] = 513368                           # late write from Steam
        p.tick()
        self.assertEqual(p.current, 1_000_000)
        self.assertLess(later(76515), 100_000)      # idle dimming
        n = len(writes)
        later(); self.assertEqual(len(writes), n)   # and we do not fight it
        self.assertEqual(later(599843), 1_000_000)  # woke up
        self.assertEqual(writes[-1], 1_000_000)
        p.change(False, 1.0)
        p.tick()
        self.assertEqual(writes[-1], 600_000)       # turned off: normal maximum at once

    @unittest.skipUnless(sys.platform == "linux", "inotify is Linux only")
    def test_steam_write_is_covered_at_once(self):
        writes = []
        # Rewritten in place, like sysfs: after truncating a file on a disk, a read can stall for tens of milliseconds.
        with tempfile.NamedTemporaryFile(dir="/dev/shm") as f:
            def steam(v):
                os.pwrite(f.fileno(), str(v).encode(), 0)
                return time.monotonic()
            steam(362903)
            with mock.patch.multiple(ob, SYSFS=f.name, sdr_mode=lambda: True, STATE=f.name,
                                     write_panel=lambda v: writes.append((time.monotonic(), v))):
                p = ob.Panel(); p.start()
                p.change(True, 0.7)
                time.sleep(0.4)                        # the thread has settled and waits
                n, at = len(writes), steam(535945)     # Steam made a step, the menu event has not arrived yet
                time.sleep(0.1)
                p.close()
        delay = next(t for t, v in writes[n:] if v == round(ob.outdoor_curve(ob.position(535945)))) - at
        self.assertLess(delay, 0.02)

    def test_thread_survives_an_unreadable_level(self):
        p, ticks = ob.Panel.__new__(ob.Panel), []
        p.closed, p.settling = False, lambda: True
        p.watch, (p.bell, p.ring) = os.open(os.devnull, os.O_RDONLY), os.pipe()
        def tick():
            ticks.append(1)
            if len(ticks) == 1:
                raise ValueError("empty file")
            p.closed = True
        p.tick = tick
        with mock.patch.object(ob.time, "sleep"), mock.patch("builtins.print"):
            p.hold()
        for fd in (p.watch, p.bell, p.ring):
            os.close(fd)
        self.assertEqual(len(ticks), 2)

    def test_update_check(self):
        def answer(body, code=0):
            return mock.patch.object(ob.subprocess, "run", return_value=mock.Mock(stdout=body, returncode=code))
        with mock.patch.object(ob, "VERSION", "1.9.0"):
            for body, ok, version in ((b'x\nVERSION = "1.10.0"\n', True, "1.10.0"), (b'VERSION = "1.9.0"\n', True, None),
                                      (b'VERSION = "1.8.9"\n', True, None), (b"<html>", False, None),
                                      (b'VERSION = "2.0.0<b>"\n', False, None)):
                u = ob.Updates()
                with answer(body):
                    self.assertEqual((u.check(), u.version), (ok, version))
                self.assertEqual(bool(u.info()), version is not None)
        u = ob.Updates()
        with answer(b'VERSION = "9.0.0"\n', 28):  # the download broke off
            self.assertEqual((u.check(), u.version), (False, None))
        for error in (OSError, ob.subprocess.TimeoutExpired("curl", 15)):
            with mock.patch.object(ob.subprocess, "run", side_effect=error):
                self.assertFalse(u.check())

    def connect(self, *answers):
        """Page against a fake Steam that gives these answers; returns (page or exception, requests)."""
        server, requests = socket.create_server(("127.0.0.1", 0)), []
        self.addCleanup(server.close)

        def serve():
            s, _ = server.accept()
            with s:
                for a in answers:
                    r = b""
                    while b"\r\n\r\n" not in r:
                        r += s.recv(4096)
                    requests.append(r)
                    for i in range(0, len(a), 40):  # arrives in pieces
                        s.sendall(a[i:i + 40]); time.sleep(0.001)
        t = threading.Thread(target=serve, daemon=True); t.start()
        with mock.patch.object(ob, "CEF", server.getsockname()):
            try:
                p = ob.Page(); self.addCleanup(p.sock.close)
            except Exception as e:
                p = e
        t.join(2)
        return p, requests

    def test_connection(self):
        def pages(*titles):
            body = json.dumps([{"title": t, "webSocketDebuggerUrl": f"ws://127.0.0.1:8080/devtools/page/{t}"} for t in titles]).encode()
            return b"HTTP/1.1 200 OK\r\nContent-Length:%d\r\n\r\n" % len(body) + body
        upgrade = b"HTTP/1.1 101 Switching Protocols\r\nUpgrade: WebSocket\r\n\r\n"
        p, requests = self.connect(pages("Steam", "SharedJSContext"), upgrade + frame(b'{"id": 1, "result": {"result": {"value": 5}}}'))
        self.assertIsInstance(p, ob.Page)
        self.assertEqual(p.wait(p.start("a"), 2), 5)  # nothing after the head is lost
        self.assertTrue(requests[0].startswith(b"GET /json HTTP/1.1\r\n"))
        self.assertTrue(requests[1].startswith(b"GET /devtools/page/SharedJSContext HTTP/1.1\r\n"))
        for answers, error in (((pages("Steam"),), LookupError), ((b"HTTP/1.1 500 No\r\n\r\n",), ConnectionError),
                               ((b"HTTP/1.1 200 OK\r\n\r\n",), ConnectionError), ((b"",), ConnectionError),
                               ((pages("SharedJSContext"), b"HTTP/1.1 403 No\r\n\r\n"), ConnectionError)):
            self.assertIsInstance(self.connect(*answers)[0], error)

    def test_update_installs_once_and_reports_failure(self):
        u, gate = ob.Updates(), threading.Event()
        with mock.patch.object(ob.subprocess, "run", side_effect=lambda *a: gate.wait(2)) as run:
            u.install()
            run.assert_not_called()  # nothing to install
            u.version = "9.0.0"
            u.install(); u.install()
            self.assertEqual(u.info()["state"], "installing")
            gate.set()
            for _ in range(100):
                if u.state == "failed":
                    break
                time.sleep(0.01)
            self.assertEqual((u.state, run.call_count), ("failed", 1))

    def test_hdr_check(self):
        import struct
        hello = struct.pack("<16xH3xB10x", 5, 2) + b"gamer\0\0\0" + bytes(16) + struct.pack("<I", 0x4D2) + bytes(36)
        hello = struct.pack("<BxHHH", 1, 11, 0, len(hello) // 4) + hello
        atom = lambda n: struct.pack("<BxHII20x", 1, 1, 0, n)
        value = lambda *v: struct.pack("<BBHIIII12x", 1, 32 if v else 0, 2, len(v), 6, 0, len(v)) + b"".join(struct.pack("<I", x) for x in v)
        for answers, sdr in (((hello, bytes([34]) + bytes(31) + atom(343), value(ob.GAIN_ONE)), True), ((hello, atom(343), value(0x40000000)), False),
                             ((hello, atom(343), value()), False), ((hello, atom(0)), False),  # not in Gaming Mode
                             ((hello, struct.pack("<BB30x", 0, 5)), False), ((hello[:20],), False), ((), False),
                             ((struct.pack("<BxHHH", 0, 11, 0, 1) + b"nope",), False)):
            with tempfile.TemporaryDirectory(dir="/tmp") as d, socket.socket(socket.AF_UNIX) as server:
                server.bind(d + "/x"); server.listen()
                requests = []

                def serve():
                    s, _ = server.accept()
                    with s:
                        for a in answers:
                            requests.append(s.recv(4096))
                            for i in range(0, len(a), 25):  # arrives in pieces
                                s.sendall(a[i:i + 25]); time.sleep(0.0005)
                t = threading.Thread(target=serve, daemon=True); t.start()
                with mock.patch.object(ob, "X11", d + "/x"):
                    self.assertIs(ob.sdr_mode(), sdr)
                t.join(2)
                if sdr:
                    self.assertEqual(struct.unpack_from("<II", requests[2], 4), (0x4D2, 343))  # root window, atom
        with mock.patch.object(ob, "X11", "/nonexistent"):
            self.assertIs(ob.sdr_mode(), False)

    def test_mode_file(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(ob, "STATE", d + "/s"):
            for on in (True, True, False, False):
                ob.set_mode(on)
                self.assertEqual(os.path.exists(ob.STATE), on)

    def test_click_arriving_during_other_call_is_kept(self):
        p, peer = self.page()
        click, other = p.start("a"), p.start("b")
        msg = lambda i, v: json.dumps({"id": i, "result": {"result": {"value": v}}}).encode()
        data = frame(b"hi", 0x89) + frame(msg(click, False)) + frame(msg(other, "x" * 70000))
        threading.Thread(target=peer.sendall, args=(data,), daemon=True).start()  # larger than the socket buffer
        self.assertEqual(len(p.wait(other, 2)), 70000)
        self.assertIs(p.wait(click, 0), False)

    def test_fragments_and_timeout(self):
        p, peer = self.page()
        c = p.start("a")
        self.assertIsNone(p.wait(c, 0.05))
        body = json.dumps({"id": c, "result": {"result": {"value": "é"}}}, ensure_ascii=False).encode()
        peer.sendall(frame(body[:20], 0x01) + frame(body[20:], 0x80))
        self.assertEqual(p.wait(c, 2), "é")

    def test_js_error_raises(self):
        p, peer = self.page()
        c = p.start("a")
        peer.sendall(frame(json.dumps({"id": c, "result": {"result": {}, "exceptionDetails": {}}}).encode()))
        with self.assertRaises(RuntimeError):
            p.wait(c, 2)


unittest.main()
