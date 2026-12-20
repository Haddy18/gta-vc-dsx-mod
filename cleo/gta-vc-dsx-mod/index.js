import configSource from "./config.json";
import { resolveConfig, evaluateFrame } from "./effects.mjs";
import { readState } from "./state.mjs";

const cfg = resolveConfig(configSource);
const TAG = "[gta-vc-dsx]";
const TRIGGER_OFF = 20;

function logLine(...args) {
  try {
    log(TAG, ...args);
  } catch (e) {
    // log() is provided by CLEO Redux.
  }
}

function safeNative(name, ...args) {
  try {
    return native(name, ...args);
  } catch (e) {
    return undefined;
  }
}

function loadBridge() {
  let lib;
  try {
    lib = native("LOAD_DYNAMIC_LIBRARY", __dirname + "\\gta_dsx_bridge.dll");
  } catch (e) {
    logLine("could not load gta_dsx_bridge.dll:", e);
  }
  if (!lib) {
    logLine("bridge not loaded. Is the Dylib plugin enabled (cleo/cleo_plugins/Dylib.cleo)?");
    return null;
  }
  const bind = (name) => {
    const address = native("GET_DYNAMIC_LIBRARY_PROCEDURE", name, lib);
    if (!address) {
      logLine("missing export", name);
      return null;
    }
    return Memory.Fn.X64(address, false);
  };
  const bridge = {
    init: bind("gta_dsx_init"),
    trigger: bind("gta_dsx_trigger"),
    light: bind("gta_dsx_light"),
    haptic: bind("gta_dsx_haptic"),
    reset: bind("gta_dsx_reset")
  };
  if (!bridge.init || !bridge.trigger || !bridge.light || !bridge.haptic || !bridge.reset) {
    return null;
  }
  return bridge;
}

const bridge = loadBridge();
if (!bridge) {
  logLine("mod disabled");
  exit("gta-vc-dsx: bridge unavailable");
}

const ready = bridge.init();
logLine("bridge init:", ready ? "ok" : "failed");
if (!ready) {
  logLine("helper/queue unavailable; mod disabled");
  exit("gta-vc-dsx: bridge init failed");
}
logLine("loaded; config: enabled=" + cfg.general.enabled +
  " resend_ms=" + cfg.general.resend_ms + " lightbar=" + cfg.lightbar.enabled +
  " haptics=" + cfg.haptics.enabled);

function sendTrigger(side, effect) {
  if (!effect) {
    bridge.trigger(side, TRIGGER_OFF, 0, 0, 0, 0);
    return;
  }
  const v = effect.values || [];
  bridge.trigger(side, effect.mode || TRIGGER_OFF,
    Math.trunc(v[0] || 0), Math.trunc(v[1] || 0),
    Math.trunc(v[2] || 0), Math.trunc(v[3] || 0));
}

function sendLight(light) {
  if (!light) return;
  bridge.light(Math.trunc(light.r), Math.trunc(light.g), Math.trunc(light.b),
    Math.trunc(light.brightness));
}

function sendHaptics(list) {
  for (const h of list) {
    bridge.haptic(Math.trunc(h.waveform), Math.trunc(h.frequency),
      Math.trunc(h.intensity), Math.trunc(h.duration));
  }
}

const resendMs = Math.max(50, Number(cfg.general.resend_ms) || 250);
const pauseDetectMs = Math.max(100, Number(cfg.general.pause_detect_ms) || 600);
let prev = null;
let lastSignature = "";
let lastSendMs = 0;
let lastLogMs = 0;
let resetDone = false;
let lastTimer = null;
let lastTimerChangeMs = Date.now();
let loggedErrors = "";

while (true) {
  wait(0);
  const now = Date.now();
  const state = readState({ native });
  const timerValue = Number(safeNative("GET_GAME_TIMER")) || 0;
  if (lastTimer === null) {
    lastTimer = timerValue;
    lastTimerChangeMs = now;
  } else if (timerValue !== lastTimer) {
    lastTimer = timerValue;
    lastTimerChangeMs = now;
  }
  state.paused = now - lastTimerChangeMs > pauseDetectMs;
  state.timeMs = now;

  if (state.valid && state.inCar && prev && prev.valid && prev.inCar && prev.timeMs) {
    const dtSeconds = Math.max(1, now - prev.timeMs) / 1000;
    state.accel = (state.speed - prev.speed) / dtSeconds;
  } else {
    state.accel = 0;
  }

  if (state.errors && state.errors.length) {
    const key = state.errors.join(",");
    if (key !== loggedErrors) {
      loggedErrors = key;
      logLine("native commands unavailable:", key);
    }
  }

  const frame = evaluateFrame(state, cfg, prev, now);
  if (frame.active) {
    resetDone = false;
    const lightActive = cfg.lightbar.enabled ? frame.light : null;
    const signature = JSON.stringify({
      left: frame.left,
      right: frame.right,
      light: lightActive
    });
    if (signature !== lastSignature || now - lastSendMs >= resendMs) {
      sendTrigger(1, frame.left);
      sendTrigger(2, frame.right);
      if (lightActive) sendLight(lightActive);
      lastSignature = signature;
      lastSendMs = now;
    }
    if (cfg.haptics.enabled && frame.haptics.length) sendHaptics(frame.haptics);
    if (cfg.general.log_state && now - lastLogMs >= 1000) {
      lastLogMs = now;
      logLine("state", JSON.stringify({
        onFoot: state.onFoot, inCar: state.inCar, speed: Math.round(state.speed * 100) / 100,
        accel: Math.round(state.accel * 100) / 100, health: state.health,
        wanted: state.wanted, weapon: state.weapon, category: state.category,
        shooting: state.shooting, targeting: state.targeting, inWater: state.inWater
      }));
    }
  } else if (!resetDone) {
    bridge.reset();
    resetDone = true;
    lastSignature = "";
    lastSendMs = 0;
  }
  prev = state;
}
