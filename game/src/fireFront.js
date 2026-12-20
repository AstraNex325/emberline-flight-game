// fireFront: the 3 wildfire fronts advance across the Cinderpine season map
// after every sortie. A front closes bases and towns it overruns, puts the
// next ring AT RISK, and mid-sortie it can cut off your destination — the
// moment the game prices PUSH THROUGH SMOKE against DIVERT.

import { BASES, FIRE_FRONTS, distanceKm } from './data.js';

export function frontPositionAtSortie(front, sortieNumber) {
  const rad = (front.headingDeg - 90) * Math.PI / 180;
  const travelled = front.speedKmPerSortie * Math.max(0, sortieNumber - 1);
  return {
    x: front.originX + Math.cos(rad) * travelled * (100 / 120),
    y: front.originY - Math.sin(rad) * travelled * (100 / 120) * -1,
    radiusKm: 7 + sortieNumber * 1.6,
  };
}

export function frontHeadKm(front, sortieNumber) {
  const p = frontPositionAtSortie(front, sortieNumber);
  return { x: p.x, y: p.y, radiusKm: p.radiusKm };
}

export function baseStatusAtSortie(base, sortieNumber) {
  let status = 'OPEN';
  let nearestKm = Infinity;
  let threat = null;
  for (const front of FIRE_FRONTS) {
    const head = frontHeadKm(front, sortieNumber);
    const d = distanceKm(base, head) - head.radiusKm;
    if (d < nearestKm) { nearestKm = d; threat = front.name; }
    if (d <= 0) status = 'CLOSED';
    else if (d <= 9 && status !== 'CLOSED') status = 'AT RISK';
  }
  return { status, nearestKm: Math.round(nearestKm * 10) / 10, threat };
}

export function seasonMapStatuses(sortieNumber) {
  return BASES.map((base) => ({ base, ...baseStatusAtSortie(base, sortieNumber) }));
}

export function closedBasesAtSortie(sortieNumber) {
  return seasonMapStatuses(sortieNumber).filter((s) => s.status === 'CLOSED');
}

export function destinationCutOff(sortie, sortieNumber) {
  const dest = BASES.find((b) => b.id === sortie.to);
  const s = baseStatusAtSortie(dest, sortieNumber);
  return { cutOff: sortie.decision || s.status !== 'OPEN', status: s.status, threat: s.threat, dest };
}

// The disaster choice, priced before the player commits: pushing through
// the smoke wall costs per-part damage and engine temperature; diverting
// costs fuel and time, and the town you meant to save may evacuate.
export function divertOptions(sortie, sortieNumber, aircraft, fuelKgNow) {
  const dest = BASES.find((b) => b.id === sortie.to);
  const open = seasonMapStatuses(sortieNumber)
    .filter((s) => s.status === 'OPEN' && s.base.id !== dest.id)
    .sort((a, b) => distanceKm(dest, a.base) - distanceKm(dest, b.base));
  const divertBase = open.length ? open[0].base : BASES[0];
  const extraKm = Math.round(distanceKm(dest, divertBase) * 1.15);
  const extraFuelKg = Math.round(extraKm / (aircraft.cruiseKt * 1.852) * 60 * aircraft.burnKgPerMin);
  const smokeMinutes = 2 + (sortieNumber % 3);
  return {
    pushThrough: {
      label: 'PUSH THROUGH SMOKE',
      detail: `${smokeMinutes} min in the smoke wall to ${dest.name}`,
      damage: { engine: 14, prop: 11, wings: 8, tail: 6, floats: 4, tank: 5, avionics: 9 },
      engineTempRiseC: 46,
      townSavedChance: 0.92,
      fuelKg: 0,
    },
    divert: {
      label: `DIVERT TO ${divertBase.name.toUpperCase()}`,
      detail: `${extraKm} km around the front, clear air`,
      extraKm,
      extraFuelKg,
      fuelAfterKg: Math.max(0, fuelKgNow - extraFuelKg),
      townEvacuateChance: 0.55,
      damage: {},
      engineTempRiseC: 0,
    },
    dest,
    divertBase,
  };
}

export function advanceFrontsAfterSortie(sortieNumber) {
  return FIRE_FRONTS.map((front) => ({
    name: front.name,
    head: frontHeadKm(front, sortieNumber + 1),
    closesNext: seasonMapStatuses(sortieNumber + 1)
      .filter((s) => s.status === 'CLOSED' && s.threat === front.name)
      .map((s) => s.base.name),
  }));
}
