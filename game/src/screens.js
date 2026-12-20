// screens: the season map where fire fronts close bases in plain sight,
// the priced smoke decision card, and the debrief with landing grade,
// flight-recorder trace, refit shop, feats and season log.

import { AIRCRAFT, BASES, FEATS, FIRE_FRONTS, LAKES, REFITS, SORTIES, baseById } from './data.js';
import { frontHeadKm, seasonMapStatuses } from './fireFront.js';
import { panel, label, gaugeBar } from './hud.js';
import { drawRecorderTrace, recorderSummary } from './flightRecorder.js';
import { avgGrade, seasonVerdict } from './careerLog.js';
import { readinessCall } from './maintenanceTurnaround.js';

function chip(ctx, x, y, text, color) {
  ctx.font = 'bold 12px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y - 14, w, 20, 10); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, x + 8, y);
  return w;
}

export function drawSeasonMapScreen(ctx, view) {
  const { career, sortie, fuelPlan, damageState } = view;
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, '#7ec8ff');
  bg.addColorStop(0.4, '#cdeffd');
  bg.addColorStop(1, '#e9f9e4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 0, 0, 1280, 74, 0.92);
  label(ctx, 'EMBERLINE', 28, 46, 36, '#ffd23e');
  label(ctx, 'water-bombers over the Cinderpine valleys, ahead of the wildfire', 262, 30, 16, '#ffffff', false);
  label(ctx, `${SORTIES.length} sorties · ${SORTIES.length * 2} stages · ${FIRE_FRONTS.length} fire fronts · ${REFITS.length} refits · ${FEATS.length} feats`, 262, 56, 16, '#9fd8ff');
  label(ctx, `CREDITS ${career.credits}`, 1052, 34, 19, '#ffd23e');
  label(ctx, `FEATS ${career.featsEarned.length}/${FEATS.length}`, 1052, 60, 16, '#ffffff');

  // map board
  const mx0 = 24, my0 = 92, mw = 742, mh = 620;
  ctx.fillStyle = '#2e7d46';
  ctx.beginPath(); ctx.roundRect(mx0, my0, mw, mh, 16); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx0, my0, mw, mh, 16); ctx.clip();
  for (let i = 0; i < 260; i++) {
    const px = mx0 + ((i * 173.3) % mw);
    const py = my0 + ((i * 291.7) % mh);
    ctx.fillStyle = i % 3 ? 'rgba(18,84,42,0.5)' : 'rgba(120,200,110,0.45)';
    ctx.beginPath();
    ctx.moveTo(px - 7, py + 8); ctx.lineTo(px, py - 12); ctx.lineTo(px + 7, py + 8);
    ctx.closePath(); ctx.fill();
  }
  const mx = (wx) => mx0 + 26 + (wx / 100) * (mw - 52);
  const my = (wy) => my0 + 30 + (wy / 84) * (mh - 60);
  for (const lake of LAKES) {
    ctx.fillStyle = '#2ea8e8';
    ctx.beginPath(); ctx.ellipse(mx(lake.x), my(lake.y), lake.r * 6.4, lake.r * 4.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lake.name, mx(lake.x), my(lake.y) + 4);
    ctx.textAlign = 'left';
  }
  // fire fronts as burning arcs with names
  for (const front of FIRE_FRONTS) {
    const head = frontHeadKm(front, sortie.n);
    const grad = ctx.createRadialGradient(mx(head.x), my(head.y), 4, mx(head.x), my(head.y), head.radiusKm * 7.4);
    grad.addColorStop(0, 'rgba(255,60,30,0.96)');
    grad.addColorStop(0.55, 'rgba(255,122,26,0.78)');
    grad.addColorStop(1, 'rgba(255,165,31,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(mx(head.x), my(head.y), head.radiusKm * 7.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(front.name.toUpperCase(), mx(head.x), my(head.y) + 5);
    ctx.textAlign = 'left';
  }
  // planned route: base -> lake -> fire line -> destination
  const from = baseById(sortie.from);
  const lake = LAKES.find((l) => l.name === sortie.lake);
  const fire = baseById(sortie.fireAt);
  const to = baseById(sortie.to);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([11, 8]);
  ctx.beginPath();
  ctx.moveTo(mx(from.x), my(from.y));
  ctx.lineTo(mx(lake.x), my(lake.y));
  ctx.lineTo(mx(fire.x), my(fire.y));
  ctx.lineTo(mx(to.x), my(to.y));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const s of seasonMapStatuses(sortie.n)) {
    const bx = mx(s.base.x), by = my(s.base.y);
    ctx.fillStyle = s.status === 'CLOSED' ? '#ff4d2e' : s.status === 'AT RISK' ? '#ffb02e' : '#ffffff';
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0a2642'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#0a2642';
    ctx.font = 'bold 14px system-ui, sans-serif';
    const flip = s.base.x > 80;
    const nameW = ctx.measureText(s.base.name).width;
    const lx = flip ? bx - 14 - nameW : bx + 14;
    ctx.fillText(s.base.name, lx, by - 4);
    if (s.status !== 'OPEN') {
      chip(ctx, lx, by + 16, s.status, s.status === 'CLOSED' ? '#d92c1a' : '#d97c06');
    } else {
      label(ctx, s.base.kind === 'town' ? 'town' : 'forward base', lx, by + 13, 12, '#eaffea');
    }
  }
  ctx.restore();
  panel(ctx, mx0, my0 + mh + 10, mw, 58, 0.9);
  label(ctx, `SORTIE ${sortie.n}/${SORTIES.length} — ${sortie.brief}`, mx0 + 18, my0 + mh + 36, 19, '#ffd23e');
  label(ctx, `${from.name} → scoop ${sortie.lake} → drop at ${fire.name} → land ${to.name}   ·   wind ${sortie.windKt} kt`, mx0 + 18, my0 + mh + 60, 15, '#ffffff', false);

  // right column: aircraft choice, fuel plan, career log
  const rx = 790;
  label(ctx, 'CHOOSE YOUR WATER-BOMBER  (keys A / B / C)', rx, 116, 15, '#0a2642');
  AIRCRAFT.forEach((plane, i) => {
    const y = 128 + i * 92;
    const selected = career.aircraftId === plane.id;
    ctx.fillStyle = selected ? '#0a2642' : 'rgba(255,255,255,0.88)';
    ctx.beginPath(); ctx.roundRect(rx, y, 466, 84, 12); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(10,38,66,0.35)';
    ctx.lineWidth = selected ? 3.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = plane.color;
    ctx.beginPath(); ctx.roundRect(rx + 14, y + 14, 74, 56, 9); ctx.fill();
    ctx.fillStyle = plane.accent;
    ctx.fillRect(rx + 14, y + 44, 74, 12);
    label(ctx, plane.name.split(' ').pop(), rx + 34, y + 38, 15, '#0a2642');
    const ink = selected ? '#ffffff' : '#0a2642';
    const sub = selected ? '#9fd8ff' : '#3c5a75';
    label(ctx, `${'ABC'[i]}  ${plane.name} — ${plane.role}`, rx + 102, y + 28, 16, ink);
    label(ctx, `tank ${plane.tankLitres} L · cruise ${plane.cruiseKt} kt · fuel ${plane.fuelKg} kg · scoop ${plane.scoopKt} kt`, rx + 102, y + 52, 14, sub, false);
    label(ctx, selected ? 'SELECTED' : 'press ' + 'ABC'[i], rx + 102, y + 72, 13, selected ? '#ffd23e' : sub);
  });

  panel(ctx, rx, 412, 466, 158, 0.9);
  label(ctx, 'FUEL PLAN — NEXT SORTIE', rx + 16, 440, 15, '#ffd23e');
  fuelPlan.legs.forEach((leg, i) => {
    label(ctx, leg.name, rx + 16, 466 + i * 24, 13.5, '#ffffff', false);
    label(ctx, `${leg.km} km`, rx + 398, 466 + i * 24, 13.5, '#9fd8ff');
  });
  label(ctx, `Trip ${fuelPlan.tripFuelKg} kg + reserve ${fuelPlan.reserveKg} + divert ${fuelPlan.divertAllowanceKg} = uplift ${fuelPlan.plannedUpliftKg}/${fuelPlan.tankCapacityKg} kg`, rx + 16, 546, 14, fuelPlan.tight ? '#ffb02e' : '#bfe9ff');

  panel(ctx, rx, 582, 466, 132, 0.9);
  label(ctx, 'CAREER LOG', rx + 16, 608, 15, '#ffd23e');
  career.log.slice(-4).forEach((line, i) => {
    label(ctx, line.length > 62 ? line.slice(0, 62) + '…' : line, rx + 16, 632 + i * 21, 13.5, '#ffffff', false);
  });
  label(ctx, `Towns saved ${career.townsSaved} · evacuated ${career.townsEvacuated} · avg grade ${avgGrade(career) || '—'} · ${readinessCall(damageState)}`, rx, 738, 14, '#0a2642');
  ctx.fillStyle = '#d92c1a';
  ctx.beginPath(); ctx.roundRect(rx, 748, 466, 40, 10); ctx.fill();
  ctx.textAlign = 'center';
  label(ctx, `▶  PRESS ENTER — FLY SORTIE ${sortie.n}`, rx + 233, 774, 19, '#ffffff');
  ctx.textAlign = 'left';
}

export function drawDecisionCard(ctx, options, sortie) {
  panel(ctx, 252, 178, 776, 380, 0.94);
  ctx.textAlign = 'center';
  label(ctx, '⚠  DESTINATION CUT OFF BY FIRE FRONT', 640, 220, 26, '#ffb02e');
  label(ctx, `${options.dest.name} is inside the smoke wall. Choose now — both options are priced.`, 640, 248, 16, '#ffffff', false);
  ctx.textAlign = 'left';
  const push = options.pushThrough;
  const div = options.divert;
  // option 1
  ctx.fillStyle = 'rgba(217,44,26,0.28)';
  ctx.beginPath(); ctx.roundRect(280, 268, 356, 216, 14); ctx.fill();
  ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 2.5; ctx.stroke();
  label(ctx, '[1]  PUSH THROUGH SMOKE', 302, 306, 21, '#ffd23e');
  label(ctx, push.detail, 302, 334, 14.5, '#ffffff', false);
  const dmg = Object.entries(push.damage).map(([p, v]) => `${p} −${v}`).join(' · ');
  label(ctx, 'Damage:', 302, 364, 14.5, '#ffb02e');
  wrapText(ctx, dmg, 302, 388, 330, 21, 14.5, '#ffffff');
  label(ctx, `Engine temp +${push.engineTempRiseC}°C`, 302, 442, 15, '#ffffff');
  label(ctx, `${options.dest.name} saved chance ${Math.round(push.townSavedChance * 100)}%`, 302, 468, 15, '#7be495');
  // option 2
  ctx.fillStyle = 'rgba(46,168,232,0.22)';
  ctx.beginPath(); ctx.roundRect(652, 268, 356, 216, 14); ctx.fill();
  ctx.strokeStyle = '#3ec6ff'; ctx.lineWidth = 2.5; ctx.stroke();
  label(ctx, `[2]  ${div.label}`, 674, 306, 19, '#9fd8ff');
  label(ctx, div.detail, 674, 334, 14.5, '#ffffff', false);
  label(ctx, `Extra fuel −${div.extraFuelKg} kg  →  ${div.fuelAfterKg} kg left`, 674, 364, 15, '#ffffff');
  label(ctx, 'No smoke damage, engine stays cool', 674, 392, 15, '#ffffff');
  label(ctx, `${options.dest.name} may evacuate (${Math.round(div.townEvacuateChance * 100)}%)`, 674, 442, 15, '#ffb02e');
  label(ctx, 'Town unsaved, no town bonus', 674, 468, 15, '#ffffff');
  ctx.textAlign = 'center';
  label(ctx, `Sortie ${sortie.n} · press 1 or 2 — the front does not wait`, 640, 528, 16, '#ffd23e');
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `${size}px system-ui, sans-serif`;
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      label(ctx, line, x, yy, size, color, false);
      line = '';
      yy += lineHeight;
    }
    line += word + ' ';
  }
  if (line) label(ctx, line, x, yy, size, color, false);
  return yy;
}

export function drawDebriefScreen(ctx, view) {
  const { career, result, recorder, shop } = view;
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, '#7ec8ff');
  bg.addColorStop(0.45, '#d8f3ff');
  bg.addColorStop(1, '#e9f9e4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 0, 0, 1280, 74, 0.92);
  label(ctx, `DEBRIEF — SORTIE ${result.sortieN} AT ${result.landedAt.toUpperCase()}`, 28, 46, 30, '#ffd23e');
  label(ctx, result.headline, 700, 32, 16, '#ffffff', false);
  label(ctx, `PAY +${result.pay} CREDITS · BALANCE ${career.credits}`, 700, 58, 17, '#7be495');

  // landing grade
  panel(ctx, 24, 92, 330, 300, 0.92);
  label(ctx, 'LANDING GRADE', 44, 126, 16, '#9fd8ff');
  ctx.textAlign = 'center';
  label(ctx, result.grade.letter, 189, 238, 112, result.grade.score >= 72 ? '#7be495' : '#ffb02e');
  label(ctx, `${result.grade.score} / 100`, 189, 278, 26, '#ffffff');
  ctx.textAlign = 'left';
  const verdictEnd = wrapText(ctx, result.grade.verdict, 44, 306, 292, 21, 14.5, '#ffffff');
  const m = result.metrics;
  label(ctx, `sink ${m.sinkFpm} fpm · centreline ${m.centrelineM} m`, 44, verdictEnd + 26, 14, '#bfe9ff', false);
  label(ctx, `touchdown ${m.touchdownKt} kt · crosswind ${m.crosswindKt} kt · strip ${m.stripUsedPct}%`, 44, verdictEnd + 48, 14, '#bfe9ff', false);

  // recorder trace + sortie numbers
  panel(ctx, 372, 92, 540, 300, 0.92);
  label(ctx, 'FLIGHT RECORDER TRACE', 392, 126, 16, '#9fd8ff');
  drawRecorderTrace(ctx, recorder, 392, 140, 500, 168);
  const sum = recorderSummary(recorder);
  label(ctx, `${sum.durationS}s airborne · max alt ${sum.maxAltFt} ft · max speed ${sum.maxSpeedKt} kt · max engine ${sum.maxTempC}°C`, 392, 330, 14.5, '#ffffff', false);
  label(ctx, `Drop coverage ${result.coveragePct}% · ${result.litresDropped} L dropped · fuel left ${result.fuelLeftKg} kg`, 392, 354, 14.5, '#ffffff', false);
  label(ctx, result.decisionLine, 392, 378, 14.5, '#ffd23e', false);

  // refit shop
  panel(ctx, 930, 92, 326, 300, 0.92);
  label(ctx, `REFIT SHOP — ${career.credits} CR`, 950, 126, 16, '#ffd23e');
  shop.forEach((refit, i) => {
    const y = 138 + i * 58;
    const afford = career.credits >= refit.cost;
    ctx.fillStyle = afford ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(946, y, 294, 52, 10); ctx.fill();
    label(ctx, `[${i + 1}] ${refit.name}`, 958, y + 22, 15, afford ? '#ffffff' : '#8aa5ba');
    label(ctx, `${refit.cost} cr · ${refit.blurb}`, 958, y + 42, 12.5, '#9fd8ff', false);
  });
  label(ctx, `${career.refitsOwned.length}/${REFITS.length} refits fitted`, 950, 382, 14, '#bfe9ff');

  // feats + season log
  panel(ctx, 24, 410, 600, 300, 0.92);
  label(ctx, `FEATS ${career.featsEarned.length}/${FEATS.length}`, 44, 444, 16, '#ffd23e');
  FEATS.forEach((feat, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const earned = career.featsEarned.includes(feat.id);
    label(ctx, `${earned ? '★' : '☆'} ${feat.name}`, 44 + col * 300, 472 + row * 23, 14, earned ? '#ffd23e' : '#7d99b0', earned);
  });
  panel(ctx, 642, 410, 614, 300, 0.92);
  label(ctx, 'SEASON LOG', 662, 444, 16, '#ffd23e');
  career.log.slice(-8).forEach((line, i) => {
    label(ctx, line.length > 74 ? line.slice(0, 74) + '…' : line, 662, 472 + i * 25, 14, '#ffffff', false);
  });
  label(ctx, `Towns saved ${career.townsSaved} · evacuated ${career.townsEvacuated} · avg grade ${avgGrade(career)} · ${seasonVerdict(career)}`, 662, 686, 14.5, '#7be495');
  ctx.fillStyle = '#d92c1a';
  ctx.beginPath(); ctx.roundRect(24, 726, 1232, 52, 12); ctx.fill();
  ctx.textAlign = 'center';
  label(ctx, result.seasonOver
    ? 'SEASON COMPLETE — PRESS ENTER FOR A NEW SEASON'
    : `PRESS ENTER — BACK TO SEASON MAP FOR SORTIE ${result.sortieN + 1}   ·   KEYS 1–4 BUY REFITS`, 640, 759, 20, '#ffffff');
  ctx.textAlign = 'left';
}

export { BASES };
