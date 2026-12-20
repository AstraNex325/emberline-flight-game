// radioLog: valley radio traffic — tower calls, town mayors, the fire
// lookout — that tells the pilot what the fronts are doing while flying.

export function newRadioLog() {
  return { lines: [] };
}

export function radioCall(log, tSeconds, from, text) {
  const mm = String(Math.floor(tSeconds / 60)).padStart(2, '0');
  const ss = String(Math.floor(tSeconds % 60)).padStart(2, '0');
  log.lines.push({ stamp: `${mm}:${ss}`, from, text });
  if (log.lines.length > 6) log.lines.shift();
  return log.lines[log.lines.length - 1];
}

export function takeoffCall(sortie, fromName, lakeName) {
  return { from: `${fromName} Tower`, text: `Emberline, cleared takeoff. Scoop ${lakeName}, then the ${sortie.brief.toLowerCase()} line.` };
}

export function frontWarningCall(threatName, destName) {
  return { from: 'Fire Lookout', text: `${threatName} just cut the road to ${destName}. Smoke wall on your nose — your call, pilot.` };
}

export function townCall(townName, saved) {
  return saved
    ? { from: `${townName} Mayor`, text: 'We saw the drop from the school roof. We are staying. Thank you.' }
    : { from: `${townName} Mayor`, text: 'We are evacuating down the valley road. Fly safe out there.' };
}

export function scoopCall(lakeName) {
  return { from: 'Spotter', text: `Clean scoop on ${lakeName}. Tank is yours, mind the crosswind on the drop.` };
}
