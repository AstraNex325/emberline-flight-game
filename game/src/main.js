// EMBERLINE main: season map -> takeoff -> scoop the lake -> drop on the
// fire line -> the smoke decision -> landing -> debrief with grade,
// recorder trace and refit shop. Keyboard and mouse, synthesized audio,
// career persisted in localStorage. ?shot=map|flight|decision|debrief
// stages deterministic scenes for screenshots.

import { AIRCRAFT, SORTIES, aircraftById, baseById, lakeByName, distanceKm, bearingDeg } from './data.js';
import { divertOptions, destinationCutOff, seasonMapStatuses } from './fireFront.js';
import { newDamageState, applyDamage, handlingPenalties } from './damageModel.js';
import { planSortieFuel, burnFuel } from './fuelPlan.js';
import { newTankState, updateScoop, dropWater, tankCapacityLitres, tankWeightPenalty } from './waterTank.js';
import { newEngineTempState, updateEngineTemperature, overheatDamagePerSecond } from './engineTemperature.js';
import { windAtSortie, crosswindComponentKt, crabAngleDeg, crosswindSeverity } from './crosswindModel.js';
import { buyRefit, shopChoices, sortiePayCredits } from './refitCatalog.js';
import { gradeLanding, landingDamageFromMetrics } from './landingGrade.js';
import { newFlightRecorder, recordSample, recordEvent } from './flightRecorder.js';
import { newCareer, loadCareer, saveCareer, evaluateFeats, logSortieResult } from './careerLog.js';
import { newRadioLog, radioCall, takeoffCall, frontWarningCall, townCall, scoopCall } from './radioLog.js';
import { applyTurnaround } from './maintenanceTurnaround.js';
import { createAudioEngine } from './audio.js';
import { drawSkyAndValley, drawLakeAhead, drawFireLine, drawRunwayAhead, drawSmokeWall, drawWaterBomber, VIEW_W, VIEW_H } from './render.js';
import { drawCompassTape, drawFlightInstruments, drawSystemsGauges, drawDamagePanel, drawObjectiveBanner, drawMiniMap, drawRadioLines, drawControlsHint } from './hud.js';
import { drawSeasonMapScreen, drawDecisionCard, drawDebriefScreen } from './screens.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const audio = createAudioEngine();

let career = loadCareer() || newCareer();
let damageState = newDamageState();
let screen = 'map';
let flight = null;
let debriefView = null;
let keys = {};
let mouse = { x: 640, y: 400, active: false };
let clock = 0;

function currentSortie() {
  return SORTIES[Math.min(career.sortieIndex, SORTIES.length - 1)];
}
function currentAircraft() { return aircraftById(career.aircraftId); }
function currentFuelPlan() { return planSortieFuel(currentSortie(), currentAircraft(), career.refitsOwned); }

function startSortie() {
  const sortie = currentSortie();
  const aircraft = currentAircraft();
  const plan = currentFuelPlan();
  const from = baseById(sortie.from);
  const lake = lakeByName(sortie.lake);
  flight = {
    sortie, aircraft, plan,
    phase: 'scoop',
    pos: { x: from.x, y: from.y },
    headingDeg: bearingDeg(from, lake),
    speedKt: aircraft.scoopKt + 34,
    altitudeFt: 850,
    throttle: 0.72,
    bank: 0, pitch: 0, vsiFpm: 0,
    fuelKg: plan.plannedUpliftKg,
    tank: newTankState(),
    engine: newEngineTempState(),
    recorder: newFlightRecorder(),
    radio: newRadioLog(),
    t: 0, scroll: 0, sampleTimer: 0,
    target: { x: lake.x, y: lake.y, name: lake.name },
    destBase: baseById(sortie.to),
    decision: null, decisionMade: false, inSmokeSeconds: 0,
    coveragePct: 0, droppingUntil: -1, townEvacuated: false,
    crosswindKt: 0, wind: windAtSortie(sortie, 0),
  };
  const call = takeoffCall(sortie, from.name, lake.name);
  radioCall(flight.radio, 0, call.from, call.text);
  recordEvent(flight.recorder, 0, 'TAKEOFF');
  screen = 'fly';
  audio.ensureStarted();
}

function objectiveText() {
  const f = flight;
  const distKm = Math.max(0, distanceKm(f.pos, f.target) - 1);
  if (f.phase === 'scoop') {
    return [`STAGE 1 — SCOOP ${f.sortie.lake.toUpperCase()}`, `Steer to the blue lake, descend below 120 ft at scoop speed · ${distKm.toFixed(1)} km · tank ${Math.round(f.tank.litres)} L`];
  }
  if (f.phase === 'drop') {
    return [`STAGE 1 — DROP ON THE ${baseById(f.sortie.fireAt).name.toUpperCase()} FIRE LINE`, `Line up on the flames, press SPACE to drop · ${distKm.toFixed(1)} km · mind crosswind drift`];
  }
  return [`STAGE 2 — LAND AT ${f.destBase.name.toUpperCase()}`, `Descend to the strip, touchdown under 130 kt · ${distKm.toFixed(1)} km · runway ${f.destBase.runwayM} m`];
}

function triggerDecisionIfNeeded() {
  const f = flight;
  if (f.decisionMade || !f.sortie.decision) return;
  const cut = destinationCutOff(f.sortie, f.sortie.n);
  if (!cut.cutOff) return;
  f.decision = divertOptions(f.sortie, f.sortie.n, f.aircraft, f.fuelKg);
  const call = frontWarningCall(cut.threat || 'The front', f.destBase.name);
  radioCall(f.radio, f.t, call.from, call.text);
  audio.warningTone();
  screen = 'decision';
}

function resolveDecision(choice) {
  const f = flight;
  const options = f.decision;
  f.decisionMade = true;
  if (choice === 1) {
    career.pushThroughs += 1;
    applyDamage(damageState, options.pushThrough.damage, 'smoke wall', career.refitsOwned);
    f.engine.tempC += options.pushThrough.engineTempRiseC;
    f.inSmokeSeconds = 26;
    f.decisionLine = `Pushed through smoke to ${options.dest.name}: damage taken, engine +${options.pushThrough.engineTempRiseC}°C.`;
    recordEvent(f.recorder, f.t, 'SMOKE PUSH');
    radioCall(f.radio, f.t, 'Emberline', `Pushing through the smoke to ${options.dest.name}. Hold on down there.`);
  } else {
    career.diverts += 1;
    f.fuelKg = Math.max(0, f.fuelKg - options.divert.extraFuelKg);
    f.destBase = options.divertBase;
    f.target = { x: f.destBase.x, y: f.destBase.y, name: f.destBase.name };
    f.townEvacuated = Math.random() < options.divert.townEvacuateChance;
    f.decisionLine = `Diverted to ${options.divertBase.name}: −${options.divert.extraFuelKg} kg fuel, ${options.dest.name} ${f.townEvacuated ? 'evacuated' : 'held on'}.`;
    recordEvent(f.recorder, f.t, 'DIVERT');
    radioCall(f.radio, f.t, 'Emberline', `Diverting to ${options.divertBase.name}. Sorry, ${options.dest.name} — we will be back.`);
  }
  screen = 'fly';
}

function finishSortie() {
  const f = flight;
  const wind = windAtSortie(f.sortie, f.t);
  const crosswind = crosswindComponentKt(wind, f.headingDeg);
  const metrics = {
    sinkFpm: Math.round(Math.max(60, Math.abs(Math.min(0, f.vsiFpm)) + 90)),
    centrelineM: Math.round(Math.abs(Math.sin(f.bank * 2.2)) * 11 + Math.abs(crosswind) * 0.7),
    touchdownKt: Math.round(f.speedKt),
    targetKt: 96,
    crosswindKt: Math.round(crosswind),
    stripUsedPct: Math.round(38 + Math.max(0, f.speedKt - 96) * 1.1),
    bounces: f.vsiFpm < -780 ? 1 : 0,
  };
  const grade = gradeLanding(metrics);
  applyDamage(damageState, landingDamageFromMetrics(metrics), 'landing', career.refitsOwned);
  const townSaved = !f.townEvacuated && f.coveragePct >= 32;
  const pay = sortiePayCredits(grade.score, f.coveragePct, townSaved, career.refitsOwned);
  career.credits += pay;
  career.sortiesFlown += 1;
  career.drops += f.tank.drops;
  career.scoops += Math.max(1, f.tank.scoops);
  career.litresDropped += f.tank.litresDropped;
  career.grades.push(grade.score);
  career.bestGrade = Math.max(career.bestGrade, grade.score);
  career.maxEngineTemp = Math.max(career.maxEngineTemp, Math.round(f.engine.maxTempC));
  if (Math.abs(crosswind) >= 8) career.crosswindLandings += 1;
  if (townSaved) career.townsSaved += 1;
  if (f.townEvacuated) career.townsEvacuated += 1;
  career.basesSeenClosed = Math.max(career.basesSeenClosed,
    seasonMapStatuses(f.sortie.n).filter((s) => s.status === 'CLOSED').length);
  const clean = damageState.events.length === 0;
  if (clean) career.cleanSorties += 1;
  recordEvent(f.recorder, f.t, 'TOUCHDOWN');
  const town = townCall(baseById(f.sortie.fireAt).name, townSaved);
  logSortieResult(career, `Sortie ${f.sortie.n}: grade ${grade.letter} (${grade.score}), drop ${f.coveragePct}%, ${townSaved ? baseById(f.sortie.fireAt).name + ' saved' : 'town not saved'}, +${pay} cr.`);
  const newFeats = evaluateFeats(career);
  for (const feat of newFeats) logSortieResult(career, `Feat earned: ${feat.name}.`);
  if (newFeats.length) audio.featChime();
  audio.touchdownThump();
  const seasonOver = career.sortieIndex >= SORTIES.length - 1;
  debriefView = {
    career,
    recorder: f.recorder,
    shop: shopChoices(career, 4),
    result: {
      sortieN: f.sortie.n,
      landedAt: f.destBase.name,
      headline: town.text,
      pay, grade, metrics,
      coveragePct: f.coveragePct,
      litresDropped: f.tank.litresDropped,
      fuelLeftKg: Math.round(f.fuelKg),
      decisionLine: f.decisionLine || 'No front decision this sortie — the valley let you through.',
      seasonOver,
    },
  };
  career.sortieIndex = Math.min(career.sortieIndex + 1, SORTIES.length - 1);
  saveCareer(career);
  screen = 'debrief';
}

function updateFlight(dt) {
  const f = flight;
  f.t += dt;
  const penalties = handlingPenalties(damageState);
  const weight = tankWeightPenalty(f.tank, f.aircraft);
  let bankInput = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  let pitchInput = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
  if (mouse.active && bankInput === 0 && pitchInput === 0) {
    bankInput = Math.max(-1, Math.min(1, (mouse.x - 640) / 330));
    pitchInput = Math.max(-1, Math.min(1, (430 - mouse.y) / 300));
  }
  f.bank += (bankInput - f.bank) * Math.min(1, dt * 3.2);
  f.pitch += (pitchInput * 0.85 - f.pitch) * Math.min(1, dt * 2.6);
  if (keys.KeyR || keys.ShiftLeft) f.throttle = Math.min(1, f.throttle + dt * 0.55);
  if (keys.KeyF) f.throttle = Math.max(0.18, f.throttle - dt * 0.55);
  const targetSpeed = (52 + f.throttle * (f.aircraft.cruiseKt + 34 - 52)) * penalties.thrustFactor;
  f.speedKt += (targetSpeed - f.speedKt) * Math.min(1, dt * 0.7);
  f.headingDeg = (f.headingDeg + f.bank * 26 * penalties.rollFactor * dt + 360) % 360;
  const climb = f.pitch * 1500 * weight.climbFactor + (f.throttle - 0.55) * 620;
  f.vsiFpm = climb;
  f.altitudeFt = Math.max(24, Math.min(4200, f.altitudeFt + climb / 60 * dt));
  const kmPerSec = f.speedKt * 0.0062;
  const rad = f.headingDeg * Math.PI / 180;
  f.pos.x = Math.max(2, Math.min(98, f.pos.x + Math.sin(rad) * kmPerSec * dt / 1.2));
  f.pos.y = Math.max(2, Math.min(82, f.pos.y - Math.cos(rad) * kmPerSec * dt / 1.2));
  f.scroll += dt * f.speedKt / 90;
  f.fuelKg = burnFuel(f.fuelKg, f.throttle, dt * 3.2 * weight.burnFactor, f.aircraft);
  if (f.tank.litres > 0) f.tank.litres = Math.max(0, f.tank.litres - penalties.tankLeakLitresPerMin / 60 * dt);
  f.wind = windAtSortie(f.sortie, f.t);
  f.crosswindKt = crosswindComponentKt(f.wind, f.headingDeg);
  const inSmoke = f.inSmokeSeconds > 0;
  if (inSmoke) f.inSmokeSeconds -= dt;
  updateEngineTemperature(f.engine, f.throttle, inSmoke, f.speedKt, damageState.parts, career.refitsOwned, dt);
  const overheat = overheatDamagePerSecond(f.engine.tempC);
  if (overheat > 0) applyDamage(damageState, { engine: overheat * dt }, 'overheat', career.refitsOwned);
  f.sampleTimer -= dt;
  if (f.sampleTimer <= 0) {
    f.sampleTimer = 0.5;
    recordSample(f.recorder, f.t, f.altitudeFt, f.speedKt, f.tank.litres, f.engine.tempC);
  }
  audio.setFlightSound(f.throttle, f.speedKt, f.tank.scooping);

  const distKm = distanceKm(f.pos, f.target);
  if (f.phase === 'scoop') {
    const lake = lakeByName(f.sortie.lake);
    const overLake = distanceKm(f.pos, lake) < lake.r * 1.2;
    const wasScooping = f.tank.scooping;
    updateScoop(f.tank, f.aircraft, career.refitsOwned, overLake, f.altitudeFt, f.speedKt, dt);
    if (f.tank.scooping && !wasScooping) recordEvent(f.recorder, f.t, 'SCOOP');
    if (f.tank.litres >= tankCapacityLitres(f.aircraft, career.refitsOwned) * 0.86) {
      const fire = baseById(f.sortie.fireAt);
      f.phase = 'drop';
      f.target = { x: fire.x, y: fire.y, name: fire.name };
      const call = scoopCall(f.sortie.lake);
      radioCall(f.radio, f.t, call.from, call.text);
      audio.radioSquelch();
    }
  } else if (f.phase === 'drop') {
    if ((keys.Space && distKm < 9) || distKm < 2.2) doDrop();
  } else if (f.phase === 'land') {
    if (distKm < 3.4 && f.altitudeFt < 170 && f.speedKt < 138) finishSortie();
    else if (distKm < 1.6 && f.altitudeFt < 320) { f.altitudeFt = 170; }
  }
}

function doDrop() {
  const f = flight;
  const result = dropWater(f.tank, f.crosswindKt, f.altitudeFt, career.refitsOwned);
  f.coveragePct = result.coveragePct;
  f.droppingUntil = f.t + 2.4;
  recordEvent(f.recorder, f.t, 'DROP');
  radioCall(f.radio, f.t, 'Spotter', `Drop away — ${result.dropped} litres, coverage ${result.coveragePct}%, drift ${result.driftM} m.`);
  audio.dropWhoosh();
  f.phase = 'land';
  f.target = { x: f.destBase.x, y: f.destBase.y, name: f.destBase.name };
  triggerDecisionIfNeeded();
}

function drawFlight() {
  const f = flight;
  const view = { pitch: f.pitch, bank: f.bank, t: f.t, scroll: f.scroll };
  const horizonY = drawSkyAndValley(ctx, view);
  const distKm = distanceKm(f.pos, f.target);
  const closeness = Math.max(0, Math.min(1, 1 - distKm / 26));
  if (f.phase === 'scoop') drawLakeAhead(ctx, horizonY, f.sortie.lake, closeness);
  else if (f.phase === 'drop') drawFireLine(ctx, horizonY, `${baseById(f.sortie.fireAt).name} fire line`, closeness, f.t);
  else drawRunwayAhead(ctx, horizonY, `${f.destBase.name} · runway ${f.destBase.runwayM} m`, closeness, f.crosswindKt);
  if (screen === 'decision' || f.inSmokeSeconds > 0) {
    drawSmokeWall(ctx, horizonY, f.t, career.refitsOwned.includes('smoke-radar'));
  }
  drawWaterBomber(ctx, f.aircraft, {
    ...view,
    dropping: f.t < f.droppingUntil,
    scooping: f.tank.scooping,
  });
  drawCompassTape(ctx, f.headingDeg, bearingDeg(f.pos, f.target));
  const [title, detail] = objectiveText();
  drawObjectiveBanner(ctx, title, detail);
  drawFlightInstruments(ctx, f);
  drawSystemsGauges(ctx, {
    ...f,
    tankLitres: f.tank.litres,
    tankCapacity: tankCapacityLitres(f.aircraft, career.refitsOwned),
    engineTempC: f.engine.tempC,
    crabDeg: crabAngleDeg(f.crosswindKt, f.speedKt),
    crosswindSeverity: crosswindSeverity(f.crosswindKt),
  });
  drawDamagePanel(ctx, damageState);
  drawMiniMap(ctx, f.sortie.n, f.pos, f.target);
  drawRadioLines(ctx, f.radio);
  drawControlsHint(ctx, '←→ bank · ↑↓ pitch · R/F throttle · SPACE drop · mouse steers · follow the blue compass marker');
  if (screen === 'decision' && f.decision) drawDecisionCard(ctx, f.decision, f.sortie);
}

function draw() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (screen === 'map') {
    drawSeasonMapScreen(ctx, { career, sortie: currentSortie(), fuelPlan: currentFuelPlan(), damageState });
  } else if (screen === 'debrief') {
    drawDebriefScreen(ctx, debriefView);
  } else {
    drawFlight();
  }
}

// ---- deterministic screenshot staging ----
function stageShot(name) {
  career = newCareer();
  career.credits = 640;
  career.refitsOwned = ['scoop-probes', 'radial-shutters', 'gps-plotter'];
  career.featsEarned = ['first-drop', 'full-tank', 'greased', 'town-saver', 'lake-rat'];
  career.townsSaved = 2;
  career.grades = [88, 79, 91];
  career.bestGrade = 91;
  career.log = [
    'Season opens over the Cinderpine valleys. Three fronts on the board.',
    'Sortie 1: grade A (88), drop 74%, Cinderford saved, +412 cr.',
    'Sortie 2: grade B (79), drop 63%, Pinewatch saved, +356 cr.',
    'Sortie 3: grade S (91), pushed through smoke to Ashgrove, +488 cr.',
  ];
  damageState = newDamageState();
  damageState.parts = { engine: 86, prop: 78, wings: 92, tail: 88, floats: 81, tank: 95, avionics: 90 };
  if (name === 'map') {
    career.sortieIndex = 3;
    screen = 'map';
    return;
  }
  career.sortieIndex = name === 'decision' ? 4 : 2;
  startSortie();
  const f = flight;
  f.t = 96;
  if (name === 'flight') {
    f.phase = 'scoop';
    f.altitudeFt = 84;
    f.speedKt = 86;
    f.headingDeg = 128;
    f.bank = 0.32;
    f.pitch = 0.08;
    f.throttle = 0.84;
    f.vsiFpm = -120;
    f.tank.litres = 1980;
    f.tank.scooping = true;
    f.fuelKg = 1120;
    f.engine.tempC = 214;
    f.pos = { x: 56, y: 40 };
    f.target = { x: 62, y: 44, name: 'Heronmere' };
    f.crosswindKt = 8.6;
    f.wind = { steadyKt: 12, gustKt: 1.8, totalKt: 13.8, fromDeg: 238 };
    radioCall(f.radio, 88, 'Spotter', 'On the water, Emberline. Scoop speed good, tank filling.');
    radioCall(f.radio, 94, 'Fire Lookout', 'Ashgrove Front is leaning on the schoolhouse line.');
  } else if (name === 'decision') {
    f.phase = 'land';
    f.altitudeFt = 1450;
    f.speedKt = 112;
    f.headingDeg = 64;
    f.bank = -0.12;
    f.pitch = 0.05;
    f.throttle = 0.68;
    f.vsiFpm = 240;
    f.fuelKg = 780;
    f.engine.tempC = 206;
    f.coveragePct = 71;
    f.tank.litres = 0;
    f.pos = { x: 68, y: 34 };
    f.crosswindKt = 11.4;
    f.wind = { steadyKt: 15, gustKt: 2.2, totalKt: 17.2, fromDeg: 292 };
    f.decision = divertOptions(f.sortie, f.sortie.n, f.aircraft, f.fuelKg);
    radioCall(f.radio, 90, 'Fire Lookout', 'Tallpine Front just cut the road. Smoke wall on your nose — your call, pilot.');
    screen = 'decision';
  } else if (name === 'debrief') {
    for (let i = 0; i <= 60; i++) {
      const t = i * 3;
      const alt = i < 8 ? 200 + i * 160 : i < 20 ? 1500 - (i - 8) * 110 : i < 34 ? 300 + (i - 20) * 90 : Math.max(60, 1560 - (i - 34) * 58);
      recordSample(f.recorder, t, alt, 84 + Math.sin(i * 0.6) * 26, i < 14 ? i * 220 : i < 22 ? 3200 : 0, 178 + i * 0.9);
    }
    recordEvent(f.recorder, 6, 'TAKEOFF');
    recordEvent(f.recorder, 42, 'SCOOP');
    recordEvent(f.recorder, 66, 'DROP');
    recordEvent(f.recorder, 96, 'SMOKE PUSH');
    recordEvent(f.recorder, 178, 'TOUCHDOWN');
    career.sortiesFlown = 3;
    career.drops = 3;
    career.scoops = 3;
    career.litresDropped = 9400;
    debriefView = {
      career,
      recorder: f.recorder,
      shop: shopChoices(career, 4),
      result: {
        sortieN: 3,
        landedAt: 'Ashgrove',
        headline: 'We saw the drop from the school roof. We are staying. Thank you.',
        pay: 488,
        grade: gradeLanding({ sinkFpm: 210, centrelineM: 3, touchdownKt: 98, targetKt: 96, crosswindKt: 11, stripUsedPct: 46, bounces: 0 }),
        metrics: { sinkFpm: 210, centrelineM: 3, touchdownKt: 98, crosswindKt: 11, stripUsedPct: 46 },
        coveragePct: 71,
        litresDropped: 3200,
        fuelLeftKg: 612,
        decisionLine: 'Pushed through smoke to Ashgrove: damage taken, engine +46°C. Town saved.',
        seasonOver: false,
      },
    };
    screen = 'debrief';
  }
}

window.addEventListener('keydown', (event) => {
  keys[event.code] = true;
  audio.ensureStarted();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  if (screen === 'map') {
    const pick = { KeyA: 0, KeyB: 1, KeyC: 2 }[event.code];
    if (pick !== undefined) {
      career.aircraftId = AIRCRAFT[pick].id;
      saveCareer(career);
    }
    if (event.code === 'Enter') startSortie();
  } else if (screen === 'decision') {
    if (event.code === 'Digit1') resolveDecision(1);
    if (event.code === 'Digit2') resolveDecision(2);
  } else if (screen === 'debrief') {
    const pick = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[event.code];
    if (pick !== undefined && debriefView.shop[pick]) {
      const bought = buyRefit(career, debriefView.shop[pick].id);
      if (bought.ok) {
        logSortieResult(career, `Refit fitted: ${bought.refit.name} (−${bought.refit.cost} cr).`);
        debriefView.shop = shopChoices(career, 4);
        saveCareer(career);
      }
    }
    if (event.code === 'Enter') {
      if (debriefView.result.seasonOver) {
        career = newCareer();
        damageState = newDamageState();
      } else {
        applyTurnaround(damageState, career, career.refitsOwned);
        damageState.events = [];
      }
      saveCareer(career);
      screen = 'map';
    }
  }
});
window.addEventListener('keyup', (event) => { keys[event.code] = false; });
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width * VIEW_W;
  mouse.y = (event.clientY - rect.top) / rect.height * VIEW_H;
  mouse.active = true;
});
canvas.addEventListener('click', () => {
  audio.ensureStarted();
  if (screen === 'map') startSortie();
});

if (shotMode) stageShot(shotMode);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  clock += dt;
  if (screen === 'fly' && !shotMode) updateFlight(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__emberReady = true;
