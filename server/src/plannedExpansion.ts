/* Planned-content expansion (2026-12-29, Dayne: "Can you expand the
 * planned content").
 *
 * Before this, every planned item was a one-line placeholder: the nine
 * optional Stages (2B, Transit 2, Rhythm, Echo, Radio, Orbit, Paper
 * Boat, Robot, Transit 3) had no Place, Steps, tap detail or mechanic
 * under them; Wonderland and the Pearl arrival resolve were single
 * Steps; the Frame/Photo and Note/Wave menu slots were single Items;
 * connector scenes were one note; the deferred Spine was one Step with
 * a beat titled "—".
 *
 * This expands each of those into the same shape implemented content
 * has — Place > Steps > tap detail, plus its mechanic, gates, target
 * taps/actions, failure/persistence and reward — as Atlas design
 * records only. Nothing here claims implementation: every new record
 * is planned-proposed (Spine stays deferred), the 0% Planned audit
 * numbers do not move, and no expanded record joins the Gameplay
 * Journey (extra.optional / offTrail keep them on the Concept map,
 * reached via the menu exactly as their parent Stage is). Cut Lines
 * do not move: 2B + Pearl resolve complete Cut Line B, everything
 * else is post-cut and must never block Cut Line A or B.
 *
 * Pure + idempotent: regenerates seed.json at build time and migrates
 * the live Atlas via applyPlannedExpansion. New records insert-if-
 * absent (user edits to them survive a re-apply); parent fields are
 * filled only where empty and appends are marker-guarded. */
import type { SpecRec, SpecEdge } from "./changeSpec";

export const EXPANSION_MARKER = "Planned expansion 2026-12-29";
const SOURCE = `${EXPANSION_MARKER} (Dayne: expand the planned content) — Atlas design only`;
const VERIFICATION =
  "Atlas design only — not implemented in ILY (0% Planned until built there " +
  "and verified on the moto g57). Target taps/actions are design targets, not audits.";
const NO_FAIL =
  "No fail state: nothing is lost, timed out or reset; she can leave via the " +
  "Star Map and resume exactly where she stopped.";

interface BeatSpec { title: string; summary: string; variable?: string }
interface StepSpec {
  slug: string; title: string; summary: string; completionGate: string;
  variable: string; duration: string; rewards?: string; beats: BeatSpec[];
}
interface StageSpec {
  stageId: string; short: string; orderBase: number; cutLine: string;
  place: { slug: string; title: string; summary: string; entryGate: string };
  steps: StepSpec[];
  mechanic: { slug: string; title: string; summary: string; variable: string };
  stageFields: { completionGate: string; variable: string; duration: string;
    rewards: string; dependencies: string; expansion: string };
  exitEdge?: { toId: string; kind: string; label: string };
}

const STAGES: StageSpec[] = [
  {
    stageId: "stage-2b-wasteland", short: "2b", orderBase: 600, cutLine: "B",
    place: { slug: "wasteland", title: "The Bleak Wasteland",
      summary: "Austere white-grey negative space: one horizon line, a pale sun, and the tiny house reduced to a distant silhouette — the deliberate opposite of Stage 2A's cozy, cluttered warmth. Almost nothing is drawn, so every tap she makes is visible.",
      entryGate: "Transit 1B (Pearl) arrival resolve; thereafter ★ Tier 2 fast travel." },
    steps: [
      { slug: "first-footprints", title: "First Footprints",
        summary: "The screen is empty except for a faint horizon dot. Each tap leaves a footprint in the pale ground; prints fade slowly behind her, so the path she is making is the only thing in the world.",
        completionGate: "Walk the prints to the horizon dot; the dry well rises out of the flat as she arrives.",
        variable: "Design target ≈24 taps (one print per tap), no timer.",
        duration: "≈1–2 min",
        beats: [
          { title: "Horizon dot pulse", summary: "The destination dot breathes once every few seconds — the only motion on screen until she taps." },
          { title: "Footprint trail", summary: "Alternating left/right prints at each tap, fading over ~20s; standing still lets the trail erase itself back to emptiness.", variable: "Fade is cosmetic; progress never decays." },
        ] },
      { slug: "dry-well", title: "The Dry Well",
        summary: "A stone well in the middle of nowhere. Holding lowers the bucket into darkness; raising it brings up not water but sounds — softened echoes of earlier Stages (a slowed heartbeat, an astral chime, house-room creaks).",
        completionGate: "Raise the bucket three times; the third echo is birdsong, and a bare tree is visible on the horizon.",
        variable: "Design target 3 hold-release cycles (≈6 actions).",
        duration: "≈1 min",
        beats: [
          { title: "Lower the bucket (hold)", summary: "Press-and-hold pays out rope; the well mouth darkens and the wasteland audio muffles as the bucket descends." },
          { title: "Echo playback", summary: "Each raise plays one earlier-Stage motif, quieter and slower; the third is new — birdsong that has not been heard anywhere yet." },
        ] },
      { slug: "one-tree", title: "One Tree",
        summary: "A single bare tree, the first living thing on the Pearl path. Tapping a branch buds one leaf; the tree fills in branch by branch until the last leaf opens as a heart and the way onward appears.",
        completionGate: "Bud every branch; the final heart-leaf drops, lands, and becomes the exit gate to the Endless Garden hub — completing Cut Line B.",
        variable: "Design target ≈18 taps (one leaf per branch tip).",
        duration: "≈1–2 min",
        rewards: "Wasteland leaf fragment for the Collection Book; Cut Line B completion.",
        beats: [
          { title: "Branch buds", summary: "Each tap buds the nearest bare branch tip; leaves already opened sway gently and never fall." },
          { title: "The last leaf", summary: "The final leaf is heart-shaped, drops in slow motion, and where it lands the ground greens in a small circle — the exit." },
        ] },
    ],
    mechanic: { slug: "negative-space-taps", title: "Negative-space taps — the emptiness is the interface",
      summary: "In the Wasteland, taps register on emptiness, not on objects: prints, echoes and leaves all come from tapping the blank. Objects (well, tree) only respond once she has tapped her way to them. Keeps the austerity playable instead of merely empty.",
      variable: "Tap targets are the whole screen; no precision required, no accuracy rings." },
    stageFields: {
      completionGate: "Bud the One Tree fully; exit to the Endless Garden hub. Completes Cut Line B (Two-Path Game).",
      variable: "Design target ≈48 taps/actions total across 3 Steps (proposed, not audited).",
      duration: "≈4–6 min",
      rewards: "Wasteland leaf fragment; Cut Line B completion state.",
      dependencies: "Transit 1B (Pearl) + arrival resolve; ★ Tier 2 for revisits. Must never block Cut Line A.",
      expansion: "expanded into Place The Bleak Wasteland with Steps First Footprints → The Dry Well → One Tree, tap detail under each, and the negative-space tap mechanic.",
    },
    exitEdge: { toId: "dest-endless-garden", kind: "route-to",
      label: "Cut Line B completes → Endless Garden hub (planned)" },
  },
  {
    stageId: "transit-2-glass-tide", short: "glass-tide", orderBase: 630, cutLine: "post",
    place: { slug: "shore", title: "The Glass Tide Shore",
      summary: "A shoreline of translucent waves over dark water, lit from underneath. A calm transit in the A-side register: no puzzles, just hold, release, glide.",
      entryGate: "★ Tier 2 Star Map fast-travel hub (optional; never blocks Cut Line A/B)." },
    steps: [
      { slug: "hold-the-swell", title: "Hold the Swell",
        summary: "Pressing and holding gathers the water under her fingertip into a rising glass swell; the longer the hold, the taller and brighter it grows, with audio muffling as if sinking below the surface.",
        completionGate: "Hold until the swell crests (it plateaus, never collapses).",
        variable: "Design target 3 holds of ≈2–4s.",
        duration: "≈40s",
        beats: [
          { title: "Swell gathers (hold)", summary: "Water brightens and rises under the held finger; small bubbles stream upward through the glass of the wave." },
        ] },
      { slug: "release-on-the-crest", title: "Release on the Crest",
        summary: "Releasing near the crest launches a smooth glide across the surface; releasing early or late still glides, just shorter and lower — timing is expressive, never punishing.",
        completionGate: "Glide the full width of the shore three times.",
        variable: "Design target 3 releases; crest window is generous (≈±0.8s proposed).",
        duration: "≈40s",
        beats: [
          { title: "Crest window", summary: "The crest flashes softly at its peak; releasing inside the flash adds a spray of lit droplets, outside it simply glides." },
          { title: "The glide", summary: "A heart-shaped wake trails the glide and slowly dissolves into the dark water." },
        ] },
      { slug: "bioluminescent-wake", title: "Bioluminescent Wake",
        summary: "Dragging a finger through the shallows wakes plankton light; the lit trail lingers, and completing a loose heart shape with the trail brings up a piece of tide glass.",
        completionGate: "Draw any closed loop in the shallows; tide glass surfaces inside it.",
        variable: "Design target 1–3 drag strokes; shape recognition is forgiving (any closed loop counts).",
        duration: "≈40s",
        rewards: "Tide-glass fragment for the Collection Book.",
        beats: [
          { title: "Plankton trail (drag)", summary: "Dragged light fades over ~6s, bright enough to draw with, dim enough to feel like water." },
        ] },
    ],
    mechanic: { slug: "hold-release-glide", title: "Hold/release glide over glass waves",
      summary: "Hold gathers height, release converts it to glide distance; underwater audio ducking follows hold depth. The same hold verb as the Dark Room hold-growth, reused calmly — no combo, no decay.",
      variable: "Hold 0–4s maps to swell height; release timing only changes glide length and spray, never success." },
    stageFields: {
      completionGate: "Surface the tide glass in Bioluminescent Wake; return to the Star Map hub.",
      variable: "Design target ≈10 actions total (holds, releases, drags; proposed, not audited).",
      duration: "≈2 min",
      rewards: "Tide-glass fragment.",
      dependencies: "★ Tier 2 Star Map hub. Optional modular transit; never blocks Cut Line A/B.",
      expansion: "expanded into Place The Glass Tide Shore with Steps Hold the Swell → Release on the Crest → Bioluminescent Wake, tap detail under each, and the hold/release glide mechanic.",
    },
  },
  {
    stageId: "stage-rhythm-puzzle", short: "rhythm", orderBase: 660, cutLine: "post",
    place: { slug: "metronome-room", title: "The Metronome Room",
      summary: "A small warm room built around one metronome whose pendulum is a heart. The first place in ILY where timing genuinely matters — distinct from Heart-Seed's flavour-only taps.",
      entryGate: "★ Tier 2 Star Map fast-travel hub (optional; never blocks Cut Line A/B)." },
    steps: [
      { slug: "find-the-tempo", title: "Find the Tempo",
        summary: "The metronome ticks a slow 4/4 and a ring pulses on each beat; tapping on the beat lights one of four hearts. Misses simply do not light — the bar repeats until all four are lit.",
        completionGate: "Light all four beat-hearts in one bar (any number of bars attempted).",
        variable: "Design target 4 on-beat taps; timing window ≈±160ms proposed, widening after repeated misses.",
        duration: "≈1 min",
        beats: [
          { title: "Beat ring pulse", summary: "A ring contracts onto the heart exactly on the beat, so timing is readable by eye as well as ear." },
          { title: "Missed beat", summary: "An off-beat tap makes a soft dull thud and nothing else — no streak loss, no reset of lit hearts." },
        ] },
      { slug: "syncopation", title: "Syncopation",
        summary: "Hearts now appear between beats — on the off-beat — while the metronome keeps the main pulse. Tapping the spaces between ticks lights a second row.",
        completionGate: "Light the four off-beat hearts.",
        variable: "Design target 4 off-beat taps; same generous window, centred between ticks.",
        duration: "≈1 min",
        beats: [
          { title: "Off-beat hearts", summary: "Smaller hearts fade in halfway between ticks; the metronome never stops, so the grid is always audible." },
        ] },
      { slug: "duet", title: "Duet",
        summary: "Two lanes: her taps on the left, answering taps on the right that play themselves — a call and response. She taps her phrase, the room answers, and the two rows braid into one line of hearts.",
        completionGate: "Complete three call-and-response phrases; the metronome heart opens.",
        variable: "Design target 3 phrases of 4 taps (12 taps); answering lane is automatic.",
        duration: "≈1–2 min",
        rewards: "Duet fragment; metronome keeps ticking in the Collection Book entry.",
        beats: [
          { title: "Call phrase", summary: "Four hearts light in sequence as she taps them on the beat; her timing shades their colour." },
          { title: "Answering phrase", summary: "The right lane repeats her phrase back with a warmer tone — the room playing her own rhythm to her." },
        ] },
    ],
    mechanic: { slug: "timing-window", title: "Genuine beat/timing window (forgiving)",
      summary: "Real timing judgement against a metronome grid, unlike Heart-Seed's flavour taps — but tuned for a love letter, not a rhythm game: wide windows that widen further after misses, misses cost nothing, and progress within a bar is never revoked.",
      variable: "Proposed window ±160ms, +20ms per consecutive miss up to ±260ms; tempo ≈72bpm." },
    stageFields: {
      completionGate: "Finish the Duet; the metronome heart opens and she returns to the Star Map hub.",
      variable: "Design target ≈20 timed taps total (proposed, not audited).",
      duration: "≈3–4 min",
      rewards: "Duet fragment.",
      dependencies: "★ Tier 2 Star Map hub; audio on (visual beat ring covers muted play). Optional; never blocks Cut Line A/B.",
      expansion: "expanded into Place The Metronome Room with Steps Find the Tempo → Syncopation → Duet, tap detail under each, and the forgiving timing-window mechanic.",
    },
  },
  {
    stageId: "stage-echo-corridor", short: "echo", orderBase: 690, cutLine: "post",
    place: { slug: "corridor", title: "Corridor of Two Silhouettes",
      summary: "A long pale corridor with two silhouettes: hers, which she drags, and a shadow that obeys a rule. Each Step changes the rule.",
      entryGate: "★ Tier 2 Star Map fast-travel hub (optional; never blocks Cut Line A/B)." },
    steps: [
      { slug: "mirror", title: "Mirror",
        summary: "The shadow mirrors her silhouette left-for-right across the corridor's centre line. Guiding her silhouette through a doorway guides the shadow through its own, mirrored doorway at the same time.",
        completionGate: "Both silhouettes pass their doorways together.",
        variable: "Design target 1 continuous drag (≈10–20s).",
        duration: "≈30s",
        beats: [
          { title: "Mirrored shadow", summary: "Shadow position is her position reflected across the centre line; doorways are placed so both fit only on the correct line." },
        ] },
      { slug: "inversion", title: "Inversion",
        summary: "The shadow now moves inverted — up is down, left is right — walking on the corridor ceiling. Doorways sit at opposite corners; she has to think in both directions at once.",
        completionGate: "Both silhouettes reach their doorways (hers on the floor, the shadow's on the ceiling).",
        variable: "Design target 1–2 drags; walls stop movement, nothing resets.",
        duration: "≈45s",
        beats: [
          { title: "Ceiling shadow", summary: "Inverted shadow with its own ceiling doorway; bumping a wall just slides along it." },
        ] },
      { slug: "delay", title: "Delay",
        summary: "The shadow replays her exact path 0.5s behind her. She must lead it through a gate that only stays open while she stands on a plate — so she parks, waits for her echo to catch up and pass, then follows.",
        completionGate: "Echo passes the gate, then she passes; both silhouettes merge into one at the corridor's end.",
        variable: "Design target 2–3 drags with one deliberate wait; delay fixed at 0.5s.",
        duration: "≈1 min",
        rewards: "Echo fragment; the merged silhouette waves from the Collection Book entry.",
        beats: [
          { title: "0.5s echo trail", summary: "A faint ribbon shows the path the echo is about to replay, so the delay is readable, not a surprise." },
          { title: "Pressure plate wait", summary: "Standing on the plate holds the gate; the echo catches up through it, then she steps off and slips through before it sighs shut — it reopens if she is slow." },
        ] },
    ],
    mechanic: { slug: "shadow-rules", title: "One drag, three shadow rules (mirror / invert / delay)",
      summary: "A single drag input drives two silhouettes; the shadow's transform is the whole puzzle — mirrored, inverted, then delayed 0.5s. No buttons, no fail: walls slide, gates reopen.",
      variable: "Shadow = mirror(x), invert(x,y), or path(t−0.5s) by Step; drag is 1:1 with her fingertip." },
    stageFields: {
      completionGate: "Merge the silhouettes at the end of Delay; return to the Star Map hub.",
      variable: "Design target ≈5 drags total (proposed, not audited).",
      duration: "≈2–3 min",
      rewards: "Echo fragment.",
      dependencies: "★ Tier 2 Star Map hub. Optional; never blocks Cut Line A/B.",
      expansion: "expanded into Place Corridor of Two Silhouettes with Steps Mirror → Inversion → Delay, tap detail under each, and the three-shadow-rules mechanic.",
    },
  },
];

STAGES.push(
  {
    stageId: "stage-radio-static", short: "radio", orderBase: 720, cutLine: "post",
    place: { slug: "radio-room", title: "The Radio Room",
      summary: "A dim room, one old radio, warm static. Two sine waves drift apart on its little screen; her job is to tune them back into harmony.",
      entryGate: "★ Tier 2 Star Map fast-travel hub (optional; never blocks Cut Line A/B)." },
    steps: [
      { slug: "warm-static", title: "Warm Static",
        summary: "Sliding the tuning dial sweeps through static; buried in it are fragments of earlier-Stage audio. Passing each fragment clearly for a moment pins it to the dial as a station marker.",
        completionGate: "Find and pin three station fragments in the static.",
        variable: "Design target 3 slow dial slides; fragments are wide targets, not needle-threading.",
        duration: "≈1 min",
        beats: [
          { title: "Dial slide", summary: "Horizontal slide tunes frequency; static thins and warms as a fragment approaches, thickens as she passes it." },
          { title: "Station markers", summary: "Found fragments stay pinned on the dial with a tiny heart, so the band fills with places she has been." },
        ] },
      { slug: "two-sines", title: "Two Sines",
        summary: "The radio screen shows two sine waves beating against each other. One dial moves the second wave's frequency; as they approach unison the beating slows and the static clears.",
        completionGate: "Bring the waves close enough that the beating nearly stops.",
        variable: "Design target 1–2 careful slides; tolerance is wide and the approach is audible.",
        duration: "≈45s",
        beats: [
          { title: "Beating slows", summary: "Audio-visual feedback is the same signal: waves visually merge as the beat frequency drops toward zero." },
        ] },
      { slug: "harmonise", title: "Harmonise",
        summary: "A second dial appears for phase. Aligning frequency and phase locks the waves into one clean chord — and the radio finds a station that was not on the dial: a quiet track that unlocks in Note/Wave replay.",
        completionGate: "Lock frequency + phase; the hidden station plays and is saved to Note/Wave.",
        variable: "Design target 2 dials adjusted in any order; lock tolerance generous, no drift-back.",
        duration: "≈1 min",
        rewards: "Station fragment; one ambient track unlocked in the Note/Wave menu slot.",
        beats: [
          { title: "Phase dial", summary: "Second slide shifts the wave sideways; when both dials align, the two lines become one and the room warms." },
          { title: "Hidden station", summary: "The locked chord resolves into a short ambient track; a note-wave icon pulses once to show where it went." },
        ] },
    ],
    mechanic: { slug: "slide-to-tune", title: "Slide-to-tune dual sine waves through warm static",
      summary: "Two slide dials (frequency, then phase) against audible beating and static gain. Tuning is by ear and eye together; there is no wrong position, only nearer and farther from harmony.",
      variable: "Static gain and beat rate fall as |f1−f2| and phase error shrink; lock inside a wide tolerance band." },
    stageFields: {
      completionGate: "Lock the hidden station in Harmonise; return to the Star Map hub.",
      variable: "Design target ≈7 slides total (proposed, not audited).",
      duration: "≈3 min",
      rewards: "Station fragment; Note/Wave track unlock.",
      dependencies: "★ Tier 2 Star Map hub; Note/Wave slot for the track reward (track waits locked until the slot exists). Optional; never blocks Cut Line A/B.",
      expansion: "expanded into Place The Radio Room with Steps Warm Static → Two Sines → Harmonise, tap detail under each, and the slide-to-tune mechanic.",
    },
    exitEdge: { toId: "item-menu-note-wave", kind: "unlocks",
      label: "Harmonise unlocks an ambient track in Note/Wave (planned)" },
  },
  {
    stageId: "stage-orbit-garden", short: "orbit", orderBase: 750, cutLine: "post",
    place: { slug: "garden", title: "Garden of Small Orbits",
      summary: "A dark garden bed around one central heart, with three faint rings. Glowing motes drift at the edges, waiting to be flicked into orbit.",
      entryGate: "★ Tier 2 Star Map fast-travel hub (optional; never blocks Cut Line A/B)." },
    steps: [
      { slug: "first-flick", title: "First Flick",
        summary: "One mote, one ring. A one-thumb flick sends the mote curving around the heart; too soft and it drifts back to the edge, too hard and it loops wide and settles anyway — the ring is forgiving.",
        completionGate: "Settle the first mote into the inner ring.",
        variable: "Design target 1–3 flicks; settle window is wide.",
        duration: "≈30s",
        beats: [
          { title: "Flick physics", summary: "Flick direction and speed set the orbit; the heart's pull curves the path so near-misses become orbits, not losses." },
        ] },
      { slug: "ring-by-ring", title: "Ring by Ring",
        summary: "More motes arrive and the middle and outer rings open. Settled motes keep orbiting and chime softly when a new mote passes them, so the garden gradually becomes a slow music box.",
        completionGate: "Settle motes in all three rings (proposed 3 / 5 / 7).",
        variable: "Design target ≈15 flicks; settled motes never get knocked out.",
        duration: "≈2 min",
        beats: [
          { title: "Mote chimes", summary: "Each ring has a pitch; passing motes chime it, building a chord as rings fill." },
          { title: "Drift-back", summary: "A mote that misses every ring slows, dims, and drifts back to the edge to be flicked again — nothing is lost." },
        ] },
      { slug: "central-heart", title: "The Central Heart",
        summary: "One last, larger mote — a small heart. Settling it into the centre makes every ring bloom at once: the garden flowers, the chord resolves, and the orbits keep turning behind the exit.",
        completionGate: "Settle the heart-mote at the centre; the garden blooms.",
        variable: "Design target 1–3 flicks; centre target is the most forgiving of all.",
        duration: "≈30s",
        rewards: "Orbit fragment; the bloomed garden keeps orbiting in the Collection Book entry.",
        beats: [
          { title: "Bloom", summary: "All rings flower simultaneously and the chime chord resolves; motes keep orbiting as ambient motion." },
        ] },
    ],
    mechanic: { slug: "flick-orbit-physics", title: "One-thumb flick physics — motes settle into rings",
      summary: "Flick velocity plus a gentle central pull; motes settle into the nearest ring their energy matches. Deliberately forgiving physics: no mote can be lost, settled motes are permanent, and the garden only ever gets fuller.",
      variable: "Ring capture by orbital energy band (wide bands proposed); drag-back resets a mote to the edge." },
    stageFields: {
      completionGate: "Bloom the garden in The Central Heart; return to the Star Map hub.",
      variable: "Design target ≈19 flicks total (proposed, not audited).",
      duration: "≈3 min",
      rewards: "Orbit fragment.",
      dependencies: "★ Tier 2 Star Map hub. Optional; never blocks Cut Line A/B.",
      expansion: "expanded into Place Garden of Small Orbits with Steps First Flick → Ring by Ring → The Central Heart, tap detail under each, and the flick-orbit physics mechanic.",
    },
  },
  {
    stageId: "stage-paper-boat", short: "paper-boat", orderBase: 780, cutLine: "post",
    place: { slug: "ink-river", title: "The Ink River",
      summary: "A slow river of dark ink under a paper-white sky, a lantern lit on the far bank. Everything here is folded, including the boat she is about to make.",
      entryGate: "★ Tier 2 Star Map fast-travel hub (optional; never blocks Cut Line A/B)." },
    steps: [
      { slug: "the-note", title: "The Note",
        summary: "A blank sheet drifts to her. Tapping it writes a short line across the paper — drawn from her own quiz answers where possible, so the boat is literally folded out of her words.",
        completionGate: "Tap the sheet to write the line; crease guides fade in.",
        variable: "Design target 1 tap; line source is a retention-loop answer or a fallback line.",
        duration: "≈20s",
        beats: [
          { title: "Her words on paper", summary: "The line writes itself in handwriting; if no answer exists yet, a gentle fallback line is used and the dependency is noted, never blocking." },
        ] },
      { slug: "four-creases", title: "Four Creases",
        summary: "Four origami creases, one swipe each, following dotted guides. Each fold is animated and forgiving — a swipe in roughly the right direction folds cleanly, and the paper remembers every crease.",
        completionGate: "Complete all four crease swipes; the sheet becomes a boat with her line along its hull.",
        variable: "Design target 4 swipes; direction tolerance ≈±45° proposed.",
        duration: "≈45s",
        beats: [
          { title: "Crease guides", summary: "Dotted fold lines with a small arrow; the paper lifts and folds itself once her swipe commits." },
          { title: "Hull line", summary: "Her written line ends up readable along the finished hull — folding never hides the words." },
        ] },
      { slug: "launch", title: "Launch",
        summary: "The boat launches onto the ink. Tapping the water makes ripples that nudge it; she steers by ripple toward the far-bank lantern, and the ink lightens to dawn colours as it crosses.",
        completionGate: "Ripple-steer the boat to the far-bank lantern; it docks and the lantern flares.",
        variable: "Design target ≈8 ripple taps; the current always helps, never hinders.",
        duration: "≈1 min",
        rewards: "Paper-boat fragment with her line preserved in the Collection Book.",
        beats: [
          { title: "Ripple steering", summary: "Each tap's ripple pushes the boat away from the tap point; ripples reuse the Dark Room ripple language at a calmer scale." },
          { title: "Far-bank lantern", summary: "The lantern brightens as the boat nears; docking flares it once and the river holds dawn colours." },
        ] },
    ],
    mechanic: { slug: "crease-swipes", title: "Origami crease swipes — fold a note into a boat",
      summary: "Guided swipe-to-fold: dotted crease, direction-tolerant swipe, animated fold. The retention loop supplies the words on the paper, so the mechanic and the quiz/coupon system feed each other.",
      variable: "4 creases, swipe direction tolerance ≈±45°; folds are permanent and order-fixed by the guides." },
    stageFields: {
      completionGate: "Dock the boat at the far-bank lantern; return to the Star Map hub.",
      variable: "Design target ≈13 actions total (proposed, not audited).",
      duration: "≈2 min",
      rewards: "Paper-boat fragment (her line preserved).",
      dependencies: "★ Tier 2 Star Map hub; retention loop for the note's line (fallback line if unanswered). Optional; never blocks Cut Line A/B.",
      expansion: "expanded into Place The Ink River with Steps The Note → Four Creases → Launch, tap detail under each, and the crease-swipe mechanic.",
    },
  },
  {
    stageId: "stage-robot-platformer", short: "robot", orderBase: 810, cutLine: "post",
    place: { slug: "cupid-works", title: "The Cupid Works",
      summary: "A tongue-in-cheek factory floor where cupids assemble hearts on conveyor belts, and one small robot — clearly built by the developer, seams showing — has to cross it. A meta riff on the making of ILY itself.",
      entryGate: "★ Tier 2 Star Map fast-travel hub (optional; never blocks Cut Line A/B)." },
    steps: [
      { slug: "first-jump", title: "First Jump",
        summary: "Tap to jump, hold to jump higher; heart-shaped platforms drift on conveyor belts. Falling just lands the robot back on the belt it came from, slightly dizzy.",
        completionGate: "Cross three conveyor gaps to the first checkpoint flag.",
        variable: "Design target ≈6 jumps; coyote time and jump buffering proposed generous.",
        duration: "≈1 min",
        beats: [
          { title: "Tap/hold jump", summary: "One-button platforming: tap for a hop, hold for full height; the robot's antenna heart wobbles on landing." },
          { title: "Dizzy respawn", summary: "Missing a platform drops the robot onto the belt below with circling stars — no lives, no restart of the Step." },
        ] },
      { slug: "cupid-arrows", title: "Cupid Arrows",
        summary: "Cupids on gantries loose slow, obvious arrows. Arrows are collectibles, not hazards: jumping through one catches it, and each caught arrow fills a heart on the factory wall.",
        completionGate: "Catch five arrows; the wall of hearts lights the way to the exit lift.",
        variable: "Design target 5 catches; arrows are slow and telegraphed, missing one just loops it around again.",
        duration: "≈1–2 min",
        beats: [
          { title: "Arrow catch", summary: "Jumping through an arrow's path catches it mid-flight with a soft chime; arrows never harm the robot." },
          { title: "Wall of hearts", summary: "Each catch lights one outline heart on the back wall — progress she can see filling up." },
        ] },
      { slug: "the-bug", title: "The Bug",
        summary: "The final platform glitches — flickering, half-drawn, labelled with a tiny dev note. Tapping the glitch patches it (a progress bar, a sigh from off-screen), the platform solidifies, and the robot crosses and waves at the developer.",
        completionGate: "Tap-patch the glitching platform, cross it, and reach the exit lift.",
        variable: "Design target ≈5 patch taps + 2 jumps.",
        duration: "≈1 min",
        rewards: "Robot fragment; a cheeky coupon from the cupids' union.",
        beats: [
          { title: "Glitch platform", summary: "The platform flickers between wireframe and solid with a handwritten 'TODO: fix' tag — the development process, in-world." },
          { title: "Patch taps", summary: "Each tap fills a patch progress bar and stabilises the platform a little more; the robot holds a tiny wrench." },
        ] },
    ],
    mechanic: { slug: "one-button-platformer", title: "Simple one-button mobile platformer (no death)",
      summary: "Tap/hold jump, conveyor platforms, collectible arrows, per-screen checkpoints. The gentlest possible platformer: falling costs a dizzy animation, arrows are rewards, and the only enemy is a bug she patches by tapping.",
      variable: "Jump height by hold duration; generous coyote time/buffering proposed; respawn at screen edge." },
    stageFields: {
      completionGate: "Patch The Bug and take the exit lift; return to the Star Map hub.",
      variable: "Design target ≈18 jumps/taps total (proposed, not audited).",
      duration: "≈3–4 min",
      rewards: "Robot fragment; cupids'-union coupon.",
      dependencies: "★ Tier 2 Star Map hub. Optional; never blocks Cut Line A/B. Largest build of the optional set — schedule last.",
      expansion: "expanded into Place The Cupid Works with Steps First Jump → Cupid Arrows → The Bug, tap detail under each, and the one-button platformer mechanic.",
    },
  },
  {
    stageId: "transit-3-night-skyline", short: "skyline", orderBase: 840, cutLine: "post",
    place: { slug: "skyline", title: "The Night Skyline",
      summary: "Brutalist rooftops under a deep blue night, most windows dark. A pre-Finale transit: the city lights up with echoes of everywhere she has been.",
      entryGate: "★ Tier 2 Star Map fast-travel hub (optional; never blocks Cut Line A/B)." },
    steps: [
      { slug: "pan-the-rooftops", title: "Pan the Rooftops",
        summary: "Dragging pans a full 360° around the skyline; the silhouettes parallax in three layers and a few windows are already warm. The pan is the whole verb — slow, looking-around calm.",
        completionGate: "Pan a full circle once; the echo windows begin to glow.",
        variable: "Design target 1–2 long drags (360° total).",
        duration: "≈40s",
        beats: [
          { title: "360° pan", summary: "Seamless wrap-around pan with layered parallax; momentum eases out, nothing to miss." },
        ] },
      { slug: "window-echoes", title: "Window Echoes",
        summary: "Glowing windows each hold a motif from an earlier Stage — surgery's monitor glow, astral stars, house warmth, terrarium green. Tapping a window plays its motif small and warm, and leaves it lit.",
        completionGate: "Tap every glowing echo window (proposed 8, one per Stage visited).",
        variable: "Design target ≈8 taps interleaved with pans; unvisited Stages' windows stay dark and uncounted.",
        duration: "≈1–2 min",
        beats: [
          { title: "Motif windows", summary: "Each window replays a few seconds of its Stage's light and sound at miniature scale." },
          { title: "Dark windows", summary: "Windows for Stages she has not reached stay dark without penalty — the skyline only ever shows her own journey." },
        ] },
      { slug: "dawn-gate", title: "Dawn Gate",
        summary: "With the echo windows lit, the skyline's far edge brightens into dawn and a gate of morning light opens toward the Endless Garden — the transit handing her back to the hub world.",
        completionGate: "Tap the dawn gate; travel onward to the Endless Garden hub.",
        variable: "Design target 1 tap once windows are lit.",
        duration: "≈20s",
        rewards: "Skyline fragment; dawn route into the Endless Garden.",
        beats: [
          { title: "Morning light gate", summary: "Dawn gradient rises behind the silhouettes; the gate is a doorway of light between two towers." },
        ] },
    ],
    mechanic: { slug: "pan-and-echo-windows", title: "360° pan + window echoes of earlier Stages",
      summary: "Drag-pan around a wrapping skyline; lit windows replay earlier-Stage motifs at miniature scale. A recap transit: its content is her own progress, so it grows richer the later she visits.",
      variable: "Pan is 1:1 drag with eased momentum; echo windows = Stages completed at visit time." },
    stageFields: {
      completionGate: "Light the echo windows and take the Dawn Gate to the Endless Garden.",
      variable: "Design target ≈11 actions total (pans + taps; proposed, not audited).",
      duration: "≈2–3 min",
      rewards: "Skyline fragment.",
      dependencies: "★ Tier 2 Star Map hub; earlier-Stage motifs for windows. Pre-Finale/hub transit; never blocks Cut Line A/B.",
      expansion: "expanded into Place The Night Skyline with Steps Pan the Rooftops → Window Echoes → Dawn Gate, tap detail under each, and the pan-and-echo-windows mechanic.",
    },
    exitEdge: { toId: "dest-endless-garden", kind: "route-to",
      label: "Dawn Gate → Endless Garden hub (planned)" },
  },
);

function blank(partial: Partial<SpecRec> & { id: string; type: string; title: string }): SpecRec {
  return {
    parentId: "", area: "", zone: "", stage: "", destination: "", scene: "",
    order: 9999, status: "planned-proposed", role: "", summary: "", entryGate: "",
    completionGate: "", minTaps: null, minActions: null, variable: "", duration: "",
    failure: NO_FAIL, persistence: "Progress persists per Step; leaving and returning resumes in place.",
    rewards: "", dependencies: "", source: SOURCE, verification: VERIFICATION,
    notes: `${EXPANSION_MARKER}: Atlas design record only — not in ILY. ` +
      "Status stays planned-proposed (0% Planned) until built in ILY and verified on device.",
    tags: ["planned-expansion"], x: 100, y: 2400, extra: {}, createdAt: "", updatedAt: "",
    ...partial,
  };
}

export interface PlannedExpansionResult {
  records: SpecRec[]; edges: SpecEdge[]; added: number; updated: number;
  edgesAdded: number; summary: string;
}

export function applyPlannedExpansionToData(
  inputRecords: SpecRec[], inputEdges: SpecEdge[],
): PlannedExpansionResult {
  const records = inputRecords.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const edges = inputEdges.map((e) => ({ ...e }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, edgesAdded = 0;
  const updatedIds = new Set<string>();

  const insert = (rec: SpecRec) => {
    if (byId.has(rec.id)) return; // insert-if-absent: user edits survive
    rec.x = 100 + (rec.order % 16) * 100;
    rec.y = 2400 + Math.floor(rec.order / 16) * 40;
    records.push(rec); byId.set(rec.id, rec); added++;
  };
  const insertEdge = (e: SpecEdge) => {
    if (edges.some((x) => x.id === e.id)) return;
    if (!byId.has(e.fromId) || !byId.has(e.toId)) return;
    edges.push(e); edgesAdded++;
  };
  /* Parent updates: fill only empty fields, append only with marker —
   * a re-apply never overwrites an owner's edit. */
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };
  const fill = (r: SpecRec, field: "completionGate" | "variable" | "duration" |
    "failure" | "persistence" | "rewards" | "dependencies", value: string) => {
    if (!r[field]) r[field] = value;
  };
  const appendMarked = (r: SpecRec, field: "summary" | "notes", text: string) => {
    if (r[field].includes(EXPANSION_MARKER)) return;
    const next = r[field] ? `${r[field]}\n${text}` : text;
    if (next.length > (field === "summary" ? 6000 : 6000)) return;
    r[field] = next;
  };
  const addTags = (r: SpecRec, ...tags: string[]) => {
    for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
  };

  /* ---- The nine optional Stages: Place > Steps > tap detail + mechanic ---- */
  for (const spec of STAGES) {
    const stage = byId.get(spec.stageId);
    if (!stage) continue;
    const role = stage.role || "stage";
    const extra = { optional: true, offTrail: true, cutLine: spec.cutLine,
      chapterId: spec.stageId, plannedExpansion: true };
    let order = spec.orderBase;
    const placeId = `dest-${spec.short}-${spec.place.slug}`;
    insert(blank({
      id: placeId, type: "Destination", title: spec.place.title,
      parentId: spec.stageId, stage: stage.stage, destination: spec.place.title,
      order: order++, role, summary: spec.place.summary,
      entryGate: spec.place.entryGate,
      completionGate: spec.stageFields.completionGate,
      variable: spec.stageFields.variable, duration: spec.stageFields.duration,
      rewards: spec.stageFields.rewards, dependencies: spec.stageFields.dependencies,
      tags: ["planned-expansion", "optional", `cut-line-${spec.cutLine}`], extra: { ...extra },
    }));
    const stepIds: string[] = [];
    for (const step of spec.steps) {
      const stepId = `scene-${spec.short}-${step.slug}`;
      stepIds.push(stepId);
      insert(blank({
        id: stepId, type: "Scene", title: step.title, parentId: placeId,
        stage: stage.stage, destination: spec.place.title, scene: step.title,
        order: order++, role, summary: step.summary,
        completionGate: step.completionGate, variable: step.variable,
        duration: step.duration, rewards: step.rewards ?? "",
        dependencies: spec.stageFields.dependencies,
        tags: ["planned-expansion", "optional", `cut-line-${spec.cutLine}`],
        extra: { ...extra },
      }));
      step.beats.forEach((beat, i) => {
        insert(blank({
          id: `beat-${spec.short}-${step.slug}-${i + 1}`, type: "Beat",
          title: beat.title, parentId: stepId, stage: stage.stage,
          destination: spec.place.title, scene: step.title, order: order++,
          summary: beat.summary, variable: beat.variable ?? "",
          failure: NO_FAIL, persistence: "Tap-detail progress persists with its Step.",
          tags: ["planned-expansion", "optional"], extra: { ...extra },
        }));
      });
    }
    insert(blank({
      id: `mech-${spec.short}-${spec.mechanic.slug}`, type: "Mechanic",
      title: spec.mechanic.title, parentId: spec.stageId, stage: stage.stage,
      destination: spec.place.title, order: order++, role: "system",
      summary: spec.mechanic.summary, variable: spec.mechanic.variable,
      failure: NO_FAIL, dependencies: spec.stageFields.dependencies,
      tags: ["planned-expansion", "optional", "mechanic"], extra: { ...extra },
    }));
    for (let i = 0; i + 1 < stepIds.length; i++)
      insertEdge({ id: `e-plan-${spec.short}-step-${i + 1}`, fromId: stepIds[i]!,
        toId: stepIds[i + 1]!, kind: "precedes",
        label: `${spec.steps[i]!.title} → ${spec.steps[i + 1]!.title} (planned)`,
        status: "planned-proposed" });
    const lastStep = stepIds[stepIds.length - 1]!;
    if (spec.exitEdge)
      insertEdge({ id: `e-plan-${spec.short}-exit`, fromId: lastStep,
        toId: spec.exitEdge.toId, kind: spec.exitEdge.kind,
        label: spec.exitEdge.label, status: "planned-proposed" });
    else
      insertEdge({ id: `e-plan-${spec.short}-return`, fromId: lastStep,
        toId: "system-diegetic-menu", kind: "shortcut-to",
        label: "Completion returns to the ★ Star Map hub (planned)",
        status: "planned-proposed" });

    touch(spec.stageId, (r) => {
      fill(r, "completionGate", spec.stageFields.completionGate);
      fill(r, "variable", spec.stageFields.variable);
      fill(r, "duration", spec.stageFields.duration);
      fill(r, "failure", NO_FAIL);
      fill(r, "persistence", "Per-Step progress persists; revisits via ★ Tier 2 resume in place. Completion state feeds the Collection Book.");
      fill(r, "rewards", spec.stageFields.rewards);
      fill(r, "dependencies", spec.stageFields.dependencies);
      appendMarked(r, "notes",
        `${EXPANSION_MARKER}: ${spec.stageFields.expansion} ` +
        "Design only — still 0% Planned, not in ILY, and never a Cut Line A/B gate.");
      addTags(r, "planned-expansion");
      // Status deliberately untouched: planned-proposed, 0% Planned.
    });
  }

  /* ---- Wonderland (Stage 3A expansion): Steps under the existing Step ---- */
  {
    const parent = byId.get("scene-wonderland-expansion");
    if (parent) {
      const extra = { optional: true, offTrail: true, cutLine: "post",
        chapterId: "stage-3a-terrarium-wonderland", plannedExpansion: true };
      const steps: (StepSpec & { beats: BeatSpec[] })[] = [
        { slug: "too-big-too-small", title: "Too Big / Too Small",
          summary: "Two mushrooms, one labelled EAT ME in icing, one DRINK ME. Tapping alternates her scale: tiny, the terrarium grass is a forest; huge, she can see over the glass rim to the house beyond. A doorway only fits at one size — she has to choose which.",
          completionGate: "Shrink to pass the small door (growing first is allowed and encouraged; nothing locks).",
          variable: "Design target ≈6 taps (scale toggles + door).", duration: "≈1 min",
          beats: [
            { title: "Scale toggle", summary: "Each mushroom tap animates a smooth scale change; the world, not the camera, appears to resize around her." },
            { title: "Over the glass rim", summary: "At full size the terrarium rim and the tiny house beyond are visible — a scale callback to Stage 2A/3A." },
          ] },
        { slug: "tea-party-logic", title: "The Tea Party Logic",
          summary: "A long table, many seats, one place setting that is hers. Tapping a seat rotates everyone one place along (the classic move-down rule); her setting travels with the rotation and she has to land it in front of the empty chair with her name card.",
          completionGate: "Rotate the party until her setting reaches her name-card seat.",
          variable: "Design target ≈5 seat taps; rotation is reversible, no wrong state.", duration: "≈1 min",
          beats: [
            { title: "Move-down rotation", summary: "Every seat tap shifts all settings one place; teapots pour themselves as they pass." },
            { title: "Name-card seat", summary: "Her seat is marked with a heart name card; landing her setting there rings a tiny spoon against a cup." },
          ] },
        { slug: "cheshire-exit", title: "The Cheshire Exit",
          summary: "A grin hangs in the air where a cat should be. Tapping fades the grin feature by feature — ears, eyes, whiskers — until only the smile remains, then the smile's teeth become a row of stars leading back to the terrarium.",
          completionGate: "Fade the grin to the smile, then tap the teeth-stars to return to the Terrarium.",
          variable: "Design target ≈7 taps (5 fades + exit).", duration: "≈45s",
          rewards: "Wonderland fragment (a grin, kept).",
          beats: [
            { title: "Feature fades", summary: "Each tap fades one feature in a fixed order; the grin is always last to go." },
            { title: "Teeth-stars path", summary: "The remaining smile resolves into star points that arc back toward the terrarium glass." },
          ] },
      ];
      let order = 870;
      const stepIds: string[] = [];
      for (const step of steps) {
        const stepId = `scene-wonderland-${step.slug}`;
        stepIds.push(stepId);
        insert(blank({
          id: stepId, type: "Scene", title: step.title,
          parentId: "scene-wonderland-expansion", area: parent.area, zone: parent.zone,
          stage: parent.stage, destination: parent.destination, scene: step.title,
          order: order++, role: "stage", summary: step.summary,
          completionGate: step.completionGate, variable: step.variable,
          duration: step.duration, rewards: step.rewards ?? "",
          dependencies: "Stage 3A terrarium + Lab shrink-ray transition. Post-cut expansion; never blocks Cut Line A.",
          tags: ["planned-expansion", "wonderland", "stage-3a"], extra: { ...extra },
        }));
        step.beats.forEach((beat, i) => insert(blank({
          id: `beat-wonderland-${step.slug}-${i + 1}`, type: "Beat", title: beat.title,
          parentId: stepId, area: parent.area, zone: parent.zone, stage: parent.stage,
          destination: parent.destination, scene: step.title, order: order++,
          summary: beat.summary, failure: NO_FAIL,
          persistence: "Tap-detail progress persists with its Step.",
          tags: ["planned-expansion", "wonderland"], extra: { ...extra },
        })));
      }
      insert(blank({
        id: "mech-wonderland-scale-logic", type: "Mechanic",
        title: "Scale & logic puzzles (shrink-ray Wonderland rules)",
        parentId: "scene-wonderland-expansion", area: parent.area, zone: parent.zone,
        stage: parent.stage, destination: parent.destination, order: order++,
        role: "system",
        summary: "Surreal scale/logic rules paired with the Lab shrink-ray: size is a toggle she controls, the tea party rotates by rule, and exits fade rather than open. Every rule is reversible and readable — Wonderland logic, never trial-and-error punishment.",
        variable: "Scale has exactly two states; rotation is one seat per tap; fades are fixed-order.",
        failure: NO_FAIL,
        dependencies: "Lab shrink-ray transition into Stage 3A. Post-cut; never blocks Cut Line A.",
        tags: ["planned-expansion", "wonderland", "mechanic"], extra: { ...extra },
      }));
      for (let i = 0; i + 1 < stepIds.length; i++)
        insertEdge({ id: `e-plan-wonderland-step-${i + 1}`, fromId: stepIds[i]!,
          toId: stepIds[i + 1]!, kind: "precedes",
          label: `${steps[i]!.title} → ${steps[i + 1]!.title} (planned)`,
          status: "planned-proposed" });
      insertEdge({ id: "e-plan-wonderland-return", fromId: stepIds[stepIds.length - 1]!,
        toId: "dest-terrarium", kind: "route-to",
        label: "Teeth-stars return to the Terrarium (planned)", status: "planned-proposed" });
      touch("scene-wonderland-expansion", (r) => {
        fill(r, "completionGate", "Fade the Cheshire grin and follow the teeth-stars back to the Terrarium.");
        fill(r, "variable", "Design target ≈18 taps total across 3 Steps (proposed, not audited).");
        fill(r, "duration", "≈3 min");
        fill(r, "failure", NO_FAIL);
        fill(r, "persistence", "Per-Step progress persists; scale state resets to normal on exit.");
        fill(r, "rewards", "Wonderland fragment (a grin, kept).");
        appendMarked(r, "notes",
          `${EXPANSION_MARKER}: expanded into Steps Too Big / Too Small → The Tea Party Logic → ` +
          "The Cheshire Exit with tap detail and the scale-and-logic mechanic. Design only — " +
          "still planned-proposed, not in ILY, post-cut and never a Cut Line A gate.");
        addTags(r, "planned-expansion");
      });
    }
  }

  /* ---- Pearl arrival resolve: tap detail + mechanic under the Step ---- */
  {
    const parent = byId.get("scene-pearl-arrival-resolve");
    if (parent) {
      const extra = { offTrail: true, cutLine: "B",
        chapterId: "stage-4-astral-navigation", plannedExpansion: true };
      const beats: BeatSpec[] = [
        { title: "Pearl light cools",
          summary: "The pearl branch's warm light cools toward white-grey as the astral colour drains away — the palette itself announcing the Wasteland before anything is drawn." },
        { title: "Horizon resolves",
          summary: "Stars thin out until one horizon line remains and the ground fades in under her — mirroring the Rose route's 24-orbit-star resolve, but by subtraction instead of gathering." },
        { title: "First footprint preview",
          summary: "A single footprint appears ahead of her, then fades: the Wasteland's first verb, taught before Stage 2B begins. Tapping it starts First Footprints." },
      ];
      let order = 900;
      beats.forEach((beat, i) => insert(blank({
        id: `beat-pearl-arrival-${i + 1}`, type: "Beat", title: beat.title,
        parentId: "scene-pearl-arrival-resolve", area: parent.area, zone: parent.zone,
        stage: parent.stage, destination: parent.destination, scene: parent.scene,
        order: order++, role: "transit", summary: beat.summary, failure: NO_FAIL,
        persistence: "Arrival resolve plays once per Pearl crossing; revisits skip to the footprint.",
        tags: ["planned-expansion", "arrival-resolve", "cut-line-b"], extra: { ...extra },
      })));
      insert(blank({
        id: "mech-pearl-arrival-resolve", type: "Mechanic",
        title: "Arrival resolve by subtraction (Pearl mirror of the Rose resolve)",
        parentId: "scene-pearl-arrival-resolve", area: parent.area, zone: parent.zone,
        stage: parent.stage, destination: parent.destination, order: order++,
        role: "system",
        summary: "Where Transit 1A resolves by gathering 24 orbit stars into the Tiny Planet, Transit 1B resolves by removing things: colour, stars, then everything except a horizon and one footprint. Same beat count, opposite direction — the two paths feel different before either Stage starts.",
        variable: "Design target ≈12 taps of fading (proposed, mirroring the Rose resolve's scale).",
        failure: NO_FAIL,
        dependencies: "Transit 1B (Pearl) branch; hands off to Stage 2B First Footprints. Completes the Cut Line B approach; never blocks Cut Line A.",
        tags: ["planned-expansion", "arrival-resolve", "mechanic"], extra: { ...extra },
      }));
      touch("scene-pearl-arrival-resolve", (r) => {
        fill(r, "completionGate", "Tap the preview footprint; Stage 2B First Footprints begins.");
        fill(r, "variable", "Design target ≈12 taps (proposed, not audited).");
        fill(r, "duration", "≈45s");
        fill(r, "failure", NO_FAIL);
        fill(r, "persistence", "Plays once per Pearl crossing; ★ Tier 2 revisits land directly in Stage 2B.");
        appendMarked(r, "notes",
          `${EXPANSION_MARKER}: designed as resolve-by-subtraction (pearl light cools → horizon ` +
          "resolves → first footprint preview) with tap detail and mechanic. Design only — " +
          "still planned-proposed, not in ILY.");
        addTags(r, "planned-expansion");
      });
    }
  }

  /* ---- Diegetic menu slots + Collection Book: state + mechanic each ---- */
  {
    const menuKids: { parentId: string; orderBase: number; cutLine: string;
      state: { slug: string; title: string; summary: string; persistence: string };
      mechanic: { slug: string; title: string; summary: string; variable: string };
      parentFields: { completionGate: string; rewards: string; dependencies: string; note: string } }[] = [
      { parentId: "item-menu-frame-photo", orderBase: 920, cutLine: "post",
        state: { slug: "gallery-unlock", title: "Memories gallery unlock state",
          summary: "Whether the Frame/Photo slot exists yet, and which photo slots are unlocked. Locked slots show as covered frames — present as silhouettes, never as content.",
          persistence: "Persisted with progression; unlocks are permanent and explicit-gated." },
        mechanic: { slug: "locked-frame-open", title: "Locked-frame open — deliberate two-tap, metadata only in Atlas",
          summary: "Opening a photo is always a deliberate act: tap the frame to lift its cover, tap again to view. Nothing auto-opens, nothing previews in lists, and Atlas keeps only locked metadata for explicit-gated slots — no images, no captions.",
          variable: "Two deliberate taps per photo; closing is one tap anywhere outside the frame." },
        parentFields: {
          completionGate: "Slot appears once the first memory is unlocked; gallery fills as photo slots unlock.",
          rewards: "Memories gallery (locked, deliberate open).",
          dependencies: "Diegetic menu; photo/fragment unlocks. Explicit-gated metadata rules apply. Post-cut; never blocks Cut Line A/B.",
          note: "expanded with gallery unlock state + locked-frame-open mechanic. Design only — still planned-proposed." } },
      { parentId: "item-menu-note-wave", orderBase: 930, cutLine: "post",
        state: { slug: "track-list", title: "Track list / replay state",
          summary: "Which ambient tracks are unlocked (Stage motifs, the Radio Static hidden station), which is playing, and playback position per track.",
          persistence: "Unlocks permanent; playback position remembered per track; nothing auto-plays on open." },
        mechanic: { slug: "wave-scrub-replay", title: "Ambient replay with wave scrub",
          summary: "Each track is a waveform she can scrub with a drag; tapping toggles play. Tracks are the Stages' own audio at listening length, so replay is revisiting without re-playing.",
          variable: "Drag scrubs 1:1 across the waveform; tap toggles; volume follows device, no in-app slider proposed." },
        parentFields: {
          completionGate: "Slot appears with the first unlocked track; list grows with Stage completions and the Radio Static station.",
          rewards: "Ambient/track replay.",
          dependencies: "Diegetic menu; Stage motif audio; Radio Static Harmonise unlocks one track. Post-cut; never blocks Cut Line A/B.",
          note: "expanded with track-list state + wave-scrub replay mechanic. Design only — still planned-proposed." } },
      { parentId: "item-collection-book", orderBase: 940, cutLine: "A",
        state: { slug: "book-found-variant", title: "Book found / callback variant state",
          summary: "Which of the two callback variants applies: found early by clicking the book on the cube, or brought to her by the safety net after ~3–5 quiz answers/coupons. Recorded once, at unlock, and never rewritten.",
          persistence: "Persisted at unlock; drives the one-line callback copy variant." },
        mechanic: { slug: "safety-net-counter", title: "Safety-net counter — guaranteed 📖 unlock after ~3–5 answers/coupons",
          summary: "Counts quiz answers plus coupons earned while the book is unfound; at the threshold (proposed 4, inside the spec's ~3–5) the book unlocks automatically, optionally preceded by a gentle in-level prompt pointing back at the cube.",
          variable: "Threshold proposed at 4 combined answers/coupons; counter only runs while unfound.",
        },
        parentFields: {
          completionGate: "📖 icon live in the menu with completed zones, quiz answers and the live Coupon Pile.",
          rewards: "Collection Log (completed zones, quiz answers, live Coupon Pile).",
          dependencies: "Diegetic menu; retention loop counter; cube level in Stage 2A for early discovery. Cut Line A.",
          note: "expanded with book-found variant state + safety-net counter mechanic. Design only — still 0% Planned, not in ILY." } },
    ];
    for (const kid of menuKids) {
      const parent = byId.get(kid.parentId);
      if (!parent) continue;
      const extra = { cutLine: kid.cutLine, chapterId: "system-diegetic-menu",
        plannedExpansion: true };
      insert(blank({
        id: `state-${kid.state.slug}`, type: "State", title: kid.state.title,
        parentId: kid.parentId, stage: "Diegetic menu", order: kid.orderBase,
        role: "system", summary: kid.state.summary, persistence: kid.state.persistence,
        failure: NO_FAIL, dependencies: kid.parentFields.dependencies,
        tags: ["planned-expansion", "menu", "state"], extra: { ...extra },
      }));
      insert(blank({
        id: `mech-${kid.mechanic.slug}`, type: "Mechanic", title: kid.mechanic.title,
        parentId: kid.parentId, stage: "Diegetic menu", order: kid.orderBase + 1,
        role: "system", summary: kid.mechanic.summary, variable: kid.mechanic.variable,
        failure: NO_FAIL, dependencies: kid.parentFields.dependencies,
        tags: ["planned-expansion", "menu", "mechanic"], extra: { ...extra },
      }));
      touch(kid.parentId, (r) => {
        fill(r, "completionGate", kid.parentFields.completionGate);
        fill(r, "failure", NO_FAIL);
        fill(r, "persistence", "Unlock state persists permanently once earned.");
        fill(r, "rewards", kid.parentFields.rewards);
        fill(r, "dependencies", kid.parentFields.dependencies);
        appendMarked(r, "notes", `${EXPANSION_MARKER}: ${kid.parentFields.note}`);
        addTags(r, "planned-expansion");
        // Status deliberately untouched: planned-proposed, 0% Planned.
      });
    }
    touch("system-diegetic-menu", (r) => {
      appendMarked(r, "notes",
        `${EXPANSION_MARKER}: menu slots expanded (Frame/Photo + Note/Wave state/mechanic, ` +
        "Collection Book variant state + safety-net counter) and every optional Stage on the " +
        "Tier 2 hub now has a Place, Steps, tap detail and a mechanic. Design only — menu " +
        "still planned-proposed, not in ILY.");
      addTags(r, "planned-expansion");
    });
  }

  /* ---- Connector scenes: the seven gate types as mechanics ---- */
  {
    const parent = byId.get("note-connector-scenes");
    if (parent) {
      const gates: { slug: string; title: string; summary: string; variable: string }[] = [
        { slug: "threshold", title: "Connector gate — Threshold",
          summary: "A doorway/veil between Places: taps part it layer by layer. The default connector where a hard scene change would feel abrupt.",
          variable: "Design target ≈5 taps to part fully." },
        { slug: "drift", title: "Connector gate — Drift",
          summary: "Slow drifting particles carry her between Places; holding gathers them into a stream that pulls the next Place into view. For astral/heart interiors.",
          variable: "Design target 1 hold of ≈3s, or ≈8 taps." },
        { slug: "constellation", title: "Connector gate — Constellation",
          summary: "Tap stars in any order to draw the line between two Places; the completed constellation becomes the route on the Star Map. For sky/astral legs.",
          variable: "Design target ≈7 star taps, any order." },
        { slug: "memory", title: "Connector gate — Memory",
          summary: "A brief echo of the Place just left (its motif, dimmed) that she taps to release; letting go is the transition. For emotionally heavy exits.",
          variable: "Design target 1 tap-and-hold release." },
        { slug: "breathing", title: "Connector gate — Breathing",
          summary: "The screen breathes in and out; tapping in rhythm with three breaths settles her into the next Place. For calm transit legs and post-intensity decompression.",
          variable: "Design target 3 breaths ≈12s; rhythm tolerance very wide." },
        { slug: "fragment", title: "Connector gate — Fragment",
          summary: "Scattered fragments of the next Place drift in; tapping gathers them until the Place assembles. For arrivals that should feel earned.",
          variable: "Design target ≈9 fragment taps." },
        { slug: "question", title: "Connector gate — Question",
          summary: "One retention-loop question asked in the doorway, answerable or skippable with a tap past it. Never a hard gate: skipping costs nothing and the question returns later.",
          variable: "1 question; skip always available." },
      ];
      let order = 950;
      for (const gate of gates)
        insert(blank({
          id: `mech-connector-${gate.slug}`, type: "Mechanic", title: gate.title,
          parentId: "note-connector-scenes", stage: "Connector Steps (planned)",
          order: order++, role: "system", summary: gate.summary,
          variable: gate.variable, failure: NO_FAIL,
          persistence: "Accepted connectors persist as saved records in ILY; generation/authoring stays in Atlas.",
          dependencies: "Atlas-owned generation (atlas-owns-generate-connector-crossroad); route legs chosen per Destination pair. Never blocks Cut Line A/B.",
          tags: ["planned-expansion", "connector", "mechanic", "atlas-owned"],
          extra: { cutLine: "post", plannedExpansion: true },
        }));
      touch("note-connector-scenes", (r) => {
        fill(r, "completionGate", "Each route leg that gets a connector names its gate type here; accepted connectors are exported as instructions and saved in ILY so they play.");
        fill(r, "variable", "Seven gate types designed (threshold/drift/constellation/memory/breathing/fragment/question); per-leg assignment still undecided.");
        fill(r, "failure", NO_FAIL);
        appendMarked(r, "notes",
          `${EXPANSION_MARKER}: the seven gate types are now individual Mechanic records under ` +
          "this note, each with its verb and target taps. Which legs get connectors remains " +
          "undecided; design only, nothing generated in ILY.");
        addTags(r, "planned-expansion");
      });
    }
  }

  /* ---- Deferred Spine: two more Steps + real tap detail (stays deferred) ---- */
  {
    const dest = byId.get("dest-spine");
    const scene = byId.get("scene-spine-spine");
    if (dest && scene) {
      const extra = { cutLine: "post", chapterId: "stage-6-organ-zones-house",
        plannedExpansion: true };
      const spineSteps: StepSpec[] = [
        { slug: "vertebrae-stairs", title: "Vertebrae Stairs",
          summary: "A staircase of vertebrae curving up through the Organ Zones. Each tap lights one vertebra and straightens the curve a little, until the spine stands tall and the way up opens.",
          completionGate: "Light every vertebra; the straightened spine becomes the stair to the Nerve River.",
          variable: "Design target ≈12 taps (one per vertebra).", duration: "≈45s",
          beats: [
            { title: "Vertebra lights", summary: "Tapping anywhere lights the next vertebra up the curve with a soft pulse travelling both ways." },
            { title: "Posture straightens", summary: "The whole curve eases straighter with each light; no tap can make it slump again." },
          ] },
        { slug: "nerve-river", title: "The Nerve River",
          summary: "A river of signal-light running alongside the spine toward the brain-flower garden. Tapping sends a heart-pulse racing up the river; each pulse that arrives opens one more brain-flower.",
          completionGate: "Send three pulses to the garden; the last flower opens onto the Organ Zones path.",
          variable: "Design target 3 pulses (≈3 taps + watch).", duration: "≈45s",
          rewards: "Spine fragment; a lit path back into the Organ Zones.",
          beats: [
            { title: "Heart-pulse send", summary: "One tap launches a bright pulse that travels the river's bends without steering." },
            { title: "Brain-flower opens", summary: "Each arriving pulse opens one flower in the garden at the river's end — a visible cause across two Places." },
          ] },
      ];
      let order = 960;
      const stepIds = ["scene-spine-spine"];
      for (const step of spineSteps) {
        const stepId = `scene-spine-${step.slug}`;
        stepIds.push(stepId);
        insert(blank({
          id: stepId, type: "Scene", title: step.title, parentId: "dest-spine",
          area: dest.area, zone: dest.zone, stage: dest.stage,
          destination: dest.title, scene: step.title, order: order++,
          status: "deferred", role: "placeholder", summary: step.summary,
          completionGate: step.completionGate, variable: step.variable,
          duration: step.duration, rewards: step.rewards ?? "",
          dependencies: "Deferred Organ Zones expansion (old Stage 6); Atlas-owned planned Spine. Never a Cut Line A/B gate.",
          notes: `${EXPANSION_MARKER}: Atlas design record only — deferred, not in ILY. ` +
            "The Spine stays a dashed spur until Dayne un-defers it.",
          tags: ["planned-expansion", "spine", "atlas-owned"], extra: { ...extra },
        }));
        step.beats.forEach((beat, i) => insert(blank({
          id: `beat-spine-${step.slug}-${i + 1}`, type: "Beat", title: beat.title,
          parentId: stepId, area: dest.area, zone: dest.zone, stage: dest.stage,
          destination: dest.title, scene: step.title, order: order++,
          status: "deferred", summary: beat.summary, failure: NO_FAIL,
          persistence: "Tap-detail progress persists with its Step.",
          notes: `${EXPANSION_MARKER}: Atlas design record only — deferred, not in ILY.`,
          tags: ["planned-expansion", "spine"], extra: { ...extra },
        })));
      }
      for (let i = 0; i + 1 < stepIds.length; i++)
        insertEdge({ id: `e-plan-spine-step-${i + 1}`, fromId: stepIds[i]!,
          toId: stepIds[i + 1]!, kind: "precedes",
          label: `Spine Step ${i + 1} → ${i + 2} (deferred, planned)`,
          status: "deferred" });
      touch("beat-spine-spine-1", (r) => {
        if (r.title === "—") r.title = "First vertebra pulse";
        if (r.summary.includes("(planned) (planned)"))
          r.summary = "The first tap on the spine sends a pulse up the curve and lights the lowest vertebra — the Spine Zone's opening verb.";
        addTags(r, "planned-expansion");
      });
      touch("scene-spine-spine", (r) => {
        fill(r, "completionGate", "Light the lowest vertebrae; the Vertebrae Stairs open above.");
        fill(r, "variable", "Design target ≈6 taps (proposed, not audited).");
        fill(r, "duration", "≈30s");
        fill(r, "failure", NO_FAIL);
        appendMarked(r, "notes",
          `${EXPANSION_MARKER}: Spine expanded to three Steps (this Step → Vertebrae Stairs → ` +
          "The Nerve River) with tap detail. Still deferred — dashed spur, Atlas-owned, " +
          "never a Cut Line A/B gate.");
        addTags(r, "planned-expansion");
      });
      touch("dest-spine", (r) => {
        fill(r, "completionGate", "Send the third heart-pulse up the Nerve River; return to the Organ Zones path.");
        fill(r, "variable", "Design target ≈21 taps total across 3 Steps (proposed, not audited).");
        fill(r, "duration", "≈2 min");
        fill(r, "rewards", "Spine fragment.");
        appendMarked(r, "notes",
          `${EXPANSION_MARKER}: expanded into three Steps with tap detail. Still deferred and ` +
          "Atlas-owned; expansion does not un-defer it.");
        addTags(r, "planned-expansion");
        // Status deliberately untouched: deferred.
      });
    }
  }

  /* ---- Governance: cut lines do not move ---- */
  touch("note-cut-lines", (r) => {
    appendMarked(r, "notes",
      `${EXPANSION_MARKER}: planned content expanded into Places/Steps/tap detail/mechanics ` +
      "(optional Stages, Wonderland, Pearl resolve, menu slots, connector gates, Spine). " +
      "Cut Lines unchanged: 2B + Pearl resolve complete B, the rest is post-cut, and no " +
      "expanded record blocks finishing Cut Line A or B. Expansion is design depth, not " +
      "implementation — 0% Planned numbers stand.");
    addTags(r, "planned-expansion");
  });

  records.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  edges.sort((a, b) => a.id.localeCompare(b.id));
  const updated = updatedIds.size;
  const summary = added || updated || edgesAdded
    ? `${EXPANSION_MARKER} applied: +${added} design records and +${edgesAdded} edges ` +
      `(${updated} planned records expanded in place) — every optional Stage now has a Place, ` +
      "Steps, tap detail and a mechanic; Wonderland, the Pearl arrival resolve, menu slots, " +
      "connector gates and the deferred Spine expanded likewise. All still planned-proposed/" +
      "deferred at 0% Planned, on the Concept map, never blocking Cut Line A/B. " +
      "Atlas only — ILY runtime unchanged."
    : `${EXPANSION_MARKER} already in the data (optional Stages, Wonderland, Pearl resolve, ` +
      "menu slots, connector gates and Spine already expanded); still 0% Planned, Atlas only.";
  return { records, edges, added, updated, edgesAdded, summary };
}
