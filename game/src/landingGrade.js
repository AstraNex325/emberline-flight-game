// landingGrade: every arrival is scored on touchdown sink, centreline,
// speed discipline, crosswind handled and where on the strip you stopped.
// The grade pays, feeds feats, and is printed on the debrief.

export function gradeLanding(metrics) {
  const sinkPenalty = Math.max(0, (metrics.sinkFpm - 180) / 9);
  const centrePenalty = Math.abs(metrics.centrelineM) * 1.15;
  const speedPenalty = Math.abs(metrics.touchdownKt - metrics.targetKt) * 1.35;
  const crosswindBonus = Math.min(9, Math.abs(metrics.crosswindKt) * 0.55);
  const stripPenalty = metrics.stripUsedPct > 82 ? (metrics.stripUsedPct - 82) * 0.8 : 0;
  const bouncePenalty = (metrics.bounces || 0) * 7;
  const score = Math.max(0, Math.min(100, Math.round(
    100 - sinkPenalty - centrePenalty - speedPenalty - stripPenalty - bouncePenalty + crosswindBonus)));
  return { score, letter: gradeLetter(score), verdict: gradeVerdict(score, metrics) };
}

export function gradeLetter(score) {
  if (score >= 92) return 'S';
  if (score >= 84) return 'A';
  if (score >= 72) return 'B';
  if (score >= 58) return 'C';
  if (score >= 42) return 'D';
  return 'F';
}

export function gradeVerdict(score, metrics) {
  if (score >= 92) return 'Greased onto the numbers. The ground crew applauds.';
  if (score >= 84) return 'A tidy arrival in valley wind.';
  if (score >= 72) return 'Down safe, a little untidy at the flare.';
  if (score >= 58) return 'Firm. The floats will want a look-over.';
  if (score >= 42) return 'Heavy arrival — maintenance will feel that one.';
  return metrics.sinkFpm > 650 ? 'That was closer to a controlled crash.' : 'Rough. Walk away, learn, fly again.';
}

export function landingDamageFromMetrics(metrics) {
  const damage = {};
  if (metrics.sinkFpm > 420) { damage.floats = 9; damage.tail = 6; }
  if (metrics.sinkFpm > 640) { damage.wings = 8; damage.floats = 16; }
  if (Math.abs(metrics.centrelineM) > 14) damage.floats = (damage.floats || 0) + 5;
  if ((metrics.bounces || 0) > 0) damage.tail = (damage.tail || 0) + metrics.bounces * 4;
  return damage;
}
