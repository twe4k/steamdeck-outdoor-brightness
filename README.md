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

<p align="center"><img src="docs/600-vs-1000.webp" width="100%" alt="A Steam Deck OLED running a game, filmed by a camera. A line moves across the screen: 600 nits on the left, 1000 nits and visibly brighter on the right."></p>

<p align="center"><sub>Left 600 nits, right 1000. Same camera settings, same processing for both halves.<br>In this footage the screen gives off about 1.6 times more light.</sub></p>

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
<td width="50%" valign="top"><b>No jumps</b><br><br>Turning it on keeps your current brightness and adds headroom above it. A level above 600 nits comes back the next time you turn it on.</td>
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

**Why I made it.** I sold my original Steam Deck and bought the OLED. Then I took it outside and still couldn’t see a thing. On my MacBook, [Vivid](https://www.getvivid.app/) had already solved this by opening up the brightness kept for HDR, so I went home to see if the Deck’s screen could do the same. When I took the prototype back out into the sun, I could make out things that had been impossible to see before.

<br>

## What it leaves alone

<table>
<tr><td width="22%" valign="top"><b>Hardware</b></td><td>No firmware, voltage or overclocking. The only thing the panel gets is a brightness level, and nothing is saved in it.</td></tr>
<tr><td valign="top"><b>SteamOS</b></td><td>No root and no password, so system files cannot be changed. Everything is installed in your home folder.</td></tr>
<tr><td valign="top"><b>Steam</b></td><td>Its files are not edited. The switch is added to the menu while Steam is running. One empty file in the Steam folder turns on its debugging port.</td></tr>
<tr><td valign="top"><b>Your way back</b></td><td>Flip the switch, and Steam’s own scale returns. After a reboot the mode is off. One command <a href="#uninstall">removes everything</a>.</td></tr>
</table>

> [!WARNING]
> Not changing the hardware does not mean no wear. In [stress tests of the Steam Deck OLED](https://www.tomshardware.com/video-games/handheld-gaming/steam-deck-oled-sees-burn-in-after-1500-hour-stress-test-turning-down-brightness-recommended-to-avoid-burn-in), clear burn-in showed after 750 hours at 1000 nits, and faint marks after 1,500 hours at 600. More light also takes [more battery](#what-it-costs-in-battery) and heat, and Valve does not offer 1000 nits for regular games. Use it in the sun and turn it off indoors.

Good to know:

- Nits are calculated from the level sent to the panel. I have not checked them with a light meter, only compared 600 and 1000 with a camera.
- The debugging port is the one [Decky Loader turns on](https://github.com/SteamDeckHomebrew/decky-installer/blob/main/cli/install_release.sh) too. It is reachable only from the Deck itself, but any program running there can control the Steam interface through it.
- Once a day it asks GitHub for the latest version number. Updates install only when you press **Install**. It sends no data about you or your Deck.

<br>

## What it costs in battery

In a bright daytime scene, 1000 nits took **0.6 W more** than Steam’s usual 600. The lighter the picture, the bigger the cost.

<table>
<tr>
<td width="50%" align="center"><img src="docs/battery-night.webp" width="100%" alt="Night scene from Cyberpunk 2077: a man aims a pistol on a dark street"><br><b>Night scene</b><br><sub>Cyberpunk 2077, 6% of the light of a white screen</sub></td>
<td width="50%" align="center"><img src="docs/battery-day.webp" width="100%" alt="Daytime scene from Cities: Skylines: a sunny suburb with a city across the water"><br><b>Daytime scene</b><br><sub>Cities: Skylines, 28% of the light of a white screen</sub></td>
</tr>
</table>

**Why screenshots and not a running game?** A game’s own power draw keeps changing with every scene, and those swings can hide a difference of half a watt. A still picture is identical at 600 and 1000 nits, so the only thing that changes is the brightness. The screen’s extra watts then add to whatever your game draws.

<table>
<tr><th align="left" width="300">On the screen</th><th width="130">600 nits</th><th width="130">1000 nits</th><th width="130">Extra</th><th width="200">Playtime lost*</th></tr>
<tr><td><b>Night scene</b><br><sub>Cyberpunk 2077</sub></td><td align="center">4.7 W</td><td align="center">4.8 W</td><td align="center"><b>+0.1 W</b></td><td align="center">3 min</td></tr>
<tr><td><b>Daytime scene</b><br><sub>Cities: Skylines</sub></td><td align="center">5.3 W</td><td align="center">5.9 W</td><td align="center"><b>+0.6 W</b></td><td align="center"><b>11 min</b></td></tr>
<tr><td><b>All white</b><br><sub>The worst case</sub></td><td align="center">7.3 W</td><td align="center">9.2 W</td><td align="center"><b>+1.9 W</b></td><td align="center">31 min</td></tr>
<tr><td><b>All black</b><br><sub>A check of the method</sub></td><td align="center">4.6 W</td><td align="center">4.7 W</td><td align="center">+0.1 W</td><td align="center">within the error</td></tr>
</table>

<sub>Watts are for the whole Deck showing a still picture, with no game running. Screenshots are from the games’ Steam store pages and belong to their owners.<br>* Out of 3 h 46 min per charge. Calculated, not timed, for a 45 Wh battery and a game with which the whole Deck draws 12 W at 600 nits.</sub>

<table>
<tr><th align="left" width="50%">What it means</th><th align="left" width="50%">How I measured</th></tr>
<tr>
<td valign="top"><b>Dark games cost almost nothing.</b> An OLED pixel spends power only on the light it gives.<br><br><b>Bright games lose about 5%</b> of playtime at 12 W. A white screen loses 14%.<br><br><b>The less a game draws, the more you notice.</b> At 8 W the daytime scene costs 24 minutes out of 5 h 40 min, at 18 W only 5 out of 2 h 31 min.</td>
<td valign="top"><b>Device:</b> one Steam Deck OLED on battery, SteamOS 3.9.10, adaptive brightness off.<br><br><b>Readings:</b> the battery’s own current and voltage sensor, once a second. Each point is a 25-second average after a minute of settling.<br><br><b>Order:</b> 600, 1000, 1000, 600 for every picture, so that battery drain and warm-up cancel out. Repeats agreed within 0.13 W.</td>
</tr>
</table>

<br>

## Tested so far

<table>
<tr><td><b>Device</b></td><td>Steam Deck OLED, SteamOS 3.9.10</td></tr>
<tr><td><b>Checked</b></td><td>Slider, stick shortcut, idle dimming, sleep and wake, adaptive brightness, HDR in Baldur’s Gate 3, Steam restart, removal</td></tr>
<tr><td><b>Resources</b></td><td>About 9 MB of memory. 0.03% of one CPU core with the mode off, 0.13% with it on<br><sub>The background service with the menu closed, 10 to 20-second averages</sub></td></tr>
<tr><td><b>Light</b></td><td>About 1.6 times more at 1000 nits than at 600. The commands ask for 1.67<br><sub>Bright grass in a game, filmed indoors in Apple Log with exposure locked. Reflections on the glass lower the ratio a little</sub></td></tr>
<tr><td><b>Not measured</b></td><td>Exact nits with a light meter</td></tr>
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

<p align="center"><a href="https://send.monobank.ua/jar/6BbuzH3RC6"><img src="docs/coffee-1.svg" align="top" alt="Buy me a coffee"><br><img src="docs/coffee-2.svg" align="top" alt=""></a></p>

<p align="center"><sub>Card, Apple Pay or Google Pay, through monobank</sub></p>

<br>

<p align="center"><sub><a href="LICENSE">MIT License</a> · Not affiliated with Valve or Vivid. Steam and Steam Deck are trademarks of Valve Corporation.</sub></p>
