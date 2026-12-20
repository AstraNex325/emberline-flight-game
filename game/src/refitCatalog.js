// refitCatalog: 18 refits in 5 slots, bought with sortie pay between
// flights. Each one changes a real number in another system — tank,
// engine, airframe, avionics or the ground crew's turnaround.

import { REFITS } from './data.js';

export function refitsBySlot() {
  const slots = {};
  for (const refit of REFITS) {
    if (!slots[refit.slot]) slots[refit.slot] = [];
    slots[refit.slot].push(refit);
  }
  return slots;
}

export function refitById(id) { return REFITS.find((r) => r.id === id); }

export function buyRefit(career, refitId) {
  const refit = refitById(refitId);
  if (!refit) return { ok: false, reason: 'unknown refit' };
  if (career.refitsOwned.includes(refitId)) return { ok: false, reason: 'already fitted' };
  if (career.credits < refit.cost) return { ok: false, reason: 'not enough credits' };
  career.credits -= refit.cost;
  career.refitsOwned.push(refitId);
  return { ok: true, refit, creditsLeft: career.credits };
}

export function sortiePayCredits(grade, coveragePct, townSaved, refitsOwned = []) {
  let pay = 90 + Math.round(grade * 1.6) + Math.round(coveragePct * 1.1) + (townSaved ? 120 : 0);
  if (refitsOwned.includes('recorder-plus')) pay = Math.round(pay * 1.15);
  if (refitsOwned.includes('fireblanket')) pay = Math.round(pay * 1.1);
  return pay;
}

export function shopChoices(career, count = 4) {
  const unowned = REFITS.filter((r) => !career.refitsOwned.includes(r.id));
  const start = (career.sortiesFlown * 3) % Math.max(1, unowned.length);
  const picks = [];
  for (let i = 0; i < Math.min(count, unowned.length); i++) {
    picks.push(unowned[(start + i * 2) % unowned.length]);
  }
  return [...new Map(picks.map((r) => [r.id, r])).values()];
}
