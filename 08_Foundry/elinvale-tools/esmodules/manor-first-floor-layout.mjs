/** Hand trace of TheManorHouse_FirstFloor_Unlit_Grid_49x29_WM_70ppi.jpg.
 * Coordinates are source pixels. Furniture and low railings are omitted.
 * Each opening replaces its wall span; double doors use one wide door document.
 */
export function buildFirstFloor(northwestTrial) {
  const lines = northwestTrial.map(([kind, c]) => [kind, [...c]]);
  const add = (kind, ...c) => lines.push([kind, c]);
  function run(axis, fixed, start, end, openings = []) {
    let cursor = start;
    for (const [kind, a, b] of [...openings, ["end", end, end]]) {
      if (a < cursor || b < a || b > end) throw Error("Invalid manor opening");
      const segment = (kind, a, b) => axis === "h"
        ? add(kind, a, fixed, b, fixed) : add(kind, fixed, a, fixed, b);
      if (a > cursor) segment("wall", cursor, a);
      if (b > a) segment(kind, a, b);
      cursor = b;
    }
  }
  const h = (y, x1, x2, openings) => run("h", y, x1, x2, openings);
  const v = (x, y1, y2, openings) => run("v", x, y1, y2, openings);
  const windows = (...pairs) => pairs.map(([a, b]) => ["window", a, b]);

  // Exterior, clockwise from the northwest study. The trial supplies the salon.
  h(350, 840, 1330, windows([910, 980], [1050, 1120], [1190, 1260]));
  v(840, 350, 420);
  v(1330, 280, 350);
  h(280, 1330, 2100, [
    ["window", 1365, 1435], ["window", 1540, 1610],
    ["door", 1645, 1785], ["window", 1820, 1890], ["window", 1995, 2065]
  ]);
  v(2100, 280, 350);
  h(350, 2100, 2590, windows([2170, 2240], [2450, 2520]));
  v(2590, 350, 420);
  h(420, 2590, 2730);
  v(2730, 350, 420);
  h(350, 2730, 3080, [["door", 2870, 2940]]);
  v(3080, 350, 770, windows([420, 490], [525, 595], [630, 700]));
  h(770, 3080, 3220);
  v(3220, 770, 1470, windows([840, 980], [1050, 1190], [1260, 1400]));
  h(1470, 3080, 3220);
  v(3080, 1470, 1750);
  h(1750, 2660, 3080, windows([2695, 2765], [2835, 2905], [2975, 3045]));
  v(2660, 1470, 1750);
  h(1470, 2520, 2660, windows([2555, 2625]));
  h(1610, 2170, 2520, windows([2205, 2275], [2310, 2380], [2415, 2485]));
  v(2170, 1540, 1610);
  h(1540, 2030, 2170);
  v(2030, 1330, 1680);
  h(1680, 1400, 2030, [
    ["window", 1470, 1540], ["door", 1645, 1785], ["window", 1890, 1960]
  ]);
  v(1400, 1330, 1680);
  h(1540, 1260, 1400);
  v(1260, 1540, 1610);
  h(1610, 910, 1260, windows([945, 1015], [1050, 1120], [1155, 1225]));
  h(1470, 210, 910, [["door", 455, 525], ["window", 805, 875]]);
  v(770, 1470, 1750);
  h(1750, 350, 770, windows([385, 455], [525, 595], [665, 735]));
  v(350, 1470, 1750);
  v(210, 770, 1470, windows([840, 910], [1050, 1120], [1330, 1400]));
  h(770, 210, 420);
  v(350, 630, 770, windows([665, 735]));

  // Northern suites and continuous landing wall.
  v(840, 630, 770);
  v(630, 630, 770);
  h(770, 630, 840, [["door", 700, 770]]);
  v(1155, 350, 770, [["door", 630, 700]]);
  h(560, 1155, 1470);
  v(1470, 280, 770, [["door", 420, 490], ["door", 595, 665]]);
  v(1960, 280, 770, [["door", 280, 350], ["door", 595, 665]]);
  v(2100, 350, 560);
  h(560, 1960, 2275);
  v(2275, 560, 770, [["door", 630, 700]]);
  v(2590, 420, 770);
  h(770, 840, 3080, [
    ["door", 1190, 1260], ["door", 2170, 2240],
    ["door", 2380, 2450], ["door", 2800, 2940]
  ]);
  // Masonry shafts beside the central northern bedroom.
  h(700, 1295, 1470);
  v(1295, 700, 770);
  h(700, 1960, 2135);
  v(2135, 700, 770);

  // West wing: three outer bedrooms, two guest rooms and their passage.
  v(420, 770, 1470, [["door", 840, 910], ["door", 1120, 1190], ["door", 1330, 1400]]);
  h(980, 210, 420);
  h(1260, 210, 420);
  v(560, 1050, 1470, [["door", 1120, 1190], ["door", 1330, 1400]]);
  h(1050, 560, 630);
  add("wall", 630, 1050, 700, 980);
  h(980, 700, 910, [["door", 770, 840]]);
  h(1260, 560, 910);
  v(910, 770, 1610, [["door", 840, 910]]);

  // East ballroom and its southern stair landing.
  v(2520, 770, 1610, [["door", 840, 980]]);
  h(1610, 2660, 3080, [["door", 2940, 3010]]);

  // The southern dressing rooms, bathrooms and enclosed service stairs mirror.
  const southernStart = lines.length;
  h(1050, 910, 1120, [["door", 980, 1050]]);
  h(1260, 910, 1190, [["door", 980, 1050]]);
  v(1190, 1120, 1330, [["door", 1155, 1225]]);
  v(1320, 1120, 1330);
  h(1330, 1190, 1400);
  v(1120, 980, 1120);
  v(1190, 980, 1050);
  v(1260, 980, 1120);
  h(980, 1190, 1355);
  h(1120, 1120, 1320);
  const curve = [
    [1355, 980], [1343, 1015], [1333, 1050], [1325, 1085], [1320, 1120],
    [1320, 1155], [1325, 1190], [1334, 1225], [1347, 1260], [1364, 1295], [1385, 1330]
  ];
  for (let i = 1; i < curve.length; i++) add("wall", ...curve[i - 1], ...curve[i]);
  const southernWest = lines.slice(southernStart);
  for (const [kind, [x1, y1, x2, y2]] of southernWest) add(kind, 3430 - x1, y1, 3430 - x2, y2);

  // Split at all junctions, including corners along a straight wall. A door or
  // window stays a single document, so double doors have one control button.
  const endpoints = lines.flatMap(([, c]) => [c.slice(0, 2), c.slice(2)]);
  const result = [];
  const seen = new Set();
  for (const [index, [kind, [x1, y1, x2, y2]]] of lines.entries()) {
    const dx = x2 - x1, dy = y2 - y1;
    const length2 = dx * dx + dy * dy;
    const cuts = new Set([0, 1]);
    // Preserve the already approved trial documents for adoption by the full macro.
    if (kind === "wall" && index >= northwestTrial.length) for (const [x, y] of endpoints) {
      if ((x - x1) * dy !== (y - y1) * dx) continue;
      const t = ((x - x1) * dx + (y - y1) * dy) / length2;
      if (t > 0 && t < 1) cuts.add(t);
    }
    const ts = [...cuts].sort((a, b) => a - b);
    for (let i = 1; i < ts.length; i++) {
      const c = [ts[i - 1], ts[i]].flatMap(t => [Math.round(x1 + t * dx), Math.round(y1 + t * dy)]);
      const a = c.slice(0, 2).join(","), b = c.slice(2).join(",");
      const key = `${kind}:${[a, b].sort().join(";")}`;
      // A bathroom wall and the curved stair enclosure share their first span.
      if (seen.has(key)) continue;
      seen.add(key);
      result.push([kind, c]);
    }
  }
  return result;
}
