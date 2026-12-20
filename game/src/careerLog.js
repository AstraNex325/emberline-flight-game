// careerLog: the season log that persists between sorties and sessions —
// credits, refits owned, towns saved or evacuated, grades, and the 20
// feats checked against everything the pilot has actually done.

import { FEATS } from './data.js';

export function newCareer() {
  return {
    credits: 260,
    aircraftId: 'skimmer',
    sortieIndex: 0,
    sortiesFlown: 0,
    drops: 0,
    scoops: 0,
    litresDropped: 0,
    townsSaved: 0,
    townsEvacuated: 0,
    pushThroughs: 0,
    diverts: 0,
    cleanSorties: 0,
    crosswindLandings: 0,
    basesSeenClosed: 0,
    bestGrade: 0,
    grades: [],
    maxEngineTemp: 0,
    refitsOwned: [],
    featsEarned: [],
    log: ['Season opens over the Cinderpine valleys. Three fronts on the board.'],
  };
}

export function avgGrade(career) {
  if (!career.grades.length) return 0;
  return Math.round(career.grades.reduce((a, b) => a + b, 0) / career.grades.length);
}

export function featStats(career) {
  return {
    drops: career.drops,
    scoops: career.scoops,
    bestGrade: career.bestGrade,
    pushThroughs: career.pushThroughs,
    diverts: career.diverts,
    townsSaved: career.townsSaved,
    cleanSorties: career.cleanSorties,
    sortiesFlown: career.sortiesFlown,
    litresDropped: career.litresDropped,
    crosswindLandings: career.crosswindLandings,
    maxEngineTemp: career.maxEngineTemp || 999,
    refitsOwned: career.refitsOwned.length,
    basesSeenClosed: career.basesSeenClosed,
    avgGrade: avgGrade(career),
  };
}

export function evaluateFeats(career) {
  const stats = featStats(career);
  const newly = [];
  for (const feat of FEATS) {
    if (career.featsEarned.includes(feat.id)) continue;
    const ok = feat.test.split('&&').every((clause) => {
      const m = clause.trim().match(/^(\w+)(>=|<=|>|<)(\d+)$/);
      if (!m) return false;
      const value = stats[m[1]] ?? 0;
      const target = Number(m[3]);
      if (m[2] === '>=') return value >= target;
      if (m[2] === '<=') return value <= target;
      if (m[2] === '>') return value > target;
      return value < target;
    });
    if (ok) { career.featsEarned.push(feat.id); newly.push(feat); }
  }
  return newly;
}

export function logSortieResult(career, line) {
  career.log.push(line);
  if (career.log.length > 14) career.log.splice(0, career.log.length - 14);
}

export function saveCareer(career) {
  try { localStorage.setItem('emberline-career-v1', JSON.stringify(career)); } catch (e) { /* private mode */ }
}

export function loadCareer() {
  try {
    const raw = localStorage.getItem('emberline-career-v1');
    if (!raw) return null;
    return { ...newCareer(), ...JSON.parse(raw) };
  } catch (e) { return null; }
}

export function seasonVerdict(career) {
  if (career.sortiesFlown < 8) return 'Season still burning.';
  if (career.townsSaved >= 6) return 'The valleys stand because you flew.';
  if (career.townsSaved >= 4) return 'Most towns held. The pines remember.';
  return 'The fronts took their share this year.';
}
