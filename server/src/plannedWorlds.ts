/* Planned worlds expansion (2026-12-29, Dayne: "Moon pool to a cave
 * zone, cave zone to a volcanic microorganisms zones, nano volcano
 * zone to a abstract limit of physics zone, tiny limit to a pocket
 * universe astral plane 2 electric boogalo, links the 2 universes
 * via a wormhole, as a change from tiny three is a galactic world
 * that is puzzle on huge scales, expand on bleak wasteland world to
 * go to robot world, add example contents to all new worlds, make
 * each world contain at least 2 regions and each region contain at
 * least 5 places" + "at least 2 steps between each place" + "make
 * some worlds have inaccessible zones that you need to get to a
 * different world to unlock a path back to").
 *
 * Seven planned Worlds, each with exactly 2 Regions and each Region
 * exactly 5 Places, and every Place carrying 2 outgoing Steps (the
 * two pre-existing Places carry their 3 Steps), so there are at
 * least 2 Steps between every pair of consecutive Places in visit
 * order. Main chain (post-Finale example extension): Moon Pool
 * Caves → Nano Volcano (volcanic microorganisms) → Tiny Limit
 * (abstract limit of physics) → Astral Plane 2: Electric Boogaloo
 * (pocket universe, wormhole-linked to the original universe) →
 * Galactic World (huge-scale puzzles, the change from tiny).
 * Pearl branch: the Bleak Wasteland expanded into a World that
 * goes to the Robot World (existing Stage 2B / Robot records are
 * rehomed as each World's first Place, contents preserved).
 *
 * Sealed return-Regions (inaccessible until a different World
 * unlocks the path back): the Deep Cave (unlocked from the Nano
 * Volcano's microbe lantern), Beyond the Limit (unlocked from the
 * Galactic World's scale anchor), the Boogaloo Deep (unlocked when
 * the wormhole is stabilised from the Galactic Core), and the Far
 * Bleak (unlocked when the Robot World repairs the causeway).
 * Visit order therefore interleaves: she leaves a World with its
 * second Region still sealed, unlocks it from elsewhere, and
 * returns. Route/unlock/requires edges record that order; the
 * Atlas tree still nests World › Region › Place › Step.
 *
 * Example contents only: every new record is planned-proposed
 * Atlas design, never a claim about ILY, never a Cut Line A/B gate
 * (2B's first-Region completion still completes Cut Line B; the
 * expansion beyond it is post-cut example content). Planned Worlds
 * live on the Concept map ("Planned worlds" group), not stretched
 * onto the playable Journey line. Every new Step hides a torn
 * picture fragment for the Photo Album, and each new Stage grows
 * a Terrarium Garden plant, per the standing rules.
 *
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyPlannedWorlds. New records
 * insert-if-absent; the two pre-existing Places/Stages are rehomed
 * once (guarded by extra.plannedWorld) with marker-guarded notes. */
import type { SpecRec, SpecEdge } from "./changeSpec";

export const PLANNED_WORLDS_MARKER = "Planned worlds 2026-12-29";
const SOURCE = `${PLANNED_WORLDS_MARKER} (Dayne) — Atlas example design only`;
const VERIFICATION =
  "Atlas example design only — not implemented in ILY (planned-proposed " +
  "until built there and verified on the moto g57). Target taps/actions " +
  "are design targets, not audits.";
const NO_FAIL =
  "No fail state: nothing is lost, timed out or reset; she can leave via the " +
  "Star Map and resume exactly where she stopped.";

/* Place tuple: [title, summary, step1 title, step1 summary,
 * step2 title, step2 summary]. The two Steps are the outgoing
 * Steps between this Place and the next Place in visit order. */
type PlaceSpec = [string, string, string, string, string, string];
interface RegionSpec {
  slug: string; title: string; summary: string;
  sealed?: { unlockFromPlace: string; unlockItemSlug: string;
    unlockLabel: string; gate: string };
  places: PlaceSpec[];
}
interface WorldSpec {
  slug: string; title: string; summary: string;
  stageId: string; stageTitle: string; stageLabel: string;
  gateLabel: string; chain: "main" | "pearl";
  verb: string;
  mechanic: { slug: string; title: string; summary: string; variable: string };
  item: { slug: string; title: string; summary: string };
  plant?: { slug: string; plant: string; look: string };
  regions: [RegionSpec, RegionSpec];
}

const WORLDS: WorldSpec[] = [
  {
    slug: "moon-pool-caves", title: "The Moon Pool Caves",
    summary: "A moonlit tide-pool shore that drains into a cave system: the Moon Pool leads to the Cave Zone, and the Deep Cave stays sealed until the Nano Volcano's microbe lantern lights the path back.",
    stageId: "stage-9-moon-pool-caves", stageTitle: "Stage 9 — Moon Pool Caves (planned example world)",
    stageLabel: "Stage 9 · Moon Pool Caves", gateLabel: "9", chain: "main",
    verb: "tap the moonlit water / drag the reflection",
    mechanic: { slug: "moon-reflection-tides", title: "Moon-reflection tides — drag the moon, move the water",
      summary: "The moon's reflection is a handle: dragging it across a pool raises or lowers the tide, uncovering shells, steps and cave mouths. Every Moon Pool puzzle is the same verb at a different scale.",
      variable: "Reflection drag maps 1:1 to tide height; tide holds where left, never drains progress." },
    item: { slug: "moon-pearl", title: "Moon Pearl",
      summary: "A pearl that holds one moonlit tide inside it; carried onward as a soft light source for dark Places." },
    plant: { slug: "moon-pool-caves", plant: "Moon-pool anemone", look: "a pale anemone in a shallow moonlit bowl, tentacles opening only when the room is dark" },
    regions: [
      { slug: "moon-pool", title: "The Moon Pool",
        summary: "Tide pools under a huge low moon, each pool a small mirror of the sky; the shore drains toward the cave mouth.",
        places: [
          ["The First Moon Pool", "A still rock pool holding a perfect moon. The whole World is introduced by one reflection she can touch.",
            "Touch the Moon", "Tapping the reflection ripples it; the ripples carry tiny stars to the pool's edge.",
            "Drag the Tide Out", "Dragging the moon sideways drains the pool, uncovering a shell staircase down."],
          ["Shell Staircase", "Giant spiral shells form steps between pools, each shell humming a different note when tapped.",
            "Shell Notes", "Tap shells in the order their notes rise; wrong order just replays the scale.",
            "The Listening Shell", "Holding the largest shell plays back a slowed echo of the Dark Room heartbeat."],
          ["Tide Clock Rocks", "Standing stones whose shadows sweep like clock hands as the tide turns; pools fill and empty in sequence.",
            "Shadow Hands", "Drag the moon to move the shadows until they point at the dry crossing.",
            "Cross Between Tides", "Walk the exposed sandbar while the pools on both sides hold their breath."],
          ["The Starfish Garden", "A shallow garden of starfish, each one a five-pointed star that slowly rotates to face the moon.",
            "Turn the Starfish", "Tap a starfish to rotate it; align all five points with the moon's reflection.",
            "A Heart of Starfish", "Aligned starfish shuffle into a heart shape and open the cave-mouth path."],
          ["The Cave Mouth", "A dark arch in the cliff where the tide drains away underground; cold air breathes out of it.",
            "Breathing Dark", "Hold to breathe with the cave: inhale draws mist in, exhale pushes it back as sparkles.",
            "First Step Down", "Descend the wet steps; the moon shrinks to a coin behind her — the way onward is toward warmth."],
        ] },
      { slug: "deep-cave", title: "The Deep Cave",
        summary: "The sealed heart of the cave system: lightless, flooded, and unreachable from the Cave Mouth. Only the Nano Volcano's microbe lantern, carried back, opens the path in.",
        sealed: { unlockFromPlace: "The Lantern Vent", unlockItemSlug: "microbe-lantern",
          unlockLabel: "Microbe lantern carried back from the Nano Volcano lights the Deep Cave path",
          gate: "Inaccessible from the Cave Mouth (flooded dark). Requires the Microbe Lantern from the Nano Volcano; the path back opens from the Lantern Vent side." },
        places: [
          ["The Flooded Gallery", "A long gallery waist-deep in black water, lit only by the microbe lantern's green glow.",
            "Lantern Ripples", "Each tap sends a ring of green light across the water, revealing the safe stones.",
            "Stone to Stone", "Hop the revealed stones; falling in just splashes her back to the last stone, giggling."],
          ["Crystal Choir", "A cavern of hanging crystals that sing when the lantern light touches them.",
            "Light the Crystals", "Sweep the lantern across the ceiling; each crystal chimes its note as it lights.",
            "The Long Chord", "Hold the light steady until every crystal sings together and a crystal bridge lowers."],
          ["The Underground River", "A slow black river carrying glowing leaves from somewhere far above.",
            "Leaf Boats", "Tap a leaf to ride it; steer by tapping the water on either side.",
            "Against the Current", "A short stretch flows backward; paddling taps build a rhythm the river eventually accepts."],
          ["Echo Amphitheatre", "A round chamber where every sound returns three times, softer and kinder.",
            "Call and Echo", "Tap a rhythm; the cave answers it back harmonised. Match its answer to proceed.",
            "The Third Echo", "The third echo is a voice humming a tune she has not heard yet — it points the way out."],
          ["The Moon Below", "At the cave's deepest point, a pool reflects a moon that is not in the sky above — the cave's own moon.",
            "Two Moons", "Drag the cave-moon's reflection to meet the lantern light; the pool brightens to daylight.",
            "Rising Water", "The lit pool rises like a lift, carrying her back up toward warmth and the volcano."],
        ] },
    ],
  },
  {
    slug: "nano-volcano", title: "The Nano Volcano",
    summary: "A volcanic world at microorganism scale: warm vents, extremophile gardens and a nano volcano whose eruptions are weather for the microbes living on it. The Cave Zone leads here; its lantern unlocks the Deep Cave back home.",
    stageId: "stage-10-nano-volcano", stageTitle: "Stage 10 — Nano Volcano, volcanic microorganisms (planned example world)",
    stageLabel: "Stage 10 · Nano Volcano", gateLabel: "10", chain: "main",
    verb: "tap to feed / hold to warm the colony",
    mechanic: { slug: "microbe-colony-care", title: "Microbe colony care — feed, warm, and steer the bloom",
      summary: "Colonies of glowing microorganisms are the interface: tapping feeds them, holding warms them, and a happy colony blooms into paths, bridges and light. Nothing can be overfed or harmed.",
      variable: "Colony glow is the progress meter; feeding is unlimited and decay-free." },
    item: { slug: "microbe-lantern", title: "Microbe Lantern",
      summary: "A glass lantern of tame glowing microbes from the Lantern Vent; its light opens the sealed Deep Cave in the Moon Pool Caves." },
    plant: { slug: "nano-volcano", plant: "Vent moss", look: "a warm moss cushion that glows green at night, tiny bubbles rising through its glass dome" },
    regions: [
      { slug: "warm-vents", title: "The Warm Vents",
        summary: "Shallow volcanic springs at microbe scale, each vent a neighbourhood of glowing extremophiles.",
        places: [
          ["The First Vent", "A warm spring the size of a teacup, its surface filmed with rainbow microbes.",
            "Wake the Film", "Tap the surface; the film wakes in ripples of colour, like a living oil slick.",
            "Feed the Bloom", "Hold to warm the vent; the microbes bloom brighter until they spell a soft arrow."],
          ["Sulfur Gardens", "Yellow mineral terraces where microbes farm sulfur crystals in neat rows.",
            "Crystal Rows", "Tap crystals to harvest them; the microbes replant each row behind her.",
            "The Gardeners", "A procession of microbes carries a crystal to her — the first gift of the volcano."],
          ["The Boiling Nursery", "A vent where baby microbes bubble up and learn to glow, supervised by enormous elders.",
            "Bubble Babies", "Pop rising bubbles gently; each freed baby joins the glow around her fingertip.",
            "Elder's Blessing", "Hold still while the elders circle her finger, painting it with harmless light."],
          ["Acid Rainbow Pools", "Pools of every pH, striped like a rainbow, each stripe home to a different colony.",
            "Stripe by Stripe", "Drag a droplet across the stripes; it changes colour and colony at every border.",
            "The Neutral Heart", "Mix one droplet of each stripe in the centre pool to make clear, drinkable light."],
          ["The Lantern Vent", "The brightest vent, where microbes volunteer to live in glass and be carried as lanterns.",
            "Volunteers", "Tap the vent; a line of microbes queues up, each hoping to be chosen for the lantern.",
            "Light the Lantern", "Fill the Microbe Lantern — its glow is the key that opens the sealed Deep Cave back in the Moon Pool Caves."],
        ] },
      { slug: "volcano-core", title: "The Volcano Core",
        summary: "Inside the nano volcano itself: magma at a scale where a single bubble is a weather event and the microbes surf the convection.",
        places: [
          ["Magma Shallows", "Slow orange shallows where heat-loving microbes surf the convection currents on mineral rafts.",
            "Raft the Current", "Tap to nudge a raft; ride the convection loop to the far shore.",
            "Surfing Microbes", "The microbes show off: synchronised surfing that spells a heart in the magma glow."],
          ["The Bubble Cathedral", "A chamber where giant gas bubbles rise through magma like slow bells.",
            "Bubble Bells", "Tap a bubble as it passes; each rings a deep note through the rock.",
            "Ride a Bubble", "Step into a bubble and rise with it, watching the volcano's layers slide past."],
          ["Obsidian Cliffs", "Black glass cliffs, sharp and mirror-bright, colonised by microbes in the cracks.",
            "Crack Gardens", "Feed the crack colonies; their glow traces a climbing route up the glass.",
            "Mirror Climb", "Climb by tapping the glowing holds; her reflection climbs beside her, encouragingly."],
          ["The Eruption Observatory", "A ledge where elder microbes watch eruptions the way astronomers watch eclipses.",
            "Predict the Eruption", "Read the bubble rhythm and tap when the next eruption is due; being wrong just means watching another.",
            "Eruption Fireworks", "The eruption, when it comes, is a fountain of glowing microbes celebrating being airborne."],
          ["The Nano Caldera", "The volcano's summit crater, a warm bowl of light at microorganism scale — the top of this tiny world.",
            "Caldera Rim", "Walk the rim as the colonies light it behind her, a ring of green fire.",
            "Shrink Further", "At the caldera's heart the scale gives way: smaller than microbes, toward the limit of physics itself."],
        ] },
    ],
  },
];

WORLDS.push(
  {
    slug: "tiny-limit", title: "The Tiny Limit",
    summary: "The abstract limit of physics at the smallest scale: Planck-length shores, uncertainty weather, and places that exist only as probabilities. Its far Region, Beyond the Limit, is sealed until the Galactic World's scale anchor pins it down.",
    stageId: "stage-11-tiny-limit", stageTitle: "Stage 11 — The Tiny Limit, abstract limit of physics (planned example world)",
    stageLabel: "Stage 11 · Tiny Limit", gateLabel: "11", chain: "main",
    verb: "tap to measure / hold to observe",
    mechanic: { slug: "observe-to-settle", title: "Observe to settle — measuring makes it real (gently)",
      summary: "At the Tiny Limit, things are probabilities until observed: holding to observe settles a fuzzy place into one kind possibility, never a bad one. Uncertainty is weather, not danger.",
      variable: "Observation hold ≈1s settles; unobserved things stay fuzzy and harmless." },
    item: { slug: "planck-ruler", title: "Planck Ruler",
      summary: "A ruler marked in the smallest lengths there are; measuring anything with it makes that thing briefly, kindly definite." },
    plant: { slug: "tiny-limit", plant: "Probability fern", look: "a fern that is sometimes in its pot and sometimes beside it, both positions equally green" },
    regions: [
      { slug: "planck-shore", title: "The Planck Shore",
        summary: "The smallest shoreline there is: grains of space-time, foam of virtual particles, and a horizon one Planck length away.",
        places: [
          ["The Smallest Beach", "A beach of space-time grains, each grain the smallest thing that can be a thing.",
            "Count the Grains", "Tap grains to count them; they politely rearrange so the count is always almost finished.",
            "Foam of Maybes", "Virtual particles pop in and out of the surf; catch one by tapping where it will be."],
          ["Uncertainty Weather", "A plain where position and momentum take turns being knowable, like sun and rain alternating.",
            "Know Where", "Hold to observe position: the plain sharpens, but everything starts drifting.",
            "Know How Fast", "Release to know momentum instead: motion sharpens, places blur. Cross by alternating."],
          ["The Double-Slit Dunes", "Dunes with two gaps; waves of possibility pass through both and interfere into stripes.",
            "Through Both Slits", "Send a wave through; watch it choose both paths and paint stripes on the far dune.",
            "One Particle at a Time", "Send single particles; the stripes still build up, one dot of patience at a time."],
          ["Entangled Twins", "Two particles, far apart, always answering each other instantly — a matched pair of spinning tops.",
            "Spin One Twin", "Tap one top; its twin, across the plain, spins the opposite way at the same moment.",
            "The Twins' Bridge", "Align both twins' spins to stretch a bridge of correlation between them."],
          ["The Edge of Small", "Where smaller stops meaning anything: a cliff edge beyond which length itself gives up.",
            "Measure the Edge", "Use the Planck Ruler on the edge; it measures exactly one smallest-unit, then shrugs.",
            "Fall Sideways", "Step off the edge and fall sideways — out of scale entirely, into a pocket universe."],
        ] },
      { slug: "beyond-the-limit", title: "Beyond the Limit",
        summary: "Past the smallest scale, physics becomes abstract: dimensions fold, time braids, and places are equations. Sealed until the Galactic World's scale anchor gives it something huge to measure against.",
        sealed: { unlockFromPlace: "The Scale Anchor", unlockItemSlug: "galactic-anchor",
          unlockLabel: "Galactic scale anchor pins Beyond the Limit down — the path back opens",
          gate: "Inaccessible from the Edge of Small (unmeasurable). Requires the Galactic Anchor from the Galactic World; the path back opens once huge and tiny can be compared." },
        places: [
          ["Dimension Fold", "A place where extra dimensions are folded away like spare blankets, each fold a small warm room.",
            "Unfold a Room", "Drag a fold open; a pocket of extra space blooms, furnished with impossible angles.",
            "Fold It Away", "Tuck the room back in; it keeps her place like a bookmark between dimensions."],
          ["The Braided River of Time", "Time here flows in braids: three streams, three speeds, occasionally swapping.",
            "Choose a Stream", "Tap a stream to step in; slow, normal and fast time carry her at their own pace.",
            "Where Streams Swap", "At the braid's crossing, yesterday's leaf overtakes tomorrow's; ride the swap across."],
          ["Equation Gardens", "Gardens where equations grow as vines, their solutions blooming as flowers.",
            "Solve a Vine", "Tap terms to simplify a vine; each simplification blooms one flower.",
            "The Unsolved Rose", "One equation has no solution and blooms anyway — the garden's favourite."],
          ["The Probability Ocean", "An ocean of every outcome at once, waves labelled with percentages.",
            "Sail the Likely", "Steer toward the high-percentage waves; the ocean calms as outcomes narrow.",
            "The One Percent Wave", "A rare wave carries a tiny, wonderful outcome; riding it is optional and unforgettable."],
          ["The Limit Itself", "The abstract limit made visible: a horizon line where physics hands over to mathematics.",
            "Touch the Line", "Tap the horizon; it rings like a string and every equation in the garden harmonises.",
            "Back to Huge", "The scale anchor pulls her back up through the scales — toward galaxies."],
        ] },
    ],
  },
  {
    slug: "astral-plane-2", title: "Astral Plane 2: Electric Boogaloo",
    summary: "A pocket universe with its own astral plane — the sequel plane, smaller, stranger and more musical than the first. A wormhole links this pocket universe to the original universe; its deep Region stays sealed until the wormhole is stabilised from the Galactic Core.",
    stageId: "stage-12-astral-plane-2", stageTitle: "Stage 12 — Astral Plane 2: Electric Boogaloo, pocket universe (planned example world)",
    stageLabel: "Stage 12 · Astral Plane 2", gateLabel: "12", chain: "main",
    verb: "tap stars in rhythm / drag constellations",
    mechanic: { slug: "pocket-gravity-boogaloo", title: "Pocket gravity boogaloo — small universe, danceable physics",
      summary: "This pocket universe is small enough that gravity has a beat: stars bob, orbits swing, and tapping in rhythm steadies a path. The sequel plane runs on music where the first ran on drift.",
      variable: "Beat is forgiving (any tap near the pulse counts); off-beat taps just add swing." },
    item: { slug: "pocket-star", title: "Pocket Star",
      summary: "A star small enough to carry, warm as a pocketed hand-warmer; it hums the boogaloo beat wherever she goes." },
    plant: { slug: "astral-plane-2", plant: "Boogaloo orchid", look: "an orchid that sways in a slow 4/4, petals opening on the off-beat" },
    regions: [
      { slug: "pocket-shallows", title: "The Pocket Shallows",
        summary: "The near shore of the pocket universe: a small sky, close stars, and the wormhole mouth humming behind her.",
        places: [
          ["Wormhole Mouth", "The near end of the wormhole linking the two universes: a ring of bent starlight, humming a low note.",
            "Through the Ring", "Step through the wormhole; the original universe folds away like a closing book.",
            "The Other Sky", "A smaller sky opens: fewer stars, closer together, all of them bobbing gently."],
          ["The Small Constellations", "Constellations of three or four stars each, close enough to rearrange by hand.",
            "Rearrange a Constellation", "Drag stars into a new shape; the pocket sky accepts any shape with good humour.",
            "Name It After Her", "The rearranged constellation keeps her shape and twinkles it back at her."],
          ["Boogaloo Belt", "A belt of asteroids orbiting in rhythm, swinging like a mobile over a cot.",
            "Cross on the Beat", "Tap to hop between asteroids as they swing past; the beat tells her when.",
            "Asteroid Percussion", "Each landing thumps a drum note; crossing the belt plays a little solo."],
          ["The Pocket Moon", "A moon the size of a beach ball, orbiting at head height, with its own tiny tides.",
            "Catch the Moon", "Tap to catch the pocket moon as it swings by; it is warm and slightly fuzzy.",
            "Moon Tides", "Holding the moon pulls a tide of starlight across the shallows, revealing the deep gate."],
          ["The Deep Gate", "A gate of folded space at the pocket universe's centre, sealed and silent — for now.",
            "Knock on the Gate", "Tap the gate; it answers with a muffled beat from the other side, then stays shut.",
            "Leave It Sealed", "The gate needs the wormhole stabilised from the Galactic Core. The way onward is out, to huge scales."],
        ] },
      { slug: "boogaloo-deep", title: "The Boogaloo Deep",
        summary: "The pocket universe's deep interior, sealed behind the Deep Gate until the wormhole is stabilised from the Galactic Core in the original universe.",
        sealed: { unlockFromPlace: "The Galactic Core", unlockItemSlug: "galactic-anchor",
          unlockLabel: "Wormhole stabilised from the Galactic Core — the Deep Gate opens, path back into the pocket universe",
          gate: "Inaccessible from the Deep Gate (sealed). Requires the wormhole stabilised from the Galactic Core; the path back opens through the wormhole itself." },
        places: [
          ["The Second Sky", "Inside the pocket, a second sky nested within the first, its stars dancing in canon.",
            "Canon Stars", "Tap a star; its echo-stars answer in sequence across the second sky.",
            "Dance the Canon", "Follow the answering stars in rhythm to cross the second sky."],
          ["Electric Meadows", "Meadows of charged grass that crackles with harmless static and stands on end near her.",
            "Static Grass", "Drag a hand through the grass; it crackles blue and points toward the music.",
            "Hair-Raising Hill", "On the hill her hair stands up in a halo; the meadow applauds with tiny sparks."],
          ["The Boogaloo Ballroom", "A ballroom floor of polished starlight where constellations dance in pairs.",
            "Join the Dance", "Tap the beat to step onto the floor; the constellations make room for her.",
            "The Long Spin", "Hold through a spin; the whole ballroom turns around her like a music box."],
          ["Pocket Heart", "The pocket universe's heart: a small warm core that beats the boogaloo rhythm for everything here.",
            "Listen to the Pocket", "Hold to listen; the beat is the same rhythm as the Dark Room heart, transposed.",
            "Beat Together", "Tap along until her taps and the pocket heart are one rhythm; the deep opens."],
          ["The Far Wormhole", "The pocket universe's far shore, where the wormhole's other mouth waits, stabilised and singing.",
            "Stabilised Ring", "The wormhole ring now holds a steady chord; both universes are audible through it.",
            "Two Universes, One Song", "Step through humming; the original universe answers in harmony."],
        ] },
    ],
  },
  {
    slug: "galactic-world", title: "The Galactic World",
    summary: "The change from tiny: a galactic world of puzzles on huge scales — spiral arms as paths, star nurseries as gardens, and a core where the wormhole can be stabilised. Its scale anchor unlocks Beyond the Limit back in the Tiny Limit.",
    stageId: "stage-13-galactic-world", stageTitle: "Stage 13 — The Galactic World, huge-scale puzzles (planned example world)",
    stageLabel: "Stage 13 · Galactic World", gateLabel: "13", chain: "main",
    verb: "drag orbits / tap stars across light-years",
    mechanic: { slug: "huge-scale-orbits", title: "Huge-scale orbits — puzzles the size of spiral arms",
      summary: "Puzzles are played at galactic scale: dragging a star moves its whole arm, tapping sends a signal that takes visible time to cross. Slowness is the spectacle, never a wait — time visibly accelerates for her.",
      variable: "Signal travel is shown, then time-warped; no real waiting, ever." },
    item: { slug: "galactic-anchor", title: "Galactic Anchor",
      summary: "An anchor point fixed against the galactic core; comparing huge against tiny with it unlocks Beyond the Limit and stabilises the wormhole into the Boogaloo Deep." },
    plant: { slug: "galactic-world", plant: "Spiral-arm pine", look: "a pine whose branches spiral like a galaxy, tiny star-lights caught in its needles" },
    regions: [
      { slug: "spiral-arm", title: "The Spiral Arm",
        summary: "One arm of the galaxy as a walkable path: star nurseries, nebula gardens and signals crossing light-years.",
        places: [
          ["The Arm's End", "The tip of a spiral arm, where stars thin out and the intergalactic dark begins.",
            "First Huge Step", "Step onto the arm; each footstep is a thousand light-years and feels like a garden path.",
            "Signal Home", "Tap to send a signal back along the arm; watch it race away, time visibly warping."],
          ["Star Nursery", "A nebula where stars are born in clusters, each newborn star still wrapped in glowing gas.",
            "Wake a Star", "Tap a gas cocoon; a star ignites inside, politely, without blinding anyone.",
            "Nursery Rhyme", "Newborn stars chime in sequence; repeat their sequence to settle the nursery."],
          ["Nebula Gardens", "Coloured nebula clouds tended by gravity into slow, enormous flower shapes.",
            "Prune a Nebula", "Drag wisps of nebula into shape; the garden holds whatever shape she leaves.",
            "Pollen of Stars", "Shake a nebula flower; star-pollen drifts across the arm and seeds a new cluster."],
          ["The Dark Matter Shore", "An invisible shore of dark matter, known only by how it bends the starlight around it.",
            "See by Bending", "Drag starlight across the shore; its bending reveals the shore's hidden shape.",
            "Walk the Unseen", "Cross on the revealed shape; her footsteps print in bent light."],
          ["The Scale Anchor", "A fixed point against the galactic core where huge can be measured — and compared against tiny.",
            "Drop the Anchor", "Set the Galactic Anchor; the whole arm steadies around it like a held breath.",
            "Huge Against Tiny", "Compare the anchor's scale with the Planck Ruler: Beyond the Limit, back in the Tiny Limit, becomes measurable — the path back opens."],
        ] },
      { slug: "galactic-core", title: "The Galactic Core",
        summary: "The bright crowded centre: star clusters shoulder to shoulder, and the great black hole conducting it all.",
        places: [
          ["Cluster Crowds", "Thousands of stars packed close, jostling gently in their orbits like a festival crowd.",
            "Through the Crowd", "Weave between stars; each one nods as she passes, a thousand small greetings.",
            "Cluster Choir", "Hold to listen: the crowd hums one chord, every star a slightly different note."],
          ["The Accretion Garden", "A disc of glowing gas spiralling slowly inward, planted with light in concentric rings.",
            "Rings Brightening Outward", "Tap each ring to brighten it; the disc blooms outward from the centre.",
            "Ride the Spiral Inward", "Ride a gas stream inward, circling faster as the centre nears."],
          ["Event Horizon Shore", "The shore of the great black hole, where light itself walks in circles.",
            "Light in Circles", "Send a pulse of light around the horizon; it returns from behind her, waving.",
            "Time at the Shore", "Hold still: time pools here, and a minute of hers is an age for the stars behind."],
          ["The Conductor's Podium", "A still point above the core where every orbit can be seen — and gently conducted.",
            "Conduct the Orbits", "Drag in broad gestures; star clusters lean into the tempo she sets.",
            "The Grand Alignment", "Bring three clusters into line; their combined light points at the wormhole."],
          ["The Galactic Core", "The heart of the galaxy, bright and calm at the centre of everything huge.",
            "Stabilise the Wormhole", "From the core, anchor the wormhole's far end: the ring steadies, and the Deep Gate in Astral Plane 2 unlocks — the path back into the pocket universe opens.",
            "Huge and Tiny, Held", "Hold the Galactic Anchor and Planck Ruler together: the two scales balance, and both universes hum."],
        ] },
    ],
  },
);

WORLDS.push(
  {
    slug: "bleak-wasteland", title: "The Bleak Wasteland World",
    summary: "Stage 2B's bleak minimalistic wasteland expanded into a full World that goes to the Robot World: the Pale Flat she already crosses, and the Far Bleak beyond the broken causeway — sealed until the Robot World repairs the way back.",
    stageId: "stage-2b-wasteland", stageTitle: "Stage 2B — Bleak Minimalistic Wasteland",
    stageLabel: "Stage 2B", gateLabel: "2B", chain: "pearl",
    verb: "tap the emptiness / walk the pale ground",
    mechanic: { slug: "broken-causeway", title: "The broken causeway — a sealed Region needs a robot",
      summary: "The Far Bleak is visible across a broken causeway she cannot cross or repair herself. The Robot World's repair arm rebuilds it from the far side: some paths only open backwards, with help.",
      variable: "Causeway state persists once repaired; the Far Bleak stays open thereafter." },
    item: { slug: "one-tree-leaf", title: "One Tree Leaf",
      summary: "The heart-shaped leaf from the One Tree, carried across the wasteland as proof something grew here." },
    regions: [
      { slug: "pale-flat", title: "The Pale Flat",
        summary: "The austere white-grey flat of Stage 2B: horizon, dry well, one tree — now the first Region of a larger bleak World.",
        places: [
          ["The Bleak Wasteland", "Existing Stage 2B Place: First Footprints, the Dry Well and One Tree. Completing it still completes Cut Line B; the World continues beyond as post-cut example content.",
            "First Footprints", "Existing Step.", "The Dry Well", "Existing Step."],
          ["Salt Pan Mirror", "A salt pan so flat and white it mirrors the pale sky; she walks on her own reflection.",
            "Reflection Steps", "Each tap leaves a print in both the salt and its reflection; keep the two trails together.",
            "The Horizon Seam", "Where salt meets sky there is a seam; tap along it to stitch the horizon shut behind her."],
          ["The Broken Causeway", "A causeway of pale stone ending mid-air over a white drop; the Far Bleak is visible, unreachable, across it.",
            "Look Across", "Hold to look: tiny robot silhouettes move on the far side, too far to reach or call.",
            "Leave a Marker", "Plant the One Tree Leaf's shadow as a marker: this is where the path back will land."],
          ["Pale Observatory", "A bleached observatory dome with a telescope aimed at a sky with almost no stars.",
            "Almost No Stars", "Tap the telescope; it finds the few stars there are and names them kindly.",
            "The One Bright Star", "One star is brighter: it is the Robot World's beacon, and it blinks in a pattern."],
          ["Footprint Fields", "Fields where every footprint ever left here is preserved, a pale archive of crossings.",
            "Read the Prints", "Tap old prints; each shows a ghost of a crossing, all of them heading the same way.",
            "Add Her Prints", "Walk the field's length; her prints join the archive and point onward, to the robots."],
        ] },
      { slug: "far-bleak", title: "The Far Bleak",
        summary: "The wasteland beyond the broken causeway: even emptier, even paler, sealed until the Robot World repairs the causeway from its side.",
        sealed: { unlockFromPlace: "The Repair Yard", unlockItemSlug: "repair-arm",
          unlockLabel: "Robot repair arm rebuilds the broken causeway — the path back into the Far Bleak opens",
          gate: "Inaccessible from the Broken Causeway (the drop cannot be crossed). Requires the Repair Arm from the Robot World; the path back opens once the causeway is rebuilt." },
        places: [
          ["Causeway's End", "The far end of the repaired causeway, fresh robot rivets still warm in the pale stone.",
            "Warm Rivets", "Tap the new rivets; each rings a small grateful note back across the drop.",
            "First Far Step", "Step onto the Far Bleak; the emptiness here is a different, deeper white."],
          ["The White Desert", "A desert of white sand under a white sky, distinguished only by shadow.",
            "Shadow Navigation", "Her shadow is the only landmark; drag the pale sun to point it toward the next place.",
            "Sand That Remembers", "The sand holds each print perfectly, then slowly, kindly, lets it go."],
          ["Ruined Cupid Statue", "A toppled cupid statue half-buried in white sand, one wing still pointing at the Robot World.",
            "Dig the Wing", "Tap sand away from the wing; underneath, robot hands have left a thank-you note.",
            "Statue's Arrow", "The statue's arrow, dug free, points the way onward and hums near robots."],
          ["The Empty Town", "A town of white outlines: houses drawn in single lines, doors that open onto more white.",
            "Outline Houses", "Tap a house outline to fill it with one remembered colour from earlier Worlds.",
            "A Town, Remembered", "Fill every house; the town becomes a pale atlas of everywhere she has been."],
          ["The Last Horizon", "The final horizon of the bleak World, where white gives way to the Robot World's warm lights.",
            "Lights Ahead", "Tap the horizon lights; they answer in sequence, a robot welcome pattern.",
            "Out of the Bleak", "Walk toward the lights; the white thins, the ground firms, and metal sings underfoot."],
        ] },
    ],
  },
  {
    slug: "robot-world", title: "The Robot World",
    summary: "The Robot Platformer expanded into a full World beyond the Bleak Wasteland: the Cupid Works and assembly yards, then the maintenance cathedral and the Robot Heart. Its repair arm unlocks the Far Bleak back in the wasteland.",
    stageId: "stage-robot-platformer", stageTitle: "Robot Platformer (vs. Cupids & Hearts)",
    stageLabel: "Optional · Robot World", gateLabel: "RW", chain: "pearl",
    verb: "tap/hold to jump / tap to repair",
    mechanic: { slug: "repair-arm", title: "Repair arm — robots fix paths backwards",
      summary: "The little robot's repair arm rebuilds broken paths from the far side, including the wasteland causeway into the sealed Far Bleak. Repair is a tap verb: tap a broken thing, watch it mend, no parts needed.",
      variable: "Repairs are permanent and free; broken things stay mended on revisits." },
    item: { slug: "repair-arm", title: "Repair Arm",
      summary: "A small robot arm that mends broken paths; earned in the Repair Yard, it rebuilds the broken causeway into the Far Bleak." },
    regions: [
      { slug: "assembly-yards", title: "The Assembly Yards",
        summary: "Conveyor belts, cupid gantries and half-built hearts: the factory floor where ILY's hearts are assembled.",
        places: [
          ["The Cupid Works", "Existing Robot Place: First Jump, Cupid Arrows and The Bug. The World continues beyond the exit lift as example content.",
            "First Jump", "Existing Step.", "Cupid Arrows", "Existing Step."],
          ["Conveyor Gardens", "Conveyor belts planted with mechanical flowers that open as they pass the watering gantries.",
            "Belt Flowers", "Tap flowers as they pass to open them; the belt carries a blooming parade.",
            "Watering Gantry", "Hold the gantry lever to rain warm oil-light on the whole belt at once."],
          ["The Arrow Quiver", "Where cupids store their arrows: racks of heart-tipped shafts, each labelled with a name.",
            "Labelled Arrows", "Tap arrows to read their labels; one is labelled with her name and today's date.",
            "Her Arrow", "Take her arrow down; it is lighter than expected and points, gently, onward."],
          ["Robot Nursery", "Small robots in charging cradles, dreaming in blinking lights, supervised by a grandmother robot.",
            "Dream Lights", "Tap a cradle; the baby robot's dream plays as a tiny light show above it.",
            "Grandmother's Story", "Hold to listen: the grandmother robot tells how the first heart was assembled."],
          ["The Repair Yard", "A yard of broken things awaiting mending, and one spare repair arm looking for an owner.",
            "Mend a Broken Heart", "Tap a cracked mechanical heart; the repair arm mends it and it starts beating.",
            "Take the Repair Arm", "The arm chooses her: with it, the broken causeway back in the Bleak Wasteland can be rebuilt — the Far Bleak unlocks."],
        ] },
      { slug: "robot-heart", title: "The Robot Heart",
        summary: "The deep interior of the Robot World: maintenance cathedral, memory vaults, and the great heart that powers every robot here.",
        places: [
          ["Maintenance Cathedral", "A cathedral of scaffolds and stained-glass circuit boards, where robots come to be mended.",
            "Circuit Windows", "Tap the windows; light through circuit traces paints the floor in gold pathways.",
            "The Mending Choir", "Robots hum while they work; tap in rhythm to join the choir and speed the mending."],
          ["Memory Vaults", "Vaults of robot memories on spools of light-thread, each labelled with a small drawing.",
            "Unspool a Memory", "Drag a thread out; a robot's happiest day plays in miniature above the spool.",
            "Thread Her Own", "Wind one of her own memories onto a fresh spool and shelve it with the robots'."],
          ["The Gear Gardens", "Gardens where gears grow on stems and turn slowly in a mechanical breeze.",
            "Turn the Gears", "Tap a gear to spin it; meshed neighbours turn in answer, a slow green-gold wave.",
            "Gear Pollen", "Spinning gears shed light-pollen that drifts toward the Robot Heart."],
          ["Cupid Union Hall", "The cupids' union hall: banners, a noticeboard, and the famous cheeky coupon, framed.",
            "Noticeboard", "Tap notices: shift rotas, arrow safety, and a thank-you note addressed to her.",
            "Union Coupon", "The cupids present their coupon in person this time, with a small ceremony."],
          ["The Great Robot Heart", "The heart that powers the Robot World: enormous, warm, and beating in the Dark Room rhythm.",
            "Heartbeat of Metal", "Hold against the heart's casing; its beat and the first heartbeat she ever heard are the same.",
            "Power Shared", "Tap to share the heart's power outward: every robot light in the World brightens, and the way home glows."],
        ] },
    ],
  },
);

/* Visit order interleaves sealed Regions: she leaves a World with
 * its second Region sealed, unlocks it from a different World, and
 * returns. Keys are `${worldSlug}/${regionSlug}`. */
const VISIT_ORDER: Record<"main" | "pearl", string[]> = {
  main: [
    "moon-pool-caves/moon-pool", "nano-volcano/warm-vents",
    "moon-pool-caves/deep-cave", "nano-volcano/volcano-core",
    "tiny-limit/planck-shore", "astral-plane-2/pocket-shallows",
    "galactic-world/spiral-arm", "tiny-limit/beyond-the-limit",
    "galactic-world/galactic-core", "astral-plane-2/boogaloo-deep",
  ],
  pearl: [
    "bleak-wasteland/pale-flat", "robot-world/assembly-yards",
    "bleak-wasteland/far-bleak", "robot-world/robot-heart",
  ],
};
const EXISTING_PLACE: Record<string, string> = {
  "bleak-wasteland/pale-flat/0": "dest-2b-wasteland",
  "robot-world/assembly-yards/0": "dest-robot-cupid-works",
};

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
    rewards: "", dependencies: "", source: SOURCE, verification: VERIFICATION,
    notes: `${PLANNED_WORLDS_MARKER}: example content only — not in ILY. ` +
      "Status stays planned-proposed until built in ILY and verified on device.",
    tags: ["planned-worlds", "example-content"], x: 100, y: 3200, extra: {},
    createdAt: "", updatedAt: "", ...partial,
  };
}

export interface PlannedWorldsResult {
  records: SpecRec[]; edges: SpecEdge[]; added: number; updated: number;
  edgesAdded: number; summary: string;
}

export function applyPlannedWorldsToData(
  inputRecords: SpecRec[], inputEdges: SpecEdge[],
): PlannedWorldsResult {
  const records = inputRecords.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const edges = inputEdges.map((e) => ({ ...e }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, edgesAdded = 0;
  const updatedIds = new Set<string>();
  const insert = (rec: SpecRec) => {
    if (byId.has(rec.id)) return;
    rec.x = 100 + (rec.order % 16) * 100;
    rec.y = 3200 + Math.floor((rec.order % 1600) / 16) * 40;
    records.push(rec); byId.set(rec.id, rec); added++;
  };
  const pendingEdges: SpecEdge[] = [];
  const insertEdge = (e: SpecEdge) => {
    if (edges.some((x) => x.id === e.id) || pendingEdges.some((x) => x.id === e.id)) return;
    // Route edges name the next Place before it is inserted; defer
    // those and flush once every record exists.
    if (!byId.has(e.fromId) || !byId.has(e.toId)) { pendingEdges.push(e); return; }
    edges.push(e); edgesAdded++;
  };
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };
  const appendMarked = (r: SpecRec, text: string) => {
    if (r.notes.includes(PLANNED_WORLDS_MARKER)) return;
    const next = r.notes ? `${r.notes}\n${text}` : text;
    if (next.length <= 6000) r.notes = next;
  };
  const addTags = (r: SpecRec, ...tags: string[]) => {
    for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
  };

  /* Resolve every Place id + visit position first, so gates and
   * edges can name the previous/next Place in visit order. */
  interface PlaceMeta { id: string; title: string; world: WorldSpec;
    region: RegionSpec; regionKey: string; indexInRegion: number;
    chain: "main" | "pearl"; visitIndex: number; order: number;
    existing: boolean; stepTitles: string[] }
  const placeByTitle = new Map<string, PlaceMeta>();
  const placesInVisitOrder: PlaceMeta[] = [];
  for (const chain of ["main", "pearl"] as const) {
    let visitIndex = 0;
    for (const regionKey of VISIT_ORDER[chain]) {
      const [worldSlug, regionSlug] = regionKey.split("/") as [string, string];
      const world = WORLDS.find((w) => w.slug === worldSlug)!;
      const region = world.regions.find((r) => r.slug === regionSlug)!;
      region.places.forEach((spec, i) => {
        const existingId = EXISTING_PLACE[`${regionKey}/${i}`];
        const meta: PlaceMeta = {
          id: existingId ?? `dest-pw-${worldSlug}-${slugify(spec[0])}`,
          title: spec[0], world, region, regionKey, indexInRegion: i,
          chain, visitIndex,
          order: (chain === "main" ? 4100 : 4700) + visitIndex * 10,
          existing: !!existingId,
          stepTitles: existingId
            ? records.filter((r) => r.parentId === existingId && r.type === "Scene")
                .sort((a, b) => a.order - b.order).map((r) => r.title)
            : [spec[2], spec[4]],
        };
        placeByTitle.set(spec[0], meta);
        placesInVisitOrder.push(meta);
        visitIndex++;
      });
    }
  }
  const itemIdBySlug = new Map<string, string>();
  for (const w of WORLDS) itemIdBySlug.set(w.item.slug, `item-pw-${w.slug}-${w.item.slug}`);
  const regionId = (w: WorldSpec, r: RegionSpec) => `zone-pw-${w.slug}-${r.slug}`;
  const worldId = (w: WorldSpec) => `area-pw-${w.slug}`;

  WORLDS.forEach((world, wi) => {
    const wOrder = 4000 + wi * 10;
    const baseExtra = { plannedWorld: true, worldSlug: world.slug,
      chain: world.chain, exampleContent: true, chapterId: world.stageId,
      cutLine: "post" };
    insert(blank({
      id: worldId(world), type: "Area", title: world.title,
      area: world.title, stage: world.stageLabel, order: wOrder,
      summary: world.summary,
      entryGate: world.chain === "main"
        ? "Planned example extension beyond the Endless Garden (post-cut; never a Cut Line A/B gate)."
        : "Pearl branch example expansion (post-cut beyond Stage 2B completion; never a Cut Line A gate).",
      completionGate: "Visit both Regions (5 Places each, at least 2 Steps between Places); sealed Regions complete on the return visit.",
      variable: "10 Places, 20+ Steps across 2 Regions (example contents).",
      duration: "≈20–30 min example content", rewards: world.item.title,
      dependencies: "Example design only; placement after Cut Lines A/B unless Dayne pulls it forward.",
      tags: ["planned-worlds", "example-content", world.slug],
      extra: { ...baseExtra },
    }));
    /* Stage: created for the five new Worlds; the Wasteland/Robot
     * Stage records already exist and are rehomed once. */
    if (!byId.has(world.stageId)) {
      insert(blank({
        id: world.stageId, type: "Stage", title: world.stageTitle,
        parentId: regionId(world, world.regions[0]), area: world.title,
        zone: world.regions[0].title, stage: world.stageLabel,
        order: wOrder + 1,
        summary: `Example Stage for the planned World “${world.title}”: ${world.summary}`,
        entryGate: "Previous planned World in visit order (sealed Regions interleave — see route/unlock edges).",
        completionGate: "Both Regions visited; sealed Region completed on return where applicable.",
        variable: "Design target ≈200 taps/actions across 10 Places (proposed, not audited).",
        duration: "≈20–30 min", rewards: `${world.item.title}; Terrarium Garden plant.`,
        dependencies: "Post-cut example content; never blocks Cut Line A/B.",
        tags: ["planned-worlds", "example-content", world.slug],
        extra: { ...baseExtra, gateLabel: world.gateLabel },
      }));
    } else {
      touch(world.stageId, (r) => {
        if (r.extra.plannedWorld !== true) {
          r.parentId = regionId(world, world.regions[0]);
          r.area = world.title; r.zone = world.regions[0].title;
          r.stage = world.stageLabel; r.order = wOrder + 1;
          r.extra = { ...r.extra, ...baseExtra, gateLabel: world.gateLabel,
            cutLine: r.extra.cutLine ?? "post" };
        }
        appendMarked(r, `${PLANNED_WORLDS_MARKER}: expanded into the World ` +
          `“${world.title}” (2 Regions × 5 Places, at least 2 Steps between ` +
          "Places, example contents). Existing contents preserved; expansion " +
          "beyond the original completion is post-cut example content and " +
          "never moves Cut Line A/B.");
        addTags(r, "planned-worlds", "example-content");
      });
    }
    world.regions.forEach((region, ri) => {
      const sealed = region.sealed;
      const unlockPlace = sealed ? placeByTitle.get(sealed.unlockFromPlace) : undefined;
      insert(blank({
        id: regionId(world, region), type: "Zone", title: region.title,
        parentId: worldId(world), area: world.title, zone: region.title,
        stage: world.stageLabel, order: wOrder + 2 + ri,
        summary: region.summary,
        entryGate: sealed ? sealed.gate
          : `Enter from the previous Place in visit order (2 Steps between Places).`,
        completionGate: "Visit all 5 Places and their outgoing Steps.",
        variable: "5 Places, at least 2 Steps between consecutive Places.",
        duration: "≈10–15 min example content",
        dependencies: sealed
          ? `Sealed return-Region: unlocks from “${sealed.unlockFromPlace}” in a different World (${unlockPlace?.world.title ?? "another World"}).`
          : "None beyond visit order.",
        tags: ["planned-worlds", "example-content", world.slug,
          ...(sealed ? ["sealed-return-region"] : [])],
        extra: { ...baseExtra, regionSlug: region.slug,
          ...(sealed ? { sealed: true, inaccessibleUntil: sealed.unlockLabel,
            unlockFromPlaceId: unlockPlace?.id ?? "",
            unlockFromWorld: unlockPlace?.world.title ?? "" } : {}) },
      }));
    });
    insert(blank({
      id: `mech-pw-${world.slug}-${world.mechanic.slug}`, type: "Mechanic",
      title: world.mechanic.title, parentId: world.stageId,
      area: world.title, stage: world.stageLabel, order: wOrder + 4,
      role: "system", summary: world.mechanic.summary,
      variable: world.mechanic.variable,
      dependencies: "Example mechanic for this planned World; no-fail throughout.",
      tags: ["planned-worlds", "example-content", "mechanic", world.slug],
      extra: { ...baseExtra },
    }));
    insert(blank({
      id: itemIdBySlug.get(world.item.slug)!, type: "Item",
      title: world.item.title, parentId: world.stageId,
      area: world.title, stage: world.stageLabel, order: wOrder + 5,
      role: "unlock", summary: world.item.summary,
      entryGate: "Earned inside this World (see the Place that awards it).",
      completionGate: "Held permanently; used where its unlock/requires edges point.",
      persistence: "Held items persist permanently across Worlds and revisits.",
      tags: ["planned-worlds", "example-content", "item", world.slug],
      extra: { ...baseExtra },
    }));
    if (world.plant) {
      insert(blank({
        id: `reward-garden-plant-${world.plant.slug}`, type: "Reward",
        title: `Garden plant — ${world.plant.plant} (${world.gateLabel})`,
        parentId: "item-terrarium-garden", stage: world.stageLabel,
        order: 4950 + wi, role: "retention-loop",
        summary: `Terrarium Garden plant for ${world.stageLabel}: ${world.plant.look}. ` +
          "Grows retroactively when the Stage is completed; never wilts, never a gate.",
        entryGate: `Complete ${world.stageLabel} (planned example Stage).`,
        completionGate: "Plant grown in the revisitable Terrarium Garden.",
        persistence: "Garden plants persist permanently.",
        dependencies: "Terrarium Garden unlock (item-terrarium-garden).",
        tags: ["planned-worlds", "terrarium-garden", "plant"],
        extra: { plannedWorld: true, worldSlug: world.slug,
          plantForStage: world.stageId, plantCode: world.gateLabel },
      }));
      insertEdge({ id: `e-awards-garden-plant-${world.plant.slug}`,
        fromId: world.stageId, toId: `reward-garden-plant-${world.plant.slug}`,
        kind: "awards",
        label: `Completing ${world.stageLabel} grows the ${world.plant.plant} in the Terrarium Garden (planned)`,
        status: "planned-proposed" });
    }
  });

  /* The wormhole linking the two universes. */
  insert(blank({
    id: "mech-wormhole-link", type: "Mechanic",
    title: "Wormhole — links the original universe and the pocket universe",
    parentId: "stage-12-astral-plane-2", area: "Astral Plane 2: Electric Boogaloo",
    zone: "The Pocket Shallows", stage: "Stage 12 · Astral Plane 2",
    order: 4036, role: "system",
    summary: "A wormhole links the two universes: the original universe (Dark World → Tiny Planet → Galactic World) and the pocket universe of Astral Plane 2: Electric Boogaloo. It is entered from the Astral Plane side, exited at the Wormhole Mouth, and stabilised from the Galactic Core to unlock the sealed Boogaloo Deep.",
    entryGate: "Reach the Edge of Small (Tiny Limit) or the Astral Plane; the Deep Gate needs the wormhole stabilised from the Galactic Core.",
    completionGate: "Both mouths held open; travel between universes is free thereafter.",
    variable: "Two mouths, one ring each; stabilisation is a one-time Galactic Core action.",
    dependencies: "Galactic Anchor (Galactic World) for stabilisation; Deep Gate sealed until then.",
    tags: ["planned-worlds", "example-content", "mechanic", "wormhole"],
    extra: { plannedWorld: true, worldSlug: "astral-plane-2", chain: "main",
      exampleContent: true, chapterId: "stage-12-astral-plane-2",
      linksUniverses: ["original universe", "pocket universe (Astral Plane 2)"] },
  }));

  /* Places, Steps, tap detail, torn fragments — in visit order. */
  const chainPlaces = (chain: "main" | "pearl") =>
    placesInVisitOrder.filter((p) => p.chain === chain)
      .sort((a, b) => a.visitIndex - b.visitIndex);
  for (const chain of ["main", "pearl"] as const) {
    const seq = chainPlaces(chain);
    seq.forEach((meta, vi) => {
      const { world, region } = meta;
      const spec = region.places[meta.indexInRegion]!;
      const prev = seq[vi - 1], next = seq[vi + 1];
      const sealedRegion = !!region.sealed;
      const extra = { plannedWorld: true, worldSlug: world.slug,
        regionSlug: region.slug, chain, visitIndex: meta.visitIndex,
        exampleContent: true, chapterId: world.stageId, cutLine: "post",
        ...(sealedRegion ? { sealedRegion: true } : {}) };
      const entryGate = meta.indexInRegion === 0 && sealedRegion
        ? region.sealed!.gate
        : prev ? `Arrive from “${prev.title}” (${prev.world.title}) via its ${prev.stepTitles.length} outgoing Steps.`
        : chain === "main"
          ? "Planned example extension beyond the Endless Garden (post-cut)."
          : "Transit 1B pearl arrival resolve (Stage 2B entry).";
      const completionGate = next
        ? `Complete this Place's outgoing Steps (${meta.stepTitles.join(" → ")}) and travel on to “${next.title}” (${next.world.title}).`
        : `Complete this Place's outgoing Steps (${meta.stepTitles.join(" → ")}); end of the ${chain} example chain.`;
      if (meta.existing) {
        touch(meta.id, (r) => {
          if (r.extra.plannedWorld !== true) {
            r.parentId = regionId(world, region);
            r.area = world.title; r.zone = region.title;
            r.stage = world.stageLabel; r.destination = r.title;
            r.order = meta.order;
            const { optional: _o, offTrail: _t, ...rest } = r.extra;
            r.extra = { ...rest, ...extra };
          }
          appendMarked(r, `${PLANNED_WORLDS_MARKER}: this Place is now the first ` +
            `Place of the Region “${region.title}” in the World “${world.title}” ` +
            "(2 Regions × 5 Places, at least 2 Steps between Places). Its " +
            "existing Steps are the outgoing Steps to the next Place; original " +
            "completion/Cut Line meaning is unchanged, the rest is post-cut " +
            "example content.");
          addTags(r, "planned-worlds", "example-content");
        });
        /* Rehome its existing Steps / tap detail / fragments once. */
        const steps = records.filter((r) => r.parentId === meta.id && r.type === "Scene")
          .sort((a, b) => a.order - b.order);
        steps.forEach((step, si) => {
          touch(step.id, (r) => {
            if (r.extra.plannedWorld !== true) {
              r.area = world.title; r.zone = region.title;
              r.stage = world.stageLabel; r.destination = meta.title;
              r.scene = r.title; r.order = meta.order + 1 + si;
              const { optional: _o, offTrail: _t, ...rest } = r.extra;
              r.extra = { ...rest, ...extra, stepIndex: si };
            }
            appendMarked(r, `${PLANNED_WORLDS_MARKER}: outgoing Step ${si + 1} of ` +
              `${steps.length} between “${meta.title}” and the next Place in visit order.`);
            addTags(r, "planned-worlds", "example-content");
          });
          for (const child of records.filter((r) => r.parentId === step.id)) {
            touch(child.id, (r) => {
              if (r.extra.plannedWorld !== true) {
                r.area = world.title; r.zone = region.title;
                r.stage = world.stageLabel; r.destination = meta.title;
                r.scene = step.title;
                r.order = r.type === "Photo/Fragment"
                  ? 8000 + meta.order + si : meta.order + 1 + si;
                const { optional: _o, offTrail: _t, ...rest } = r.extra;
                r.extra = { ...rest, ...extra };
              }
              addTags(r, "planned-worlds");
            });
          }
        });
      } else {
        insert(blank({
          id: meta.id, type: "Destination", title: meta.title,
          parentId: regionId(world, region), area: world.title,
          zone: region.title, stage: world.stageLabel,
          destination: meta.title, order: meta.order,
          summary: spec[1], entryGate, completionGate,
          variable: `Design target ≈${18 + (vi % 5) * 4} taps/actions across its 2 outgoing Steps (proposed, not audited).`,
          duration: "≈2–3 min example content",
          rewards: "Torn picture fragment in each outgoing Step (Photo Album).",
          dependencies: sealedRegion && meta.indexInRegion === 0
            ? region.sealed!.gate : "Visit order; no-fail, Star Map exit always available.",
          tags: ["planned-worlds", "example-content", world.slug,
            ...(sealedRegion ? ["sealed-return-region"] : [])],
          extra: { ...extra },
        }));
        const stepSpecs: [string, string][] = [[spec[2], spec[3]], [spec[4], spec[5]]];
        stepSpecs.forEach(([stepTitle, stepSummary], si) => {
          const stepId = `scene-pw-${world.slug}-${slugify(meta.title)}-${si + 1}`;
          insert(blank({
            id: stepId, type: "Scene", title: stepTitle,
            parentId: meta.id, area: world.title, zone: region.title,
            stage: world.stageLabel, destination: meta.title,
            scene: stepTitle, order: meta.order + 1 + si,
            summary: stepSummary,
            entryGate: si === 0 ? `Enter “${meta.title}” (${region.title}, ${world.title}).`
              : `Complete “${stepSpecs[0]![0]}” in “${meta.title}”.`,
            completionGate: si === 0
              ? `Finish “${stepTitle}”; continue to “${stepSpecs[1]![0]}” — Step 2 of 2 between “${meta.title}” and ${next ? `“${next.title}”` : "the chain's end"}.`
              : next ? `Finish “${stepTitle}”; travel on to “${next.title}” (${next.world.title}).`
                : `Finish “${stepTitle}”; end of the ${chain} example chain.`,
            variable: `Design target ≈${8 + ((vi + si) % 4) * 3} taps/actions (proposed, not audited).`,
            duration: "≈1 min example content",
            rewards: "One torn picture fragment hidden in this Step (Photo Album).",
            dependencies: sealedRegion
              ? `Sealed return-Region “${region.title}” — entry only via its unlock path.`
              : "Visit order; no-fail.",
            tags: ["planned-worlds", "example-content", world.slug,
              ...(sealedRegion ? ["sealed-return-region"] : [])],
            extra: { ...extra, stepIndex: si },
          }));
          insert(blank({
            id: `beat-pw-${world.slug}-${slugify(meta.title)}-${si + 1}`,
            type: "Beat", title: `Tap detail — ${stepTitle}`,
            parentId: stepId, area: world.title, zone: region.title,
            stage: world.stageLabel, destination: meta.title,
            scene: stepTitle, order: meta.order + 1 + si,
            summary: `Example tap detail for “${stepTitle}” in “${meta.title}”: ${world.verb}; ` +
              "progress is visible immediately, misses cost nothing, and the torn " +
              "fragment is found by exploring rather than by precision.",
            variable: "Design target taps are in the Step's variable field (proposed, not audited).",
            persistence: "Tap-detail progress persists with its Step.",
            tags: ["planned-worlds", "example-content"],
            extra: { ...extra, stepIndex: si },
          }));
          insert(blank({
            id: `torn-fragment-${stepId}`, type: "Photo/Fragment",
            title: `Torn fragment — ${stepTitle}`,
            parentId: stepId, area: world.title, zone: region.title,
            stage: world.stageLabel, destination: meta.title,
            scene: stepTitle, order: 8000 + meta.order + si,
            role: "retention-loop",
            summary: `A torn piece of a random photo, hidden in the Step “${stepTitle}” ` +
              `(${meta.title}, ${world.title}). Found by exploring the Step; kept for ` +
              "the Photo Album object she gets eventually. Atlas keeps metadata only — no image, no caption.",
            entryGate: `Explore the Step “${stepTitle}”; revisits can still yield the piece.`,
            completionGate: "Fragment found and held; pasted into the Photo Album once unlocked.",
            variable: "1 torn fragment in this Step; piece of a random photo (pieces-per-photo proposed 4).",
            persistence: "Held fragments persist permanently; award is idempotent per Step.",
            rewards: "One torn picture piece toward a Photo Album page; torn-paper plant leaf in the Terrarium Garden.",
            dependencies: "Photo Album object (item-photo-album); torn-fragment drop mechanic.",
            tags: ["planned-worlds", "torn-fragment", "photo-album"],
            extra: { ...extra, tornFragment: true, stepId,
              photoSource: "random photo (piece)", albumObject: "item-photo-album" },
          }));
        });
        insertEdge({ id: `e-pw-steps-${world.slug}-${slugify(meta.title)}`,
          fromId: `scene-pw-${world.slug}-${slugify(meta.title)}-1`,
          toId: `scene-pw-${world.slug}-${slugify(meta.title)}-2`,
          kind: "precedes",
          label: `${spec[2]} → ${spec[4]} (2 Steps between Places, planned)`,
          status: "planned-proposed" });
      }
      if (next) {
        insertEdge({ id: `e-pw-route-${chain}-${vi}`, fromId: meta.id,
          toId: next.id, kind: "route-to",
          label: `${meta.title} → ${next.title} via ${meta.stepTitles.length} Steps ` +
            `(${meta.stepTitles.join(" → ")}) (planned example)`,
          status: "planned-proposed" });
      }
    });
  }

  /* Chain entries + sealed unlocks + wormhole links. */
  const mainSeq = chainPlaces("main"), pearlSeq = chainPlaces("pearl");
  insertEdge({ id: "e-pw-entry-moon-pool", fromId: "dest-endless-garden",
    toId: mainSeq[0]!.id, kind: "route-to",
    label: "Post-Finale example extension: Endless Garden → Moon Pool Caves (planned, post-cut)",
    status: "planned-proposed" });
  insertEdge({ id: "e-pw-entry-wasteland-world", fromId: "scene-pearl-arrival-resolve",
    toId: pearlSeq[0]!.id, kind: "route-to",
    label: "Transit 1B → Bleak Wasteland World, expanded toward the Robot World (planned example)",
    status: "planned-proposed" });
  for (const world of WORLDS) {
    for (const region of world.regions) {
      if (!region.sealed) continue;
      const unlockPlace = placeByTitle.get(region.sealed.unlockFromPlace)!;
      insertEdge({ id: `e-pw-unlock-${region.slug}`, fromId: unlockPlace.id,
        toId: regionId(world, region), kind: "unlocks",
        label: region.sealed.unlockLabel, status: "planned-proposed" });
      insertEdge({ id: `e-pw-requires-${region.slug}`,
        fromId: regionId(world, region),
        toId: itemIdBySlug.get(region.sealed.unlockItemSlug)!,
        kind: "requires",
        label: `Sealed Region “${region.title}” requires the unlock earned in ${unlockPlace.world.title}`,
        status: "planned-proposed" });
    }
  }
  const pocketFirst = placeByTitle.get("Wormhole Mouth")!;
  insertEdge({ id: "e-pw-wormhole-in", fromId: "dest-astral-plane",
    toId: pocketFirst.id, kind: "route-to",
    label: "Wormhole links the original universe → pocket universe (Astral Plane 2: Electric Boogaloo) (planned)",
    status: "planned-proposed" });
  insertEdge({ id: "e-pw-wormhole-back", fromId: pocketFirst.id,
    toId: "dest-astral-plane", kind: "shortcut-to",
    label: "Wormhole back: pocket universe → original universe (Astral Plane) (planned)",
    status: "planned-proposed" });

  for (const e of pendingEdges) {
    if (byId.has(e.fromId) && byId.has(e.toId)) { edges.push(e); edgesAdded++; }
  }
  records.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  edges.sort((a, b) => a.id.localeCompare(b.id));
  const updated = updatedIds.size;
  const summary = added || updated || edgesAdded
    ? `${PLANNED_WORLDS_MARKER} applied: +${added} records, +${edgesAdded} edges, ` +
      `${updated} records updated — 7 planned Worlds (Moon Pool Caves → Nano ` +
      "Volcano → Tiny Limit → Astral Plane 2: Electric Boogaloo pocket " +
      "universe, wormhole-linked to the original universe → Galactic World; " +
      "Bleak Wasteland World → Robot World), each with 2 Regions × 5 Places " +
      "and at least 2 Steps between every pair of consecutive Places, example " +
      "contents throughout (Steps, tap detail, mechanics, items, torn " +
      "fragments, garden plants). Sealed return-Regions: Deep Cave, Beyond " +
      "the Limit, Boogaloo Deep and Far Bleak stay inaccessible until a " +
      "different World unlocks the path back. All planned-proposed example " +
      "design on the Concept map; Cut Lines A/B unmoved; Atlas only."
    : `${PLANNED_WORLDS_MARKER} already in the data (7 planned Worlds, ` +
      "2 Regions × 5 Places each, at least 2 Steps between Places, sealed " +
      "return-Regions, wormhole linking the two universes); Atlas only.";
  return { records, edges, added, updated, edgesAdded, summary };
}
