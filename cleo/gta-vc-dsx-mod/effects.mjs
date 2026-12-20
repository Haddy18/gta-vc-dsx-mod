// Pure effect logic for GTA Vice City DSX Mod. No CLEO or DSX calls happen here, so
// this file can be tested with Node.

export const TRIGGER_OFF = 20;
export const TRIGGER_FEEDBACK = 21;
export const TRIGGER_WEAPON = 22;
export const TRIGGER_VIBRATION = 23;

export const DEFAULT_CONFIG = {
  general: {
    enabled: true,
    resend_ms: 250,
    pause_detect_ms: 600,
    log_state: false
  },
  on_foot: {
    left_idle_enabled: true,
    left_idle_start: 0,
    left_idle_strength: 2,
    aim_start: 0,
    aim_strength: 6,
    right_idle: { mode: TRIGGER_WEAPON, start: 2, end: 6, strength: 6 },
    pistol: { mode: TRIGGER_WEAPON, start: 2, end: 6, strength: 6 },
    shotgun: { mode: TRIGGER_WEAPON, start: 3, end: 8, strength: 8 },
    rifle: { mode: TRIGGER_WEAPON, start: 3, end: 8, strength: 8 },
    heavy: { mode: TRIGGER_WEAPON, start: 4, end: 8, strength: 8 },
    smg_pull: { mode: TRIGGER_WEAPON, start: 2, end: 5, strength: 6 },
    smg_fire: { mode: TRIGGER_VIBRATION, start: 1, strength: 6, hz: 10 },
    auto_pull: { mode: TRIGGER_WEAPON, start: 2, end: 6, strength: 7 },
    auto_fire: { mode: TRIGGER_VIBRATION, start: 1, strength: 7, hz: 15 },
    melee: { mode: TRIGGER_FEEDBACK, start: 0, strength: 2 },
    thrown: { mode: TRIGGER_FEEDBACK, start: 0, strength: 2 },
    special: { mode: TRIGGER_FEEDBACK, start: 0, strength: 2 }
  },
  in_car: {
    moving_speed: 0.5,
    brake_start: 3,
    brake_min_strength: 3,
    brake_max_strength: 8,
    brake_min_decel: 0.5,
    brake_full_decel: 12,
    brake_idle_start: 0,
    brake_idle_strength: 2,
    throttle_start: 2,
    throttle_idle_strength: 1,
    throttle_min_strength: 1,
    throttle_max_strength: 5,
    throttle_full_accel: 6
  },
  lightbar: {
    enabled: true,
    brightness: 160,
    idle_color: [0, 70, 200],
    aiming_color: [255, 255, 255],
    firing_color: [255, 0, 0],
    car_color: [255, 130, 0],
    health_good_color: [30, 220, 40],
    health_warn_color: [255, 180, 0],
    health_low_color: [255, 0, 0],
    low_health_threshold: 15,
    warn_health_threshold: 35,
    good_health_threshold: 70,
    low_health_pulse_hz: 2,
    pulse_dim: 0.25,
    police_a: [255, 0, 0],
    police_b: [0, 0, 255],
    police_blink_hz: 4
  },
  haptics: {
    enabled: true,
    shot: { waveform: 4, frequency: 120, intensity: 120, duration: 60 },
    aim_in: { waveform: 0, frequency: 220, intensity: 30, duration: 25 },
    aim_out: { waveform: 0, frequency: 140, intensity: 18, duration: 20 },
    weapon_switch: { waveform: 0, frequency: 180, intensity: 45, duration: 30 },
    car_on: { waveform: 0, frequency: 90, intensity: 60, duration: 120 },
    car_off: { waveform: 0, frequency: 60, intensity: 40, duration: 100 },
    damage: { waveform: 4, frequency: 90, intensity: 180, duration: 120 }
  }
};

export const WEAPON_CATEGORIES = {
  melee: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  thrown: [12, 13, 14, 15, 16],
  pistol: [17, 18],
  shotgun: [19, 20, 21],
  smg: [22, 23, 24, 25],
  auto: [26, 27],
  rifle: [28, 29],
  heavy: [30, 31, 32, 33],
  special: [34, 35, 36]
};

const WEAPON_NAMES = {
  UNARMED: 'melee', BRASSKNUCKLES: 'melee', SCREWDRIVER: 'melee', GOLFCLUB: 'melee',
  NIGHTSTICK: 'melee', KNIFE: 'melee', BASEBALLBAT: 'melee', HAMMER: 'melee',
  CLEAVER: 'melee', MACHETE: 'melee', KATANA: 'melee', CHAINSAW: 'melee',
  GRENADE: 'thrown', DETONATORGRENADE: 'thrown', TEARGAS: 'thrown', MOLOTOV: 'thrown',
  ROCKET: 'thrown',
  PISTOL: 'pistol', PYTHON: 'pistol',
  SHOTGUN: 'shotgun', SPAS12: 'shotgun', STUBBY: 'shotgun',
  TEC9: 'smg', UZI: 'smg', SILENCEDINGRAM: 'smg', MP5: 'smg',
  M4: 'auto', RUGER: 'auto',
  SNIPER: 'rifle', LASERSCOPE: 'rifle',
  ROCKETLAUNCHER: 'heavy', FLAMETHROWER: 'heavy', M60: 'heavy', MINIGUN: 'heavy',
  DETONATOR: 'special', HELICANNON: 'special', CAMERA: 'special'
};

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function deepMerge(base, extra) {
  if (!isObject(base)) return extra !== undefined ? extra : base;
  const out = Array.isArray(base) ? base.slice() : { ...base };
  if (!isObject(extra)) return out;
  for (const key of Object.keys(extra)) {
    const value = extra[key];
    if (isObject(value) && isObject(out[key])) out[key] = deepMerge(out[key], value);
    else if (value !== undefined) out[key] = value;
  }
  return out;
}

export function resolveConfig(userConfig) {
  return deepMerge(DEFAULT_CONFIG, userConfig || {});
}

export function clamp(value, lo, hi) {
  const n = Number(value);
  if (!Number.isFinite(n)) return lo;
  return n < lo ? lo : n > hi ? hi : n;
}

export function mapRange(value, inMin, inMax, outMin, outMax) {
  if (inMax === inMin) return outMax;
  const t = clamp((value - inMin) / (inMax - inMin), 0, 1);
  return outMin + (outMax - outMin) * t;
}

export function normalizeWeaponId(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.trunc(raw);
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed !== '' && Number.isFinite(Number(trimmed))) return Math.trunc(Number(trimmed));
    const key = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const withoutPrefix = key.startsWith('WEAPON') ? key.slice(6) : key;
    const category = WEAPON_NAMES[withoutPrefix] || WEAPON_NAMES[key];
    if (category) {
      const ids = WEAPON_CATEGORIES[category];
      if (ids && ids.length) return ids[0];
    }
    return 0;
  }
  return 0;
}

export function weaponCategory(raw) {
  const id = normalizeWeaponId(raw);
  for (const [category, ids] of Object.entries(WEAPON_CATEGORIES)) {
    if (ids.includes(id)) return category;
  }
  return 'melee';
}

function buildEffect(spec) {
  if (!spec) return null;
  const mode = Number(spec.mode) || TRIGGER_OFF;
  if (mode === TRIGGER_OFF || mode === 0) return null;
  if (mode === TRIGGER_FEEDBACK) {
    return {
      mode,
      values: [clamp(spec.start, 0, 9), clamp(spec.strength, 0, 8)]
    };
  }
  if (mode === TRIGGER_WEAPON) {
    const start = clamp(spec.start, 2, 7);
    const end = clamp(spec.end, Math.max(2, start), 8);
    return { mode, values: [start, end, clamp(spec.strength, 0, 8)] };
  }
  if (mode === TRIGGER_VIBRATION) {
    return {
      mode,
      values: [clamp(spec.start, 0, 9), clamp(spec.strength, 0, 8), clamp(spec.hz, 1, 40)]
    };
  }
  // Any other DSX mode: pass start/strength as the first two values.
  return { mode, values: [clamp(spec.start, 0, 255), clamp(spec.strength, 0, 255)] };
}

function feedback(start, strength) {
  return buildEffect({ mode: TRIGGER_FEEDBACK, start, strength });
}

function scaleColor(color, factor) {
  return color.map((c) => Math.round(clamp(Number(c) || 0, 0, 255) * factor));
}

function normalizeColor(color, fallback) {
  if (!Array.isArray(color) || color.length < 3) return fallback;
  return [clamp(color[0], 0, 255), clamp(color[1], 0, 255), clamp(color[2], 0, 255)];
}

function hapticSpec(cfg, name) {
  const h = cfg.haptics && cfg.haptics[name];
  if (!h) return null;
  return {
    waveform: clamp(h.waveform, 0, 5),
    frequency: clamp(h.frequency, 20, 500),
    intensity: clamp(h.intensity, 0, 255),
    duration: clamp(h.duration, 1, 5000)
  };
}

function wasActive(state, cfg) {
  return !!(cfg.general.enabled && state.valid && state.playing && !state.dead && !state.paused);
}

function addHaptic(haptics, cfg, name) {
  if (!cfg.haptics.enabled) return;
  const spec = hapticSpec(cfg, name);
  if (spec) haptics.push(spec);
}

function weaponHapticCategory(category) {
  return category === 'pistol' || category === 'shotgun' || category === 'smg' ||
    category === 'auto' || category === 'rifle' || category === 'heavy';
}

function footRightEffect(state, cfg, category) {
  const foot = cfg.on_foot;
  if (category === 'smg' || category === 'auto') {
    const firing = state.shooting;
    const spec = firing ? foot[category === 'smg' ? 'smg_fire' : 'auto_fire']
      : foot[category === 'smg' ? 'smg_pull' : 'auto_pull'];
    return buildEffect(spec);
  }
  const spec = foot[category] || foot.right_idle;
  return buildEffect(spec);
}

export function evaluateFrame(state, cfg, prev, nowMs) {
  const result = { active: false, left: null, right: null, light: null, haptics: [] };
  if (!wasActive(state, cfg)) return result;
  result.active = true;

  const onFoot = !!state.onFoot && !state.inCar;
  const category = state.category || weaponCategory(state.weapon);
  const aiming = onFoot && (!!state.targeting || !!state.shooting);
  const inCar = !!state.inCar && !state.carDead;

  // --- triggers ---
  if (inCar) {
    const car = cfg.in_car;
    const speed = Math.abs(Number(state.speed) || 0);
    const accel = Number(state.accel) || 0;
    const decel = -accel;
    const moving = speed > car.moving_speed || decel > car.brake_min_decel;

    if (moving) {
      const strength = decel > car.brake_min_decel
        ? mapRange(decel, car.brake_min_decel, car.brake_full_decel,
          car.brake_min_strength, car.brake_max_strength)
        : car.brake_min_strength;
      result.left = feedback(car.brake_start, strength);
    } else {
      result.left = feedback(car.brake_idle_start, car.brake_idle_strength);
    }

    const throttleStrength = accel > 0
      ? mapRange(accel, 0, car.throttle_full_accel,
        car.throttle_min_strength, car.throttle_max_strength)
      : car.throttle_idle_strength;
    result.right = feedback(car.throttle_start,
      clamp(throttleStrength, car.throttle_min_strength, car.throttle_max_strength));
  } else if (state.inWater) {
    result.left = null;
    result.right = null;
  } else {
    const foot = cfg.on_foot;
    if (aiming) {
      result.left = feedback(foot.aim_start, foot.aim_strength);
    } else if (foot.left_idle_enabled) {
      result.left = feedback(foot.left_idle_start, foot.left_idle_strength);
    } else {
      result.left = null;
    }
    result.right = footRightEffect(state, cfg, category);
  }

  // --- lightbar ---
  if (cfg.lightbar.enabled) {
    const lb = cfg.lightbar;
    const brightness = clamp(lb.brightness, 0, 255);
    let color = normalizeColor(lb.idle_color, [0, 70, 200]);
    const wanted = Number(state.wanted) || 0;
    const health = Number(state.health);
    if (wanted > 0) {
      const phase = Math.floor((nowMs * Math.max(0.1, lb.police_blink_hz)) / 1000) % 2;
      color = normalizeColor(phase === 0 ? lb.police_a : lb.police_b, color);
    } else if (Number.isFinite(health) && health <= lb.warn_health_threshold) {
      if (health <= lb.low_health_threshold) {
        const phase = Math.floor((nowMs * Math.max(0.1, lb.low_health_pulse_hz)) / 1000) % 2;
        const base = normalizeColor(lb.health_low_color, [255, 0, 0]);
        color = phase === 0 ? base : scaleColor(base, clamp(lb.pulse_dim, 0, 1));
      } else {
        color = normalizeColor(lb.health_warn_color, [255, 180, 0]);
      }
    } else if (state.shooting) {
      color = normalizeColor(lb.firing_color, [255, 0, 0]);
    } else if (aiming) {
      color = normalizeColor(lb.aiming_color, [255, 255, 255]);
    } else if (inCar) {
      color = normalizeColor(lb.car_color, [255, 130, 0]);
    }
    result.light = { r: color[0], g: color[1], b: color[2], brightness };
  }

  // --- haptic events (only on transitions between two active frames) ---
  if (prev && wasActive(prev, cfg)) {
    const prevFoot = !!prev.onFoot && !prev.inCar;
    if (onFoot && state.shooting && !prev.shooting && weaponHapticCategory(category)) {
      addHaptic(result.haptics, cfg, 'shot');
    }
    if (onFoot && prevFoot && !state.shooting && !prev.shooting &&
        normalizeWeaponId(state.weapon) !== normalizeWeaponId(prev.weapon)) {
      addHaptic(result.haptics, cfg, 'weapon_switch');
    }
    if (onFoot && prevFoot && !!state.targeting !== !!prev.targeting) {
      addHaptic(result.haptics, cfg, state.targeting ? 'aim_in' : 'aim_out');
    }
    if (!!state.inCar !== !!prev.inCar) {
      addHaptic(result.haptics, cfg, state.inCar ? 'car_on' : 'car_off');
    }
    if (!state.inCar && !prev.inCar && Number(state.health) < Number(prev.health) - 5 &&
        Number(state.health) > 0) {
      addHaptic(result.haptics, cfg, 'damage');
    }
  }

  return result;
}
