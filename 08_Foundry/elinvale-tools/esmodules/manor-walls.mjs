/** Forgotten Adventures FirstFloor 49x29, 70ppi. Trial and full-floor macros. */
import { buildFirstFloor } from "./manor-first-floor-layout.mjs";

export const TRIAL = "fa-manor-first-floor-nw-v1";
export const FULL = "fa-manor-first-floor-full-v1";
const MODULE = "elinvale-tools";

// Source-image pixels. Consecutive endpoints form a closed room perimeter.
export const SEGMENTS = [
  ["wall", [350, 350, 490, 350]],
  ["door", [490, 350, 560, 350]],
  ["wall", [560, 350, 700, 350]],
  ["wall", [700, 350, 700, 420]],
  ["wall", [700, 420, 840, 420]],
  ["wall", [840, 420, 840, 490]],
  ["door", [840, 490, 840, 560]],
  ["wall", [840, 560, 840, 630]],
  ["wall", [840, 630, 490, 630]],
  ["door", [490, 630, 420, 630]],
  ["wall", [420, 630, 350, 630]],
  ["wall", [350, 630, 350, 595]],
  ["window", [350, 595, 350, 525]],
  ["wall", [350, 525, 350, 490]],
  ["window", [350, 490, 350, 420]],
  ["wall", [350, 420, 350, 350]]
];

export const FULL_SEGMENTS = buildFirstFloor(SEGMENTS);

export function makeWalls({ x, y, levelId, constants, segments = SEGMENTS, batch = TRIAL }) {
  const sense = constants.EDGE_SENSE_TYPES;
  return segments.map(([kind, c]) => ({
    c: c.map((v, i) => Math.round(v + (i % 2 ? y : x))),
    levels: [levelId],
    move: constants.WALL_MOVEMENT_TYPES.NORMAL,
    sight: kind === "window" ? sense.NONE : sense.NORMAL,
    light: kind === "window" ? sense.NONE : sense.NORMAL,
    sound: sense.NORMAL,
    dir: constants.EDGE_DIRECTIONS.BOTH,
    door: kind === "door" ? constants.WALL_DOOR_TYPES.DOOR : constants.WALL_DOOR_TYPES.NONE,
    ds: constants.WALL_DOOR_STATES.CLOSED,
    flags: { [MODULE]: { manorTrial: batch, manorKind: kind } }
  }));
}

// Lock covers dialogs too, so double-clicking the macro cannot duplicate walls.
let busy = false;
export async function runTrial() {
  return runLayout(false);
}

export async function runFull() {
  return runLayout(true);
}

async function runLayout(full) {
  if (!game.user.isGM) return ui.notifications.warn("Разметку может менять только GM.");
  if (!canvas.ready || !canvas.scene || !canvas.level) {
    return ui.notifications.warn("Сначала открой сцену с картой.");
  }
  if (busy) return ui.notifications.warn("Окно разметки уже открыто.");
  busy = true;
  try {
    const scene = canvas.scene;
    const level = canvas.level;
    const ownWalls = (tags) => scene.walls.filter(w =>
      tags.includes(w.getFlag(MODULE, "manorTrial")) && w.levels.has(level.id));
    const selectedTags = full ? [FULL, TRIAL] : [TRIAL];
    const count = ownWalls(selectedTags).length;
    const segments = full ? FULL_SEGMENTS : SEGMENTS;
    const totals = Object.fromEntries(["wall", "door", "window"].map(kind =>
      [kind, segments.filter(([k]) => k === kind).length]));
    const action = await foundry.applications.api.DialogV2.wait({
      window: { title: full ? "The Manor House — весь FirstFloor" : "The Manor House — проба стен" },
      content: `<p>Открытая сцена: <strong>${foundry.utils.escapeHTML(scene.name)}</strong>.</p>
        <p>Карта <strong>FirstFloor, 49×29, 70 ppi</strong>.
        ${full ? "Весь присланный этаж." : "Комната сверху слева с двумя синими диванами и шкурой."}
        Не GroundFloor.</p>
        <p>Стен: ${totals.wall}; дверей: ${totals.door}; окон: ${totals.window}.
        Окна прозрачные и непроходимые; новые двери закрыты.
        Мебель, низкие ограды балконов и перила не размечаются.</p>
        <p>На этом уровне сегментов этого набора: ${count}.
        ${full ? "Установленная проба войдёт в общий набор без дубликатов; состояние её дверей сохранится. Удаление полного набора удаляет и пробу." : "Удаление затрагивает только пробу."}
        Стены, созданные вручную, сохраняются.</p>`,
      buttons: [
        { action: "add", label: full ? "Добавить весь этаж" : "Добавить пробу", default: true },
        { action: "remove", label: full ? "Удалить весь набор" : "Удалить пробу" },
        { action: "cancel", label: "Отмена" }
      ],
      rejectClose: false
    });
    if (!action || action === "cancel") return;
    if (!canvas.ready || canvas.scene !== scene || canvas.level !== level) {
      return ui.notifications.warn("Сцена или уровень изменились. Запусти макрос снова.");
    }
    if (!full && ownWalls([FULL]).length) {
      return ui.notifications.warn("Уже установлен полный этаж. Управляй им через макрос «Особняк — весь этаж (FirstFloor)».");
    }
    // Removal remains possible after changing scene dimensions/background.
    if (action === "remove") {
      const ids = ownWalls(selectedTags).map(w => w.id);
      if (!ids.length) return ui.notifications.info("На этом уровне этой разметки нет.");
      await scene.deleteEmbeddedDocuments("Wall", ids);
      return ui.notifications.info(`Удалено сегментов разметки: ${ids.length}.`);
    }
    if (ownWalls([full ? FULL : TRIAL]).length) {
      return ui.notifications.warn("Разметка уже есть. Сначала удали этот набор, если нужна новая разметка.");
    }
    if (scene.width !== 3430 || scene.height !== 2030 || scene.grid.size !== 70) {
      return ui.notifications.warn("Нужна сцена 3430×2030 пикселей с сеткой 70. Параметры сцены макрос не меняет.");
    }
    if (!level.background.src || /GroundFloor|Grounds_/i.test(level.background.src)) {
      return ui.notifications.warn("Установи изображение FirstFloor фоном текущего уровня.");
    }
    const t = level.textures;
    if (t.rotation !== 0 || t.scaleX !== 1 || t.scaleY !== 1 || t.anchorX !== 0.5 ||
        t.anchorY !== 0.5 || t.fit !== "fill") {
      return ui.notifications.warn("Нужны стандартные параметры фона: Fill, масштаб 1×1, поворот 0°, якорь 0.5×0.5.");
    }
    const { sceneX, sceneY } = scene.dimensions;
    let data = makeWalls({
      x: sceneX + t.offsetX, y: sceneY + t.offsetY, levelId: level.id, constants: CONST,
      segments, batch: full ? FULL : TRIAL
    });
    let adopted = 0;
    if (full) {
      const key = (kind, c) => `${kind}:${[c.slice(0, 2).join(","), c.slice(2).join(",")].sort().join(";")}`;
      const desired = new Set(data.map(w => key(w.flags[MODULE].manorKind, w.c)));
      const trial = ownWalls([TRIAL]);
      const existing = new Set(trial.map(w => key(w.getFlag(MODULE, "manorKind"), w.c)));
      if (existing.size !== trial.length || [...existing].some(k => !desired.has(k))) {
        return ui.notifications.warn("Пробные стены перемещены или изменены. Удали пробу её макросом перед добавлением всего этажа.");
      }
      data = data.filter(w => !existing.has(key(w.flags[MODULE].manorKind, w.c)));
      adopted = trial.length;
    }
    const created = await scene.createEmbeddedDocuments("Wall", data);
    canvas.walls.activate();
    ui.notifications.info(`Создано ${created.length} сегментов${adopted ? `; сохранено из пробы: ${adopted}` : ""}. Повторный запуск позволяет удалить этот набор.`);
  } catch (error) {
    console.error("Elinvale tools | Manor walls", error);
    ui.notifications.error(`Разметка стен: ${error.message}`);
  } finally {
    busy = false;
  }
}
