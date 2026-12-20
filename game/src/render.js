// render: bright daytime chase view over the Cinderpine valleys — blue sky,
// green pine ridges, a blue scoop lake, orange fire line and smoke wall,
// and the water-bomber large in frame with props, floats and tank doors.

export const VIEW_W = 1280;
export const VIEW_H = 800;

function ridge(ctx, horizonY, amp, color, seed, scroll) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 40);
  for (let x = 0; x <= VIEW_W; x += 32) {
    const y = horizonY - Math.abs(Math.sin((x + scroll * 0.4) * 0.008 + seed)) * amp
      - Math.sin((x + scroll * 0.4) * 0.021 + seed * 3) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, horizonY + 40);
  ctx.closePath();
  ctx.fill();
}

export function drawSkyAndValley(ctx, view) {
  const horizonY = 318 + view.pitch * 90;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 60);
  sky.addColorStop(0, '#4aa8f0');
  sky.addColorStop(0.65, '#9fd8ff');
  sky.addColorStop(1, '#e8f7ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, horizonY + 60);
  // sun and clouds
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath(); ctx.arc(1130, 92, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,201,0.35)';
  ctx.beginPath(); ctx.arc(1130, 92, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + view.t * 7) % 1500) - 110;
    const cy = 58 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ridge(ctx, horizonY - 58, 74, '#7fb6d9', 1.7, view.scroll);
  ridge(ctx, horizonY - 26, 58, '#4f9e6e', 4.2, view.scroll * 1.6);
  ridge(ctx, horizonY + 6, 40, '#2f7d4a', 8.9, view.scroll * 2.4);
  // valley floor with perspective bands
  const floor = ctx.createLinearGradient(0, horizonY, 0, VIEW_H);
  floor.addColorStop(0, '#79c46a');
  floor.addColorStop(1, '#3d9950');
  ctx.fillStyle = floor;
  ctx.fillRect(0, horizonY + 18, VIEW_W, VIEW_H - horizonY);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, horizonY + 18, VIEW_W, VIEW_H - horizonY); ctx.clip();
  for (let i = 0; i < 14; i++) {
    const depth = ((i / 14) + (view.scroll % 1)) % 1;
    const y = horizonY + 24 + depth * depth * (VIEW_H - horizonY);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,220,0.10)' : 'rgba(20,90,40,0.13)';
    ctx.fillRect(0, y, VIEW_W, 3 + depth * 26);
  }
  // pine trees rushing past, bigger as they near
  for (let i = 0; i < 90; i++) {
    const lane = ((i * 197.3) % 1280) - 640;
    const depth = ((i * 0.618 + view.scroll * 0.55) % 1);
    const scale = 0.12 + depth * depth * 1.5;
    const x = 640 + lane * (0.25 + depth * 1.7) + view.bank * -depth * 130;
    const y = horizonY + 30 + depth * depth * (VIEW_H - horizonY - 10);
    if (Math.abs(x - 640) < 90 && depth > 0.72) continue;
    drawPine(ctx, x, y, 46 * scale, depth);
  }
  ctx.restore();
  return horizonY;
}

function drawPine(ctx, x, y, h, depth) {
  ctx.fillStyle = depth > 0.6 ? '#14532d' : '#1e6b3c';
  for (let tier = 0; tier < 3; tier++) {
    const w = h * (0.62 - tier * 0.15);
    const ty = y - h * tier * 0.3;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x, ty - h * 0.52);
    ctx.lineTo(x + w / 2, ty);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(x - h * 0.045, y - 2, h * 0.09, h * 0.16);
}

export function drawLakeAhead(ctx, horizonY, label, closeness) {
  const cy = horizonY + 150 + closeness * 190;
  const rx = 300 + closeness * 330;
  const ry = 52 + closeness * 96;
  const grad = ctx.createRadialGradient(640, cy, 30, 640, cy, rx);
  grad.addColorStop(0, '#8fe3ff');
  grad.addColorStop(0.7, '#2ea8e8');
  grad.addColorStop(1, '#1577c4');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(640, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(640, cy, rx * 0.86, ry * 0.72, 0, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(640, cy, rx * (0.3 + i * 0.14), ry * (0.3 + i * 0.14), 0, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label.toUpperCase(), 880, cy + 6);
  ctx.textAlign = 'left';
}

export function drawFireLine(ctx, horizonY, label, closeness, t) {
  const cy = horizonY + 128 + closeness * 170;
  ctx.save();
  // scorched band then bright flame front
  ctx.fillStyle = 'rgba(70,45,30,0.55)';
  ctx.beginPath(); ctx.ellipse(640, cy + 26, 520, 62, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const fx = 190 + i * 20 + Math.sin(i * 7.3) * 7;
    const fh = (44 + Math.sin(t * 6 + i * 1.7) * 15 + (i % 5) * 7) * (0.7 + closeness * 0.7);
    const grad = ctx.createLinearGradient(0, cy + 22, 0, cy + 22 - fh);
    grad.addColorStop(0, '#ff4d2e');
    grad.addColorStop(0.55, '#ff8a1a');
    grad.addColorStop(1, '#ffd23e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx - 13, cy + 24);
    ctx.quadraticCurveTo(fx, cy + 20 - fh, fx + 13, cy + 24);
    ctx.closePath(); ctx.fill();
  }
  // bright smoke columns rising into blue sky
  for (let i = 0; i < 9; i++) {
    const sx = 250 + i * 98;
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = `rgba(245,240,235,${0.5 - j * 0.1})`;
      ctx.beginPath();
      ctx.arc(sx + Math.sin(t * 0.8 + i + j) * 14 + j * 16, cy - 40 - j * 44, 30 + j * 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label.toUpperCase(), 640, cy + 104);
  ctx.textAlign = 'left';
  ctx.restore();
}

export function drawRunwayAhead(ctx, horizonY, label, closeness, crosswindKt) {
  const topY = horizonY + 66 + closeness * 40;
  const botY = VIEW_H - 8;
  const topHalf = 34 + closeness * 30;
  const botHalf = 250 + closeness * 130;
  const shift = crosswindKt * 3;
  ctx.fillStyle = '#5b6670';
  ctx.beginPath();
  ctx.moveTo(640 - topHalf + shift * 0.2, topY);
  ctx.lineTo(640 + topHalf + shift * 0.2, topY);
  ctx.lineTo(640 + botHalf + shift, botY);
  ctx.lineTo(640 - botHalf + shift, botY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 7; i++) {
    const d = i / 7;
    const y = topY + (botY - topY) * d * d;
    const w = 3 + d * 13;
    ctx.fillRect(640 - w / 2 + shift * d, y, w, 5 + d * 30);
  }
  // threshold bars + PAPI lights
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    ctx.fillRect(640 + i * topHalf * 0.24 - 3, topY + 8, 6, 16);
  }
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i < 2 ? '#ffffff' : '#ff4d2e';
    ctx.beginPath(); ctx.arc(640 - topHalf - 34, topY + 16 + i * 13, 5, 0, Math.PI * 2); ctx.fill();
  }
  // town beside the strip
  drawTown(ctx, 958, topY + 66, 1 + closeness * 0.7);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label.toUpperCase(), 640, topY - 16);
  ctx.textAlign = 'left';
}

export function drawTown(ctx, x, y, scale) {
  const houses = [[0, 0, '#fff3d6', '#c0392b'], [52, 14, '#ffe8ec', '#7d3c98'], [-54, 18, '#e8f6ff', '#20509e'], [24, 40, '#fff8e1', '#b9770e'], [-26, 46, '#eafaf1', '#1e8449']];
  for (const [dx, dy, wall, roof] of houses) {
    const hx = x + dx * scale, hy = y + dy * scale, w = 42 * scale, h = 30 * scale;
    ctx.fillStyle = wall;
    ctx.fillRect(hx - w / 2, hy, w, h);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(hx - w / 2 - 4 * scale, hy);
    ctx.lineTo(hx, hy - 18 * scale);
    ctx.lineTo(hx + w / 2 + 4 * scale, hy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c4a63';
    ctx.fillRect(hx - 5 * scale, hy + 12 * scale, 10 * scale, 18 * scale);
  }
}

export function drawSmokeWall(ctx, horizonY, t, radarFitted) {
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const x = 60 + i * 48;
    const baseY = horizonY + 120;
    for (let j = 0; j < 7; j++) {
      const r = 70 - j * 6;
      ctx.fillStyle = j % 2 ? 'rgba(238,232,226,0.88)' : 'rgba(214,205,196,0.9)';
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 0.9 + i * 1.3 + j) * 16, baseY - j * 52, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // ember glow at the base of the wall
    ctx.fillStyle = 'rgba(255,122,26,0.75)';
    ctx.beginPath(); ctx.ellipse(x, baseY + 44, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (radarFitted) {
    ctx.strokeStyle = '#3ec6ff';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(560, horizonY + 30, 160, 150);
    ctx.setLineDash([]);
    ctx.fillStyle = '#3ec6ff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RADAR: RUNWAY', 640, horizonY + 22);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

export function drawWaterBomber(ctx, aircraft, view) {
  const cx = 640 + view.bank * 46;
  const cy = 556 - view.pitch * 66 + Math.sin(view.t * 2.2) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(view.bank * 0.34);
  const body = aircraft.color;
  const accent = aircraft.accent;
  // water drop stream
  if (view.dropping) {
    const grad = ctx.createLinearGradient(0, 40, 0, 240);
    grad.addColorStop(0, 'rgba(160,225,255,0.95)');
    grad.addColorStop(1, 'rgba(160,225,255,0.05)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-34, 42); ctx.lineTo(34, 42); ctx.lineTo(96, 244); ctx.lineTo(-96, 244);
    ctx.closePath(); ctx.fill();
  }
  if (view.scooping) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 22; i++) {
      const px = -150 + (i * 67 % 300);
      const py = 96 + Math.sin(view.t * 18 + i * 2.4) * 16 + (i % 4) * 12;
      ctx.beginPath(); ctx.arc(px, py, 5 + (i % 3) * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // main wing (high wing, slight dihedral)
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-308, -52); ctx.lineTo(-58, -86); ctx.lineTo(58, -86); ctx.lineTo(308, -52);
  ctx.lineTo(296, -26); ctx.lineTo(52, -54); ctx.lineTo(-52, -54); ctx.lineTo(-296, -26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-308, -54, 66, 26);
  ctx.fillRect(242, -54, 66, 26);
  // navigation lights
  ctx.fillStyle = '#ff4d2e';
  ctx.beginPath(); ctx.arc(-302, -40, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2fae5f';
  ctx.beginPath(); ctx.arc(302, -40, 7, 0, Math.PI * 2); ctx.fill();
  // engine nacelles + spinning props
  for (const side of [-1, 1]) {
    const ex = side * 138;
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.ellipse(ex, -52, 30, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(30,40,55,0.30)';
    ctx.beginPath(); ctx.ellipse(ex, -64, 17, 74, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(ex, -64, 17, 74, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#22303f';
    ctx.beginPath(); ctx.arc(ex, -64, 9, 0, Math.PI * 2); ctx.fill();
  }
  // fuselage
  const hullGrad = ctx.createLinearGradient(0, -96, 0, 62);
  hullGrad.addColorStop(0, '#ffffff');
  hullGrad.addColorStop(0.45, body);
  hullGrad.addColorStop(1, accent);
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(52, -104, 56, -30);
  ctx.quadraticCurveTo(58, 34, 30, 58);
  ctx.lineTo(-30, 58);
  ctx.quadraticCurveTo(-58, 34, -56, -30);
  ctx.quadraticCurveTo(-52, -104, 0, -118);
  ctx.closePath(); ctx.fill();
  // canopy glass
  ctx.fillStyle = '#173a56';
  ctx.beginPath(); ctx.ellipse(0, -88, 34, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,225,255,0.85)';
  ctx.beginPath(); ctx.ellipse(-11, -96, 15, 10, -0.5, 0, Math.PI * 2); ctx.fill();
  // cheatline + registration
  ctx.fillStyle = accent;
  ctx.fillRect(-56, -18, 112, 13);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERLINE', 0, 14);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(aircraft.name.toUpperCase(), 0, 40);
  ctx.textAlign = 'left';
  // tail fin + tailplane
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-8, 52); ctx.lineTo(0, 24); ctx.lineTo(8, 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-118, 34); ctx.lineTo(-20, 22); ctx.lineTo(20, 22); ctx.lineTo(118, 34);
  ctx.lineTo(108, 50); ctx.lineTo(-108, 50);
  ctx.closePath(); ctx.fill();
  // floats on struts
  for (const side of [-1, 1]) {
    const fx = side * 104;
    ctx.strokeStyle = '#3a4a5a';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(side * 44, 34); ctx.lineTo(fx, 88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 20, 52); ctx.lineTo(fx, 88); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(fx - 15, 84); ctx.lineTo(fx + 15, 84); ctx.lineTo(fx + 9, 116); ctx.lineTo(fx - 9, 116);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx - 15, 84, 30, 8);
  }
  // tank doors
  ctx.fillStyle = '#22303f';
  ctx.fillRect(-30, 52, 60, 10);
  ctx.restore();
}
