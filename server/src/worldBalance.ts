/* World balance rework (2026-12-30, Dayne): "world 1 has 2 stages in
 * one region and all the other worlds have 2 stages in 2 regions
 * like, 1 per region, I really would have preferred for the amount
 * of stages in every region to be like 2-5 and the amount of
 * regions in every world also be like 2-5, but worlds with regions
 * containing more stages would has less regions on average to
 * roughly equal them out in size... the first 2 worlds could be a
 * little smaller than the average like 40% and 60% the average and
 * then the rest being in the 70-130% range so roughly 3-5 regions
 * but +/- 1 to average out the sizes".
 *
 * Size = total Stages in the World. Target table (Regions × Stages
 * per Region = total Stages):
 *   1 Dark World        2R [2,2]       =  4  (39% of average)
 *   2 Astral Interior   2R [3,3]       =  6  (59%)
 *   3 Tiny Planet       4R [3,3,2,2]   = 10  (98%)
 *   4 Moon Pool Caves   3R [4,3,4]     = 11  (107%)
 *   5 Nano Volcano      4R [2,2,2,3]   =  9  (88%)
 *   6 Tiny Limit        3R [4,4,5]     = 13  (127%)
 *   7 Astral Plane 2    4R [2,2,2,2]   =  8  (78%)
 *   8 Galactic          3R [4,4,4]     = 12  (117%)
 *   9 Bleak Wasteland   4R [3,2,3,2]   = 10  (98%)
 *  10 Robot             3R [3,3,3]     =  9  (88%)
 * Average of Worlds 3–10 = 10.25 Stages; every Region holds 2–5
 * Stages, every World 2–4 Regions, and the inverse rule holds:
 * Worlds whose Regions carry more Stages (Tiny Limit, Galactic,
 * Moon Pool) have fewer Regions, Worlds with sparser Regions
 * (Astral Plane 2, Nano Volcano, Bleak Wasteland) have more, so
 * totals stay in the 70–130% band.
 *
 * How: existing Stages subdivide (Transit 0 → T0.1/T0.2, Surgery →
 * 1.1/1.2, Transit 1 → T1.1–T1.6, 2A → 2A.1–2A.3, 3A/6/7/8 and the
 * planned Worlds' 9/10/11/12/13/2B/RW likewise), keeping their ids
 * on the first sub-Stage so audit/plants/edges survive. Dark World
 * gains a second Region (The Surgery Theatre) and the Astral
 * Interior a second (The Fork of Rose & Pearl) around existing
 * content — no new implemented content is claimed; sub-Stage
 * statuses are inherited. Planned Worlds gain Regions with 5
 * example Places each (standing rule: ≥5 Places per Region, ≥2
 * Steps between Places, torn fragment per Step, garden plant per
 * Stage), all planned-proposed. Sealed return-Regions, the
 * wormhole, Cut Lines and completion-audit numbers are unmoved.
 *
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyWorldBalance. New records
 * insert-if-absent; structural fields (area/zone/stage/parent/
 * order/extra) are set deterministically, prose is append-only
 * (marker-guarded) except first-apply retitles/counts. */
import type { SpecRec, SpecEdge } from "./changeSpec";

export const WORLD_BALANCE_MARKER = "World balance 2026-12-30";
const SOURCE = `${WORLD_BALANCE_MARKER} (Dayne) — Atlas design only`;
const NO_FAIL =
  "No fail state: nothing is lost, timed out or reset; she can leave via the " +
  "Star Map and resume exactly where she stopped.";
export const BALANCE_AVERAGE = 10.25;

type PlaceSpec = [string, string, string, string, string, string];
interface StageSpec {
  id: string; code: string; label: string; title: string; name: string;
  /** Playable Worlds: trail/off-trail node ids in this Stage. */
  nodes?: string[];
}
interface RegionSpec {
  id: string; slug: string; title: string; summary: string;
  stages: StageSpec[];
  /** Planned Worlds: new example Places (existing Regions keep theirs). */
  newPlaces?: PlaceSpec[];
  sealed?: boolean;
}
interface WorldSpec {
  num: number; id: string; slug: string; title: string;
  baseCode: string; chain?: "main" | "pearl";
  regions: RegionSpec[];
}
const st = (id: string, code: string, label: string, title: string,
  name: string, nodes?: string[]): StageSpec =>
  ({ id, code, label, title, name, nodes });
/** Planned sub-Stages: codes/labels/titles derived from the base
 * code and the first Place of each Stage (filled in below). */
const pst = (worldSlug: string, baseCode: string, baseLabel: string,
  start: number, n: number): StageSpec[] =>
  Array.from({ length: n }, (_, i) => ({
    id: start + i === 1 ? ""
      : `stage-pw-${worldSlug}-${baseCode.toLowerCase()}-${start + i}`,
    code: `${baseCode}.${start + i}`,
    label: `Stage ${baseCode}.${start + i} · ${baseLabel}`,
    title: "", name: "",
  }));

const WORLDS: WorldSpec[] = [
  { num: 1, id: "area-dark-room", slug: "dark-world", title: "Dark World",
    baseCode: "T0", regions: [
      { id: "zone-dark-room", slug: "dark-room", title: "The Dark Room",
        summary: "The dark room itself: red dot, listening room, podium heart and the rainbow bloom — Transit 0 in two Stages.",
        stages: [
          st("stage-1-opening-approach", "T0.1", "Transit 0.1",
            "Transit 0.1 — Opening Approach (calm prologue)", "Opening Approach",
            ["dest-red-dot", "scene-red-dot-circle", "dest-listening-room",
             "scene-listening-room-orb", "scene-listening-room-room",
             "dest-podium-heart", "scene-podium-heart-clear-heart",
             "scene-podium-heart-mid-pitch", "scene-podium-heart-laid-down",
             "scene-podium-heart-ily"]),
          st("stage-2-revelation", "T0.2", "Transit 0.2",
            "Transit 0.2 — Revelation (title bloom)", "Revelation",
            ["dest-rainbow-bloom", "scene-rainbow-bloom-explosion",
             "scene-rainbow-bloom-white", "scene-rainbow-bloom-really"]),
        ] },
      { id: "zone-surgery-theatre", slug: "surgery-theatre",
        title: "The Surgery Theatre",
        summary: "The operating theatre as its own Region of Dark World: Stage 1 Surgery in two Stages, incision then heart-seed.",
        stages: [
          st("stage-3-surgery", "1.1", "Stage 1.1 · Surgery",
            "Stage 1.1 — Surgery: the incision", "Surgery — the incision",
            ["dest-operating-theatre", "scene-operating-theatre-surgery-fade",
             "scene-operating-theatre-surgery-scalpel",
             "scene-operating-theatre-surgery-trace",
             "scene-operating-theatre-surgery-forceps"]),
          st("stage-1-2-surgery-heart-seed", "1.2", "Stage 1.2 · Surgery",
            "Stage 1.2 — Surgery: the heart-seed", "Surgery — the heart-seed",
            ["scene-operating-theatre-surgery-position",
             "scene-operating-theatre-surgery-longpress",
             "scene-operating-theatre-surgery-tweezers",
             "scene-operating-theatre-surgery-tap-heart",
             "scene-operating-theatre-surgery-dot"]),
        ] },
    ] },
  { num: 2, id: "area-astral-interior", slug: "astral-interior",
    title: "The Astral Interior", baseCode: "T1", regions: [
      { id: "zone-astral", slug: "astral-plane", title: "The Astral Plane",
        summary: "Arrival in the astral plane: the Place, the entry drift and the constellation clusters — Transit 1 in three Stages here.",
        stages: [
          st("stage-4-astral-navigation", "T1.1", "Transit 1.1",
            "Transit 1.1 — Astral Plane arrival", "Astral Plane arrival",
            ["dest-astral-plane"]),
          st("stage-t1-2-entry-drift", "T1.2", "Transit 1.2",
            "Transit 1.2 — Entry drift", "Entry drift",
            ["scene-astral-plane-astral-drift"]),
          st("stage-t1-3-constellation-clusters", "T1.3", "Transit 1.3",
            "Transit 1.3 — Constellation clusters", "Constellation clusters",
            ["scene-astral-plane-astral-clusters"]),
        ] },
      { id: "zone-fork-rose-pearl", slug: "fork-rose-pearl",
        title: "The Fork of Rose & Pearl",
        summary: "The starfield approach, the Transit 1 fork (1A rose / 1B pearl) and the arrival resolve — the second Region of the Astral Interior.",
        stages: [
          st("stage-t1-4-starfield-approach", "T1.4", "Transit 1.4",
            "Transit 1.4 — Starfield approach", "Starfield approach",
            ["scene-astral-plane-astral-approach"]),
          st("stage-t1-5-the-fork", "T1.5", "Transit 1.5",
            "Transit 1.5 — The fork (1A rose / 1B pearl)", "The fork",
            ["scene-astral-plane-astral-fork",
             "scene-astral-plane-astral-rose",
             "scene-astral-plane-astral-pearl"]),
          st("stage-t1-6-arrival-resolve", "T1.6", "Transit 1.6",
            "Transit 1.6 — Arrival resolve", "Arrival resolve",
            ["scene-astral-plane-astral-merge",
             "scene-pearl-arrival-resolve"]),
        ] },
    ] },
  { num: 3, id: "area-inside-the-heart", slug: "tiny-planet",
    title: "Tiny Planet", baseCode: "2A", regions: [
      { id: "zone-heart-seed-house", slug: "kafka-house", title: "Kafka House",
        summary: "The Kafka House Region of the Tiny Planet: arrival, illusion rooms and the Lab basement — Stage 2A in three Stages.",
        stages: [
          st("stage-5-the-nested-world", "2A.1", "Stage 2A.1",
            "Stage 2A.1 — Tiny Planet House arrival + Heart-Seed", "Arrival + Heart-Seed",
            ["dest-planet-house", "scene-planet-house-planet-house-entry",
             "dest-heart-seed", "scene-heart-seed-beat-0"]),
          st("stage-2a-2-illusion-rooms", "2A.2", "Stage 2A.2",
            "Stage 2A.2 — Kafka House illusion rooms", "Illusion rooms",
            ["dest-kafka-house", "scene-kafka-house-house-permit",
             "scene-kafka-house-house-perspective",
             "scene-kafka-house-house-ames",
             "scene-kafka-house-house-necker"]),
          st("stage-2a-3-lab-basement", "2A.3", "Stage 2A.3",
            "Stage 2A.3 — Penrose, transform, Lab basement", "Lab basement",
            ["scene-kafka-house-house-penrose",
             "scene-kafka-house-house-transform",
             "scene-kafka-house-house-loop",
             "dest-lab", "scene-lab-lab"]),
        ] },
      { id: "zone-organ", slug: "terrarium", title: "Terrarium",
        summary: "The Terrarium Region: initially a virtually penetrable rainforest when entered, organ-themed Places inside it — Stages 3A.1, 6.1 and 6.2.",
        stages: [
          st("stage-3a-terrarium-wonderland", "3A.1", "Stage 3A.1",
            "Stage 3A.1 — Wonderland / Terrarium Rainforest", "Terrarium Rainforest",
            ["dest-terrarium", "scene-terrarium-terrarium",
             "scene-wonderland-expansion",
             "scene-wonderland-too-big-too-small",
             "scene-wonderland-tea-party-logic",
             "scene-wonderland-cheshire-exit"]),
          st("stage-6-organ-zones-house", "6.1", "Stage 6.1 · Terrarium",
            "Stage 6.1 — Terrarium garden + breathing ocean (old Stage 6, placeholder)",
            "Garden + breathing ocean",
            ["dest-garden", "scene-garden-garden", "scene-garden-beat-1",
             "scene-garden-beat-2", "scene-garden-beat-6",
             "dest-lungs", "scene-lungs-lungs"]),
          st("stage-6-2-terrarium-house-butterfly", "6.2", "Stage 6.2 · Terrarium",
            "Stage 6.2 — Tiny house, kaleidoscope, butterfly cave (old Stage 6, placeholder)",
            "House, kaleidoscope, butterfly",
            ["dest-house", "scene-house-house", "scene-house-beat-5",
             "dest-kaleidoscope", "scene-kaleidoscope-eyes",
             "scene-kaleidoscope-beat-4", "scene-kaleidoscope-beat-8",
             "dest-stomach", "scene-stomach-stomach",
             "dest-spine", "scene-spine-spine",
             "scene-spine-vertebrae-stairs", "scene-spine-nerve-river"]),
        ] },
      { id: "zone-reef-memory", slug: "reef", title: "Reef, Memories & Coupons",
        summary: "The Reef Region: pink reef, memory constellation and coupon tree — old Stage 7 in two Stages (placeholder).",
        stages: [
          st("stage-7-reef-memories-coupons", "7.1", "Stage 7.1 · Reef & Memories",
            "Stage 7.1 — Pink Reef (old Stage 7, placeholder)", "Pink Reef",
            ["dest-reef", "scene-reef-reef", "scene-reef-beat-3",
             "scene-reef-beat-9"]),
          st("stage-7-2-memory-coupon", "7.2", "Stage 7.2 · Reef & Memories",
            "Stage 7.2 — Memory Constellation + Coupon Tree (old Stage 7, placeholder)",
            "Memory + Coupon Tree",
            ["dest-memories", "scene-memories-memories",
             "dest-coupons", "scene-coupons-coupons"]),
        ] },
      { id: "zone-finale", slug: "finale", title: "Finale",
        summary: "The Finale Region: star meadow into the Endless Garden hub — old Stage 8 in two Stages (placeholder).",
        stages: [
          st("stage-8-finale", "8.1", "Stage 8.1 · Finale",
            "Stage 8.1 — Star Meadow (old Stage 8, placeholder)", "Star Meadow",
            ["dest-star-meadow", "scene-star-meadow-beat-7",
             "scene-star-meadow-beat-10"]),
          st("stage-8-2-endless-garden", "8.2", "Stage 8.2 · Finale",
            "Stage 8.2 — Finale / Endless Garden hub (old Stage 8, placeholder)",
            "Endless Garden hub",
            ["dest-endless-garden", "scene-endless-garden-finale"]),
        ] },
    ] },
];

/* Planned Worlds: existing Regions keep their 5 Places; each new
 * Region adds 5 example Places with 2 Steps each. Stage counts per
 * Region follow the balance table in the header. */
WORLDS.push(
  { num: 4, id: "area-pw-moon-pool-caves", slug: "moon-pool-caves",
    title: "The Moon Pool Caves", baseCode: "9", chain: "main", regions: [
      { id: "zone-pw-moon-pool-caves-moon-pool", slug: "moon-pool",
        title: "The Moon Pool",
        summary: "Tide pools under a huge low moon, each pool a small mirror of the sky; the shore drains toward the cave mouth.",
        stages: pst("moon-pool-caves", "9", "Moon Pool Caves", 1, 4) },
      { id: "zone-pw-moon-pool-caves-tide-caves", slug: "tide-caves",
        title: "The Tide Caves",
        summary: "The flooded middle caves between the Moon Pool shore and the sealed Deep Cave: drowned stairs, lanternfish and oyster beds that open with the tide.",
        stages: pst("moon-pool-caves", "9", "Moon Pool Caves", 5, 3),
        newPlaces: [
          ["The Drowned Stair", "A staircase descending into black water, each step visible only when the moon's reflection is dragged across it.",
            "Steps in the Reflection", "Drag the reflection down the stair; submerged steps light up one by one.",
            "Hold Your Breath, Gently", "Hold to duck under the arch; bubbles rise spelling a soft arrow onward."],
          ["Lanternfish Hollow", "A hollow where lanternfish drift like slow sparks, curious about any light she brings.",
            "Follow the Lanterns", "Tap a lanternfish and the school rearranges into a dotted path through the dark.",
            "The Fish That Waited", "One old lanternfish has waited by the door for years; feeding it light opens the way."],
          ["The Singing Sump", "A sump where dripping water falls in perfect rhythm, each drop a note in a slow cave song.",
            "Drop Notes", "Tap in time with the drips; the song harmonises and the water level falls.",
            "The Low Note", "Hold for the deepest drop; its note shakes a pearl loose from the ceiling."],
          ["Pearl Oyster Beds", "Beds of oysters opening and closing with the tide, each holding a moonlit pearl.",
            "Open, Close", "Time taps to the oysters' rhythm; open ones glow, closed ones giggle shut.",
            "A Pearl for the Road", "The largest oyster offers its pearl freely — it hums near hidden water."],
          ["The Low Tide Door", "A door in the cave wall that only exists at low tide, its frame crusted with shells.",
            "Wait for Low Tide", "Drag the moon to drain the passage; the door fades in as the water leaves.",
            "Through to Warmth", "Beyond the door the air turns warm and sulphurous — the volcano is near."],
        ] },
      { id: "zone-pw-moon-pool-caves-deep-cave", slug: "deep-cave",
        title: "The Deep Cave", sealed: true,
        summary: "The sealed heart of the cave system: lightless, flooded, and unreachable from the Cave Mouth. Only the Nano Volcano's microbe lantern, carried back, opens the path in.",
        stages: pst("moon-pool-caves", "9", "Moon Pool Caves", 8, 4) },
    ] },
  { num: 5, id: "area-pw-nano-volcano", slug: "nano-volcano",
    title: "The Nano Volcano", baseCode: "10", chain: "main", regions: [
      { id: "zone-pw-nano-volcano-warm-vents", slug: "warm-vents",
        title: "The Warm Vents",
        summary: "Shallow volcanic springs at microbe scale, each vent a neighbourhood of glowing extremophiles.",
        stages: pst("nano-volcano", "10", "Nano Volcano", 1, 2) },
      { id: "zone-pw-nano-volcano-sulfur-shallows", slug: "sulfur-shallows",
        title: "The Sulfur Shallows",
        summary: "Yellow shallows between the vents and the core, where microbe colonies farm sulfur and trade crystals in a tiny market.",
        stages: pst("nano-volcano", "10", "Nano Volcano", 3, 2),
        newPlaces: [
          ["Brimstone Beach", "A beach of yellow crystals at microbe scale, warm underfoot and smelling faintly of matches.",
            "Warm Sand", "Tap the crystals; each one chimes and a colony peeks out to see who is visiting.",
            "Footprints of Light", "Her footprints glow where colonies gather in them, marking the path back."],
          ["The Yellow Lagoons", "Shallow lagoons striped with sulfur, each stripe a different colony's territory.",
            "Border Crossings", "Drag a droplet across the stripes; colonies wave it through like a passport.",
            "The Shared Lagoon", "Mix two stripes and both colonies celebrate the new colour together."],
          ["Microbe Hot Springs", "Tiny hot springs where elder microbes soak and gossip in bubbles.",
            "Bubble Gossip", "Tap bubbles to hear fragments of colony news, all of it kind.",
            "Soak and Glow", "Hold to soak; her fingertip glows warmer and the elders approve."],
          ["Sulfur Crystal Market", "A market of crystal stalls run by microbes, trading light for warmth.",
            "Trade Light", "Offer lantern light; the stallholders trade a sulfur crystal heart.",
            "The Generous Stall", "One stall gives everything away and is somehow the richest in the market."],
          ["The Warm Current", "A current of warm water flowing toward the volcano's heart, carrying glowing plankton.",
            "Ride the Current", "Tap to steer between crystal banks as the current carries her inward.",
            "Plankton Lanterns", "The plankton light the current's path like a string of tiny lamps."],
        ] },
      { id: "zone-pw-nano-volcano-volcano-core", slug: "volcano-core",
        title: "The Volcano Core",
        summary: "Inside the nano volcano itself: magma at a scale where a single bubble is a weather event and the microbes surf the convection.",
        stages: pst("nano-volcano", "10", "Nano Volcano", 5, 2) },
      { id: "zone-pw-nano-volcano-microbe-canopy", slug: "microbe-canopy",
        title: "The Microbe Canopy",
        summary: "Above the caldera, colonies bloom into a glowing canopy — the volcano's garden roof, where scale begins to give way.",
        stages: pst("nano-volcano", "10", "Nano Volcano", 7, 3),
        newPlaces: [
          ["The Bloom Canopy", "A canopy of blooming colonies arching over the caldera, petals of living light.",
            "Open the Blooms", "Tap buds to open them; each bloom releases a puff of glowing spores.",
            "Under the Canopy", "Walk the shaded path while blooms open overhead like slow fireworks."],
          ["Spore Drifts", "Drifts of spores piled like snow, each spore a sleeping microbe dreaming of warmth.",
            "Spore Angels", "Drag to make a spore angel; the spores wake giggling and resettle.",
            "The Dreaming Drift", "Hold still and the drift dreams aloud in soft chimes."],
          ["The Photosynthesis Terraces", "Terraces where colonies farm light itself, turning volcano-glow into food.",
            "Harvest Light", "Tap terraces in sequence; harvested light flows down in golden rivulets.",
            "Feed the Terraces", "Share lantern light back; the terraces bloom twice as bright."],
          ["Colony Bridges", "Bridges woven by colonies between canopy islands, springy and humming.",
            "Bounce the Bridge", "Tap to bounce gently; the bridge hums a note for every bounce.",
            "Bridge Builders", "Watch colonies weave a new bridge strand by strand toward her."],
          ["The Canopy Heart", "The heart of the canopy: one enormous bloom that opens only for a held breath.",
            "Hold and Bloom", "Hold to warm the bloom; it opens layer by layer like a slow sunrise.",
            "Smaller Than Spores", "At the bloom's centre, scale slips again — toward the Tiny Limit."],
        ] },
    ] },
  { num: 6, id: "area-pw-tiny-limit", slug: "tiny-limit",
    title: "The Tiny Limit", baseCode: "11", chain: "main", regions: [
      { id: "zone-pw-tiny-limit-planck-shore", slug: "planck-shore",
        title: "The Planck Shore",
        summary: "The smallest shoreline there is: grains of space-time, foam of virtual particles, and a horizon one Planck length away.",
        stages: pst("tiny-limit", "11", "Tiny Limit", 1, 4) },
      { id: "zone-pw-tiny-limit-uncertainty-fields", slug: "uncertainty-fields",
        title: "The Uncertainty Fields",
        summary: "Fields where everything is a probability until observed: fuzzy meadows, puddles of maybe, and an orchard of superpositions.",
        stages: pst("tiny-limit", "11", "Tiny Limit", 5, 4),
        newPlaces: [
          ["The Fuzzy Meadow", "A meadow that is only approximately there, its flowers smears of colour until looked at.",
            "Look at a Flower", "Hold to observe one flower; it settles into a definite, kind shape.",
            "Meadow of Maybes", "Release and the whole meadow softens back into possibility."],
          ["Probability Puddles", "Puddles labelled with percentages, each reflecting a slightly different sky.",
            "Step in the Likely", "Tap the highest-percentage puddle; its reflection becomes the real sky.",
            "The Unlikely Puddle", "A one-percent puddle reflects something wonderful and brief."],
          ["The Observer's Hill", "A hill from which observing settles the whole valley, one gentle glance at a time.",
            "Glance by Glance", "Drag her gaze across the valley; places sharpen where she looks.",
            "Blink", "Tap to blink; the valley rearranges itself politely while unobserved."],
          ["Superposition Orchard", "Trees that are both in blossom and in fruit until she chooses which to see.",
            "Blossom or Fruit", "Hold left for blossom, right for fruit; the orchard happily becomes either.",
            "Both at Once", "A rare tree stays both, and drops a fruit that tastes like spring."],
          ["The Collapse Gate", "A gate that exists in every position at once until she walks through one of them.",
            "Choose a Gate", "Tap one of the gate's ghost positions; it becomes solid around her.",
            "Through the Maybe", "Step through; behind her the gate relaxes back into all its positions."],
        ] },
      { id: "zone-pw-tiny-limit-beyond-the-limit", slug: "beyond-the-limit",
        title: "Beyond the Limit", sealed: true,
        summary: "Past the smallest scale, physics becomes abstract: dimensions fold, time braids, and places are equations. Sealed until the Galactic World's scale anchor gives it something huge to measure against.",
        stages: pst("tiny-limit", "11", "Tiny Limit", 9, 5) },
    ] },
  { num: 7, id: "area-pw-astral-plane-2", slug: "astral-plane-2",
    title: "Astral Plane 2: Electric Boogaloo", baseCode: "12", chain: "main",
    regions: [
      { id: "zone-pw-astral-plane-2-pocket-shallows", slug: "pocket-shallows",
        title: "The Pocket Shallows",
        summary: "The shallow edge of the pocket universe, where the wormhole mouth opens and small constellations bob to the beat.",
        stages: pst("astral-plane-2", "12", "Astral Plane 2", 1, 2) },
      { id: "zone-pw-astral-plane-2-echo-nebula", slug: "echo-nebula",
        title: "The Echo Nebula",
        summary: "A nebula that echoes every tap a beat later, turning the pocket universe's music into call and response.",
        stages: pst("astral-plane-2", "12", "Astral Plane 2", 3, 2),
        newPlaces: [
          ["The First Echo", "A cloud that repeats her first tap back to her, exactly one beat late and twice as musical.",
            "Tap and Answer", "Tap a rhythm; the nebula answers it harmonised. Match the answer to proceed.",
            "Echo Duet", "Tap along with the echo until the two rhythms lock into one groove."],
          ["Reverb Reefs", "Reefs of crystal that stretch every note into a long shimmering tail.",
            "Long Notes", "Hold a note and the reefs stretch it across the whole shallows.",
            "Reef Choir", "Tap crystals in rising order; the reverb stacks into a chord."],
          ["The Delayed Star", "A star whose light arrives a beat after it shines, so it dances slightly behind the music.",
            "Catch the Beat", "Tap when the light lands, not when it shines; the star approves.",
            "Sync the Star", "Nudge the star's orbit until its light lands on the beat."],
          ["Harmonic Shoals", "Shoals of small stars tuned like a scale, each one a note in the pocket universe's song.",
            "Play the Shoals", "Drag across the shoals; stars ring in sequence like a glockenspiel.",
            "The Missing Note", "One star is silent until she hums its note by holding it warm."],
          ["The Echo Gate", "A gate that opens only when its echo catches up with it.",
            "Wait for the Echo", "Tap the gate, then tap again exactly when the echo returns.",
            "Through in Stereo", "Pass through as gate and echo align into a single shining doorway."],
        ] },
      { id: "zone-pw-astral-plane-2-boogaloo-deep", slug: "boogaloo-deep",
        title: "The Boogaloo Deep", sealed: true,
        summary: "The deep heart of the pocket universe, sealed until the wormhole is stabilised from the Galactic Core.",
        stages: pst("astral-plane-2", "12", "Astral Plane 2", 5, 2) },
      { id: "zone-pw-astral-plane-2-constellation-ballroom",
        slug: "constellation-ballroom", title: "The Constellation Ballroom",
        summary: "A ballroom of partner stars waltzing in slow orbits — the pocket universe at its most musical, reached around the sealed Deep.",
        stages: pst("astral-plane-2", "12", "Astral Plane 2", 7, 2),
        newPlaces: [
          ["The Waltz Floor", "A floor of starlight where constellations waltz in three-quarter time.",
            "Step in Time", "Tap on the waltz beat to cross the floor between dancing pairs.",
            "The Turning Floor", "The floor itself rotates; ride it a full turn to the far side."],
          ["Partner Stars", "Pairs of stars orbiting each other, forever bowing and turning.",
            "Bow Back", "Tap a pair as they bow; they spin faster in delight.",
            "Change Partners", "Drag one star to a new partner; the whole ballroom rearranges."],
          ["The Spin Gallery", "A gallery of spinning galaxies hung like chandeliers, each turning at its own tempo.",
            "Match the Spin", "Hold to spin with a chandelier until its tempo matches hers.",
            "Chandelier Waltz", "Set every chandelier turning in sequence around the gallery."],
          ["Dip and Rise", "A dance figure made geography: a dip in starlight followed by a long rise.",
            "The Dip", "Slide down the dip as the music falls, stars trailing behind her.",
            "The Rise", "Tap in rhythm to climb the rise, each beat a step of light."],
          ["The Final Bow", "The ballroom's last figure: every constellation bows toward the wormhole home.",
            "Take a Bow", "Hold to bow back; the ballroom applauds in twinkles.",
            "Encore Door", "An encore door opens toward huge scales — the Galactic World."],
        ] },
    ] },
  { num: 8, id: "area-pw-galactic-world", slug: "galactic-world",
    title: "The Galactic World", baseCode: "13", chain: "main", regions: [
      { id: "zone-pw-galactic-world-spiral-arm", slug: "spiral-arm",
        title: "The Spiral Arm",
        summary: "One arm of a galaxy, walked at huge scale: star nurseries, nebula gardens and the scale anchor.",
        stages: pst("galactic-world", "13", "Galactic World", 1, 4) },
      { id: "zone-pw-galactic-world-nebula-nurseries", slug: "nebula-nurseries",
        title: "The Nebula Nurseries",
        summary: "Where stars are born: cradle clouds, protostar rows and accretion cradles, puzzles at the scale of stellar birth.",
        stages: pst("galactic-world", "13", "Galactic World", 5, 4),
        newPlaces: [
          ["The Cradle Clouds", "Clouds of gas rocking newborn stars, each cradle a light-year wide.",
            "Rock a Cradle", "Drag slowly to rock a cloud; the protostar inside settles and brightens.",
            "Lullaby of Gravity", "Hold to hum with the cloud's gravity until every cradle stills."],
          ["Protostar Row", "A row of protostars in ascending brightness, like lamps being lit one by one.",
            "Light the Row", "Tap protostars in order of brightness; each one ignites a little more.",
            "The Shy Protostar", "One protostar hides behind its cloud until warmed by patient holding."],
          ["The Accretion Cradles", "Discs of gas spiralling into young stars, feeding them ring by ring.",
            "Feed a Star", "Drag gas rings inward; the star grows brighter with every ring.",
            "Ring Upon Ring", "Balance three discs at once so no star is fed too fast."],
          ["Stellar Twins Nursery", "Twin stars born together, orbiting their shared cradle in perfect step.",
            "Twin Orbits", "Tap to nudge one twin; the other mirrors it across the cradle.",
            "First Dance", "Align both twins' orbits into a single shared ring of light."],
          ["The First Light", "The moment a new star ignites fully, flooding the nursery with first light.",
            "Ignition", "Hold through the brightening; the star's first light washes over her.",
            "Name the Star", "Tap a pattern of twinkles to name the star; it answers with a flare."],
        ] },
      { id: "zone-pw-galactic-world-galactic-core", slug: "galactic-core",
        title: "The Galactic Core",
        summary: "The galaxy's heart: cluster crowds, accretion gardens, the event horizon shore and the conductor's podium.",
        stages: pst("galactic-world", "13", "Galactic World", 9, 4) },
    ] },
  { num: 9, id: "area-pw-bleak-wasteland", slug: "bleak-wasteland",
    title: "The Bleak Wasteland World", baseCode: "2B", chain: "pearl",
    regions: [
      { id: "zone-pw-bleak-wasteland-pale-flat", slug: "pale-flat",
        title: "The Pale Flat",
        summary: "The bleak minimalistic flat where the pearl branch lands: salt pan, broken causeway, pale observatory.",
        stages: pst("bleak-wasteland", "2B", "Bleak Wasteland", 1, 3) },
      { id: "zone-pw-bleak-wasteland-salt-cathedral", slug: "salt-cathedral",
        title: "The Salt Cathedral",
        summary: "A cathedral grown from salt at the wasteland's edge, its windows brine, its choir evaporation — bleak, but beautiful.",
        stages: pst("bleak-wasteland", "2B", "Bleak Wasteland", 4, 2),
        newPlaces: [
          ["The Salt Nave", "A nave of white salt pillars, footprints the only decoration.",
            "Footprints in Salt", "Tap to walk; each footprint stays, a small record that she was here.",
            "The Quiet Nave", "Hold still; the cathedral's silence slowly fills with a held note."],
          ["Brine Windows", "Windows of brine that crystallise into patterns as they dry.",
            "Crystallise", "Drag warmth across a window; salt flowers bloom in the glass.",
            "Window Light", "Align the crystals so pale light falls in a heart on the floor."],
          ["The Evaporation Choir", "Pools that sing as they evaporate, each pool a voice thinning to salt.",
            "Voices Thinning", "Tap pools in order; their notes rise as the water leaves.",
            "The Last Voice", "One pool refuses to dry until she listens to its whole song."],
          ["Pillar of Salt", "A single pillar, taller than the rest, with a handprint pressed into it long ago.",
            "The Handprint", "Hold her hand to the print; it fits, and the pillar warms.",
            "Salt Tears", "The pillar weeps brine that crystallises into a small staircase."],
          ["The Dry Font", "A font that holds no water, only a perfect circle of salt.",
            "Fill the Font", "Drag mirages toward the font until one becomes real water.",
            "First Drink", "The font fills for the first time; the cathedral brightens."],
        ] },
      { id: "zone-pw-bleak-wasteland-far-bleak", slug: "far-bleak",
        title: "The Far Bleak", sealed: true,
        summary: "The far side of the wasteland, sealed until the Robot World's repair arm rebuilds the broken causeway.",
        stages: pst("bleak-wasteland", "2B", "Bleak Wasteland", 6, 3) },
      { id: "zone-pw-bleak-wasteland-glass-dunes", slug: "glass-dunes",
        title: "The Glass Dunes",
        summary: "Dunes fused to glass by old lightning, mirroring the pale sky — the wasteland's last, brightest stretch.",
        stages: pst("bleak-wasteland", "2B", "Bleak Wasteland", 9, 2),
        newPlaces: [
          ["The Glass Slope", "A slope of fused sand, smooth as a slide and ringing faintly underfoot.",
            "Slide the Slope", "Drag to slide; the glass rings a descending scale behind her.",
            "Footprints of Frost", "Her steps frost the glass briefly, then melt back to mirror."],
          ["Mirror Dunes", "Dunes that mirror each other, so the horizon repeats forever.",
            "Find the Real Dune", "Tap dunes; false ones ripple, the real one rings true.",
            "Horizon, Repeated", "Align two mirrors until the repetitions form a single path."],
          ["The Refraction Ridge", "A ridge that bends light, so the sky appears below the ground.",
            "Bent Sky", "Drag the ridge's edge to bend the sky back into place.",
            "Rainbow in the Glass", "Hold light through the ridge until it splits into a pale rainbow."],
          ["Shard Gardens", "Gardens of glass shards planted in rows, tinkling in the wind.",
            "Tinkle Rows", "Brush the rows; shards chime in sequence like a glass xylophone.",
            "Plant a Shard", "Plant a fallen shard; it grows a small glass flower by morning."],
          ["The Last Mirage", "The wasteland's final mirage: a lake that is almost, nearly, actually there.",
            "Approach Slowly", "Tap gently to approach; rushing makes the mirage retreat.",
            "Real Water", "Reach it slowly enough and the mirage stays — real water, at last."],
        ] },
    ] },
  { num: 10, id: "area-pw-robot-world", slug: "robot-world",
    title: "The Robot World", baseCode: "RW", chain: "pearl", regions: [
      { id: "zone-pw-robot-world-assembly-yards", slug: "assembly-yards",
        title: "The Assembly Yards",
        summary: "Where cupid robots are assembled: the Cupid Works, conveyor gardens, arrow quiver, nursery and repair yard.",
        stages: pst("robot-world", "RW", "Robot World", 1, 3) },
      { id: "zone-pw-robot-world-maintenance-meadows",
        slug: "maintenance-meadows", title: "The Maintenance Meadows",
        summary: "Meadows where robots rest, recharge and are lovingly maintained — oil flowers, spare-parts orchards and retired robots on benches.",
        stages: pst("robot-world", "RW", "Robot World", 4, 3),
        newPlaces: [
          ["The Oil Meadow", "A meadow of mechanical flowers that bloom with oil instead of nectar.",
            "Oil Blooms", "Tap flowers to open them; robot bees collect the oil happily.",
            "Meadow Hum", "Hold to listen: the whole meadow hums at a contented idle."],
          ["Spare Parts Orchard", "Trees that grow spare parts: gears for fruit, springs for blossom.",
            "Pick a Gear", "Tap ripe gears to harvest them for the repair yard.",
            "Spring Blossom", "Shake a tree gently; springs bounce down and roll into a pile."],
          ["The Lubrication Brook", "A brook of clear oil where robots dip their joints and sigh.",
            "Dip and Sigh", "Drag a robot's arm through the brook; it sighs with relief.",
            "Brook Reflections", "The oil reflects the sky perfectly, robots and all."],
          ["Retired Robots' Bench", "A bench where retired cupid robots watch the meadows and tell stories.",
            "Story Time", "Tap a retired robot; it tells a story of arrows long ago.",
            "The Oldest Cupid", "The oldest robot remembers the first heart it ever aimed at."],
          ["The Tune-Up Shed", "A shed where robots queue for tune-ups, polishing and kind words.",
            "Tune-Up Queue", "Tap robots in queue order; each leaves shinier than the last.",
            "Kind Words", "Hold to polish a robot while it beeps a thank-you tune."],
        ] },
      { id: "zone-pw-robot-world-robot-heart", slug: "robot-heart",
        title: "The Robot Heart",
        summary: "The heart of the Robot World: maintenance cathedral, memory vaults, gear gardens, union hall and the Great Robot Heart.",
        stages: pst("robot-world", "RW", "Robot World", 7, 3) },
    ] },
);

/* Visit order (planned chains): sealed Regions interleave — she
 * leaves a World with a Region still sealed, unlocks it from a
 * different World, and returns. Keys are region ids. */
const VISIT_REGIONS: Record<"main" | "pearl", string[]> = {
  main: [
    "zone-pw-moon-pool-caves-moon-pool",
    "zone-pw-moon-pool-caves-tide-caves",
    "zone-pw-nano-volcano-warm-vents",
    "zone-pw-moon-pool-caves-deep-cave",
    "zone-pw-nano-volcano-sulfur-shallows",
    "zone-pw-nano-volcano-volcano-core",
    "zone-pw-nano-volcano-microbe-canopy",
    "zone-pw-tiny-limit-planck-shore",
    "zone-pw-tiny-limit-uncertainty-fields",
    "zone-pw-astral-plane-2-pocket-shallows",
    "zone-pw-astral-plane-2-echo-nebula",
    "zone-pw-astral-plane-2-constellation-ballroom",
    "zone-pw-galactic-world-spiral-arm",
    "zone-pw-galactic-world-nebula-nurseries",
    "zone-pw-tiny-limit-beyond-the-limit",
    "zone-pw-galactic-world-galactic-core",
    "zone-pw-astral-plane-2-boogaloo-deep",
  ],
  pearl: [
    "zone-pw-bleak-wasteland-pale-flat",
    "zone-pw-bleak-wasteland-salt-cathedral",
    "zone-pw-robot-world-assembly-yards",
    "zone-pw-robot-world-maintenance-meadows",
    "zone-pw-bleak-wasteland-far-bleak",
    "zone-pw-bleak-wasteland-glass-dunes",
    "zone-pw-robot-world-robot-heart",
  ],
};
/* Existing Stage record id per planned World (first sub-Stage). */
const BASE_STAGE_ID: Record<string, string> = {
  "moon-pool-caves": "stage-9-moon-pool-caves",
  "nano-volcano": "stage-10-nano-volcano",
  "tiny-limit": "stage-11-tiny-limit",
  "astral-plane-2": "stage-12-astral-plane-2",
  "galactic-world": "stage-13-galactic-world",
  "bleak-wasteland": "stage-2b-wasteland",
  "robot-world": "stage-robot-platformer",
};
const PLANT_KINDS = ["fern", "orchid", "moss", "anemone", "pine",
  "rose", "lily", "vine", "sprout", "bloom"];

function slugify(t: string): string {
  return t.toLowerCase().replace(/^the /, "").replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
function blank(partial: Partial<SpecRec> & { id: string; type: string; title: string }): SpecRec {
  return {
    parentId: "", area: "", zone: "", stage: "", destination: "", scene: "",
    order: 9999, status: "planned-proposed", role: "stage", summary: "",
    entryGate: "", completionGate: "", minTaps: null, minActions: null,
    variable: "", duration: "", failure: NO_FAIL,
    persistence: "Progress persists per Step; leaving and returning resumes in place.",
    rewards: "", dependencies: "", source: SOURCE,
    verification: "Atlas design only — not implemented in ILY (planned-proposed " +
      "until built there and verified on the moto g57).",
    notes: `${WORLD_BALANCE_MARKER}: example content only — not in ILY.`,
    tags: ["world-balance", "example-content"], x: 100, y: 3600, extra: {},
    createdAt: "", updatedAt: "", ...partial,
  };
}
/** Distribute `places` Places over `stages` Stages as evenly as
 * possible (larger Stages first): 5 over 4 → [2,1,1,1]. */
function distribute(places: number, stages: number): number[] {
  const base = Math.floor(places / stages), rem = places % stages;
  return Array.from({ length: stages }, (_, i) => base + (i < rem ? 1 : 0));
}

export interface WorldBalanceResult {
  records: SpecRec[]; edges: SpecEdge[]; added: number; updated: number;
  edgesAdded: number; edgesRemoved: number; summary: string;
  table: string[];
}

export function applyWorldBalanceToData(
  inputRecords: SpecRec[], inputEdges: SpecEdge[],
): WorldBalanceResult {
  const records = inputRecords.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  let edges = inputEdges.map((e) => ({ ...e }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, edgesAdded = 0, edgesRemoved = 0;
  const updatedIds = new Set<string>();
  const insertedIds = new Set<string>();
  const insert = (rec: SpecRec): SpecRec => {
    const existing = byId.get(rec.id);
    if (existing) return existing;
    insertedIds.add(rec.id);
    rec.x = 100 + (rec.order % 16) * 100;
    rec.y = 3600 + Math.floor((rec.order % 1600) / 16) * 40;
    records.push(rec); byId.set(rec.id, rec); added++;
    return rec;
  };
  const touch = (r: SpecRec | undefined, fn: (r: SpecRec) => void) => {
    if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before && !insertedIds.has(r.id))
      updatedIds.add(r.id);
  };
  const appendNote = (r: SpecRec, text: string) => {
    if (r.notes.includes(WORLD_BALANCE_MARKER)) return;
    const next = r.notes ? `${r.notes}\n${text}` : text;
    if (next.length <= 6000) r.notes = next;
  };
  const addTags = (r: SpecRec, ...tags: string[]) => {
    for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
  };
  const childrenOf = () => {
    const m = new Map<string, SpecRec[]>();
    for (const r of records) {
      const a = m.get(r.parentId) ?? []; a.push(r); m.set(r.parentId, a);
    }
    return m;
  };

  const table: string[] = [];
  let globalStage = 0, globalRegion = 0;
  /* Planned Places in visit order, for route edges + Order. */
  const visitPlaces: Record<"main" | "pearl", SpecRec[]> = { main: [], pearl: [] };
  const regionPlaces = new Map<string, SpecRec[]>();

  for (const world of WORLDS) {
    const totalStages = world.regions.reduce((n, r) => n + r.stages.length, 0);
    const pct = Math.round((totalStages / BALANCE_AVERAGE) * 100);
    table.push(`${world.num} ${world.title}: ${world.regions.length} Regions ` +
      `[${world.regions.map((r) => r.stages.length).join(",")}] = ${totalStages} Stages (${pct}%)`);
    const planned = !!world.chain;
    const baseStageId = planned ? BASE_STAGE_ID[world.slug]! : "";
    const baseStage = baseStageId ? byId.get(baseStageId) : undefined;
    const worldRec = byId.get(world.id);
    const firstApply = !(worldRec?.extra.worldBalance as { applied?: boolean } | undefined)?.applied;
    touch(worldRec, (r) => {
      r.extra = { ...r.extra, worldBalance: {
        applied: true, worldNum: world.num, regions: world.regions.length,
        stagesPerRegion: world.regions.map((x) => x.stages.length),
        totalStages, pctOfAverage: pct, averageStages: BALANCE_AVERAGE } };
      if (firstApply && planned) {
        r.completionGate = `Visit all ${world.regions.length} Regions ` +
          `(${world.regions.map((x) => x.title).join(", ")}; 5 Places each, ` +
          "at least 2 Steps between Places); sealed Regions complete on the return visit.";
        r.variable = `${world.regions.length * 5} Places, ${world.regions.length * 10}+ Steps ` +
          `across ${world.regions.length} Regions and ${totalStages} Stages (example contents).`;
      }
      appendNote(r, `${WORLD_BALANCE_MARKER}: World ${world.num} rebalanced to ` +
        `${world.regions.length} Regions × [${world.regions.map((x) => x.stages.length).join(", ")}] ` +
        `Stages = ${totalStages} Stages (${pct}% of the ${BALANCE_AVERAGE}-Stage average of Worlds 3–10; ` +
        "Worlds 1–2 at ~40%/~60%, the rest 70–130%). More Stages per Region ⇒ fewer Regions, " +
        "so Worlds stay roughly equal in size.");
      addTags(r, "world-balance");
    });

    let stageInWorld = 0;
    for (const region of world.regions) {
      const regionOrder = 60 + globalRegion++;
      const existingRegion = byId.get(region.id);
      const regionRec = existingRegion ?? insert(blank({
        id: region.id, type: "Zone", title: region.title,
        parentId: world.id, area: world.title, zone: region.title,
        order: regionOrder,
        status: planned ? "planned-proposed" : "implemented-unverified",
        role: planned ? "stage" : (world.num === 1 ? "stage" : "transit"),
        summary: region.summary,
        entryGate: planned
          ? "Enter from the previous Place in visit order (at least 2 Steps between Places)."
          : "Existing content, regrouped: this Region outline is drawn around Places/Steps that already exist in ILY.",
        completionGate: planned
          ? `Visit all 5 Places across its ${region.stages.length} Stages.`
          : `Complete its ${region.stages.length} Stages.`,
        variable: planned
          ? `5 Places, ${region.stages.length} Stages, at least 2 Steps between consecutive Places.`
          : `${region.stages.length} Stages over existing Places/Steps (Atlas regrouping, no new implemented content).`,
        duration: planned ? "≈10–15 min example content" : "",
        verification: planned
          ? "Atlas example design only — not implemented in ILY (planned-proposed until built there and verified on the moto g57)."
          : "Atlas regrouping of existing implemented-unverified content; moto g57 verification still owed, not ✅.",
        tags: ["world-balance", ...(planned ? ["planned-worlds", "example-content", world.slug] : [])],
        extra: planned
          ? { plannedWorld: true, worldSlug: world.slug, chain: world.chain,
              exampleContent: true, regionSlug: region.slug, cutLine: "post" }
          : { worldBalanceRegion: true },
      }));
      touch(regionRec, (r) => {
        r.parentId = world.id; r.area = world.title; r.zone = region.title;
        r.order = regionOrder;
        if (planned) r.extra = { ...r.extra, plannedWorld: true,
          worldSlug: world.slug, chain: world.chain, regionSlug: region.slug };
        r.extra = { ...r.extra, worldBalance: {
          worldNum: world.num, stageCount: region.stages.length,
          stageCodes: region.stages.map((s) => s.code) } };
        if (firstApply && planned && existingRegion) {
          r.completionGate = `Visit all 5 Places across its ${region.stages.length} Stages.`;
          r.variable = `5 Places, ${region.stages.length} Stages, at least 2 Steps between consecutive Places.`;
        }
        appendNote(r, `${WORLD_BALANCE_MARKER}: Region holds ${region.stages.length} Stages ` +
          `(${region.stages.map((s) => s.code).join(", ")}) in World ${world.num} ` +
          `(${world.regions.length} Regions, ${totalStages} Stages total).`);
        addTags(r, "world-balance");
      });

      /* Places in this Region (planned Worlds): existing Places keep
       * their ids/contents; new Regions gain 5 example Places. */
      let places: SpecRec[] = [];
      if (planned) {
        places = region.newPlaces ? [] : records
          .filter((r) => r.type === "Destination" && r.parentId === region.id)
          .sort((a, b) => Number(a.extra.visitIndex ?? a.order)
            - Number(b.extra.visitIndex ?? b.order) || a.id.localeCompare(b.id));
        if (region.newPlaces) {
          for (const spec of region.newPlaces) {
            const placeId = `dest-pw-${world.slug}-${slugify(spec[0])}`;
            if (!byId.has(placeId)) {
              places.push(insert(blank({
                id: placeId, type: "Destination", title: spec[0],
                parentId: region.id, area: world.title, zone: region.title,
                summary: spec[1],
                entryGate: `Enter ${region.title} (${world.title}); at least 2 Steps from the previous Place.`,
                completionGate: `Finish its 2 outgoing Steps toward the next Place in visit order.`,
                variable: "Design target ≈16 taps/actions across 2 Steps (proposed, not audited).",
                duration: "≈2 min example content",
                rewards: "Torn picture fragments in its Steps (Photo Album).",
                dependencies: "Example design only; post-cut, never a Cut Line gate.",
                tags: ["planned-worlds", "example-content", "world-balance", world.slug],
                extra: { plannedWorld: true, worldSlug: world.slug,
                  regionSlug: region.slug, chain: world.chain,
                  exampleContent: true, cutLine: "post" },
              })));
            } else places.push(byId.get(placeId)!);
            const place = byId.get(placeId)!;
            const stepSpecs: [string, string][] = [[spec[2], spec[3]], [spec[4], spec[5]]];
            stepSpecs.forEach(([stepTitle, stepSummary], si) => {
              const stepId = `scene-pw-${world.slug}-${slugify(spec[0])}-${si + 1}`;
              if (!byId.has(stepId)) {
                insert(blank({
                  id: stepId, type: "Scene", title: stepTitle,
                  parentId: placeId, area: world.title, zone: region.title,
                  destination: spec[0], scene: stepTitle, summary: stepSummary,
                  entryGate: `Enter “${spec[0]}” (${region.title}, ${world.title}).`,
                  completionGate: `Finish “${stepTitle}” — Step ${si + 1} of 2 between “${spec[0]}” and the next Place in visit order.`,
                  variable: "Design target ≈8 taps/actions (proposed, not audited).",
                  duration: "≈1 min example content",
                  rewards: "One torn picture fragment hidden in this Step (Photo Album).",
                  tags: ["planned-worlds", "example-content", "world-balance", world.slug],
                  extra: { plannedWorld: true, worldSlug: world.slug,
                    regionSlug: region.slug, chain: world.chain,
                    exampleContent: true, cutLine: "post", stepIndex: si },
                }));
                insert(blank({
                  id: `beat-pw-${world.slug}-${slugify(spec[0])}-${si + 1}`,
                  type: "Beat", title: `${stepTitle} — tap detail`,
                  parentId: stepId, area: world.title, zone: region.title,
                  destination: spec[0], scene: stepTitle,
                  summary: `Tap detail for “${stepTitle}”: repeated taps/drags advance the Step; no fail state, progress holds where left.`,
                  variable: "Design target ≈8 taps/actions (proposed, not audited).",
                  tags: ["planned-worlds", "example-content", "world-balance", world.slug],
                  extra: { plannedWorld: true, worldSlug: world.slug,
                    regionSlug: region.slug, chain: world.chain,
                    exampleContent: true, cutLine: "post", stepIndex: si },
                }));
                insert(blank({
                  id: `torn-fragment-${stepId}`, type: "Photo/Fragment",
                  title: `Torn fragment — ${stepTitle}`, parentId: stepId,
                  area: world.title, zone: region.title,
                  destination: spec[0], scene: stepTitle,
                  summary: `A torn piece of a random photo, hidden in the Step “${stepTitle}” (${spec[0]}, ${world.title}). Found by exploring the Step; kept for the Photo Album object she gets eventually. Atlas keeps metadata only — no image, no caption.`,
                  entryGate: `Explore the Step “${stepTitle}”; revisits can still yield the piece.`,
                  completionGate: "Fragment found and held; pasted into the Photo Album once unlocked.",
                  variable: "1 torn fragment in this Step; piece of a random photo (pieces-per-photo proposed 4).",
                  duration: "",
                  rewards: "One torn picture piece toward a Photo Album page; torn-paper plant leaf in the Terrarium Garden.",
                  tags: ["planned-worlds", "torn-fragment", "photo-album", "world-balance"],
                  extra: { plannedWorld: true, worldSlug: world.slug,
                    regionSlug: region.slug, chain: world.chain,
                    exampleContent: true, cutLine: "post", tornFragment: true,
                    stepId, photoSource: "random photo (piece)",
                    albumObject: "item-photo-album" },
                }));
              }
              void place;
            });
          }
          /* Keep spec order for new Regions (existing Places, if a
           * re-apply finds them, sort by spec position). */
          const specOrder = new Map(region.newPlaces.map((s, i) =>
            [`dest-pw-${world.slug}-${slugify(s[0])}`, i]));
          places.sort((a, b) => (specOrder.get(a.id) ?? 99) - (specOrder.get(b.id) ?? 99));
        }
        regionPlaces.set(region.id, places);
      }

      /* Stage assignment: planned Places distributed over the
       * Region's Stages; playable nodes listed explicitly. */
      const counts = planned ? distribute(places.length, region.stages.length) : [];
      let placeCursor = 0;
      region.stages.forEach((stageSpec, si) => {
        stageInWorld++;
        const stageId = stageSpec.id || baseStageId;
        const stagePlaces = planned
          ? places.slice(placeCursor, placeCursor + (counts[si] ?? 0)) : [];
        placeCursor += counts[si] ?? 0;
        const nodeIds = stageSpec.nodes ?? [];
        const firstName = planned
          ? (stagePlaces[0]?.title.replace(/^The /, "") ?? region.title)
          : stageSpec.name;
        const title = stageSpec.title
          || `Stage ${stageSpec.code} — ${region.title}: ${firstName}`;
        const existingStage = byId.get(stageId);
        const inheritFrom = existingStage ?? baseStage
          ?? byId.get(region.stages[0]!.id || baseStageId);
        const stageRec = existingStage ?? insert(blank({
          id: stageId, type: "Stage", title,
          parentId: region.id, area: world.title, zone: region.title,
          stage: stageSpec.label, order: 3000 + globalStage,
          status: inheritFrom?.status ?? (planned ? "planned-proposed" : "implemented-unverified"),
          role: (inheritFrom?.role || "stage") as SpecRec["role"],
          summary: planned
            ? `Example Stage ${stageSpec.code} of ${world.title} (${region.title}): ` +
              `${stagePlaces.map((p) => p.title).join(" → ") || region.title}. ` +
              `One of ${region.stages.length} Stages in this Region, ${totalStages} in the World.`
            : `Stage ${stageSpec.code} — ${stageSpec.name}: a subdivision of the existing ` +
              `Journey in ${region.title}, ${world.title} (${WORLD_BALANCE_MARKER}). ` +
              "No new implemented content is claimed; status is inherited from the Stage it subdivides.",
          entryGate: planned
            ? "Previous Place/Stage in visit order (sealed Regions interleave — see route/unlock edges)."
            : "Previous Stage on the Journey.",
          completionGate: planned
            ? `Visit ${stagePlaces.map((p) => p.title).join(", ") || "its Places"} and their outgoing Steps.`
            : "Complete its Steps; the Journey continues into the next Stage.",
          variable: planned
            ? `Design target ≈${stagePlaces.length * 16} taps/actions across ${stagePlaces.length} Place(s) (proposed, not audited).`
            : "Tap counts live on its Steps/tap detail (audited minima unchanged).",
          duration: planned ? "≈3–6 min example content" : "",
          rewards: "Terrarium Garden plant for this Stage.",
          dependencies: planned
            ? "Post-cut example content; never blocks Cut Line A/B."
            : "Existing Journey order; Cut Lines unmoved.",
          verification: planned
            ? "Atlas example design only — not implemented in ILY (planned-proposed until built there and verified on the moto g57)."
            : "Atlas subdivision of existing content; verification inherited — moto g57 check still owed where it was owed, not ✅.",
          tags: ["world-balance", ...(planned ? ["planned-worlds", "example-content", world.slug] : [])],
          extra: {},
        }));
        const stageOrder = 3000 + globalStage++;
        touch(stageRec, (r) => {
          if (firstApply && existingStage) r.title = title;
          r.parentId = region.id; r.area = world.title; r.zone = region.title;
          r.stage = stageSpec.label; r.order = stageOrder;
          r.extra = { ...r.extra, gateLabel: stageSpec.code,
            chapterId: stageId,
            worldBalance: { worldNum: world.num, region: region.title,
              stageIndexInWorld: stageInWorld,
              stageIndexInRegion: si + 1, code: stageSpec.code,
              baseCode: world.baseCode } };
          if (planned) r.extra = { ...r.extra, plannedWorld: true,
            worldSlug: world.slug, chain: world.chain, exampleContent: true,
            ...(world.slug === "bleak-wasteland" || world.slug === "robot-world"
              ? { optional: true } : {}) };
          appendNote(r, `${WORLD_BALANCE_MARKER}: Stage ${stageSpec.code} is Stage ` +
            `${si + 1} of ${region.stages.length} in ${region.title}, Stage ${stageInWorld} of ` +
            `${totalStages} in World ${world.num} ${world.title} (${pct}% of the ` +
            `${BALANCE_AVERAGE}-Stage average).`);
          addTags(r, "world-balance");
        });

        /* Assign Places/nodes (and their non-node descendants:
         * tap detail, fragments, checkpoints, items) to this Stage. */
        const children = childrenOf();
        const assign = (rec: SpecRec | undefined) => {
          if (!rec) return;
          touch(rec, (r) => {
            r.area = world.title; r.zone = region.title;
            r.stage = stageSpec.label;
            if (byId.get(r.parentId)?.type === "Stage") r.parentId = stageId;
            r.extra = { ...r.extra, chapterId: stageId };
            if (planned) r.extra = { ...r.extra, plannedWorld: true,
              worldSlug: world.slug, regionSlug: region.slug,
              chain: world.chain };
          });
          for (const child of children.get(rec.id) ?? []) {
            if (["Destination", "Scene", "Crossroad"].includes(child.type))
              continue;
            assign(child);
          }
        };
        if (planned) {
          for (const place of stagePlaces) {
            assign(place);
            for (const step of (children.get(place.id) ?? [])
              .filter((c) => c.type === "Scene")) assign(step);
          }
        } else {
          for (const id of nodeIds) assign(byId.get(id));
        }

        /* Terrarium Garden plant for every Stage (standing rule). */
        const plantKind = PLANT_KINDS[(stageInWorld - 1) % PLANT_KINDS.length]!;
        const plantName = `${firstName} ${plantKind}`;
        const existingPlant = records.find((r) =>
          r.extra.plantForStage === stageId);
        if (existingPlant) {
          touch(existingPlant, (r) => {
            r.stage = stageSpec.label;
            r.extra = { ...r.extra, plantCode: stageSpec.code };
            if (firstApply)
              r.title = r.title.replace(/\([^)]*\)\s*$/, `(${stageSpec.code})`);
          });
        } else {
          const plantId = `reward-garden-plant-${slugify(stageId)}`;
          insert(blank({
            id: plantId, type: "Reward",
            title: `Garden plant — ${plantName} (${stageSpec.code})`,
            parentId: "item-terrarium-garden", area: world.title,
            zone: region.title, stage: stageSpec.label,
            order: 5200 + stageOrder, role: "retention-loop",
            status: planned ? "planned-proposed"
              : (inheritFrom?.status ?? "implemented-unverified"),
            summary: `Terrarium Garden plant for Stage ${stageSpec.code} (${title}): ` +
              `a ${plantKind} grown from ${region.title} in ${world.title}. ` +
              "Grows retroactively when the Stage is completed; never wilts, never a gate.",
            entryGate: `Complete Stage ${stageSpec.code}.`,
            completionGate: "Plant grown in the revisitable Terrarium Garden.",
            persistence: "Garden plants persist permanently.",
            dependencies: "Terrarium Garden unlock (item-terrarium-garden).",
            tags: ["world-balance", "terrarium-garden", "plant"],
            extra: { plantForStage: stageId, plantCode: stageSpec.code,
              ...(planned ? { plannedWorld: true, worldSlug: world.slug } : {}) },
          }));
          const edgeId = `e-awards-garden-plant-${slugify(stageId)}`;
          if (!edges.some((e) => e.id === edgeId)) {
            edges.push({ id: edgeId, fromId: stageId, toId: plantId,
              kind: "awards",
              label: `Completing Stage ${stageSpec.code} grows the ${plantName} in the Terrarium Garden`,
              status: planned ? "planned-proposed" : "implemented-unverified" });
            edgesAdded++;
          }
        }
      });
    }
  }

  /* Records parented to a balanced Stage (mechanics, items, states,
   * hints) follow that Stage's new label/Region. */
  for (const r of records) {
    const parent = byId.get(r.parentId);
    if (!parent || parent.type !== "Stage"
      || !(parent.extra.worldBalance as { code?: string } | undefined)?.code)
      continue;
    if (["Destination", "Scene", "Crossroad", "Stage", "Zone", "Area",
      "Reward"].includes(r.type)) continue;
    touch(r, (x) => {
      x.area = parent.area; x.zone = parent.zone; x.stage = parent.stage;
      x.extra = { ...x.extra, chapterId: parent.id };
    });
  }

  /* Planned visit order: renumber Places/Steps/tap detail/fragments
   * and rebuild route-to edges between consecutive Places. */
  for (const chain of ["main", "pearl"] as const) {
    const seq: SpecRec[] = [];
    for (const regionId of VISIT_REGIONS[chain])
      seq.push(...(regionPlaces.get(regionId) ?? []));
    visitPlaces[chain] = seq;
    const children = childrenOf();
    seq.forEach((place, vi) => {
      const order = (chain === "main" ? 4100 : 4700) + vi * 10;
      touch(place, (r) => {
        r.order = order;
        r.extra = { ...r.extra, visitIndex: vi, chain };
      });
      const steps = (children.get(place.id) ?? [])
        .filter((c) => c.type === "Scene")
        .sort((a, b) => Number(a.extra.stepIndex ?? 0)
          - Number(b.extra.stepIndex ?? 0) || a.order - b.order);
      steps.forEach((step, si) => {
        touch(step, (r) => {
          r.order = order + 1 + si;
          r.extra = { ...r.extra, visitIndex: vi, stepIndex: si };
        });
        for (const child of children.get(step.id) ?? []) {
          touch(child, (r) => {
            r.order = r.type === "Photo/Fragment"
              ? 8000 + order + si : order + 1 + si;
            r.extra = { ...r.extra, visitIndex: vi, stepIndex: si };
          });
        }
      });
    });
    const before = edges.length;
    edges = edges.filter((e) => !e.id.startsWith(`e-pw-route-${chain}-`));
    edgesRemoved += before - edges.length;
    for (let vi = 0; vi + 1 < seq.length; vi++) {
      const from = seq[vi]!, to = seq[vi + 1]!;
      const steps = (children.get(from.id) ?? [])
        .filter((c) => c.type === "Scene")
        .sort((a, b) => a.order - b.order);
      edges.push({
        id: `e-pw-route-${chain}-${vi}`, fromId: from.id, toId: to.id,
        kind: "route-to",
        label: `${from.title} → ${to.title} via ${steps.length} Steps ` +
          `(${steps.map((s) => s.title).join(" → ")}) (planned example)`,
        status: "planned-proposed",
      });
      edgesAdded++;
    }
  }
  /* Route rebuild is deterministic; do not count identical edges as
   * churn on re-apply. */
  const routeIds = new Set(edges.filter((e) => e.id.startsWith("e-pw-route-"))
    .map((e) => e.id));
  const oldRoute = new Map(inputEdges.filter((e) => routeIds.has(e.id))
    .map((e) => [e.id, JSON.stringify(e)]));
  let routeChurn = 0;
  for (const e of edges.filter((x) => x.id.startsWith("e-pw-route-")))
    if (oldRoute.get(e.id) !== JSON.stringify(e)) routeChurn++;
  edgesAdded = Math.max(0, edgesAdded - (routeIds.size - routeChurn));
  edgesRemoved = Math.max(0, edgesRemoved - (routeIds.size - routeChurn));

  records.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  edges.sort((a, b) => a.id.localeCompare(b.id));
  const updated = updatedIds.size;
  const summary = added || updated || edgesAdded || edgesRemoved
    ? `${WORLD_BALANCE_MARKER} applied: +${added} records, ${updated} updated, ` +
      `+${edgesAdded}/−${edgesRemoved} edges — every World now holds 2–4 Regions, ` +
      "every Region 2–5 Stages, Worlds with denser Regions have fewer of them: " +
      `${table.join("; ")}. Average of Worlds 3–10 = ${BALANCE_AVERAGE} Stages; ` +
      "World 1 ≈40%, World 2 ≈60%, the rest 70–130%. Planned Regions keep 5 Places " +
      "with ≥2 Steps between Places, a torn fragment per Step and a garden plant per " +
      "Stage; sealed return-Regions, wormhole and Cut Lines unmoved; Atlas only."
    : `${WORLD_BALANCE_MARKER} already in the data (${table.join("; ")}); Atlas only.`;
  return { records, edges, added, updated, edgesAdded, edgesRemoved, summary, table };
}
