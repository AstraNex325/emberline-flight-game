// hud: lit instruments over the chase view — compass tape, altitude /
// speed / heading, fuel and water-tank gauges, engine temperature,
// crosswind, per-part damage panel, objective banner and a mini-map with
// the fire fronts closing on the bases.

import { DAMAGE_PARTS } from './damageModel.js';
import { engineTempBand } from './engineTemperature.js';
import { seasonMapStatuses, frontHeadKm } from './fireFront.js';
import { FIRE_FRONTS, LAKES } from './data.js';

export function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(10,38,66,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function label(ctx, text, x, y, size = 13, color = '#9fd8ff', bold = true) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.fillText(text, x, y);
}

export function gaugeBar(ctx, x, y, w, frac, color, warnFrac = 0.22) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 14, 7); ctx.fill();
  const f = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = f < warnFrac ? '#ff4d2e' : color;
  if (f > 0.01) {
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(14, w * f), 14, 7); ctx.fill();
  }
}

export function drawCompassTape(ctx, headingDeg, targetBearingDeg) {
  panel(ctx, 390, 12, 500, 46);
  ctx.save();
  ctx.beginPath(); ctx.rect(398, 14, 484, 42); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 10) {
    const heading = ((Math.round(headingDeg / 10) * 10 + d) % 360 + 360) % 360;
    const x = 640 + (d - (headingDeg % 10)) * 4.1;
    const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
    ctx.fillStyle = names[heading] ? '#ffd23e' : '#ffffff';
    ctx.font = `bold ${names[heading] ? 19 : 14}px system-ui, sans-serif`;
    ctx.fillText(names[heading] || String(heading / 10).padStart(2, '0'), x, 42);
    ctx.fillRect(x - 1, 46, 2, 8);
  }
  if (targetBearingDeg !== null && targetBearingDeg !== undefined) {
    let rel = ((targetBearingDeg - headingDeg + 540) % 360) - 180;
    rel = Math.max(-58, Math.min(58, rel));
    const x = 640 + rel * 4.1;
    ctx.fillStyle = '#3ec6ff';
    ctx.beginPath();
    ctx.moveTo(x, 58); ctx.lineTo(x - 8, 44); ctx.lineTo(x + 8, 44);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(640, 12); ctx.lineTo(632, 24); ctx.lineTo(648, 24);
  ctx.closePath(); ctx.fill();
  ctx.textAlign = 'left';
}

export function drawFlightInstruments(ctx, s) {
  panel(ctx, 14, 112, 208, 252);
  label(ctx, 'ALTITUDE', 30, 140);
  label(ctx, `${Math.round(s.altitudeFt)} FT`, 30, 172, 30, '#ffffff');
  label(ctx, 'AIRSPEED', 30, 204);
  label(ctx, `${Math.round(s.speedKt)} KT`, 30, 236, 30, '#ffffff');
  label(ctx, 'HEADING', 30, 268);
  label(ctx, `${String(Math.round(s.headingDeg) % 360).padStart(3, '0')}°`, 30, 300, 30, '#ffffff');
  label(ctx, `VSI ${s.vsiFpm >= 0 ? '+' : ''}${Math.round(s.vsiFpm)} FPM`, 30, 330, 15, s.vsiFpm < -700 ? '#ff8a6b' : '#bfe9ff');
  label(ctx, 'THROTTLE', 30, 352, 12);
  gaugeBar(ctx, 118, 340, 88, s.throttle, '#ffd23e', 0);
}

export function drawSystemsGauges(ctx, s) {
  panel(ctx, 1058, 112, 208, 252);
  label(ctx, `FUEL ${Math.round(s.fuelKg)} KG`, 1074, 140, 15, '#ffffff');
  gaugeBar(ctx, 1074, 150, 176, s.fuelKg / s.aircraft.fuelKg, '#2fae5f');
  label(ctx, `WATER TANK ${Math.round(s.tankLitres)} L`, 1074, 192, 15, '#ffffff');
  gaugeBar(ctx, 1074, 202, 176, s.tankLitres / s.tankCapacity, '#2ea8e8', 0.08);
  const band = engineTempBand(s.engineTempC);
  label(ctx, `ENGINE ${Math.round(s.engineTempC)}°C ${band.label}`, 1074, 244, 15, band.color);
  gaugeBar(ctx, 1074, 254, 176, (s.engineTempC - 60) / 240, band.color, 0);
  label(ctx, `CROSSWIND ${s.crosswindKt >= 0 ? '+' : ''}${s.crosswindKt} KT`, 1074, 296, 15, '#ffffff');
  label(ctx, `WIND ${s.wind.totalKt} KT FROM ${s.wind.fromDeg}°`, 1074, 320, 13, '#bfe9ff');
  label(ctx, `CRAB ${s.crabDeg}°  ${s.crosswindSeverity}`, 1074, 342, 13, '#ffd23e');
}

export function drawDamagePanel(ctx, damageState) {
  panel(ctx, 14, 540, 238, 246);
  label(ctx, 'AIRFRAME DAMAGE', 30, 568, 15, '#ffd23e');
  DAMAGE_PARTS.forEach((part, i) => {
    const y = 592 + i * 27;
    const health = damageState.parts[part.id];
    label(ctx, part.name.toUpperCase(), 30, y, 13, '#ffffff');
    gaugeBar(ctx, 122, y - 11, 84, health / 100, health > 70 ? '#2fae5f' : '#ffb02e', 0.45);
    label(ctx, `${health}%`, 212, y, 13, health > 45 ? '#bfe9ff' : '#ff8a6b');
  });
}

export function drawObjectiveBanner(ctx, title, detail) {
  panel(ctx, 340, 66, 600, 58, 0.78);
  ctx.textAlign = 'center';
  label(ctx, title, 640, 92, 21, '#ffd23e');
  ctx.textAlign = 'center';
  label(ctx, detail, 640, 114, 14, '#ffffff', false);
  ctx.textAlign = 'left';
}

export function drawMiniMap(ctx, sortieNumber, planePos, targetPos) {
  const x = 1028, y = 540, w = 238, h = 246;
  panel(ctx, x, y, w, h);
  label(ctx, 'CINDERPINE — FIRE FRONTS', x + 14, y + 24, 13, '#ffd23e');
  const mx = (wx) => x + 14 + (wx / 100) * (w - 28);
  const my = (wy) => y + 36 + (wy / 84) * (h - 52);
  ctx.fillStyle = '#1d5c38';
  ctx.beginPath(); ctx.roundRect(x + 10, y + 32, w - 20, h - 44, 8); ctx.fill();
  for (const lake of LAKES) {
    ctx.fillStyle = '#2ea8e8';
    ctx.beginPath(); ctx.ellipse(mx(lake.x), my(lake.y), lake.r * 1.7, lake.r * 1.1, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const front of FIRE_FRONTS) {
    const head = frontHeadKm(front, sortieNumber);
    const grad = ctx.createRadialGradient(mx(head.x), my(head.y), 2, mx(head.x), my(head.y), head.radiusKm * 1.9);
    grad.addColorStop(0, 'rgba(255,77,46,0.95)');
    grad.addColorStop(0.6, 'rgba(255,138,26,0.65)');
    grad.addColorStop(1, 'rgba(255,138,26,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(mx(head.x), my(head.y), head.radiusKm * 1.9, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of seasonMapStatuses(sortieNumber)) {
    ctx.fillStyle = s.status === 'CLOSED' ? '#ff4d2e' : s.status === 'AT RISK' ? '#ffb02e' : '#ffffff';
    ctx.beginPath(); ctx.arc(mx(s.base.x), my(s.base.y), 4.5, 0, Math.PI * 2); ctx.fill();
  }
  if (targetPos) {
    ctx.strokeStyle = '#3ec6ff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(mx(targetPos.x), my(targetPos.y), 10, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(mx(planePos.x), my(planePos.y), 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0a2642'; ctx.lineWidth = 2; ctx.stroke();
}

export function drawRadioLines(ctx, radioLog) {
  const lines = radioLog.lines.slice(-3);
  if (!lines.length) return;
  panel(ctx, 266, 664, 748, 24 + lines.length * 24, 0.72);
  lines.forEach((line, i) => {
    label(ctx, `${line.stamp} ${line.from}:`, 282, 692 + i * 24, 14, '#9fd8ff');
    label(ctx, line.text, 282 + ctx.measureText(`${line.stamp} ${line.from}: `).width + 8, 692 + i * 24, 14, '#ffffff', false);
  });
}

export function drawControlsHint(ctx, text) {
  ctx.textAlign = 'center';
  label(ctx, text, 640, 790, 14, 'rgba(255,255,255,0.92)');
  ctx.textAlign = 'left';
}
