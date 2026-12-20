# EMBERLINE: 8 sorties, 16 stages, 3 fire fronts, 18 refits, 20 feats — flying water-bombers over the Cinderpine valleys ahead of the wildfire

[![make.fun competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/AstraNex325/emberline-flight-game/rank.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/AstraNex325/emberline-flight-game/reward.svg)](https://make.fun/c/best-flight-game-20261220-1200)

An entry for the [make.fun](https://make.fun) best flight game competition.

You fly water-bombers over the Cinderpine valleys while 3 wildfire fronts
advance across the season map, closing forward bases and towns. Each of the
8 sorties has 2 stages: scoop a lake and drop on the fire line, then land at
the next base. When a front cuts off your destination mid-sortie, you choose
— priced on screen before you commit — between pushing through the smoke
wall (per-part damage, engine temperature) and diverting (extra fuel, and
the town may evacuate).

Systems: fire-front advance and base closure, 7-part damage model, fuel
planning with reserve and divert allowance, water tank scoop/drop with
crosswind drift, engine temperature, crosswind and crab angle, 18 refits in
5 slots, landing grades, flight-recorder trace, career log with 20 feats,
radio traffic, maintenance turnaround, and 3 water-bomber aircraft to choose
from. Keyboard and mouse, synthesized WebAudio, no external assets.

## Play

Serve `game/` with any static HTTP server, or:

```sh
node serve.ts   # then open http://localhost:8080
```

Press Enter on the season map to fly. Arrow keys / WASD steer, R/F throttle,
Space drops water, mouse steers too. Keys A/B/C pick the aircraft, 1/2 make
the smoke decision, 1–4 buy refits at debrief.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
with the vendored make.fun library in `vendor/makefun-game.ts`.

MIT licensed. All names, places, art and sounds are original.
