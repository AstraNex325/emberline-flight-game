// EMBERLINE season data: the Cinderpine valleys, their 9 bases and towns,
// 3 advancing wildfire fronts, 8 sorties of 2 stages, 3 water-bomber
// aircraft, 18 refits and 20 career feats. Every count in the title is
// read from these tables, never hard-coded in the UI.

export const VALLEY = { name: 'Cinderpine Valleys', widthKm: 120, heightKm: 84 };

export const BASES = [
  { id: 'emberfall', name: 'Emberfall Field', kind: 'base', x: 18, y: 62, runwayM: 1400, lake: 'Mirror Lake' },
  { id: 'pinewatch', name: 'Pinewatch Strip', kind: 'base', x: 34, y: 40, runwayM: 950, lake: 'Slate Tarn' },
  { id: 'cinderford', name: 'Cinderford', kind: 'town', x: 47, y: 58, runwayM: 1100, lake: 'Mirror Lake' },
  { id: 'ashgrove', name: 'Ashgrove', kind: 'town', x: 58, y: 34, runwayM: 800, lake: 'Heronmere' },
  { id: 'smokebend', name: 'Smokebend Field', kind: 'base', x: 66, y: 55, runwayM: 1200, lake: 'Heronmere' },
  { id: 'tallpine', name: 'Tallpine', kind: 'town', x: 76, y: 28, runwayM: 850, lake: 'Bluefen' },
  { id: 'kestrel', name: 'Kestrel Ridge', kind: 'base', x: 84, y: 48, runwayM: 1050, lake: 'Bluefen' },
  { id: 'northfork', name: 'Northfork', kind: 'town', x: 92, y: 66, runwayM: 900, lake: 'Mirror Lake' },
  { id: 'lastlight', name: 'Lastlight Field', kind: 'base', x: 52, y: 76, runwayM: 1300, lake: 'Slate Tarn' },
];

export const LAKES = [
  { name: 'Mirror Lake', x: 26, y: 52, r: 7 },
  { name: 'Slate Tarn', x: 42, y: 28, r: 5 },
  { name: 'Heronmere', x: 62, y: 44, r: 6 },
  { name: 'Bluefen', x: 80, y: 38, r: 5 },
];

export const FIRE_FRONTS = [
  { id: 'front-kestrel', name: 'Kestrel Front', originX: 96, originY: 18, headingDeg: 245, speedKmPerSortie: 6.5, color: '#ff7a1a' },
  { id: 'front-ash', name: 'Ashgrove Front', originX: 70, originY: 12, headingDeg: 205, speedKmPerSortie: 5.2, color: '#ff4d2e' },
  { id: 'front-smoke', name: 'Smokebend Front', originX: 88, originY: 78, headingDeg: 290, speedKmPerSortie: 4.6, color: '#ffa51f' },
];

export const AIRCRAFT = [
  { id: 'skimmer', name: 'Skimmer S-2', role: 'twin scoop plane', tankLitres: 3200, cruiseKt: 118, fuelKg: 1500, burnKgPerMin: 11, hull: 100, scoopKt: 78, color: '#ffd23e', accent: '#e33f2e' },
  { id: 'bucket', name: 'Bucket Hawk B-6', role: 'heavy single, big tank', tankLitres: 5400, cruiseKt: 104, fuelKg: 2100, burnKgPerMin: 16, hull: 130, scoopKt: 70, color: '#ff8a3d', accent: '#20509e' },
  { id: 'dart', name: 'Dartwing D-1', role: 'fast light spotter-bomber', tankLitres: 1800, cruiseKt: 142, fuelKg: 1050, burnKgPerMin: 9, hull: 80, scoopKt: 92, color: '#3ec6ff', accent: '#123a6e' },
];

export const SORTIES = [
  { n: 1, from: 'emberfall', lake: 'Mirror Lake', fireAt: 'cinderford', to: 'cinderford', brief: 'First smoke over Cinderford mill row', windKt: 6, decision: false },
  { n: 2, from: 'cinderford', lake: 'Slate Tarn', fireAt: 'pinewatch', to: 'pinewatch', brief: 'Spot fires on Pinewatch ridge', windKt: 9, decision: false },
  { n: 3, from: 'pinewatch', lake: 'Heronmere', fireAt: 'ashgrove', to: 'ashgrove', brief: 'Ashgrove schoolhouse line', windKt: 12, decision: true },
  { n: 4, from: 'ashgrove', lake: 'Heronmere', fireAt: 'smokebend', to: 'smokebend', brief: 'Hold the Smokebend fuel depot', windKt: 11, decision: false },
  { n: 5, from: 'smokebend', lake: 'Bluefen', fireAt: 'tallpine', to: 'tallpine', brief: 'Tallpine sawmill under ember rain', windKt: 15, decision: true },
  { n: 6, from: 'tallpine', lake: 'Bluefen', fireAt: 'kestrel', to: 'kestrel', brief: 'Kestrel Ridge repeater station', windKt: 14, decision: false },
  { n: 7, from: 'kestrel', lake: 'Mirror Lake', fireAt: 'northfork', to: 'northfork', brief: 'Northfork bridgehead, last road out', windKt: 17, decision: true },
  { n: 8, from: 'northfork', lake: 'Slate Tarn', fireAt: 'lastlight', to: 'lastlight', brief: 'Lastlight Field: the season stand', windKt: 18, decision: true },
];

export const REFITS = [
  { id: 'tank-baffles', name: 'Tank baffles', cost: 120, slot: 'tank', blurb: '+15% drop accuracy in crosswind' },
  { id: 'scoop-probes', name: 'Scoop probe kit', cost: 90, slot: 'tank', blurb: 'Scoop 25% faster, gentler on hull' },
  { id: 'big-tank', name: 'Belly tank stretch', cost: 260, slot: 'tank', blurb: '+900 L water capacity' },
  { id: 'foam-mix', name: 'Foam concentrate', cost: 150, slot: 'tank', blurb: 'Drops smother 30% more fire' },
  { id: 'radial-shutters', name: 'Cowl shutters', cost: 110, slot: 'engine', blurb: 'Engine runs 18C cooler in smoke' },
  { id: 'turbo-normalizer', name: 'Turbo-normalizer', cost: 300, slot: 'engine', blurb: '+10 kt cruise, less temp climb' },
  { id: 'ash-filters', name: 'Ash intake filters', cost: 140, slot: 'engine', blurb: 'Smoke damage to engine halved' },
  { id: 'prop-guard', name: 'Prop erosion guard', cost: 80, slot: 'engine', blurb: 'Ember strikes hurt prop less' },
  { id: 'wing-spar', name: 'Spar doubler plates', cost: 180, slot: 'airframe', blurb: 'Wings take 35% less damage' },
  { id: 'tail-skid', name: 'Reinforced tail skid', cost: 70, slot: 'airframe', blurb: 'Firm landings cost less tail' },
  { id: 'float-step', name: 'Float step fairings', cost: 130, slot: 'airframe', blurb: 'Scoop runs track straighter' },
  { id: 'fireblanket', name: 'Cabin fire blanket', cost: 100, slot: 'airframe', blurb: 'Crew protected: feats pay +10%' },
  { id: 'gps-plotter', name: 'Valley GPS plotter', cost: 160, slot: 'avionics', blurb: 'Divert routes show exact fuel' },
  { id: 'smoke-radar', name: 'Smoke-penetrating radar', cost: 240, slot: 'avionics', blurb: 'Runway visible through smoke wall' },
  { id: 'radio-relay', name: 'Radio relay set', cost: 85, slot: 'avionics', blurb: 'Towns warn you one sortie earlier' },
  { id: 'recorder-plus', name: 'Recorder data pack', cost: 95, slot: 'avionics', blurb: 'Debrief grades pay +15%' },
  { id: 'quick-turn', name: 'Quick-turn ground kit', cost: 115, slot: 'ground', blurb: 'Turnaround repairs 40% faster' },
  { id: 'spare-spares', name: 'Forward spares cache', cost: 200, slot: 'ground', blurb: 'One free full repair per season' },
];

export const FEATS = [
  { id: 'first-drop', name: 'First Drop', test: 'drops>=1' },
  { id: 'full-tank', name: 'Full Tank, Clean Scoop', test: 'scoops>=1' },
  { id: 'greased', name: 'Greased It', test: 'bestGrade>=90' },
  { id: 'smoke-runner', name: 'Smoke Runner', test: 'pushThroughs>=1' },
  { id: 'wise-divert', name: 'Wise Divert', test: 'diverts>=1' },
  { id: 'town-saver', name: 'Town Saver', test: 'townsSaved>=1' },
  { id: 'three-towns', name: 'Three Towns Standing', test: 'townsSaved>=3' },
  { id: 'no-scratch', name: 'Not a Scratch', test: 'cleanSorties>=1' },
  { id: 'seasoned', name: 'Seasoned Hand', test: 'sortiesFlown>=4' },
  { id: 'full-season', name: 'Full Season', test: 'sortiesFlown>=8' },
  { id: 'water-hauler', name: 'Water Hauler', test: 'litresDropped>=10000' },
  { id: 'lake-rat', name: 'Lake Rat', test: 'scoops>=5' },
  { id: 'crosswind-ace', name: 'Crosswind Ace', test: 'crosswindLandings>=2' },
  { id: 'cool-head', name: 'Cool Head', test: 'maxEngineTemp<240' },
  { id: 'refit-regular', name: 'Refit Regular', test: 'refitsOwned>=3' },
  { id: 'hangar-queen', name: 'Hangar Queen No More', test: 'refitsOwned>=6' },
  { id: 'front-watcher', name: 'Front Watcher', test: 'basesSeenClosed>=2' },
  { id: 'lastlight', name: 'Lastlight Stand', test: 'sortiesFlown>=8&&townsSaved>=5' },
  { id: 'ace-grade', name: 'Ace Grade Average', test: 'avgGrade>=85' },
  { id: 'emberline', name: 'Emberline Veteran', test: 'sortiesFlown>=8&&avgGrade>=75' },
];

export function baseById(id) { return BASES.find((b) => b.id === id); }
export function lakeByName(name) { return LAKES.find((l) => l.name === name); }
export function aircraftById(id) { return AIRCRAFT.find((a) => a.id === id) || AIRCRAFT[0]; }
export function distanceKm(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) * (VALLEY.widthKm / 100); }
export function bearingDeg(from, to) {
  const d = Math.atan2(to.x - from.x, -(to.y - from.y)) * 180 / Math.PI;
  return (d + 360) % 360;
}
