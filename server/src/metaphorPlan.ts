/* Metaphor exploration (2026-12-30, Dayne: "add a metaphor
 * exploration sub tab to the story tab that lists the theme and
 * metaphor and meaning and intent behind each stage").
 *
 * Stored on each Stage record as extra.metaphor =
 * { theme, metaphor, meaning, intent, source } where source is
 * "authored" for the playable Journey + menu stages (read from what
 * ILY already does) and "planned-draft" for the seven planned
 * Worlds (proposed reading of their example content, editable in
 * the sub-tab — a draft to argue with, not canon). The sub-tab
 * edits these in place and exports them as Markdown.
 *
 * The through-line being explored: ILY is a love letter structured
 * as nested scale — a heart containing a planet containing a house
 * containing a terrarium containing a garden — and every Stage is
 * one way of paying attention to another person: approaching,
 * opening, navigating by heartbeat, being fooled by perspective,
 * remembering, tending. Pure + idempotent; existing metaphor
 * entries (user edits) are never overwritten. */
import type { SpecRec } from "./changeSpec";

export interface MetaphorEntry {
  theme: string; metaphor: string; meaning: string; intent: string;
  source: "authored" | "planned-draft";
}
type Tuple = [string, string, string, string]; // theme, metaphor, meaning, intent

export const WORLD_THEMES: Record<string, string> = {
  "Dark World": "Approach and vulnerability — love begins as noticing something alive in the dark, then daring to open it.",
  "The Astral Interior": "Distance and orientation — finding each other across interior space, guided by heartbeat rather than sight.",
  "Tiny Planet": "Nested domesticity — a whole world inside a heart, a house inside the world, a garden inside the house; care at every scale.",
  "The Moon Pool Caves": "Tides and return — what the sea of feeling covers and uncovers; some rooms only open at low tide.",
  "Caldera Minima": "Life at the edge — the microscopic volcano world after the Terrarium, ending at The Tiny Temple and the wormhole back into space;  — love as extremophile biology, blooming in heat and acid that should kill it.",
  "The Tiny Limit": "Quantum intimacy — entanglement, uncertainty, and being changed by being observed by the right person.",
  "Astral Plane 2: Electric Boogaloo": "The pocket universe — the private world two people make that no one else can enter, with its own sky.",
  "The Galactic World": "Scale and awe — the same love at galactic size; nurseries, gravity, and conducting light.",
  "The Bleak Wasteland World": "Love after damage — the pearl branch: salt, ruins, and what still grows in glass.",
  "The Robot World": "Maintenance as love — Cupid as a machine that must be repaired, oiled and tended, not just fired.",
  "Menu & optional": "Side rooms — small devotions reached through the diegetic menu, never gates.",
};

/* Playable Journey + menu stages: authored readings. */
const AUTHORED: Record<string, Tuple> = {
  "stage-1-opening-approach": ["Noticing", "A red dot in darkness that will not sit still, growing into a heart on a podium",
    "Before love is a person it is a signal: something alive, distant, erratic, worth 340 taps of approach. The narration decays on every restart because familiarity needs fewer words.",
    "Teach patience and attention before any puzzle; make the player earn closeness by persistence, and make death/failure return her to a shorter, more fragmented version of the same approach."],
  "stage-2-revelation": ["Naming", "The title blooms out of the opened heart",
    "What was approached in silence gets a name: ILY. Revelation is not information, it is recognition.",
    "A breath and a title card between approach and surgery; reward the approach before asking for vulnerability."],
  "stage-3-surgery": ["Vulnerability", "Open-heart surgery with the wrong tools in the right order",
    "To be loved she must be opened carefully; every wrong tool is a small betrayal the body remembers (blood hints accumulate). Care is sequence, gentleness, and touching only the white dot.",
    "Make care mechanical: exact order, failure that scars but never ends the story, guidance that appears only after failure."],
  "stage-1-2-surgery-heart-seed": ["The seed", "Inside the opened heart is not an answer but a seed",
    "Opening someone does not finish anything; it plants something that must be grown elsewhere. The heart-seed is the whole rest of the game in miniature.",
    "Bridge from surgery to world: extraction becomes arrival; the checkpoint after surgery is the first safe place."],
  "stage-4-astral-navigation": ["Orientation", "Drifting in an interior starfield, steering by a heartbeat",
    "After being opened, she is inside — and inside is vast. Love as navigation without a map, only a pulse to follow.",
    "Calm transit that re-teaches movement at cosmic scale; stars are places she has been, so memory becomes geography."],
  "stage-t1-2-entry-drift": ["Surrender", "Entry drift — letting the current take her",
    "Not every stretch is steered. Some of love is drifting in the right direction and trusting it.",
    "Low-input decompression between surgery intensity and constellation work."],
  "stage-t1-3-constellation-clusters": ["Pattern", "Clusters of stars that only connect in heartbeat order",
    "Meaning is not in the stars but in the order she connects them; decoys are every other possible story.",
    "Puzzle of sequence and attention; the trail she draws is literally the path she then walks."],
  "stage-t1-4-starfield-approach": ["Anticipation", "The starfield thickens toward a fork",
    "Approach again, but now she knows what approaching costs and gives.",
    "Build toward the choice; rose and pearl visible before either is chosen."],
  "stage-t1-5-the-fork": ["Choice", "Rose (1A, the garden path) versus pearl (1B, the bleak path)",
    "Every love story forks: the tended garden or the wasteland where love is tested. Neither is the wrong answer; the pearl exits to optional hard country, the rose rejoins.",
    "The one real branch: flavour and difficulty, never a lockout; the unchosen branch stays revisit-able."],
  "stage-t1-6-arrival-resolve": ["Arrival", "The tiny planet resolves out of the astral plane",
    "Distance collapses into a place small enough to hold: a house on a planet inside a heart.",
    "Scale transition from cosmic to domestic; set up the Kafka House door taller than the house."],
  "stage-5-the-nested-world": ["Home", "A house bigger inside than outside, whose first room is a beating heart-seed",
    "Home is not the building, it is the alive thing in the first room. Loved first, weird second.",
    "Emotional anchor (Beat 1) before illusion rooms; teach the nested-scale rule gently."],
  "stage-2a-2-illusion-rooms": ["Perception", "Permit, forced perspective, Ames, Necker — rooms that lie about size and facing",
    "How she sees is how she loves: apparent size becomes real when aligned; the room is lying, the figures are not; perception flips and the door appears. Rules are literal, attention makes them true.",
    "One broken rule of seeing per room, increasing strangeness; forced perspective as the thesis mechanic."],
  "stage-2a-3-lab-basement": ["Impossible geometry", "Penrose stairs, transforming room, loop corridor, shrink ray",
    "The house stops pretending to be Euclidean: up leads up to the same place one floor higher, the same room returns changed, and the only way deeper is to become smaller.",
    "Non-Euclidean wonder without maze frustration; scale change as the exit into the terrarium."],
  "stage-3a-terrarium-wonderland": ["Tending", "A rainforest under glass, entered shrunk",
    "Inside the house inside the planet inside the heart is a garden that needs her small. Care is entering at the right scale.",
    "Wonderland arrival; virtually penetrable at first, tended later — the garden as relationship over time."],
  "stage-6-organ-zones-house": ["The body as garden", "Brain-flower, breathing ocean, garden beats",
    "Her interior is not machinery, it is ecology: thoughts flower, lungs are an ocean that breathes with her.",
    "Beat puzzles as organ metaphors; placeholder grouping for the terrarium's tended state."],
  "stage-6-2-terrarium-house-butterfly": ["Rooms within rooms", "Tiny house, kaleidoscope eyes, butterfly cave",
    "Even inside the garden there are doors not for guests; intimacy has inner rooms and the kaleidoscope only aligns for her.",
    "Spicy/private beats behind alignment puzzles; scale nesting one level deeper."],
  "stage-7-reef-memories-coupons": ["Memory", "Pink reef, fireflies carrying paperwork, coupons",
    "Memories are a reef: built slowly, glowing, legally binding coupons and all. Love documented is love honoured.",
    "Retention loop made diegetic: questions and coupons as collectable proof of attention."],
  "stage-7-2-memory-coupon": ["Constellation of us", "Memories become stars; the coupon tree grows",
    "What they have done together becomes navigable sky; promises grow on a tree she can revisit.",
    "Collection surfaces with emotional weight; revisit hub, not a gate."],
  "stage-8-finale": ["The whole picture", "Star meadow; fragments drift home and assemble",
    "Every fragment gathered — garden, reef, house — was always nested inside one heart. The finale is assembly, not conquest.",
    "Pay off collection; the assembled picture is the love letter itself."],
  "stage-8-2-endless-garden": ["Endlessness", "The endless garden hub after the finale",
    "The story does not end; it becomes a garden she can keep tending. Forever as maintenance, not freeze-frame.",
    "Post-finale hub and revisit space; completion opens, never closes."],
  "transit-2-glass-tide": ["Transparency", "A tide made of glass between places",
    "Some passages you can see through but not hurry; clarity as a current.",
    "Optional transit flavour; calm between harder rooms."],
  "stage-rhythm-puzzle": ["Attunement", "Tapping pads in the order they light",
    "Love as rhythm: pink, mint, gold, violet — listening then answering in time.",
    "Optional musical devotion; forgiving sequence play."],
  "stage-echo-corridor": ["Listening", "A corridor that returns her own sounds changed",
    "Being heard is hearing yourself come back kinder.",
    "Optional audio-attention room."],
  "stage-radio-static": ["Signal", "Tuning through static for a voice",
    "Intimacy as finding the frequency where the other person comes through clear.",
    "Optional tuning puzzle; static as distance."],
  "stage-orbit-garden": ["Orbit", "A garden that circles rather than sits",
    "Some things are kept by circling them faithfully, not by holding still.",
    "Optional revisit garden; orbit as devotion."],
  "stage-paper-boat": ["Fragility", "A paper boat on a river",
    "The most fragile vessel, sent anyway; love letters float.",
    "Optional gentle transit; fragility without failure."],
  "transit-3-night-skyline": ["City of us", "A night skyline crossed between worlds",
    "Every couple builds a skyline of lit windows only they recognise.",
    "Optional transit; urban counterpoint to astral space."],
};

/* Planned Worlds: draft readings, keyed by stage label. */
const PLANNED: Record<string, Tuple> = {
  "Stage 9.1 · Moon Pool Caves": ["First pool", "A moon reflected in still cave water", "The first reflection: seeing the light without touching its source.", "Gentle entry; reflection puzzles introduced."],
  "Stage 9.2 · Moon Pool Caves": ["Timing", "Rocks that keep tide-time like a clock", "Love has tides; some things only align on schedule.", "Timing window mechanic, forgiving."],
  "Stage 9.3 · Moon Pool Caves": ["Regeneration", "A garden of starfish, each regrowing what it lost", "What is lost in love can regrow, differently.", "Collect/regrow puzzle."],
  "Stage 9.4 · Moon Pool Caves": ["Threshold", "The cave mouth, neither in nor out", "Thresholds are places too; hesitation is honest.", "Gate into the tide caves."],
  "Stage 9.5 · Moon Pool Caves": ["Submersion", "A stair that drowns and surfaces", "Going under together and trusting the stair continues.", "Water level as state."],
  "Stage 9.6 · Moon Pool Caves": ["Resonance", "A sump that sings when the water moves", "The lowest place makes the music.", "Audio/echo interaction."],
  "Stage 9.7 · Moon Pool Caves": ["Patience", "A door only low tide reveals", "Some doors cannot be forced, only waited for.", "Wait-for-tide gate, no punishment."],
  "Stage 9.8 · Moon Pool Caves": ["Sealed return", "A flooded gallery behind a sealed region", "The deep rooms open only after another world teaches her how.", "Sealed-region return path (unlock from elsewhere)."],
  "Stage 9.9 · Moon Pool Caves": ["Undercurrent", "A river under the river", "Every feeling has an undercurrent moving the other way.", "Counter-flow navigation."],
  "Stage 9.10 · Moon Pool Caves": ["Echo", "An amphitheatre that returns her voice harmonised", "Being heard in the deep places.", "Echo sequence puzzle."],
  "Stage 9.11 · Moon Pool Caves": ["Below", "The moon, below the water, below the cave", "The reflection was the destination all along.", "World finale; reflection becomes place."],
  "Stage 10.1 · Caldera Minima": ["Heat", "First warm vent in cold rock", "Warmth appearing where none should survive.", "Entry; heat as resource."],
  "Stage 10.2 · Caldera Minima": ["Acid beauty", "Rainbow pools that would burn skin", "Beautiful and dangerous is still beautiful.", "Colour-order puzzle in acid pools."],
  "Stage 10.3 · Caldera Minima": ["Brimstone", "A beach of sulfur at the edge of fire", "Hell, reimagined as a beach they can walk.", "Shore traversal."],
  "Stage 10.4 · Caldera Minima": ["Exchange", "A market trading sulfur crystals", "Even extremophiles trade; love has an economy of gifts.", "Trade/collection beat."],
  "Stage 10.5 · Caldera Minima": ["Depth", "Magma shallows, bright and slow", "Going closer to the core without being consumed.", "Heat-gradient navigation."],
  "Stage 10.6 · Caldera Minima": ["Witness", "An observatory for eruptions", "Some feelings are watched together, from a safe and loving distance.", "Observation/timing beat."],
  "Stage 10.7 · Caldera Minima": ["Bloom", "Microbes blooming in a canopy of steam", "Life insisting on flowering in impossible conditions.", "Bloom/grow puzzle."],
  "Stage 10.8 · Caldera Minima": ["Photosynthesis", "Terraces turning light into food", "Turning attention into sustenance, level by level.", "Light-routing terraces."],
  "Stage 10.9 · Caldera Minima": ["Core heart", "A heart at the canopy's centre, fed by heat", "The volcano was a heart too; every world is.", "World finale; heart motif rhymes."],
  "Stage 11.1 · Tiny Limit": ["Smallest", "The smallest beach that can exist", "Below this, 'place' stops meaning anything — and she is still there.", "Scale-floor entry."],
  "Stage 11.2 · Tiny Limit": ["Wave/particle", "Dunes with two slits; she passes as both", "She is wave and particle depending how she is loved/looked at.", "Double-slit path puzzle."],
  "Stage 11.3 · Tiny Limit": ["Entanglement", "Twins that mirror each other instantly", "Two people, one state: change one, the other knows.", "Mirrored-pair puzzle."],
  "Stage 11.4 · Tiny Limit": ["Edge", "The edge of small itself", "Every intimacy has a Planck length below which words fail.", "Threshold gate."],
  "Stage 11.5 · Tiny Limit": ["Uncertainty", "A meadow that is fuzzy until walked", "Not knowing exactly is the condition, not the problem.", "Fuzzy-position navigation."],
  "Stage 11.6 · Tiny Limit": ["Observation", "A hill where being watched changes the watched", "The right observer changes her — that is the point.", "Observer-effect mechanic."],
  "Stage 11.7 · Tiny Limit": ["Superposition", "An orchard where every tree is all its seasons", "She is every version of herself until love picks one to meet.", "State-choice puzzle."],
  "Stage 11.8 · Tiny Limit": ["Collapse", "A gate where possibilities become one path", "Choosing is collapsing; the gate honours the choice.", "Commit gate."],
  "Stage 11.9 · Tiny Limit": ["Fold", "A dimension folded like a letter", "Distance is a fold; the letter was always close.", "Sealed return region entry."],
  "Stage 11.10 · Tiny Limit": ["Time", "A braided river of time", "Their timelines braid; neither flows alone anymore.", "Braid/order puzzle."],
  "Stage 11.11 · Tiny Limit": ["Proof", "Gardens grown from equations", "Love as something that can be shown, step by step, like a proof.", "Sequence/proof puzzle."],
  "Stage 11.12 · Tiny Limit": ["Probability", "An ocean of maybes", "Swimming in everything that might happen, together.", "Chance made navigable, never punishing."],
  "Stage 11.13 · Tiny Limit": ["Limit", "The limit itself, approached forever", "Approaching without arriving is still a form of arrival.", "World finale; asymptote as devotion."],
  "Stage 12.1 · Astral Plane 2": ["Wormhole", "A mouth between universes", "The pocket universe has a door, and it opens for her.", "Entry from the original astral plane."],
  "Stage 12.2 · Astral Plane 2": ["Pocket moon", "A moon small enough to keep", "Private sky, private moon: the couple's own astronomy.", "Scale-play beat."],
  "Stage 12.3 · Astral Plane 2": ["Echo", "First echo in a nebula that answers", "In their universe, calls are always answered.", "Echo call-and-response."],
  "Stage 12.4 · Astral Plane 2": ["Harmony", "Shoals that hum in chord", "Harmony as terrain she can stand on.", "Chord-order puzzle."],
  "Stage 12.5 · Astral Plane 2": ["Second sky", "A sky below the sky in the sealed deep", "Even their pocket universe has a basement sky.", "Sealed return region."],
  "Stage 12.6 · Astral Plane 2": ["Pocket heart", "A heart kept in the pocket universe", "The heart motif again: every universe they make grows one.", "Heart beat in pocket space."],
  "Stage 12.7 · Astral Plane 2": ["Dance", "A constellation ballroom, waltz floor", "Love as dancing where the floor is stars.", "Rhythm/waltz sequence."],
  "Stage 12.8 · Astral Plane 2": ["Dip", "The dip and rise that ends the dance", "Trust is being dipped and not dropped.", "Finale gesture; trust beat."],
  "Stage 13.1 · Galactic World": ["Arm's end", "The end of a spiral arm", "The far edge of everything, and she is not alone there.", "Galactic entry."],
  "Stage 13.2 · Galactic World": ["Nebula gardens", "Gardens grown from star-stuff", "The terrarium at galactic scale; tending never ends.", "Garden rhyme at scale."],
  "Stage 13.3 · Galactic World": ["Dark matter", "A shore of invisible mass", "Most of love's gravity is unseen and still holds everything.", "Invisible-force navigation."],
  "Stage 13.4 · Galactic World": ["Anchor", "A scale anchor against vastness", "One fixed point — each other — makes vastness navigable.", "Anchor mechanic."],
  "Stage 13.5 · Galactic World": ["Cradles", "Clouds cradling unborn stars", "Care for things not yet shining.", "Nursery tending."],
  "Stage 13.6 · Galactic World": ["Accretion", "Cradles gathering matter into stars", "Love accretes: small gatherings become a sun.", "Gather/grow puzzle."],
  "Stage 13.7 · Galactic World": ["Twins", "Stellar twins in one nursery", "Two lights, one cradle: the couple as binary star.", "Paired-star beat."],
  "Stage 13.8 · Galactic World": ["First light", "A star's first light", "Beginnings witnessed together are sacred.", "Ignition moment."],
  "Stage 13.9 · Galactic World": ["Crowds", "Cluster crowds of stars", "Even in a crowd of suns, she finds the one.", "Find-in-crowd beat."],
  "Stage 13.10 · Galactic World": ["Horizon", "The shore of an event horizon", "The point of no return, approached hand in hand.", "Threshold with gravity."],
  "Stage 13.11 · Galactic World": ["Conducting", "A conductor's podium over the core", "Love as conducting: keeping time for a galaxy.", "Rhythm/conducting puzzle."],
  "Stage 13.12 · Galactic World": ["Core", "The galactic core itself", "Every scale ends at a heart; this one is a galaxy's.", "World finale."],
  "Stage 2B.1 · Bleak Wasteland": ["Bleakness", "The pale flat, pearl branch country", "The hard road chosen: love where nothing is given.", "Pearl branch entry."],
  "Stage 2B.2 · Bleak Wasteland": ["Broken crossing", "A causeway broken mid-span", "Crossing anyway, plank by plank.", "Repair-crossing puzzle."],
  "Stage 2B.3 · Bleak Wasteland": ["Footprints", "Fields of footprints going nowhere", "Others walked this; their tracks are company.", "Track-following beat."],
  "Stage 2B.4 · Bleak Wasteland": ["Salt cathedral", "A cathedral grown from salt tears", "Grief crystallised into architecture; still a holy place.", "Cathedral exploration."],
  "Stage 2B.5 · Bleak Wasteland": ["Pillar of salt", "Looking back, and what it costs", "Looking back is human; the pillar is a warning, not a punishment.", "Look-back choice beat."],
  "Stage 2B.6 · Bleak Wasteland": ["End of causeway", "Where the causeway gives up", "Past the end of the built road, they walk anyway.", "Sealed return region entry."],
  "Stage 2B.7 · Bleak Wasteland": ["Ruined Cupid", "A ruined statue of Cupid", "Even Cupid gets ruined; love continues without him.", "Ruins beat."],
  "Stage 2B.8 · Bleak Wasteland": ["Last horizon", "The last horizon there is", "The furthest thing, reached together.", "Horizon arrival."],
  "Stage 2B.9 · Bleak Wasteland": ["Glass slope", "Dunes turned to glass by heat", "Damage made transparent and smooth enough to slide.", "Slope traversal."],
  "Stage 2B.10 · Bleak Wasteland": ["Shard gardens", "Gardens grown from shards", "The wasteland's garden: broken things, tended, bloom.", "Finale; bleakness redeemed, not erased."],
  "Stage RW.1 · Robot World": ["Manufacture", "Cupid Works, where arrows are made", "Love has a factory floor; somebody makes the arrows.", "Entry; assembly beat."],
  "Stage RW.2 · Robot World": ["Quiver", "The arrow quiver, counted and kept", "Readiness is a form of care.", "Inventory/count puzzle."],
  "Stage RW.3 · Robot World": ["Repair", "A repair yard for broken Cupids", "Broken Cupids get repaired, not scrapped.", "Repair sequence."],
  "Stage RW.4 · Robot World": ["Oil meadow", "A meadow slick with oil", "Maintenance landscapes can be beautiful too.", "Traversal with care."],
  "Stage RW.5 · Robot World": ["Lubrication", "A brook that keeps joints moving", "Small regular kindnesses keep everything moving.", "Flow puzzle."],
  "Stage RW.6 · Robot World": ["Tune-up", "A shed for tune-ups", "Scheduled tenderness: the tune-up as ritual.", "Tune-up sequence."],
  "Stage RW.7 · Robot World": ["Cathedral of maintenance", "A cathedral where upkeep is worship", "Maintenance as devotion, made sacred.", "Cathedral beat."],
  "Stage RW.8 · Robot World": ["Gear gardens", "Gardens of turning gears", "Mechanism and garden are the same thing tended well.", "Gear-order puzzle."],
  "Stage RW.9 · Robot World": ["Robot heart", "The great robot heart, beating by maintenance", "The final heart is a machine kept beating by care — the thesis of the world.", "World finale; heart motif."],
};

export interface MetaphorReport {
  records: SpecRec[]; added: number; updated: number;
  summary: string; checks: string[];
}

export function applyMetaphorPlanToData(input: SpecRec[]): MetaphorReport {
  const records = input.map((r) => ({ ...r, extra: { ...r.extra } }));
  let authored = 0, planned = 0, kept = 0;
  for (const r of records) {
    if (r.type !== "Stage") continue;
    if (r.extra.metaphor) { kept++; continue; }
    const a = AUTHORED[r.id];
    const p = a ? undefined : PLANNED[r.stage];
    const tuple = a ?? p;
    if (!tuple) continue;
    const entry: MetaphorEntry = {
      theme: tuple[0], metaphor: tuple[1], meaning: tuple[2],
      intent: tuple[3], source: a ? "authored" : "planned-draft",
    };
    r.extra = { ...r.extra, metaphor: entry };
    if (a) authored++; else planned++;
  }
  const stages = records.filter((r) => r.type === "Stage");
  const covered = stages.filter((r) => r.extra.metaphor).length;
  const checks = [
    `${covered}/${stages.length} stages carry theme/metaphor/meaning/intent`,
    `${authored} authored (playable + menu), ${planned} planned-draft, ${kept} existing kept`,
  ];
  const summary = authored || planned
    ? `Metaphor exploration applied to Atlas: theme/metaphor/meaning/intent on ${covered}/${stages.length} stages ` +
      `(${authored} authored readings of the playable Journey, ${planned} planned-draft readings for the seven planned Worlds, ` +
      `${kept} existing entries kept untouched). Edit any entry in Story → Metaphors. Atlas only — ILY runtime unchanged.`
    : `Metaphor exploration already applied: ${covered}/${stages.length} stages covered, no changes.`;
  return { records, added: 0, updated: authored + planned, summary, checks };
}
