// waterTank: the scoop-and-drop heart of the job. Skim a lake at scoop
// speed to fill, carry the weight (it changes handling and burn), then
// lay the drop across the fire line where crosswind bends it.

export function tankCapacityLitres(aircraft, refitsOwned = []) {
  return aircraft.tankLitres + (refitsOwned.includes('big-tank') ? 900 : 0);
}

export function newTankState() {
  return { litres: 0, scooping: false, scoopQuality: 0, drops: 0, litresDropped: 0, scoops: 0 };
}

export function scoopRateLitresPerSec(aircraft, refitsOwned = []) {
  const base = tankCapacityLitres(aircraft, refitsOwned) / 11;
  return refitsOwned.includes('scoop-probes') ? base * 1.25 : base;
}

export function updateScoop(tank, aircraft, refitsOwned, overLake, altitudeFt, speedKt, dtSeconds) {
  const inWindow = overLake && altitudeFt < 90 && speedKt > aircraft.scoopKt - 22 && speedKt < aircraft.scoopKt + 26;
  tank.scooping = inWindow && tank.litres < tankCapacityLitres(aircraft, refitsOwned);
  if (tank.scooping) {
    const before = tank.litres;
    tank.litres = Math.min(tankCapacityLitres(aircraft, refitsOwned),
      tank.litres + scoopRateLitresPerSec(aircraft, refitsOwned) * dtSeconds);
    tank.scoopQuality = Math.max(tank.scoopQuality, tank.litres / tankCapacityLitres(aircraft, refitsOwned));
    if (before < tankCapacityLitres(aircraft, refitsOwned) * 0.98 && tank.litres >= tankCapacityLitres(aircraft, refitsOwned) * 0.98) {
      tank.scoops += 1;
    }
  }
  return tank.scooping;
}

export function dropWater(tank, crosswindKt, altitudeFt, refitsOwned = []) {
  if (tank.litres < 200) return { dropped: 0, coveragePct: 0, driftM: 0 };
  const dropped = tank.litres;
  const driftM = Math.round(crosswindKt * altitudeFt / 55 * (refitsOwned.includes('tank-baffles') ? 0.7 : 1));
  const foamBonus = refitsOwned.includes('foam-mix') ? 1.3 : 1;
  const coveragePct = Math.max(8, Math.min(100, Math.round(
    (dropped / 3200) * 78 * foamBonus - Math.abs(driftM) / 6 - Math.max(0, altitudeFt - 420) / 14)));
  tank.litres = 0;
  tank.drops += 1;
  tank.litresDropped += dropped;
  return { dropped: Math.round(dropped), coveragePct, driftM };
}

export function tankWeightPenalty(tank, aircraft) {
  const frac = tank.litres / Math.max(1, aircraft.tankLitres);
  return { climbFactor: 1 - frac * 0.28, burnFactor: 1 + frac * 0.22, stallKtAdd: frac * 9 };
}
