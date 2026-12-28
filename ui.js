// The Outdoor brightness switch under Steam's brightness slider. While it is on, Steam's whole
// scale (slider, Steam + stick) is stretched to 1000 nits instead of 600.
// Runs in Steam's SharedJSContext; talks to the service through window.__outdoor.
(async () => {
  window.__outdoor?.remove();
  window.__outdoorProbe?.remove();
  const SECTION = '#QuickAccess_Tab_Settings_Section_Brightness_Title';
  const SLIDER = '#Settings_Display_Brightness';
  // Steam's scale recorded on a Deck OLED (nits at position 0..1). The service has the same formulas.
  const HALF = 215.783, STEAM_RATE = 2.6, OUTDOOR_RATE = 2 * Math.log(1000 / HALF);
  const steamNits = (v) => {
    if (v <= 0.5) return 1.209 * Math.exp(10.369 * v);
    const n = HALF * Math.exp(STEAM_RATE * (v - 0.5));
    return n < 600 ? n : 600 * Math.exp(1.733 * (v - 1)); // Steam itself dips to 504 here
  };
  // Same as Steam up to the middle, then it climbs faster and ends at 1000 nits.
  const outdoorNits = (v) => v <= 0.5 ? steamNits(v) : HALF * Math.exp(OUTDOOR_RATE * (v - 0.5));
  const place = (nits, rate) => 0.5 + Math.log(nits / HALF) / rate;
  const MARK = place(600, OUTDOOR_RATE);
  // Above 600 nits the colour warms up: amber, orange, coral. The track and the number share it.
  const WARM = ['#ffd166', '#ff9f45', '#ff5d73'];
  // Blue goes through a light tone first, otherwise it turns muddy green on the way to amber.
  const at = (x) => `calc(18px + (100% - 36px) * ${x.toFixed(4)})`; // the 36px handle stops short of the edges
  const TRACK = [['#1a9fff', MARK - 0.12], ['#cfe6f5', MARK - 0.045], [WARM[0], MARK], [WARM[1], (MARK + 1) / 2], [WARM[2], 1]];
  const track = (v) => ({
    '--left-track-color': 'transparent',
    background: `linear-gradient(to right, transparent ${at(v)}, #2f343c ${at(v)}), linear-gradient(to right, ${TRACK.map(([c, x]) => `${c} ${at(x)}`).join(', ')})`,
  });
  const hot = (nits) => { // the closer to 1000, the hotter the number and the glow
    const k = Math.min(1, Math.max(0, (nits - 600) / 400));
    return { backgroundImage: `linear-gradient(100deg, ${WARM.join(', ')})`, backgroundSize: `${300 - 200 * k}% 100%`,
      WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
      filter: `drop-shadow(0 0 ${(4 + 8 * k).toFixed(1)}px rgba(255,130,80,${(0.15 + 0.35 * k).toFixed(2)}))` };
  };
  const T = { title: 'Outdoor brightness', on: 'Range up to 1000 nits', off: 'Go beyond the usual 600 nits', hdr: 'Steam controls brightness in HDR', nits: 'nits', lux: 'lux' };
  const src = (f) => { try { return Function.prototype.toString.call(f); } catch { return ''; } };

  const h = (type, props) => ({ $$typeof: Symbol.for('react.transitional.element'), type, key: null, ref: null, props });
  const box = (style, ...children) => h('div', { style, children }); // fixed set of children, no keys needed
  const rows = new Set();
  let info = {}, hdr = false, install = false;
  let active = true, waiting = null, pending = null, inserted = false;
  let outdoor = null, steam = null, high = null, changedAt = 0, toggledAt = 0;

  // The service only cares about the latest state.
  const send = () => {
    const state = { outdoor: !!outdoor, steam, install };
    if (waiting) { waiting(state); waiting = null; install = false; } else pending = state;
    refresh();
  };
  const refresh = () => rows.forEach((r) => r.setState({ n: (r.state.n || 0) + 1 }));

  // Switching keeps the nits: the handle moves to where the new scale has the same level.
  // A level above 600 does not fit the normal scale. It is remembered and comes back with the
  // mode, as long as the slider still stands at the normal maximum.
  const toggle = (on, toMax) => {
    toggledAt = Date.now();
    let v = steam ?? 1;
    if (on && toMax) v = 1;
    else if (on && high && v > 0.99) v = high;
    else if (v > 0.5) {
      const n = on ? steamNits(v) : outdoorNits(v);
      if (!on) high = n > 605 ? v : null;
      v = !on && n >= 599 ? 1 : place(n, on ? OUTDOOR_RATE : STEAM_RATE);
    }
    outdoor = on;
    steam = v;
    SteamClient.System.Display.SetBrightness(v);
    send();
  };

  // The slider itself stays native, only the zone above 600 nits is painted.
  const extend = (el) => {
    const p = el?.props;
    if (!active || typeof p?.onChange !== 'function') return el;
    hdr = p.resetValue !== undefined; // in HDR Steam shows a zone of its own
    const zone = outdoor && !hdr ? { resetValue: MARK, resetValueAppearance: undefined, ...(p.value > MARK - 0.12 && { trackStyleOverride: track(p.value) }) } : {};
    return { ...el, props: { ...p, ...zone, bottomSeparator: 'none' } };
  };

  const nits = () => {
    const n = info.nits;
    return n == null ? '–' : n < 100 ? Math.round(n) : Math.round(n / 10) * 10;
  };
  // What the light sensor sees, in words. The sky and the sun in the little window follow it.
  const PLACES = [[50, 'Dim', '#18212d', '#2b3b50'], [1000, 'Indoors', '#1f3a5a', '#4676a3'], [10000, 'Shade', '#1f6fb8', '#8cc4ea'],
    [30000, 'Daylight', '#1a9fff', '#c4e8fb'], [Infinity, 'Direct sun', '#ff7d4d', '#ffd980']];
  const ambient = (lux) => {
    const [, name, top, bottom] = PLACES.find(([limit]) => lux < limit);
    const height = Math.min(1, Math.max(0, (Math.log10(lux + 1) - 1.5) / 3.3)); // rises from 30 lux, highest at 60,000
    const digits = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(lux, 1))) - 1); // two digits, so it does not flicker
    const size = 11 + 5 * height;
    return box({ display: 'flex', alignItems: 'center', gap: '10px' },
      box({ textAlign: 'right' },
        box({ fontSize: '16px', lineHeight: '20px', fontWeight: 500, color: '#dcdedf' }, name),
        box({ fontSize: '13px', lineHeight: '17px', color: '#8b929a', fontVariantNumeric: 'tabular-nums' }, `${(Math.round(lux / digits) * digits).toLocaleString('en')} ${T.lux}`)),
      box({ position: 'relative', width: '38px', height: '38px', borderRadius: '50%', overflow: 'hidden', background: `linear-gradient(${top}, ${bottom})` },
        box({ position: 'absolute', left: `${19 - size / 2}px`, top: `${27 - 17 * height - size / 2}px`, width: `${size}px`, height: `${size}px`, borderRadius: '50%',
          background: '#fff', opacity: 0.55 + 0.45 * height, boxShadow: `0 0 ${(14 * height).toFixed(1)}px ${(5 * height).toFixed(1)}px rgba(255,248,220,.75)`, transition: 'top .6s' }),
        box({ position: 'absolute', left: '-8px', top: '27px', width: '54px', height: '30px', borderRadius: '50%', background: '#0e141b', opacity: 0.72 })));
  };
  const readout = () => {
    const warm = outdoor && !hdr && info.nits > 605 ? hot(info.nits) : { color: '#fff' };
    return box({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '44px', margin: '2px 0 6px' },
      box({ display: 'flex', alignItems: 'baseline', gap: '7px' },
        box({ fontSize: '40px', fontWeight: 700, lineHeight: '44px', letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', ...warm }, hdr ? 'HDR' : String(nits())),
        box({ fontSize: '16px', color: '#8b929a' }, hdr ? '' : T.nits)),
      info.lux == null ? null : ambient(info.lux));
  };
  const switchRow = () => h(Toggle, { label: T.title, description: hdr ? T.hdr : outdoor ? T.on : T.off,
    checked: !!outdoor, disabled: hdr, onChange: (on) => toggle(on) });

  // Shows up only when GitHub has a newer version. Nothing is installed without a press.
  const updateRow = () => {
    const { version, state } = info.update;
    const badge = box({ padding: '0 9px', borderRadius: '10px', fontSize: '13px', fontWeight: 700, lineHeight: '20px', color: '#2a1210',
      background: `linear-gradient(100deg, ${WARM.join(', ')})`, fontVariantNumeric: 'tabular-nums' }, version);
    return h(Button, {
      layout: 'below', // beside the text Steam's button runs past the edge of the menu
      label: box({ display: 'flex', alignItems: 'center', gap: '9px' }, box({}, 'Update'), badge),
      description: { available: 'New version of Outdoor Brightness', installing: 'The menu will refresh by itself', failed: 'Could not update. Check the network' }[state],
      disabled: state === 'installing',
      onClick: () => { install = true; info = { ...info, update: { version, state: 'installing' } }; send(); },
      children: { available: 'Install', installing: 'Installing…', failed: 'Try again' }[state],
    });
  };

  // Steam's own controls: look for them among the modules already loaded.
  const findNative = async (...tests) => {
    const found = tests.map(() => undefined);
    for (const { name } of performance.getEntriesByType('resource')) {
      if (!/\.js(\?|$)/.test(name)) continue;
      let m;
      try { m = await import(name); } catch { continue; }
      for (const k of Object.keys(m)) {
        let c;
        try { c = m[k]; } catch { continue; }
        if (!c?.render) continue;
        const code = src(c.render);
        tests.forEach((words, i) => { if (!found[i] && words.every((w) => code.includes(w))) found[i] = c; });
      }
      if (found.every(Boolean)) break;
    }
    return found;
  };
  const [Toggle, Button] = await findNative(['`ToggleField`,'], ['fieldClassName', 'accessibilityNameOrder', 'childrenLayout']);
  if (!Toggle) return 'toggle not found';

  const sliders = new Map(); // native slider -> the same one with the added rows
  const extended = (orig) => {
    if (!sliders.has(orig)) sliders.set(orig, (props) => {
      const el = extend(orig(props.inner));
      return active && el ? h('div', { children: [{ ...el, key: 'slider' }, { ...readout(), key: 'info' }, { ...switchRow(), key: 'switch' },
        info.update && Button ? { ...updateRow(), key: 'update' } : null] }) : el;
    });
    return sliders.get(orig);
  };

  // Exists only for setState: redraws the slider and the readout.
  function Row(props) { this.props = props; this.state = {}; }
  Row.prototype = {
    isReactComponent: {},
    setState(s) { this.updater.enqueueSetState(this, s, null, 'setState'); },
    componentDidMount() { rows.add(this); },
    componentWillUnmount() { rows.delete(this); },
    render() { return h(extended(this.props.slider), { inner: this.props.inner, n: this.state.n }); },
  };

  // After an update the open menu still holds the row of the previous version, and Steam does not
  // redraw the menu until it is reopened. Switch the row and the open tab over to the new code.
  const adopt = () => {
    const el = document.getElementById('root');
    const key = el && Object.keys(el).find((k) => k.startsWith('__reactContainer$'));
    const stack = [key && el[key].stateNode.current], seen = new Set();
    while (stack.length) {
      const f = stack.pop();
      if (!f || seen.has(f)) continue;
      seen.add(f);
      const row = f.stateNode, p = f.memoizedProps;
      if (row?.updater && typeof row.setState === 'function' && typeof p?.slider === 'function' && p.inner && src(p.slider).includes(SLIDER)) {
        for (const k of ['setState', 'componentDidMount', 'componentWillUnmount', 'render']) row[k] = Row.prototype[k];
        rows.add(row);
      }
      const orig = f.type?.__outdoorOrig;
      if (orig) for (const x of [f, f.alternate]) if (x) x.type = wrapper(orig);
      if (Array.isArray(p?.tabs)) p.tabs.filter(isSettings).forEach(wrapPanel);
      stack.push(f.sibling, f.child);
    }
    refresh();
  };

  const watcher = SteamClient.System.Display.RegisterForBrightnessChanges((b) => {
    steam = b.flBrightness;
    changedAt = Date.now();
    info = { ...info, nits: (outdoor ? outdoorNits : steamNits)(steam) }; // do not wait for the service
    send();
  });

  // Copy only the path to the slider; return an unfamiliar tree untouched.
  const insert = (n) => {
    if (Array.isArray(n)) {
      const i = n.findIndex((c) => typeof c?.props?.children?.type === 'function' && src(c.props.children.type).includes(SLIDER));
      if (i >= 0) {
        inserted = true;
        const slider = n[i].props.children;
        return n.with(i, { ...n[i], props: { ...n[i].props, children: h(Row, { slider: slider.type, inner: slider.props }) } });
      }
      const out = n.map(insert);
      return out.some((c, k) => c !== n[k]) ? out : n;
    }
    if (!n || typeof n !== 'object' || !n.props?.children) return n;
    const c = insert(n.props.children);
    return c === n.props.children ? n : { ...n, props: { ...n.props, children: c } };
  };

  const wrapped = new Map(); // original panel -> panel with the added rows
  const isSettings = (t) => typeof t?.panel?.type === 'function' && (t.panel.type.__outdoorOrig || src(t.panel.type).includes(SECTION));
  const wrapper = (orig) => {
    if (!wrapped.has(orig)) {
      const w = (props) => {
        const tree = orig(props);
        if (!active) return tree;
        try { return insert(tree); } catch { return tree; }
      };
      w.__outdoorOrig = orig;
      wrapped.set(orig, w);
    }
    return wrapped.get(orig);
  };
  const wrapPanel = (tab) => {
    if (tab.panel.type.__outdoorOrig) return;
    tab.panel = { ...tab.panel, type: wrapper(tab.panel.type) };
    tabs.add(tab);
  };
  const tabs = new Set();
  const findTabs = (x, depth = 0) => {
    if (!x || typeof x !== 'object' || depth > 25) return;
    if (Array.isArray(x)) { for (const c of x) { const r = findTabs(c, depth + 1); if (r) return r; } return; }
    if (!x.props) return;
    if (Array.isArray(x.props.tabs) && x.props.tabs.some(isSettings)) return x.props.tabs;
    for (const v of Object.values(x.props)) { const r = findTabs(v, depth + 1); if (r) return r; }
  };

  let menu = null, origMenu = null;
  const patchedMenu = function (props, ref) {
    const tree = origMenu(props, ref);
    if (active) try { const t = findTabs(tree)?.find(isSettings); if (t) wrapPanel(t); } catch { /* the menu matters more than the added row */ }
    return tree;
  };
  const alive = () => !!menu && [menu, menu.alternate].some((f) => f?.return && f.type === patchedMenu);
  const attach = () => {
    if (alive()) return true;
    const el = document.getElementById('root');
    const key = el && Object.keys(el).find((k) => k.startsWith('__reactContainer$'));
    const stack = [key && el[key].stateNode.current], seen = new Set();
    while (stack.length) {
      const f = stack.pop();
      if (!f || seen.has(f)) continue;
      seen.add(f);
      if (Array.isArray(f.memoizedProps?.tabs) && f.memoizedProps.tabs.some(isSettings)) {
        let o = f.return;
        while (o && !(typeof o.type === 'function' && o.memoizedProps && 'onFocusNavDeactivated' in o.memoizedProps && 'expanded' in o.memoizedProps)) o = o.return;
        if (!o) return false;
        if (o.type !== patchedMenu) origMenu = o.type;
        menu = o;
        for (const x of [o, o.alternate]) if (x) x.type = patchedMenu;
        return true;
      }
      stack.push(f.sibling, f.child);
    }
    return false;
  };

  window.__outdoor = {
    // The service awaits this promise; it resolves when the mode or the brightness changes.
    next: () => new Promise((r) => { if (pending) { r(pending); pending = null; install = false; } else waiting = r; }),
    update(on, data) {
      if (outdoor === null) { outdoor = on; send(); } // the menu or Steam restarted: leave brightness alone
      else if (on !== outdoor && !pending && Date.now() - toggledAt > 1500) toggle(on, true); // switched from the shortcut
      info = Date.now() - changedAt < 600 ? { ...data, nits: info.nits } : data;
      refresh();
      return { attached: attach(), inserted, visible: rows.size > 0, outdoor, steam };
    },
    remove() {
      active = false;
      watcher?.unregister?.();
      for (const t of tabs) if (t.panel.type.__outdoorOrig) t.panel = { ...t.panel, type: t.panel.type.__outdoorOrig };
      for (const f of [menu, menu?.alternate]) if (f?.type === patchedMenu) f.type = origMenu;
      refresh();
      delete window.__outdoor;
    },
  };
  if (!attach()) return 'menu not found';
  adopt();
  return 'ok';
})()
