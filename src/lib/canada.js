// PUTTING PLACES ON THE CANADA MAP
// The Canada map (canadaMap in src/data/maps.js) was drawn by scripts/generate-maps.mjs with d3's
// Lambert conformal conic projection: standard parallels 49° and 77°, centred on 96° west, then
// scaled and moved to fit a 1000 by 620 box. This file repeats that same projection, with the
// scale and offset the fit produced, so any longitude and latitude lands where it belongs on the
// drawing (checked against the five offices, which match to the unit).
//
// project(lon, lat) -> { x, y } in the map's own units
// If generate-maps.mjs is ever run again with a different Canada fit, update SCALE and TRANSLATE
// from its projection's .scale() and .translate().

const SCALE = 843.9956220196743;
const TRANSLATE = [447.87832824282805, 1393.5775595600248];
const ROTATE = 96; // degrees: the map is centred on 96° west
const rad = Math.PI / 180;
const phi0 = 49 * rad, phi1 = 77 * rad;
const tany = (y) => Math.tan((Math.PI / 2 + y) / 2);
const n = Math.log(Math.cos(phi0) / Math.cos(phi1)) / Math.log(tany(phi1) / tany(phi0));
const f = (Math.cos(phi0) * Math.pow(tany(phi0), n)) / n;

export function project(lon, lat) {
  const lambda = (((lon + ROTATE + 180) % 360 + 360) % 360 - 180) * rad;
  const r = f / Math.pow(tany(lat * rad), n);
  const x = r * Math.sin(n * lambda), y = f - r * Math.cos(n * lambda);
  return { x: TRANSLATE[0] + SCALE * x, y: TRANSLATE[1] - SCALE * y };
}
