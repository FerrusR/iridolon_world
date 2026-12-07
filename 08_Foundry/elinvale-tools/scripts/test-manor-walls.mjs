import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { FULL, TRIAL, SEGMENTS, FULL_SEGMENTS, makeWalls, runFull, runTrial } from "../esmodules/manor-walls.mjs";

const constants = {
  EDGE_SENSE_TYPES: { NONE: 0, NORMAL: 20 }, EDGE_DIRECTIONS: { BOTH: 0 },
  WALL_MOVEMENT_TYPES: { NORMAL: 20 }, WALL_DOOR_TYPES: { NONE: 0, DOOR: 1 },
  WALL_DOOR_STATES: { CLOSED: 0 }
};
const key = ([kind, c]) => `${kind}:${[c.slice(0, 2).join(","), c.slice(2).join(",")].sort().join(";")}`;
const document = (data, id) => ({
  ...data, id, levels: new Set(data.levels),
  getFlag(scope, name) { return this.flags?.[scope]?.[name]; }
});
const wallData = (segments = FULL_SEGMENTS, batch = FULL) => makeWalls({
  x: 700, y: 420, levelId: "L", constants, segments, batch
});
let scene, level, action, calls, messages;
beforeEach(() => {
  action = "add";
  calls = [];
  messages = [];
  scene = {
    name: "Manor", width: 3430, height: 2030, grid: { size: 70 },
    dimensions: { sceneX: 700, sceneY: 420 }, walls: [],
    async createEmbeddedDocuments(type, data) {
      assert.equal(type, "Wall");
      calls.push(["create", data.length]);
      const docs = data.map((d, i) => document(d, `new${this.walls.length + i}`));
      this.walls.push(...docs);
      return docs;
    },
    async deleteEmbeddedDocuments(type, ids) {
      assert.equal(type, "Wall");
      calls.push(["delete", ids.length]);
      this.walls = this.walls.filter(w => !ids.includes(w.id));
    }
  };
  level = {
    id: "L", background: { src: "maps/FirstFloor.jpg" },
    textures: { rotation: 0, scaleX: 1, scaleY: 1, anchorX: 0.5, anchorY: 0.5, fit: "fill", offsetX: 0, offsetY: 0 }
  };
  globalThis.game = { user: { isGM: true } };
  globalThis.canvas = { ready: true, scene, level, walls: { activate() {} } };
  globalThis.CONST = constants;
  globalThis.ui = { notifications: Object.fromEntries(["warn", "info", "error"].map(k => [k, m => messages.push([k, m])])) };
  globalThis.foundry = {
    utils: { escapeHTML: s => s },
    applications: { api: { DialogV2: { wait: async () => action } } }
  };
});

test("layout has no overlaps or unintended gaps, and preserves the approved trial", () => {
  assert.deepEqual(FULL_SEGMENTS.slice(0, SEGMENTS.length), SEGMENTS);
  assert.equal(new Set(FULL_SEGMENTS.map(key)).size, FULL_SEGMENTS.length);
  const on = ([x, y], [x1, y1, x2, y2]) => (x - x1) * (y2 - y1) === (y - y1) * (x2 - x1) &&
    x >= Math.min(x1, x2) && x <= Math.max(x1, x2) && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
  const ends = new Map(FULL_SEGMENTS.flatMap(([, c]) => [c.slice(0, 2), c.slice(2)]).map(p => [p.join(","), p]));
  const loose = [...ends.values()].filter(p => FULL_SEGMENTS.filter(([, c]) => on(p, c)).length === 1);
  // The only free endpoints are the service-stair entrances and divider ends.
  assert.deepEqual(loose, [[1120, 980], [1190, 1050], [2310, 980], [2240, 1050]]);
  for (let i = 0; i < FULL_SEGMENTS.length; i++) {
    const [, a] = FULL_SEGMENTS[i];
    assert(a.every(Number.isInteger));
    assert(a[0] !== a[2] || a[1] !== a[3]);
    for (let j = i + 1; j < FULL_SEGMENTS.length; j++) {
      const [, b] = FULL_SEGMENTS[j], dx = a[2] - a[0], dy = a[3] - a[1];
      if (dx * (b[3] - b[1]) !== dy * (b[2] - b[0]) || (b[0] - a[0]) * dy !== (b[1] - a[1]) * dx) continue;
      const axis = dx === 0 ? 1 : 0;
      const overlap = Math.min(Math.max(a[axis], a[axis + 2]), Math.max(b[axis], b[axis + 2])) -
        Math.max(Math.min(a[axis], a[axis + 2]), Math.min(b[axis], b[axis + 2]));
      assert(overlap <= 0, `Overlapping walls/openings: ${i}, ${j}`);
    }
  }
});

test("window senses, door states, level and padding are mapped to wall documents", () => {
  const data = wallData();
  assert.deepEqual(data[0].c, [1050, 770, 1190, 770]);
  assert(data.every(w => w.levels[0] === "L" && w.move === 20));
  for (const w of data) {
    const kind = w.flags["elinvale-tools"].manorKind;
    assert.equal(w.sight, kind === "window" ? 0 : 20);
    assert.equal(w.light, kind === "window" ? 0 : 20);
    assert.equal(w.door, kind === "door" ? 1 : 0);
    assert.equal(w.ds, 0);
  }
});

test("a fresh installation creates the whole floor, and a repeat creates nothing", async () => {
  await runFull();
  assert.equal(scene.walls.length, FULL_SEGMENTS.length);
  await runFull();
  assert.deepEqual(calls, [["create", FULL_SEGMENTS.length]]);
});

test("upgrading an installed trial preserves its documents and open doors", async () => {
  await runTrial();
  const old = [...scene.walls];
  const door = old.find(w => w.door === 1);
  door.ds = 1;
  await runFull();
  assert.equal(scene.walls.length, FULL_SEGMENTS.length);
  assert(old.every(w => scene.walls.includes(w)));
  assert.equal(door.ds, 1);
  assert.deepEqual(calls, [["create", SEGMENTS.length], ["create", FULL_SEGMENTS.length - SEGMENTS.length]]);
  action = "remove";
  await runTrial();
  assert.equal(scene.walls.length, FULL_SEGMENTS.length, "trial macro cannot leave a hole in the full layout");
});

test("removing the full floor includes its trial but preserves manual walls and other levels", async () => {
  const manual = document({ levels: ["L"] }, "manual");
  const other = document({ ...wallData()[0], levels: ["OTHER"] }, "other");
  scene.walls.push(manual, other);
  await runTrial();
  await runFull();
  scene.width = 1; // Removal works even after a background/size change.
  action = "remove";
  await runFull();
  assert.deepEqual(scene.walls, [manual, other]);
});

test("a moved trial is refused without creating or deleting anything", async () => {
  scene.walls = wallData(SEGMENTS, TRIAL).map((w, i) => document(w, `trial${i}`));
  scene.walls[0].c[0] += 5;
  await runFull();
  assert.deepEqual(calls, []);
  assert.equal(scene.walls.length, SEGMENTS.length);
});

test("unsupported scene settings, player account and cancel never mutate documents", async () => {
  scene.grid.size = 100; await runFull();
  scene.grid.size = 70; level.textures.rotation = 10; await runFull();
  level.textures.rotation = 0; level.background.src = "maps/GroundFloor.jpg"; await runFull();
  level.background.src = "maps/FirstFloor.jpg"; game.user.isGM = false; await runFull();
  game.user.isGM = true; action = "cancel"; await runFull();
  assert.deepEqual(calls, []);
});

test("changing scene or level while the dialog is open aborts", async () => {
  foundry.applications.api.DialogV2.wait = async () => { canvas.level = { id: "OTHER" }; return "add"; };
  await runFull();
  canvas.level = level;
  foundry.applications.api.DialogV2.wait = async () => { canvas.scene = {}; return "add"; };
  await runFull();
  assert.deepEqual(calls, []);
});

test("concurrent clicks share one dialog and create only one layout", async () => {
  let resolve;
  foundry.applications.api.DialogV2.wait = () => new Promise(r => { resolve = r; });
  const pending = runFull();
  await runFull();
  resolve("add");
  await pending;
  assert.deepEqual(calls, [["create", FULL_SEGMENTS.length]]);
  assert(!messages.some(([kind]) => kind === "error"));
});
