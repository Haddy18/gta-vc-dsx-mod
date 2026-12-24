# GTA VC DSX Mod

![GTA Vice City – The Definitive Edition](docs/cover.jpg)

Adaptive triggers, haptics and lightbar for **GTA: Vice City – The Definitive
Edition** on PC, through [DSX](https://store.steampowered.com/app/1812620/DSX/).

This is the first build (`0.1.0`) and a port of the San Andreas mod. The state
comes from CLEO Redux native commands, not from hardcoded memory addresses, so
the mod works across supported game versions. The defaults were checked in
game; tune thresholds in `config.json` if the feel needs adjustment.

## What it does

| Input | Effect |
|---|---|
| L2 on foot, firing | firm wall (DSX mode 21, feedback) |
| L2 on foot, not firing | light wall so the trigger does not jump back to the DSX profile |
| R2 on foot, pistol / python | soft weapon click (mode 22, weapon) |
| R2 on foot, shotgun / stubby / spas12 | firmer weapon click |
| R2 on foot, rocket launcher / flamethrower / m60 / minigun | heavy weapon click |
| R2 on foot, tec9 / uzi / silenced ingram / mp5 | weapon click when not firing; buzz (mode 23, vibration) while firing |
| R2 on foot, m4 / ruger | weapon click when not firing; faster buzz while firing |
| R2 on foot, sniper / laser scope | firm weapon click |
| R2 on foot, melee / thrown / special | light wall |
| L2 in a car | brake: resistance grows with deceleration, light wall when stopped |
| R2 in a car | throttle: resistance grows with acceleration |
| Lightbar | blue idle, red firing, orange in a car, bars for health, red/blue strobe at wanted level 1+ |
| Haptics | shot, weapon switch, car enter/exit, damage |

The effects stop and the controller goes back to your DSX profile when the game
window is not focused, in the pause menu, on loading screens and after the
player dies or is busted.

Vice City DE has no generic "targeting anything" script command. In this mod
the L2 aim wall is active while firing; pressing L2 without firing gives the
light idle wall. The lightbar aiming colour is kept in the config but firing
(red) wins over aiming.

> **Store support:** this mod is only implemented for the **Rockstar Games
> Launcher** version of the game. The **Steam** version is not supported yet;
> see [#1](https://github.com/Haddy18/gta-vc-dsx-mod/issues/1).

## Requirements

- GTA: Vice City – The Definitive Edition on PC (**Rockstar Games Launcher**)
  with a version supported by CLEO Redux 1.6 or newer (for example `1.0.17.37725`,
  `1.0.17.39540`, `1.0.112.6680`, `1.0.113.21181`).
- [CLEO Redux](https://re.cleo.li/) 1.6 or newer installed in the game folder
  (`...\Gameface\Binaries\Win64\`), with Ultimate ASI Loader (`dinput8.dll` or
  `version.dll`) and the **Dylib** plugin (`cleo\cleo_plugins\Dylib64.cleo`). The
  CLEO installer includes Dylib by default. A portable CLEO archive may not: if
  `cleo_redux.log` says the bridge could not be loaded, copy `Dylib64.cleo` from
  the CLEO Redux release into `cleo\cleo_plugins\`.
- DSX 3.2 or newer, running.
- In DSX: **Settings → Networking → Mod system**, with the switches for
  adaptive triggers, lights, haptics/rumble on. The named pipe
  (`\\.\pipe\DSX.Mod.v1`) is preferred; UDP is used as a fallback when the pipe
  is not available, with the port from `DSX_UDP_PortNumber.txt`.
- A DualSense for haptics. A DualShock 4 has no haptics; the mod sends rumble
  (DSX type 9) instead when the status reply reports `IsSupportHaptics: false`.
- Optional: a controller profile in DSX for the game. The mod only sends effects
  to DSX; it does not change how the game reads the controller.

## Install

1. Download `gta-vc-dsx-0.1.0.zip` from the releases page.
2. Go to the game folder:
   `...\Grand Theft Auto Vice City - The Definitive Edition\Gameface\Binaries\Win64\`
   (the folder with `ViceCity.exe` and `cleo\`).
3. Copy the `cleo` folder from the zip into that folder, merging with the
   existing `cleo` folder. The result must be:
   ```
   ...\Gameface\Binaries\Win64\cleo\gta-vc-dsx-mod\mod.json
   ...\Gameface\Binaries\Win64\cleo\gta-vc-dsx-mod\index.js
   ...\Gameface\Binaries\Win64\cleo\gta-vc-dsx-mod\effects.mjs
   ...\Gameface\Binaries\Win64\cleo\gta-vc-dsx-mod\state.mjs
   ...\Gameface\Binaries\Win64\cleo\gta-vc-dsx-mod\config.json
   ...\Gameface\Binaries\Win64\cleo\gta-vc-dsx-mod\gta_dsx_bridge.dll
   ...\Gameface\Binaries\Win64\cleo\gta-vc-dsx-mod\gta-vc-dsxhelper.exe
   ```
4. Start the game. There is no key to press and no menu to open.

To remove the mod, delete the `cleo\gta-vc-dsx-mod` folder. Keep CLEO Redux
and the ASI loader.

## Verify

- `cleo_redux.log` (next to `ViceCity.exe`)
  has `[gta-vc-dsx] bridge init: ok` and `[gta-vc-dsx] loaded; ...`.
- `%LOCALAPPDATA%\gta-vc-dsx-bridge.log` says the helper path and that the
  helper started.
- `%LOCALAPPDATA%\gta-vc-dsxhelper.log` says the game pid, whether the game is
  focused, which transport is used (pipe or UDP), and any DSX diagnostics.
- DSX **Settings → Networking** live feed shows packets from `gtavc-dsx`.
- Turn on `"log_state": true` in `config.json` to log the state once a second to
  `cleo_redux.log` (on foot, in car, speed, health, armour, wanted, weapon,
  shooting, in water).

If the mod does nothing: check that CLEO Redux loads scripts (other `.js` scripts
work), that `cleo\cleo_plugins\Dylib64.cleo` exists, that DSX is running and the
Mod System switches are on, and that the log has no `native commands
unavailable` lines for commands the mod needs.

## Settings

`config.json` is inside `cleo\gta-vc-dsx-mod\`. It is read when the game starts:
close the game, edit the file, start again. Delete a key to use the built-in
default in `effects.mjs`. Change one value at a time.

| Section | Key | Meaning |
|---|---|---|
| `general` | `enabled` | `true` turns the mod on; `false` sends a reset only |
| `general` | `resend_ms` | how often the same effect is sent again while the game is focused (default 250) |
| `general` | `pause_detect_ms` | if the game timer does not change for this long, treat it as paused (default 600) |
| `general` | `log_state` | log the game state once a second |
| `on_foot` | `left_idle_enabled` / `left_idle_start` / `left_idle_strength` | light L2 wall when not firing |
| `on_foot` | `aim_start` / `aim_strength` | L2 wall while firing |
| `on_foot` | `pistol`, `shotgun`, `rifle`, `heavy`, `smg_pull`, `smg_fire`, `auto_pull`, `auto_fire`, `melee`, `thrown`, `special`, `right_idle` | effect per weapon category: `mode` `21` feedback (`start`, `strength`), `22` weapon (`start`, `end`, `strength`), `23` vibration (`start`, `strength`, `hz`), `20` off |
| `in_car` | `moving_speed` | speed above which the brake wall is active (default 0.5, roughly m/s) |
| `in_car` | `brake_*` | brake wall: `start` position, min/max strength, deceleration range in game units/s² |
| `in_car` | `throttle_*` | throttle wall: `start` position, min/max strength, acceleration range in game units/s² |
| `lightbar` | `enabled`, `brightness` | lightbar on/off and brightness 0-255 |
| `lightbar` | `idle_color`, `aiming_color`, `firing_color`, `car_color` | `[R,G,B]` colours |
| `lightbar` | `health_good_color`, `health_warn_color`, `health_low_color` | health bars; thresholds `good_health_threshold` 70, `warn_health_threshold` 35, `low_health_threshold` 15 |
| `lightbar` | `police_a`, `police_b`, `police_blink_hz` | wanted-level strobe colours and speed |
| `lightbar` | `low_health_pulse_hz`, `pulse_dim` | low-health pulse speed and dim factor |
| `haptics` | `enabled` | master switch for haptics/rumble |
| `haptics` | `shot`, `aim_in`, `aim_out`, `weapon_switch`, `car_on`, `car_off`, `damage` | each has `waveform` (0 sine, 1 square, 2 triangle, 3 sawtooth, 4 white noise, 5 pink noise), `frequency` 20-500 Hz, `intensity` 0-255, `duration` ms |

Weapon categories use Vice City weapon ids: melee `0-11`, thrown `12-16`,
pistol `17-18`, shotgun `19-21`, smg `22-25`, auto `26-27`, rifle `28-29`,
heavy `30-33`, special `34-36`.

DSX trigger modes used: `21` FEEDBACK (`start` 0-9, `strength` 0-8), `22` WEAPON
(`start` 2-7, `end` 2-8, `strength` 0-8), `23` VIBRATION (`start` 0-9,
`strength` 0-8, `Hz` 1-40), `20` OFF. Values outside these ranges are clamped
before sending.

## How it works

- The CLEO Redux JavaScript script (`index.js`, `effects.mjs`, `state.mjs`)
  reads the game state with native GTA script commands (`GET_PLAYER_CHAR`,
  `IS_CHAR_IN_ANY_CAR`, `STORE_CAR_CHAR_IS_IN`, `GET_CAR_SPEED`,
  `GET_CAR_HEALTH`, `GET_CHAR_HEALTH`, `GET_CHAR_ARMOUR`, `IS_CHAR_SHOOTING`,
  `GET_CURRENT_CHAR_WEAPON`, `STORE_WANTED_LEVEL`, `IS_PLAYER_PLAYING`,
  `IS_CHAR_IN_WATER`, `IS_PLAYER_IN_FLYING_VEHICLE`, `IS_CHAR_ON_FOOT`, ...).
  CLEO Redux maps these commands for each supported game executable, so the mod
  contains no memory offsets and works across supported DE versions.
  `STORE_CAR_CHAR_IS_IN` returns `-1` while entering or leaving a vehicle, so
  only positive handles reach the car commands (`GET_CAR_SPEED(-1)` hangs
  until CLEO's 2 s script timeout kills the script).
- `gta_dsx_bridge.dll` is loaded by CLEO Redux through the Dylib plugin. The JS
  script calls its exports with `Memory.Fn.X64`; the bridge writes DSX JSON
  packets into shared memory (`Local\GtaVcDsxQueue`) and starts
  `gta-vc-dsxhelper.exe`.
- The helper process sends the packets to DSX through the official pipe
  (`\\.\pipe\DSX.Mod.v1`) or UDP as fallback. A separate process is needed
  because DSX ignores effect packets sent from inside the game process. The
  helper also checks which window has focus, and resets the controller to the
  DSX profile when focus is lost, when the script stops sending (pause menu,
  loading screen, death) for more than 1.2 seconds, and when the game closes.
- Pause/menu detection has two layers: the JS script watches `GET_GAME_TIMER`
  (it stops advancing in pause/loading) and sends a reset; the helper resets on
  the stale heartbeat as well.

## Known limits / first-run notes

- Tested in game with CLEO Redux 1.6.0 and Ultimate ASI Loader: the script
  loads, the bridge and helper start, DSX receives packets and the state log
  shows sane on-foot, weapon, health and wanted values while playing.
- The script ignores car handles `<= 0` from `STORE_CAR_CHAR_IS_IN`, so
  entering or leaving a car never triggers the 2 s timeout hang described above.
- `IS_CHAR_IN_FLYING_VEHICLE` is listed without arguments in CLEO's Vice City
  metadata and throws when called. Flying vehicles are read with
  `IS_PLAYER_IN_FLYING_VEHICLE` for the player instead; Vice City DE has no
  `IS_CHAR_SWIMMING` command, so water is read with `IS_CHAR_IN_WATER`.
- Vice City DE does not expose a "targeting anything" command. Aiming for the
  triggers and the lightbar is inferred from `IS_CHAR_SHOOTING`; free-aim or
  holding L2 without firing does not trigger the aim state. If that feels wrong,
  tune `aim_*` or check the state with `"log_state": true`.
- `GET_CAR_SPEED` is in game units (roughly m/s). If throttle/brake strengths
  feel too weak or too strong, change `throttle_full_accel`, `brake_full_decel`
  or the strength ranges in `config.json`.
- CLEO Redux must support the exact game executable version. If Rockstar
  updates the game before CLEO Redux does, update CLEO Redux first.
- The mod uses controller index `0` in DSX packets (the same convention as the
  other DSX mods in this account). If your DualSense is not the first device
  DSX reports, select it in DSX or change the index in `effects`/bridge later.

## Build

```bash
./build.sh              # -> cleo/gta-vc-dsx-mod/gta_dsx_bridge.dll and gta-vc-dsxhelper.exe
node --test tests/effects.test.mjs   # effect logic and state mapping tests
./package.sh 0.1.0      # -> dist/gta-vc-dsx-0.1.0.zip and -source.zip
```

Needs MinGW-w64 (`x86_64-w64-mingw32-gcc`), for example:
`winget install BrechtSanders.WinLibs.POSIX.UCRT`. The tests need Node 18 or
newer.

## Contributing

Bug reports, fixes, new weapon or car effects and support for more game builds
are welcome. Open an issue before a larger change, so the approach stays in one
line.

### Report a bug or a mod that does not work

Open an issue with the **Bug report** template. Send logs as text or files, not
screenshots, and send all three from the **same game session**:

- `cleo_redux.log` next to ``ViceCity.exe``
- `%LOCALAPPDATA%\gta-vc-dsx-bridge.log`
- `%LOCALAPPDATA%\gta-vc-dsxhelper.log`

Before you start:

1. In `cleo\gta-vc-dsx-mod\config.json` set `"log_state": true`.
2. Close the game and delete `cleo_redux.log` and both `%LOCALAPPDATA%` logs.
3. Start DSX (**Settings → Networking → Mod system** on, adaptive triggers,
   lights and haptics switches on), then the game.
4. Play 2-3 minutes on foot (shoot with different weapons) and in a car.
5. Close the game and send the three logs with the issue. Say the game version
   and store, CLEO Redux version, mod version, DSX version, controller model
   and what you already tried.

The [Verify](#verify) section lists the lines a healthy session shows. If the
mod does nothing, check first that CLEO Redux loads other scripts, that
`cleo\cleo_plugins\Dylib64.cleo` exists and that DSX is running.

### Build and test

```bash
./build.sh                           # bridge DLL and helper (MinGW-w64)
node --test tests/effects.test.mjs   # effect logic and state mapping (Node 18+)
./package.sh 0.1.0                   # release and source zip in dist/
```

### Pull requests

- One change per pull request. Say what it changes and why.
- Game state comes from CLEO Redux native commands in `gta-vc-dsx-mod/state.mjs`;
  effects and trigger parameters are in `gta-vc-dsx-mod/effects.mjs`; the bridge and
  the helper are C in `bridge/`.
- When you change effect logic or the state mapping, add or adjust a test in
  `tests/effects.test.mjs` and run the tests before you push.
- Play the change in game with DSX and send the logs from that session.
- New tunables go in `config.json` defaults and in the Settings table of this
  README.
- Keep the code, comments and docs in English.
- Contributions are MIT-licensed, like this project.

## Credits

- DSX Mod System protocol: [Paliverse/DSX](https://github.com/Paliverse/DSX).
- CLEO Redux: [cleolibrary/CLEO-Redux](https://github.com/cleolibrary/CLEO-Redux).
- Effect inspiration and the classic GTA reference: GTASense by theGENreel.
- Shared-memory + helper transport pattern: the other DSX mods in this account
  (San Andreas, Watch Dogs, NFS 2015).
