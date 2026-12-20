// damageModel: seven separately tracked aircraft parts. Smoke, ember
// strikes, hard scoops and firm landings each hurt named parts, and hurt
// parts feed back into handling, tank, engine and grading.

export const DAMAGE_PARTS = [
  { id: 'engine', name: 'Engine', effect: 'temp climbs faster' },
  { id: 'prop', name: 'Prop', effect: 'thrust fades' },
  { id: 'wings', name: 'Wings', effect: 'roll gets heavy' },
  { id: 'tail', name: 'Tail', effect: 'pitch wanders' },
  { id: 'floats', name: 'Floats', effect: 'scoop runs drag' },
  { id: 'tank', name: 'Tank', effect: 'water leaks away' },
  { id: 'avionics', name: 'Avionics', effect: 'HUD flickers' },
];

export function newDamageState() {
  const parts = {};
  for (const p of DAMAGE_PARTS) parts[p.id] = 100;
  return { parts, events: [] };
}

export function applyDamage(state, damageMap, cause, refitsOwned = []) {
  const applied = {};
  for (const [part, amount] of Object.entries(damageMap)) {
    if (!(part in state.parts)) continue;
    let scaled = amount;
    if (part === 'wings' && refitsOwned.includes('wing-spar')) scaled *= 0.65;
    if (part === 'engine' && refitsOwned.includes('ash-filters')) scaled *= 0.5;
    if (part === 'prop' && refitsOwned.includes('prop-guard')) scaled *= 0.55;
    if (part === 'tail' && refitsOwned.includes('tail-skid')) scaled *= 0.6;
    scaled = Math.round(scaled);
    state.parts[part] = Math.max(0, state.parts[part] - scaled);
    applied[part] = scaled;
  }
  state.events.push({ cause, applied });
  return applied;
}

export function worstPart(state) {
  let worst = null;
  for (const p of DAMAGE_PARTS) {
    if (!worst || state.parts[p.id] < state.parts[worst.id]) worst = p;
  }
  return { ...worst, health: state.parts[worst.id] };
}

export function overallHealthPct(state) {
  const vals = DAMAGE_PARTS.map((p) => state.parts[p.id]);
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

export function handlingPenalties(state) {
  return {
    thrustFactor: 0.72 + 0.28 * (state.parts.prop / 100),
    rollFactor: 0.65 + 0.35 * (state.parts.wings / 100),
    pitchWander: (100 - state.parts.tail) / 100 * 0.35,
    tankLeakLitresPerMin: (100 - state.parts.tank) * 1.8,
    hudFlicker: state.parts.avionics < 55,
    scoopDrag: (100 - state.parts.floats) / 100 * 0.4,
  };
}

export function repairDamage(state, budgetCredits, refitsOwned = []) {
  const rate = refitsOwned.includes('quick-turn') ? 1.4 : 1;
  let spent = 0;
  const repaired = {};
  const order = [...DAMAGE_PARTS].sort((a, b) => state.parts[a.id] - state.parts[b.id]);
  for (const part of order) {
    const missing = 100 - state.parts[part.id];
    if (missing <= 0) continue;
    const affordable = Math.floor((budgetCredits - spent) * rate / 2);
    const fix = Math.min(missing, Math.max(0, affordable));
    if (fix > 0) {
      state.parts[part.id] += fix;
      repaired[part.id] = fix;
      spent += Math.ceil(fix * 2 / rate);
    }
  }
  return { repaired, spent };
}
