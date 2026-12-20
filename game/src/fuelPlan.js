// fuelPlan: every sortie is planned before takeoff — leg distances, burn,
// reserve and the divert allowance — and the plan is shown on the season
// map so the smoke decision later is never a surprise.

import { baseById, lakeByName, distanceKm } from './data.js';

export function planSortieFuel(sortie, aircraft, refitsOwned = []) {
  const from = baseById(sortie.from);
  const lake = lakeByName(sortie.lake);
  const fire = baseById(sortie.fireAt);
  const to = baseById(sortie.to);
  const legs = [
    { name: `${from.name} to ${lake.name} (scoop)`, km: distanceKm(from, lake) },
    { name: `${lake.name} to ${fire.name} fire line (drop)`, km: distanceKm(lake, fire) },
    { name: `${fire.name} to ${to.name} (land)`, km: distanceKm(fire, to) },
  ].map((leg) => ({ ...leg, km: Math.round(leg.km * 10) / 10 }));
  const totalKm = legs.reduce((a, l) => a + l.km, 0);
  const cruise = aircraft.cruiseKt + (refitsOwned.includes('turbo-normalizer') ? 10 : 0);
  const minutes = totalKm / (cruise * 1.852) * 60 + 6;
  const tripFuelKg = Math.round(minutes * aircraft.burnKgPerMin);
  const reserveKg = Math.round(aircraft.fuelKg * 0.22);
  const divertAllowanceKg = Math.round(tripFuelKg * 0.35);
  const plannedUpliftKg = Math.min(aircraft.fuelKg, tripFuelKg + reserveKg + divertAllowanceKg);
  return {
    legs,
    totalKm: Math.round(totalKm * 10) / 10,
    minutes: Math.round(minutes),
    tripFuelKg,
    reserveKg,
    divertAllowanceKg,
    plannedUpliftKg,
    tankCapacityKg: aircraft.fuelKg,
    tight: plannedUpliftKg >= aircraft.fuelKg * 0.95,
  };
}

export function burnFuel(fuelKg, throttle, dtSeconds, aircraft) {
  const rate = aircraft.burnKgPerMin / 60 * (0.45 + throttle * 0.9);
  return Math.max(0, fuelKg - rate * dtSeconds);
}

export function fuelStateLabel(fuelKg, aircraft) {
  const pct = fuelKg / aircraft.fuelKg;
  if (pct <= 0) return 'FLAMEOUT';
  if (pct < 0.18) return 'RESERVE';
  if (pct < 0.4) return 'LOW';
  return 'OK';
}
