import { normalizeWeaponId, weaponCategory } from './effects.mjs';

function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

// Reads the player state using GTA Vice City:DE native script commands. Every
// call is wrapped so a missing or unsupported command leaves a neutral value
// and is reported in `errors` instead of stopping the script.
export function readState(api) {
  const native = api.native;
  const errors = [];
  const call = (name, ...args) => {
    try {
      return native(name, ...args);
    } catch (e) {
      errors.push(name);
      return undefined;
    }
  };
  const empty = (extra) => ({
    valid: false,
    playing: false,
    dead: false,
    onFoot: false,
    inCar: false,
    carDead: false,
    speed: 0,
    health: 0,
    armour: 0,
    wanted: 0,
    weapon: 0,
    category: 'melee',
    shooting: false,
    targeting: false,
    inWater: false,
    flying: false,
    errors,
    ...extra
  });

  const playing = !!call('IS_PLAYER_PLAYING', 0);
  const playerDead = !!call('IS_PLAYER_DEAD', 0);
  const char = toNumber(call('GET_PLAYER_CHAR', 0));
  if (!char) return empty({ playing, dead: playerDead });

  const dead = playerDead || !!call('IS_CHAR_DEAD', char);
  const rawInCar = !!call('IS_CHAR_IN_ANY_CAR', char);
  let car = 0;
  let carDead = false;
  let speed = 0;
  if (rawInCar) {
    const candidate = toNumber(call('STORE_CAR_CHAR_IS_IN', char));
    // CLEO returns -1 while entering or leaving a vehicle. Only a real handle
    // may reach the car commands: GET_CAR_SPEED(-1) hangs until CLEO's 2s
    // script timeout kills the mod.
    if (candidate > 0) {
      car = candidate;
      speed = toNumber(call('GET_CAR_SPEED', car));
      carDead = !!call('IS_CAR_DEAD', car);
    }
  }
  const inCar = rawInCar && car > 0 && !carDead;

  const rawWeapon = call('GET_CURRENT_CHAR_WEAPON', char);
  const weapon = normalizeWeaponId(rawWeapon);

  return {
    valid: true,
    playing,
    dead,
    onFoot: !!call('IS_CHAR_ON_FOOT', char),
    inCar,
    carDead,
    speed,
    health: toNumber(call('GET_CHAR_HEALTH', char)),
    armour: toNumber(call('GET_CHAR_ARMOUR', char)),
    wanted: toNumber(call('STORE_WANTED_LEVEL', 0)),
    weapon,
    category: weaponCategory(weapon),
    shooting: !!call('IS_CHAR_SHOOTING', char),
    // Vice City:DE has no "targeting anything" command. Aiming is taken from
    // firing state in effects.mjs.
    targeting: false,
    inWater: !!call('IS_CHAR_IN_WATER', char),
    // VC exposes IS_PLAYER_IN_FLYING_VEHICLE (the char variant is listed with
    // no arguments in CLEO's VC metadata and throws when called).
    flying: !!call('IS_PLAYER_IN_FLYING_VEHICLE', 0),
    errors
  };
}
