// crosswindModel: valley wind bends drops, pushes scoop runs sideways and
// makes every landing a crab-angle decision. Gusts ride on the steady wind.

export function windAtSortie(sortie, tSeconds) {
  const steadyKt = sortie.windKt;
  const gustKt = Math.sin(tSeconds * 0.7 + sortie.n * 2.1) * 3.2 + Math.sin(tSeconds * 1.9) * 1.4;
  const fromDeg = (235 + sortie.n * 14 + Math.sin(tSeconds * 0.23) * 18 + 360) % 360;
  return { steadyKt, gustKt: Math.round(gustKt * 10) / 10, totalKt: Math.round((steadyKt + gustKt) * 10) / 10, fromDeg: Math.round(fromDeg) };
}

export function crosswindComponentKt(wind, headingDeg) {
  const rel = (wind.fromDeg - headingDeg) * Math.PI / 180;
  return Math.round(Math.sin(rel) * wind.totalKt * 10) / 10;
}

export function headwindComponentKt(wind, headingDeg) {
  const rel = (wind.fromDeg - headingDeg) * Math.PI / 180;
  return Math.round(Math.cos(rel) * wind.totalKt * 10) / 10;
}

export function crabAngleDeg(crosswindKt, airspeedKt) {
  if (airspeedKt < 20) return 0;
  return Math.round(Math.asin(Math.max(-1, Math.min(1, crosswindKt / airspeedKt))) * 180 / Math.PI * 10) / 10;
}

export function crosswindSeverity(crosswindKt) {
  const a = Math.abs(crosswindKt);
  if (a >= 14) return 'SEVERE';
  if (a >= 9) return 'STRONG';
  if (a >= 5) return 'MODERATE';
  return 'LIGHT';
}
