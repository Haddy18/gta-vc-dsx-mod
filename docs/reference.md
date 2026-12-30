# GTA VC DSX Mod — reference

Settings, how it works, limits, build and contributing. For install and
troubleshooting see the [README](../README.md).

## Settings

`config.json` is inside `cleo\gta-vc-dsx-mod\`. It is read when the game
starts: close the game, edit the file, start again. Delete a key to use the
built-in default in `effects.mjs`. Change one value at a time.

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

## Known limits

- Tested in game with CLEO Redux 1.6.0 and Ultimate ASI Loader: the script
  loads, the bridge and helper start, DSX receives packets and the state log
  shows sane on-foot, weapon, health and wanted values while playing.
- The script ignores car handles `<= 0` from `STORE_CAR_CHAR_IS_IN`, so
  entering or leaving a car never triggers the 2 s timeout hang.
- `IS_CHAR_IN_FLYING_VEHICLE` is listed without arguments in CLEO's Vice City
  metadata and throws when called. Flying vehicles are read with
  `IS_PLAYER_IN_FLYING_VEHICLE` for the player instead; Vice City DE has no
  `IS_CHAR_SWIMMING` command, so water is read with `IS_CHAR_IN_WATER`.
- Vice City DE does not expose a "targeting anything" command. Aiming for the
  triggers and the lightbar is inferred from `IS_CHAR_SHOOTING`; free-aim or
  holding L2 without firing does not trigger the aim state. Tune `aim_*` or
  check the state with `"log_state": true`.
- `GET_CAR_SPEED` is in game units (roughly m/s). If throttle/brake strengths
  feel too weak or too strong, change `throttle_full_accel`, `brake_full_decel`
  or the strength ranges in `config.json`.
- CLEO Redux must support the exact game executable version. If Rockstar
  updates the game before CLEO Redux does, update CLEO Redux first.
- The mod uses controller index `0` in DSX packets (the same convention as the
  other DSX mods in this account). If your DualSense is not the first device
  DSX reports, select it in DSX or change the index later.

## Verify lines

- `cleo_redux.log` (next to `ViceCity.exe`) has `[gta-vc-dsx] bridge init: ok`
  and `[gta-vc-dsx] loaded; ...`.
- `%LOCALAPPDATA%\gta-vc-dsx-bridge.log` says the helper path and that the
  helper started.
- `%LOCALAPPDATA%\gta-vc-dsxhelper.log` says the game pid, whether the game is
  focused, which transport is used (pipe or UDP), and any DSX diagnostics.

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

- `cleo_redux.log` next to `ViceCity.exe`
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

### Pull requests

- One change per pull request. Say what it changes and why.
- Game state comes from CLEO Redux native commands in `gta-vc-dsx-mod/state.mjs`;
  effects and trigger parameters are in `gta-vc-dsx-mod/effects.mjs`; the bridge
  and the helper are C in `bridge/`.
- When you change effect logic or the state mapping, add or adjust a test in
  `tests/effects.test.mjs` and run the tests before you push.
- Play the change in game with DSX and send the logs from that session.
- New tunables go in `config.json` defaults and in the Settings table above.
- Keep the code, comments and docs in English.
- Contributions are MIT-licensed, like this project.
