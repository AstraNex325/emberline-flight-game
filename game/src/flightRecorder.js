// flightRecorder: samples altitude, speed, tank and engine temperature
// through the sortie and draws the trace on the debrief, with event marks
// for scoop, drop, the smoke decision and touchdown.

export function newFlightRecorder() {
  return { samples: [], events: [], startedAt: 0 };
}

export function recordSample(recorder, tSeconds, altitudeFt, speedKt, tankLitres, engineTempC) {
  recorder.samples.push({
    t: Math.round(tSeconds * 10) / 10,
    alt: Math.round(altitudeFt),
    spd: Math.round(speedKt),
    tank: Math.round(tankLitres),
    temp: Math.round(engineTempC),
  });
  if (recorder.samples.length > 900) recorder.samples.splice(0, recorder.samples.length - 900);
}

export function recordEvent(recorder, tSeconds, label) {
  recorder.events.push({ t: Math.round(tSeconds * 10) / 10, label });
}

export function recorderSummary(recorder) {
  const s = recorder.samples;
  if (!s.length) return { durationS: 0, maxAltFt: 0, maxSpeedKt: 0, maxTempC: 0, minAltFt: 0 };
  return {
    durationS: s[s.length - 1].t,
    maxAltFt: Math.max(...s.map((x) => x.alt)),
    minAltFt: Math.min(...s.map((x) => x.alt)),
    maxSpeedKt: Math.max(...s.map((x) => x.spd)),
    maxTempC: Math.max(...s.map((x) => x.temp)),
  };
}

export function drawRecorderTrace(ctx, recorder, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = '#0e2a4a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x, y + h * i / 4); ctx.lineTo(x + w, y + h * i / 4); ctx.stroke();
  }
  const s = recorder.samples;
  if (s.length > 1) {
    const tMax = Math.max(1, s[s.length - 1].t);
    const altMax = Math.max(600, ...s.map((p) => p.alt));
    const trace = (pick, max, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.beginPath();
      s.forEach((p, i) => {
        const px = x + (p.t / tMax) * w;
        const py = y + h - 6 - (pick(p) / max) * (h - 16);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    };
    trace((p) => p.alt, altMax, '#3ec6ff');
    trace((p) => p.spd, 180, '#ffd23e');
    trace((p) => p.temp, 300, '#ff7a1a');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    for (const ev of recorder.events) {
      const px = x + (ev.t / tMax) * w;
      ctx.fillRect(px, y + 4, 2, h - 8);
      ctx.save();
      ctx.translate(px + 4, y + h - 8);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(ev.label, 0, 0);
      ctx.restore();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('ALT', x + 8, y + 16);
  ctx.fillStyle = '#ffd23e'; ctx.fillText('SPD', x + 44, y + 16);
  ctx.fillStyle = '#ff9a4d'; ctx.fillText('ENG TEMP', x + 80, y + 16);
  ctx.restore();
}
