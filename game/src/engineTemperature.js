// engineTemperature: cylinder-head temperature is a resource. Full power
// climbs, smoke chokes cooling, cowl shutters and ash filters buy margin,
// and a cooked engine starts eating the damage model.

export function newEngineTempState() {
  return { tempC: 168, maxTempC: 168, overheatSeconds: 0 };
}

export function updateEngineTemperature(state, throttle, inSmoke, airspeedKt, damageParts, refitsOwned, dtSeconds) {
  const cooling = 26 + airspeedKt * 0.16 + (refitsOwned.includes('radial-shutters') ? 18 : 0);
  const heating = throttle * throttle * 92
    + (inSmoke ? 34 : 0)
    + (100 - damageParts.engine) * 0.32
    - (refitsOwned.includes('turbo-normalizer') ? 9 : 0);
  const target = 96 + heating * 2.1 - cooling;
  state.tempC += (target - state.tempC) * Math.min(1, dtSeconds * 0.11);
  state.tempC = Math.max(60, Math.min(320, state.tempC));
  state.maxTempC = Math.max(state.maxTempC, state.tempC);
  if (state.tempC > 252) state.overheatSeconds += dtSeconds;
  return state.tempC;
}

export function engineTempBand(tempC) {
  if (tempC >= 252) return { label: 'REDLINE', color: '#e33f2e' };
  if (tempC >= 228) return { label: 'HOT', color: '#ff7a1a' };
  if (tempC >= 196) return { label: 'WARM', color: '#ffb02e' };
  return { label: 'GREEN', color: '#2fae5f' };
}

export function overheatDamagePerSecond(tempC) {
  return tempC > 252 ? (tempC - 252) / 9 : 0;
}
