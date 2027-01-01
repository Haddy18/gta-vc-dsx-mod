# GTA VC DSX Mod

![GTA Vice City – The Definitive Edition](docs/cover.jpg)

Adaptive triggers, haptics and lightbar for **GTA: Vice City – The Definitive
Edition** on PC, through [DSX](https://store.steampowered.com/app/1812620/DSX/).

> **Store support:** only the **Rockstar Games Launcher** version is
> implemented. The **Steam** version is not supported yet; see
> [#1](https://github.com/Haddy18/gta-vc-dsx-mod/issues/1).

## What it does

| Input | Effect |
|---|---|
| L2 on foot, firing | firm wall (DSX mode 21, feedback) |
| L2 on foot, not firing | light wall so the trigger does not jump back to the DSX profile |
| R2 on foot, pistol / python | soft weapon click (mode 22, weapon) |
| R2 on foot, shotgun / stubby / spas12 / sniper | firmer weapon click |
| R2 on foot, rocket launcher / flamethrower / m60 / minigun | heavy weapon click |
| R2 on foot, tec9 / uzi / silenced ingram / mp5 | weapon click when not firing; buzz (mode 23, vibration) while firing |
| R2 on foot, m4 / ruger | weapon click when not firing; faster buzz while firing |
| R2 on foot, melee / thrown / special | light wall |
| L2 in a car | brake: resistance grows with deceleration, light wall when stopped |
| R2 in a car | throttle: resistance grows with acceleration |
| Lightbar | blue idle, red firing, orange in a car, bars for health, red/blue strobe at wanted level 1+ |
| Haptics | shot, weapon switch, car enter/exit, damage |

The effects stop and the controller goes back to your DSX profile when the game
window is not focused, in the pause menu, on loading screens and after the
player dies or is busted. Vice City DE has no targeting command: the L2 aim
wall is active while firing; pressing L2 without firing gives the light idle
wall.

## Requirements

- GTA: Vice City – The Definitive Edition on PC (**Rockstar Games Launcher**),
  with a version supported by CLEO Redux 1.6 or newer (for example
  `1.0.17.37725`, `1.0.17.39540`, `1.0.112.6680`, `1.0.113.21181`).
- [CLEO Redux](https://re.cleo.li/) 1.6 or newer in the game folder
  (`...\Gameface\Binaries\Win64\`), with Ultimate ASI Loader (`dinput8.dll` or
  `version.dll`) and the **Dylib** plugin (`cleo\cleo_plugins\Dylib64.cleo`).
- DSX 3.2 or newer, running.
- In DSX: **Settings → Networking → Mod System** on, with adaptive triggers,
  lights and haptics/rumble enabled.
- A DualSense for haptics. A DualShock 4 gets rumble instead.

## Install

1. Download `gta-vc-dsx-0.1.1.zip` from the releases page.
2. Go to `...\Grand Theft Auto Vice City - The Definitive Edition\Gameface\Binaries\Win64\`
   (the folder with `ViceCity.exe` and `cleo\`).
3. Copy the `cleo` folder from the zip into that folder, merging with the
   existing one. The result must be `cleo\gta-vc-dsx-mod\mod.json`, `index.js`,
   `effects.mjs`, `state.mjs`, `config.json`, `gta_dsx_bridge.dll` and
   `gta-vc-dsxhelper.exe`.
4. Start the game. There is no key to press and no menu to open.

To remove the mod, delete `cleo\gta-vc-dsx-mod`. Keep CLEO Redux and the ASI
loader.

## Verify

- `cleo_redux.log` (next to `ViceCity.exe`) has `[gta-vc-dsx] bridge init: ok`
  and `[gta-vc-dsx] loaded; ...`.
- `%LOCALAPPDATA%\gta-vc-dsx-bridge.log` says the helper path and that it
  started.
- `%LOCALAPPDATA%\gta-vc-dsxhelper.log` says the game pid, focus, transport
  (pipe or UDP) and any DSX diagnostics.
- DSX **Settings → Networking** live feed shows packets from `gtavc-dsx`.

## If it does not work

Check these in order. After each change, restart DSX and the game.

1. **CLEO Redux and Dylib.** Other `.js` scripts must load, and
   `cleo\cleo_plugins\Dylib64.cleo` must exist (copy it from the CLEO Redux
   release if your portable archive has none). Check `cleo_redux.log` for
   `bridge init: ok` and for `native commands unavailable` lines.
2. **DSX Mod System.** In DSX open **Settings → Networking** and turn on **Mod
   System** (and **Incoming UDP** as fallback). Turn on adaptive triggers,
   lights and haptics/rumble. DSX must run before the game.
3. **Right controller profile.** In DSX set the profile for this game to
   **PS4** or **Xbox**. Do not use a **PS5** profile: the game does not see
   that virtual controller.
4. **Disable Steam Input.** Right-click the game in Steam → **Properties →
   Controller → Disable Steam Input**. Also turn off Steam controller support
   in **Steam → Settings → Controller** while testing, and any controller
   option inside the game.
5. **Hide the real controller with HidHide.** Without it the game may see both
   the real DualSense and the DSX virtual pad (double input, spinning camera,
   or no effect). Install HidHide, open its Configuration Client, enable
   **Device Hiding**, select the physical controller, and add DSX and the game
   `.exe` to the Applications tab. Reconnect the pad. Do this once for USB and
   once for Bluetooth.
6. **Close other controller tools.** DS4Windows, reWASD, JoyShockMapper and
   x360ce must not run together with DSX.
7. **Test with a USB cable.** Use a data cable and check Windows sees the pad
   in `joy.cpl`. Haptics need USB; some effects are limited over Bluetooth.
8. **One controller.** Disconnect extra pads, wheels or joysticks, or select
   your DualSense in DSX. The mod sends to controller index `0`.
9. **Same elevation.** If the game runs as administrator, run DSX as
   administrator too.
10. **Check the logs.** If DSX receives packets but the game has no effects,
    the problem is the profile or Steam Input. If DSX receives nothing, the
    problem is the install or the game state detection. Set
    `"log_state": true` in `config.json` to log the state once a second to
    `cleo_redux.log`.
11. **A DualShock 4** has no haptics; the mod sends rumble instead.

To report a bug, open an issue with the **Bug report** template and send all
three logs from the same session as text files. Steps and full details are in
[docs/reference.md](docs/reference.md).

## Settings

`config.json` in `cleo\gta-vc-dsx-mod\` holds every number. Close the game,
edit the file, start again. All keys, defaults and trigger modes are listed in
[docs/reference.md](docs/reference.md#settings).

## Build and contributing

Build, tests and pull request rules are in
[docs/reference.md](docs/reference.md#build). Bug reports and pull requests
are welcome; keep the code, comments and docs in English.

## Credits

- DSX Mod System protocol: [Paliverse/DSX](https://github.com/Paliverse/DSX).
- CLEO Redux: [cleolibrary/CLEO-Redux](https://github.com/cleolibrary/CLEO-Redux).
- Effect inspiration and the classic GTA reference: GTASense by theGENreel.
- Shared-memory + helper transport pattern: the other DSX mods in this account
  (San Andreas, Watch Dogs, NFS 2015).

## License

MIT, see [LICENSE](LICENSE).
