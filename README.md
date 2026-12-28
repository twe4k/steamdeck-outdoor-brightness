<p align="center"><img src="docs/hero.webp" width="100%" alt="Outdoor Brightness for Steam Deck OLED. A brightness slider runs past 600 and ends in a glowing sun at 1000 nits."></p>

<br>

<h3 align="center">Your OLED can reach 1000 nits.<br>SteamOS keeps that for HDR. This gives it to every other game.</h3>

<p align="center">One switch under Steam’s own brightness slider.<br>No Decky Loader, no root, no password.</p>

<p align="center">
  <a href="https://github.com/twe4k/steamdeck-outdoor-brightness/actions/workflows/test.yml"><img src="https://github.com/twe4k/steamdeck-outdoor-brightness/actions/workflows/test.yml/badge.svg?branch=main" alt="Tests"></a>
  <a href="https://github.com/twe4k/steamdeck-outdoor-brightness/actions/workflows/security.yml"><img src="https://github.com/twe4k/steamdeck-outdoor-brightness/actions/workflows/security.yml/badge.svg?branch=main" alt="Security scan"></a>
</p>

<br>

```bash
curl -fsSL https://github.com/twe4k/steamdeck-outdoor-brightness/raw/main/install.sh | bash
```

<p align="center"><sub>Paste into Konsole in <a href="https://help.steampowered.com/en/faqs/view/671A-4453-E8D2-323C">Desktop Mode</a>: <kbd>STEAM</kbd> → Power → Switch to Desktop.<br>Steam Deck <b>OLED</b> only. Updates then show up in the menu.</sub></p>

<br>

<p align="center"><img src="docs/demo.webp" width="100%" alt="Recorded on a Steam Deck. Switched off, the slider ends at 600 nits. Flip the switch: same brightness, with room above it. Push further: the same slider goes up to 1000 nits."></p>

<p align="center"><sub>Recorded on a Steam Deck OLED.</sub></p>

<br>

<p align="center"><img src="docs/deck.webp" width="100%" alt="Screenshot of the whole Steam Deck screen: Quick Settings with the brightness slider at 1000 nits and Outdoor brightness switched on."></p>

<p align="center">Press&nbsp;<kbd>&nbsp;•••&nbsp;</kbd>&nbsp;→&nbsp;<b>Quick Settings</b>&nbsp;→&nbsp;<b>Brightness</b></p>

<br>

## Feels like part of Steam

<table>
<tr>
<td width="50%" valign="top"><b>No jumps</b><br><br>Turning it on keeps your current brightness and adds headroom above it.</td>
<td width="50%" valign="top"><b>Works when you can’t see the menu</b><br><br>Hold <kbd>STEAM</kbd> and push the left stick up. Steam’s own shortcut now goes all the way to 1000 nits.</td>
</tr>
<tr>
<td width="50%" valign="top"><b>Knows where you are</b><br><br>A tiny sky under the slider follows the light sensor, from a dim room to direct sun.</td>
<td width="50%" valign="top"><b>Still rests</b><br><br>The screen dims when idle, then wakes at the level you left.</td>
</tr>
</table>

<br>

## Where the extra light comes from

Valve [rates the Steam Deck OLED screen](https://www.steamdeck.com/en/tech) at 1000 nits peak in HDR and 600 nits in SDR. Tom’s Hardware [measured 969 and 597](https://www.tomshardware.com/video-games/handheld-gaming/steam-deck-oled). SteamOS opens the upper range only when a game outputs HDR, and stops everything else at 600.

Outdoor Brightness asks the panel for a higher level with **the same commands Steam sends for HDR**, but for a regular picture. AMD’s graphics driver in Linux [sets the brightness of OLED screens](https://github.com/torvalds/linux/blob/v6.12/drivers/gpu/drm/amd/display/dc/link/protocols/link_edp_panel_control.c#L176-L183) the same way.

It borrows the brightness of HDR, not HDR itself: colors and contrast are not converted, the whole picture just gets brighter.

<table>
<tr><th></th><th align="left">Regular game</th><th align="left">With Outdoor Brightness</th><th align="left">HDR game</th></tr>
<tr><td><b>Top of the scale</b></td><td>600 nits</td><td><b>1000 nits</b></td><td>1000 nits</td></tr>
<tr><td><b>Picture</b></td><td>SDR</td><td>SDR, unchanged</td><td>HDR</td></tr>
<tr><td><b>Who sets the level</b></td><td>Steam</td><td>Outdoor Brightness</td><td>Steam, the mode steps aside</td></tr>
</table>

The idea comes from [Vivid](https://www.getvivid.app/), which opens up the HDR brightness of MacBook Pro screens for everyday use. I wanted the same on a Steam Deck.

<br>

## What it leaves alone

<table>
<tr><td width="22%" valign="top"><b>Hardware</b></td><td>No firmware, voltage or overclocking. The only thing the panel gets is a brightness level, and nothing is saved in it.</td></tr>
<tr><td valign="top"><b>SteamOS</b></td><td>No root and no password, so system files cannot be changed. Everything is installed in your home folder.</td></tr>
<tr><td valign="top"><b>Steam</b></td><td>Its files are not edited. The switch is added to the menu while Steam is running. One empty file in the Steam folder turns on its debugging port.</td></tr>
<tr><td valign="top"><b>Your way back</b></td><td>Flip the switch, and Steam’s own scale returns. After a reboot the mode is off. One command <a href="#uninstall">removes everything</a>.</td></tr>
</table>

> [!WARNING]
> Not changing the hardware does not mean no wear. In [stress tests of the Steam Deck OLED](https://www.tomshardware.com/video-games/handheld-gaming/steam-deck-oled-sees-burn-in-after-1500-hour-stress-test-turning-down-brightness-recommended-to-avoid-burn-in), clear burn-in showed after 750 hours at 1000 nits, and faint marks after 1,500 hours at 600. More light also takes more battery and heat, and Valve does not offer 1000 nits for regular games. Use it in the sun and turn it off indoors.

Good to know:

- Nits are calculated from the level sent to the panel. I have not checked them with a light meter.
- The debugging port is the one [Decky Loader turns on](https://github.com/SteamDeckHomebrew/decky-installer/blob/main/cli/install_release.sh) too. It is reachable only from the Deck itself, but any program running there can control the Steam interface through it.
- Once a day it asks GitHub for the latest version number. Updates install only when you press **Install**. It sends no data about you or your Deck.

<br>

## Tested so far

<table>
<tr><td><b>Device</b></td><td>Steam Deck OLED, SteamOS 3.9.10</td></tr>
<tr><td><b>Checked</b></td><td>Slider, stick shortcut, idle dimming, sleep and wake, adaptive brightness, HDR in Baldur’s Gate 3, Steam restart, removal</td></tr>
<tr><td><b>Not measured</b></td><td>Battery drain, real nits with a light meter</td></tr>
</table>

A Steam update can change the menu and hide the switch. If that happens, [open an issue](https://github.com/twe4k/steamdeck-outdoor-brightness/issues) with your SteamOS version.

<br>

## Uninstall

```bash
curl -fsSL https://github.com/twe4k/steamdeck-outdoor-brightness/raw/main/install.sh | bash -s uninstall
```

Removes the files it added, brings back Steam’s own scale and closes the debugging port, unless Decky is installed or the port was already on.

<br>

## More

<details>
<summary><b>Under the hood</b></summary>
<br>

A small user service adds the switch to Steam’s menu and stretches the brightness scale while the mode is on. The lower half stays as it was. Above it, brightness climbs faster and ends at 1000 nits.

The level goes to the panel over DisplayPort AUX, with the same two commands Steam uses for HDR: the level in millinits at `0x320` and an “apply” byte at `0x32E`. I found them by disassembling Steam’s own `steamui.so`. When Steam writes its own level, the service covers it in 0.4–1.7 ms, measured on a Deck. When a game outputs HDR, it steps aside.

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

<br>

<p align="center">Free, and it stays that way.<br>If it saved you a sunny afternoon, a coffee would make mine.</p>

<p align="center"><a href="https://send.monobank.ua/jar/6BbuzH3RC6"><kbd><br>&nbsp;&nbsp;&nbsp;<img src="docs/coffee.svg" height="22" align="absmiddle" alt="">&nbsp;&nbsp;<b>Buy me a coffee</b>&nbsp;&nbsp;&nbsp;<br><br></kbd></a></p>

<p align="center"><sub>Card, Apple Pay or Google Pay, through monobank</sub></p>

<br>

<p align="center"><sub><a href="LICENSE">MIT License</a> · Not affiliated with Valve or Vivid. Steam and Steam Deck are trademarks of Valve Corporation.</sub></p>
