<p align="center"><img src="docs/hero.webp" width="100%" alt="Outdoor Brightness for Steam Deck OLED. A brightness slider runs past 600 and ends in a glowing sun at 1000 nits."></p>

<br>

<h3 align="center">Your OLED can reach 1000 nits.<br>SteamOS keeps that for HDR. This gives it to every other game.</h3>

<p align="center">One switch under Steam’s own brightness slider.<br>No Decky Loader, no root, no password.</p>

<br>

```bash
curl -fsSL https://github.com/twe4k/steamdeck-outdoor-brightness/raw/main/install.sh | bash
```

<p align="center"><sub>Paste into Konsole in Desktop Mode. Steam Deck <b>OLED</b> only. Updates then show up in the menu.</sub></p>

<br>

<p align="center"><img src="docs/demo.webp" width="100%" alt="The switch turns on, a warm zone appears above 600 nits and the reading climbs to 1000."></p>

<p align="center">Press&nbsp;<kbd>&nbsp;•••&nbsp;</kbd>&nbsp;→&nbsp;<b>Quick Settings</b>&nbsp;→&nbsp;<b>Brightness</b></p>

<br>

<p align="center">
  <img src="docs/shortcut.webp" width="49%" alt="Works when you can’t see the menu. Steam and left stick up goes all the way to 1000 nits.">
  <img src="docs/range.webp" width="49%" alt="Two thirds more light on screen: 1000 nits instead of 600 at full brightness in non-HDR games.">
</p>

<br>

## Feels like part of Steam

<table>
<tr>
<td width="33%" valign="top"><b>No jumps</b><br><br>Turning it on keeps your current brightness and adds headroom above it.</td>
<td width="33%" valign="top"><b>Knows where you are</b><br><br>A tiny sky under the slider follows the light sensor, from a dim room to direct sun.</td>
<td width="33%" valign="top"><b>Still rests</b><br><br>The screen dims when idle, then wakes at the level you left.</td>
</tr>
</table>

<br>

## Before you turn it on

> [!WARNING]
> Valve does not offer 1000 nits for regular content. Higher brightness drains the battery faster, warms the panel and ages an OLED sooner. Use it in the sun and turn it off indoors.

- After a reboot the mode is off.
- Nits are calculated from the level sent to the panel, not measured.
- It uses Steam’s local debugging port, as Decky Loader does. The port is reachable only from the Deck itself, but any program running there can control the Steam interface through it.
- Once a day it asks GitHub for the latest version number. Updates install only when you press **Install**. It sends no data about you or your Deck.

<br>

## Tested so far

<table>
<tr><td><b>Device</b></td><td>Steam Deck OLED, SteamOS 3.9.10</td></tr>
<tr><td><b>Checked</b></td><td>Slider, stick shortcut, idle dimming and wake, Steam restart, removal</td></tr>
<tr><td><b>Not yet</b></td><td>HDR games, adaptive brightness, sleep</td></tr>
</table>

A Steam update can change the menu and hide the switch. If that happens, [open an issue](https://github.com/twe4k/steamdeck-outdoor-brightness/issues) with your SteamOS version.

<br>

## More

<details>
<summary><b>How it works</b></summary>
<br>

A small user service adds the switch to Steam’s menu and stretches the brightness scale while the mode is on. The lower half stays as it was. Above it, brightness climbs faster and ends at 1000 nits.

The level goes to the panel over DisplayPort AUX, with the same two commands Steam uses for HDR. When Steam writes its own level, the service covers it within 1–2 ms. When a game outputs HDR, it steps aside.

There are two files to read: [`outdoor-brightness`](outdoor-brightness), the service in plain Python, and [`ui.js`](ui.js), the menu.
</details>

<details>
<summary><b>Toggle from your Steam library or a terminal</b></summary>
<br>

The installer adds **Outdoor Brightness** to the desktop app list. Add it to Steam as a non-Steam game, and launching it switches the mode, straight to 1000 nits.

```bash
~/.local/bin/outdoor-brightness toggle   # also: on, off, status
```
</details>

<details>
<summary><b>Uninstall</b></summary>
<br>

```bash
curl -fsSL https://github.com/twe4k/steamdeck-outdoor-brightness/raw/main/install.sh | bash -s uninstall
```

Removes the files it added, brings back Steam’s own scale and closes the debugging port, unless Decky is installed or the port was already on.
</details>

<br>

<p align="center"><sub><a href="LICENSE">MIT License</a> · Not affiliated with Valve. Steam and Steam Deck are trademarks of Valve Corporation.</sub></p>
