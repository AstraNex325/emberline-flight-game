// maintenanceTurnaround: between sorties the ground crew turns the
// aircraft around — repairs priced by part, refuelling to the fuel plan,
// and a readiness call that depends on the worst part on the board.

import { DAMAGE_PARTS, overallHealthPct, worstPart } from './damageModel.js';

export function turnaroundPlan(damageState, fuelPlan, refitsOwned = []) {
  const repairs = DAMAGE_PARTS
    .filter((p) => damageState.parts[p.id] < 100)
    .map((p) => ({
      part: p.name,
      health: damageState.parts[p.id],
      costCredits: Math.ceil((100 - damageState.parts[p.id]) * 2 / (refitsOwned.includes('quick-turn') ? 1.4 : 1)),
      minutes: Math.ceil((100 - damageState.parts[p.id]) * 0.9),
    }));
  return {
    repairs,
    totalRepairCredits: repairs.reduce((a, r) => a + r.costCredits, 0),
    totalMinutes: repairs.reduce((a, r) => a + r.minutes, 0) + 18,
    fuelUpliftKg: fuelPlan.plannedUpliftKg,
    readiness: readinessCall(damageState),
  };
}

export function readinessCall(damageState) {
  const worst = worstPart(damageState);
  const health = overallHealthPct(damageState);
  if (worst.health < 35) return `NOT READY — ${worst.name} at ${worst.health}%`;
  if (health < 70) return `FLYABLE WITH CARE — worst ${worst.name} ${worst.health}%`;
  if (health < 92) return 'READY — minor wear noted';
  return 'READY — airframe clean';
}

export function applyTurnaround(damageState, career, refitsOwned = []) {
  if (refitsOwned.includes('spare-spares') && !career.sparesCacheUsed) {
    for (const p of DAMAGE_PARTS) damageState.parts[p.id] = 100;
    career.sparesCacheUsed = true;
    return { spent: 0, note: 'Forward spares cache used: full repair, free.' };
  }
  let spent = 0;
  const order = [...DAMAGE_PARTS].sort((a, b) => damageState.parts[a.id] - damageState.parts[b.id]);
  for (const part of order) {
    const missing = 100 - damageState.parts[part.id];
    const cost = Math.ceil(missing * 2 / (refitsOwned.includes('quick-turn') ? 1.4 : 1));
    if (missing > 0 && career.credits >= cost) {
      career.credits -= cost;
      spent += cost;
      damageState.parts[part.id] = 100;
    }
  }
  return { spent, note: spent ? `Ground crew repaired what ${spent} credits covered.` : 'No repairs bought.' };
}
