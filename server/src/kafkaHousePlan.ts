/* Kafka House plan (2026-12-30, Dayne: "plan the kafka house more,
 * how's the stage start, what's the first puzzle? Remember I wanna
 * use optical illusions and forced perspective and non Euclidean
 * geometry").
 *
 * Grounded in what ILY already has (client/src/HouseJourney.tsx:
 * 9 rooms, 37 minimum taps after the Heart-Seed beat, hint tiers,
 * attempts-only failure, window star above every room) — this plan
 * does not invent a different house. It fills the Atlas Stage
 * records (2A.1 start, 2A.2 illusion rooms, 2A.3 Penrose/transform/
 * Lab basement), which were subdivision stubs, with the full design:
 * how the stage starts, the first puzzle, the illusion taxonomy each
 * room teaches, the impossible floorplan, and one planned narration
 * line per room (Story tab, set "Kafka House (planned)",
 * planned-proposed — not in ILY yet).
 *
 * The design spine: every room breaks exactly one rule of seeing,
 * in order of increasing strangeness, and the house's one law is
 * stated by the first puzzle and reused by all of them — what is
 * aligned/attended to becomes real. Permit (rules are literal) →
 * forced perspective (apparent size becomes real) → Ames (size
 * constancy lies) → Necker (perception flips) → Penrose (impossible
 * object, traversed) → transform (geometry as verbs) → loop room
 * (non-Euclidean topology + memory) → lab (scale itself changes).
 * Cute, never cruel: wrong taps only raise attempts and strengthen
 * hints; no dead ends, no timers, no maze.
 *
 * Pure + idempotent; marker-guarded appends preserve user edits. */
import type { SpecRec } from "./changeSpec";
import { storyMetaOf } from "./storySync";

export const KAFKA_MARKER = "Kafka House plan (2026-12-30)";

const START = [
  "HOW THE STAGE STARTS (2A.1, after Transit 1.6 arrival resolve):",
  "1. The fork branches merge and the tiny planet resolves out of the astral plane — a little house on a little planet, window star lit. The unchosen branch stays revisit-able from the star map before entering.",
  "2. First non-Euclidean tell, before any puzzle: the front door is taller than the house. Not commented on. Tap the house to go inside (entry tap, Journey tap 160).",
  "3. Inside is bigger: the Heart-Seed room. Emotional anchor before absurdity — Beat 1 “A heart, waiting”: 5 heartbeat taps, message, 2 favourite-things questions, coupon + 2 torn fragments (8 minimum taps). She is loved first; the house gets weird second.",
  "4. Exit corridor is the second tell: it stretches longer than the house is wide, wallpaper repeating, and ends at a door with a queue number and a form slot. That is the stage's real start gate — the Permit Door.",
  "Checkpoint/persistence: surgery completion was the first checkpoint; house state (room 1–9, sub-progress, attempts) persists, so leaving via the window star and returning resumes the room, never restarts the house.",
].join("\n");

const FIRST_PUZZLE = [
  "FIRST PUZZLE — The Permit Door (3 taps: form → stamp → door).",
  "Form 27-B/6, stamp, door: bureaucracy, but loving. It is deliberately not an illusion yet — it teaches the house's one law in its plainest form: the house's rules are literal, and completing the stated procedure makes the impossible door open. Every later room is that law applied to seeing: align it / attend to it and it becomes real.",
  "First true illusion puzzle is the next room, Forced Perspective (4 taps): a key the wrong size for its door; each tap makes apparent size become real size until the key matches the outline, then the door. That is the thesis room — forced perspective as a mechanic, not a picture.",
].join("\n");

const TAXONOMY = [
  "ILLUSION TAXONOMY — one broken rule of seeing per room, increasing strangeness:",
  "Permit Door: rules are literal (bureaucracy as physics).",
  "Forced Perspective: apparent size becomes real size (alignment = reality).",
  "Ames Room: size constancy lies — the room is trapezoidal, one figure giant, one tiny; flip the slanted corner twice until both are equal.",
  "Necker Landing: bistable perception — the cube flips which face is front; flip twice so the pink corner meets the door. Perception itself is the navigation.",
  "Penrose Stairs: impossible object traversed — four glowing steps, always ascending, arriving back where she started one floor up (vertical non-Euclidean).",
  "Transforming Room: geometry as verbs — rotate, reflect, shear the shape into its silhouette, in that order.",
  "The Same Room, Again: non-Euclidean topology + memory — the corridor loops to the same room with one detail changed (the picture's heart flipped); spot it.",
  "Lab · Shrink Ray: scale itself — discover, prepare, calibrate ×3, aim ×2, fire, enter; the ray cannot fire early or strand her. Terrarium Rainforest (4 taps, fireflies to the garden gate) exits into Stage 3A.1.",
].join("\n");

const FLOORPLAN = [
  "IMPOSSIBLE FLOORPLAN (never drawn as a map in-game; the window star is the only constant orientation):",
  "Heart-Seed room → over-long corridor → Permit Door → perspective gallery (key door) → Ames room → Necker landing → Penrose stairwell (up = up = one floor up) → Transforming Room → loop corridor → the same room, changed → Lab basement (below a house with no basement) → terrarium under glass → garden gate.",
  "Rooms are larger inside than the house; the corridor loops; the stairs ascend to their own start one floor up; the basement is under a planet too small for one. No room is revisited as a maze — sequence is linear, each door visibly the next, wrong taps only strengthen hints (3 tiers per room).",
  "Accessibility: every illusion is tap-operated (no drag precision, no timing), keyboard-operable, reduced-motion safe (flips/swaps, not spins); hints escalate cryptic → directional → explicit after 2 and 4 attempts.",
].join("\n");

interface RoomPlan {
  sceneId: string; illusion: string; sees: string; verb: string;
  solution: string; narration: string;
}
const ROOMS: RoomPlan[] = [
  { sceneId: "scene-kafka-house-house-permit", illusion: "Rules are literal (bureaucracy as physics)",
    sees: "A door with a form slot, Form 27-B/6 and a stamp, at the end of a corridor longer than the house.",
    verb: "Complete the procedure", solution: "Tap form, tap stamp, tap door (3).",
    narration: "the door wants a form. obviously." },
  { sceneId: "scene-kafka-house-house-perspective", illusion: "Forced perspective — apparent size becomes real",
    sees: "A key far too small (then too big) for the keyhole outline on the door.",
    verb: "Align by tapping: each tap makes the key's apparent size its real size",
    solution: "Tap the key 3 times until it matches the outline, then the door (4).",
    narration: "the key is the wrong size. or the door is." },
  { sceneId: "scene-kafka-house-house-ames", illusion: "Ames room — size constancy lies",
    sees: "Two figures in a slanted room, one giant, one tiny, both waving.",
    verb: "Flip the distortion", solution: "Tap the slanted corner twice until both figures are equal, then the door (3).",
    narration: "one of them is taller. the room is lying." },
  { sceneId: "scene-kafka-house-house-necker", illusion: "Necker cube — bistable perception",
    sees: "A wireframe cube on the landing that cannot decide which face is front; one corner is pink.",
    verb: "Flip perception", solution: "Tap the cube twice so the pink corner meets the door, then the door (3).",
    narration: "the cube can't decide which way it faces." },
  { sceneId: "scene-kafka-house-house-penrose", illusion: "Penrose stairs — impossible object, traversed",
    sees: "A square stairwell that only ascends; the landing door is above and behind her.",
    verb: "Climb the impossible", solution: "Tap the four glowing steps in turn, then the landing door — back where she started, one floor up (5).",
    narration: "the stairs only go up. somehow." },
  { sceneId: "scene-kafka-house-house-transform", illusion: "Geometric transformation — rotate / reflect / shear",
    sees: "A shape and its silhouette, and three labelled levers.",
    verb: "Apply transformations in order", solution: "Rotate, then Reflect, then Shear, then the door (4).",
    narration: "the room wants to be a different shape." },
  { sceneId: "scene-kafka-house-house-loop", illusion: "Non-Euclidean loop + spot-the-difference",
    sees: "The corridor loops and she is in the same room again — almost. The picture's heart has flipped.",
    verb: "Notice what changed", solution: "Tap the changed picture, then the door (2).",
    narration: "this room again. something changed." },
  { sceneId: "scene-lab-lab", illusion: "Scale transition — shrink ray",
    sees: "A lab under a house with no basement: terrarium rainforest under glass, a ray, a very small leaf door.",
    verb: "Discover, prepare, calibrate, aim, fire, enter",
    solution: "Terrarium, battery, dial ×3, target ×2, FIRE, leaf door (9). The ray cannot fire early or strand her.",
    narration: "a terrarium, a ray, a very small door." },
];

const ENTRY_NARRATION = "the house is bigger inside.";
const TERRARIUM_NARRATION = "the lab is enormous now. the rain is kind.";

function appendOnce(r: SpecRec, field: "notes" | "summary", text: string): boolean {
  if (r[field].includes(KAFKA_MARKER)) return false;
  const joined = r[field] ? `${r[field]}\n\n${KAFKA_MARKER}: ${text}` : `${KAFKA_MARKER}: ${text}`;
  if (joined.length > 5900) return false;
  r[field] = joined;
  return true;
}

export interface KafkaPlanReport {
  records: SpecRec[]; added: number; updated: number;
  summary: string; checks: string[];
}

export function applyKafkaHousePlanToData(input: SpecRec[]): KafkaPlanReport {
  const records = input.map((r) => ({ ...r, extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, updated = 0;
  const touch = (id: string, fn: (r: SpecRec) => boolean) => {
    const r = byId.get(id);
    if (r && fn(r)) updated++;
  };

  // Stage records: replace subdivision-stub summaries with the plan.
  touch("stage-5-the-nested-world", (r) => {
    let changed = false;
    if (!r.summary.includes(KAFKA_MARKER)) {
      r.summary = `${KAFKA_MARKER}: Stage 2A.1 — Tiny Planet arrival + Heart-Seed, the Kafka House stage start. ` +
        `Fork merge → tiny planet, door taller than the house (first non-Euclidean tell, uncommented) → tap house inside → ` +
        `Heart-Seed Beat 1 (5 heartbeat taps, message, 2 questions, coupon + 2 fragments; 8 minimum taps) → over-long corridor → Permit Door. ` +
        `Loved first, weird second.`;
      changed = true;
    }
    changed = appendOnce(r, "notes", `${START}\n\n${FIRST_PUZZLE}`) || changed;
    if (!r.entryGate) { r.entryGate = "Transit 1.6 arrival resolve; unchosen fork branch revisit-able from the star map before entering."; changed = true; }
    if (!r.completionGate) { r.completionGate = "Heart-Seed beat complete; corridor to the Permit Door (Stage 2A.2)."; changed = true; }
    return changed;
  });
  touch("stage-2a-2-illusion-rooms", (r) => {
    let changed = false;
    if (!r.summary.includes(KAFKA_MARKER)) {
      r.summary = `${KAFKA_MARKER}: Stage 2A.2 — Kafka House illusion rooms (13 minimum taps). ` +
        `Permit Door 3 (first puzzle: form → stamp → door; rules are literal) → Forced Perspective 4 (first true illusion: apparent size becomes real) → ` +
        `Ames Room 3 (size constancy lies) → Necker Landing 3 (perception flips). One broken rule of seeing per room; cute, never cruel.`;
      r.minTaps = 13; r.minActions = 13;
      changed = true;
    }
    changed = appendOnce(r, "notes", `${FIRST_PUZZLE}\n\n${TAXONOMY}`) || changed;
    if (!r.entryGate) { r.entryGate = "Heart-Seed beat complete (Stage 2A.1); corridor longer than the house."; changed = true; }
    if (!r.completionGate) { r.completionGate = "Necker pink corner meets the door; Penrose stairwell (Stage 2A.3)."; changed = true; }
    return changed;
  });
  touch("stage-2a-3-lab-basement", (r) => {
    let changed = false;
    if (!r.summary.includes(KAFKA_MARKER)) {
      r.summary = `${KAFKA_MARKER}: Stage 2A.3 — Penrose, transform, loop, Lab basement (24 minimum taps incl. terrarium exit). ` +
        `Penrose Stairs 5 (impossible object traversed, one floor up) → Transforming Room 4 (rotate/reflect/shear) → ` +
        `The Same Room, Again 2 (non-Euclidean loop, spot the change) → Lab shrink ray 9 → Terrarium Rainforest 4 → garden gate (Stage 3A.1).`;
      r.minTaps = 24; r.minActions = 24;
      changed = true;
    }
    changed = appendOnce(r, "notes", FLOORPLAN) || changed;
    if (!r.entryGate) { r.entryGate = "Necker Landing complete (Stage 2A.2)."; changed = true; }
    if (!r.completionGate) { r.completionGate = "Shrunk into the terrarium; fireflies to the garden gate (Stage 3A.1)."; changed = true; }
    return changed;
  });
  touch("dest-kafka-house", (r) =>
    appendOnce(r, "notes", `${START}\n\n${FLOORPLAN}`));

  // Room scenes: illusion class, what she sees, verb, exact solution.
  for (const room of ROOMS) {
    touch(room.sceneId, (r) => {
      let changed = appendOnce(r, "notes",
        `Illusion: ${room.illusion}. She sees: ${room.sees} Verb: ${room.verb}. ` +
        `Solution: ${room.solution} Wrong taps only raise attempts and strengthen hints ` +
        `(cryptic → directional → explicit at 2 and 4 attempts); no dead ends, no timers. ` +
        `Window star stays visible above the room.`);
      const plan = { illusion: room.illusion, sees: room.sees,
        verb: room.verb, solution: room.solution };
      if (JSON.stringify(r.extra.kafkaPlan) !== JSON.stringify(plan)) {
        r.extra = { ...r.extra, kafkaPlan: plan }; changed = true;
      }
      return changed;
    });
  }
  // Mechanics: name the taxonomy on the systems that carry it.
  touch("mech-non-euclidean", (r) => appendOnce(r, "notes",
    `Kafka House carries it: door taller than the house, corridor longer than the house is wide, ` +
    `rooms larger inside, Penrose stairs ascending to their own start one floor up, loop corridor to ` +
    `the same room changed, basement under a planet too small for one. Sequence stays linear and ` +
    `legible — non-Euclidean as wonder, never as maze.`));
  touch("mech-perspective", (r) => appendOnce(r, "notes",
    `Kafka House thesis: alignment = reality. Forced Perspective (apparent size becomes real, 4 taps) ` +
    `is the first true illusion puzzle; Ames (size constancy) and Necker (bistable flip) extend it.`));

  // Planned narration lines (Story tab): entry + one per room +
  // terrarium exit, under their stages, planned-proposed.
  const lineSpecs: { id: string; stageId: string; order: number; text: string }[] = [
    { id: "story-kafka-entry", stageId: "stage-5-the-nested-world", order: 1, text: ENTRY_NARRATION },
    ...ROOMS.map((room, i) => ({
      id: `story-kafka-${room.sceneId.replace(/^scene-(kafka-house-house-|lab-)/, "")}`,
      stageId: i < 4 ? "stage-2a-2-illusion-rooms" : "stage-2a-3-lab-basement",
      order: (i % 4) + 1, text: room.narration })), // 2A.2 rooms 1–4, 2A.3 rooms 1–4
    { id: "story-kafka-terrarium", stageId: "stage-2a-3-lab-basement", order: 5, text: TERRARIUM_NARRATION },
  ];
  for (const spec of lineSpecs) {
    if (byId.has(spec.id)) continue;
    const stage = byId.get(spec.stageId);
    if (!stage) continue;
    const rec: SpecRec = {
      id: spec.id, type: "Narration", title: spec.text,
      parentId: stage.id, area: stage.area, zone: stage.zone,
      stage: stage.stage, destination: "", scene: "",
      order: spec.order, status: "planned-proposed", role: "",
      summary: spec.text, entryGate: "", completionGate: "",
      minTaps: null, minActions: null, variable: "", duration: "",
      failure: "", persistence: "", rewards: "", dependencies: "",
      source: `${KAFKA_MARKER} — proposed line, not in ILY yet (voice: opening narration, sparse lowercase; room hint tier 1 in HouseJourney.tsx where one exists)`,
      verification: "not verified — planned line, export from Story tab to implement",
      notes: "", tags: ["story", "narration", "kafka-house"],
      x: 0, y: 0, createdAt: "", updatedAt: "",
      extra: { chapterId: stage.id, story: {
        set: "Kafka House (planned)", setOrder: 10, enabled: true,
        triggerKind: "room-entry", triggerValue: spec.order, phase: "",
        sceneId: "", syncedText: "", syncedOrder: 0,
        syncedTriggerValue: 0, ilyMissing: false } },
    };
    records.push(rec); byId.set(rec.id, rec); added++;
  }

  const kafkaLines = records.filter((r) => r.type === "Narration"
    && storyMetaOf(r)?.set === "Kafka House (planned)");
  const checks = [
    `stage start + first puzzle on 2A.1/2A.2, taxonomy on 2A.2, floorplan on 2A.3`,
    `${ROOMS.length} rooms with illusion/verb/solution`,
    `${kafkaLines.length} planned narration lines (entry + 8 rooms + terrarium)`,
    `minimum taps 2A.2 = 13, 2A.3 = 24 (37 house total after Heart-Seed)`,
  ];
  const summary = added || updated
    ? `${KAFKA_MARKER} applied to Atlas: stage start (door taller than the house → Heart-Seed → over-long corridor), ` +
      `first puzzle Permit Door 3 taps then Forced Perspective 4 as first true illusion, illusion taxonomy ` +
      `(literal rules → forced perspective → Ames → Necker → Penrose → transform → loop → scale), impossible floorplan, ` +
      `${ROOMS.length} rooms detailed, +${added} planned narration lines in the Story tab, ${updated} records updated. ` +
      `Atlas only — ILY runtime unchanged; narration lines are planned-proposed, not in ILY.`
    : `${KAFKA_MARKER} already applied: ${kafkaLines.length} planned narration lines, no changes.`;
  return { records, added, updated, summary, checks };
}
