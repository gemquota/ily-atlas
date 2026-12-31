import type { ApiResponse } from "./api";
import type { api } from "./api";

export type AtlasData = ApiResponse<typeof api, "getAll">;
export type Rec = AtlasData["records"][number];
export type Edge = AtlasData["edges"][number];

export const TYPES = ["Area","Zone","Stage","Destination","Scene","Beat","Narration","Connector Scene","Crossroad","State","Item","Checkpoint","Puzzle","Message","Question","Coupon","Photo/Fragment","Reward","Hint","Mechanic","Note/Instruction","System"] as const;
/** Role (change spec 2026-12-29) is decoupled from world (spatial
 * containment, the area field) and order (progression sequence):
 * transit = calm A-side, stage = active B-side, retention-loop =
 * quiz/coupon/log, unlock, system, placeholder. */
export const ROLES = ["transit","stage","retention-loop","unlock","system","placeholder"] as const;
export const STATUSES = ["implemented-live","implemented-unverified","in-progress/building","planned-approved","planned-proposed","requested","draft","ready","blocked","deferred","retired/superseded","unknown/needs-audit"] as const;
/** Display names (semantic rework 2026-12-29). Two axes, never mixed:
 * WHERE she is — Dimension > World > Region > Place; IN WHAT ORDER —
 * one Journey running through Places and Steps, in Stages
 * (T0, 1, T1, 2A, 3A, 6, 7, 8). A Place is a super-Step:
 * a big step she arrives at; a Step is one playable screen between
 * Places. Stored type strings/ids/parents are unchanged (Area/Zone/
 * Stage/Destination/Scene/Beat), so records, saved views and imports
 * keep working; only what the user reads changed. "Chapter", "Moment",
 * "Interaction" and "Route" are retired: a Chapter was just a stretch
 * of the Journey, a Route record duplicated the Journey itself (deduped to
 * zero records — its layer toggle changed nothing), and Interactions
 * (Beats) are tap-level detail under a Step, not a map layer (they
 * were zoom-gated invisible at fit, so that toggle changed nothing
 * either). Tap detail lives in the inspector and Journey audit.
 * 2026-12-29 follow-up: the overlay is the Journey (checkbox in the
 * same line as the Stage selection); its sections are Stages, shown
 * by number/letter code only. The Gameplay map nests: each World
 * drawn once as an outline around its contents, each Region once
 * as a dashed outline inside it, the Journey one logical line
 * turning inside each Region (not band rows repeated above a
 * timeline, not one endless straight row, not the old windy trail);
 * no release/star map in the Atlas — that presentation was deferred
 * to a drawer over the ILY app itself. */
export const TYPE_LABELS: Record<string,string> = {
  "Area":"World","Zone":"Region","Stage":"Stage","Destination":"Place",
  "Scene":"Step","Connector Scene":"Connector Step","Beat":"Tap detail",
};
export const displayType=(t:string)=>TYPE_LABELS[t]??t;
/** Where-axis, then order-axis. Place appears in both: it is where a
 * super-Step happens. The Journey is in neither axis: it is not a
 * tier, just an overlay behind its checkbox beside the Stage codes. */
export const WHERE_AXIS = ["Dimension","World","Region","Place"] as const;
export const ORDER_AXIS = ["Place","Step"] as const;
export const HIERARCHY = ["Dimension","World","Region","Place","Step"] as const;
/** Accept new display names (and retired ones) when importing Markdown. */
const LEGACY_LABELS: Record<string,string> = {
  "Chapter":"Stage","Path":"Stage","Moment":"Scene",
  "Connector Moment":"Connector Scene","Interaction":"Beat",
};
/** A Stage's number/letter code — the only label the Stage selection
 * and map gates show. World balance (2026-12-30) subdivided every
 * Stage, so codes carry a decimal: T0.1/T0.2, 1.1/1.2, T1.1–T1.6,
 * 2A.1–2A.3, 3A.1, 6.1/6.2, 7.1/7.2, 8.1/8.2, then the planned
 * Worlds' 9.1–9.11, 10.1–10.9, 11.1–11.13, 12.1–12.8, 13.1–13.12,
 * 2B.1–2B.10, RW.1–RW.9. Full names stay in titles, tooltips and
 * the inspector. S1 normalises to 1. */
export function stageCode(r:Rec):string{
  const gate=String(r.extra?.gateLabel??"");
  if(gate) return gate==="S1"?"1":gate;
  return stageCodeOfName(r.stage);
}
export function stageCodeOfName(stage:string):string{
  const transit=/^Transit\s+(\d+(?:\.\d+)?)/.exec(stage); if(transit) return `T${transit[1]}`;
  const numbered=/^Stage\s+((?:\d+[A-Z]?|RW)(?:\.\d+)?)/.exec(stage); if(numbered) return numbered[1]!;
  if(/^Placeholder/.test(stage)){
    if(/Terrarium|Organ Zones/.test(stage)) return "6";
    if(/Reef/.test(stage)) return "7";
    if(/Finale/.test(stage)) return "8"; }
  const optional=/^Optional\s+·\s+(.+)$/.exec(stage);
  if(optional) return optional[1]!.split(/\s+/).map(w=>w[0]).join("").toUpperCase().slice(0,3);
  return stage.slice(0,3).toUpperCase()||"·";
}
export const internalType=(label:string)=>LEGACY_LABELS[label]
  ??Object.entries(TYPE_LABELS).find(([,v])=>v===label)?.[0]??label;
export const EDGE_KINDS = ["contains","beat-sequence","precedes","route-to","branch-of","merges-into","unlocks","requires","awards","consumes","sets-state","reads-state","shortcut-to","checkpoint-for","revisit-from"] as const;

/** Status: colour + shape + label, never colour alone. */
export const STATUS_META: Record<string,{color:string;shape:string;short:string}> = {
  "implemented-live":{color:"#2ee6a8",shape:"●",short:"live"},
  "implemented-unverified":{color:"#5ee8c0",shape:"◐",short:"impl?"},
  "in-progress/building":{color:"#ffc24d",shape:"◑",short:"building"},
  "planned-approved":{color:"#a78bfa",shape:"◆",short:"planned✓"},
  "planned-proposed":{color:"#c4b5fd",shape:"◇",short:"proposed"},
  "requested":{color:"#7dd3fc",shape:"✉",short:"requested"},
  "draft":{color:"#f0abfc",shape:"✎",short:"draft"},
  "ready":{color:"#fde68a",shape:"★",short:"ready"},
  "blocked":{color:"#ff5a5a",shape:"✕",short:"blocked"},
  "deferred":{color:"#9ca3af",shape:"⏸",short:"deferred"},
  "retired/superseded":{color:"#6b7280",shape:"†",short:"retired"},
  "unknown/needs-audit":{color:"#fb923c",shape:"?",short:"audit?"},
};
export const statusMeta = (s:string)=>STATUS_META[s] ?? {color:"#fb923c",shape:"?",short:s};
export const isImplemented = (s:string)=>s.startsWith("implemented");
export const isPlanned = (s:string)=>["planned-approved","planned-proposed","requested","draft","ready"].includes(s);
/* ---------------- Evidence-Based Completion Audit (2026-12-29) ---------------- */
export const AUDIT_SUMMARY = {
  corePct: 77,
  pearlPct: 35,
  systemsPct: 50,
  optionalPct: 0,
  totalPct: 40,
  plannedZeroCount: 10,
  trackedTotal: 23,
  ilyDevRef: "95b33d96",
  atlasRef: "bf36d03b",
} as const;

export function completionPctOf(r:Rec):number|null{
  const raw=r.extra?.completionPct;
  if(typeof raw==="number"&&Number.isFinite(raw)) return Math.max(0,Math.min(100,Math.round(raw)));
  if(r.tags?.includes("planned-0")) return 0;
  return null;
}

export function isZeroPlanned(r:Rec):boolean{
  const pct=completionPctOf(r);
  return pct===0;
}

export function completionColor(pct:number):string{
  if(pct>=100) return "#059669";
  if(pct>0) return "#d97706";
  return "#64748b";
}

export function auditEvidenceOf(r:Rec):string{
  return typeof r.extra?.auditEvidence==="string" ? r.extra.auditEvidence : "";
}


export const blankRecord = (type="Scene", parent?:Rec):Rec=>({
  id:`${type.toLowerCase().replace(/[^a-z]+/g,"-")}-${Date.now().toString(36)}`, type,
  title:`New ${displayType(type)}`, parentId:parent?.id??"", area:parent?.area??"", zone:parent?.zone??"",
  stage:parent?.stage??"", destination:parent?.destination??"", scene:parent?.scene??"",
  order:9999, status:"planned-proposed", role:"", summary:"", entryGate:"", completionGate:"",
  minTaps:null, minActions:null, variable:"", duration:"", failure:"", persistence:"",
  rewards:"", dependencies:"", source:"Atlas (manual)", verification:"not verified", notes:"",
  tags:[], x:(parent?.x??600)+60, y:(parent?.y??400)+60, extra:{}, createdAt:"", updatedAt:"",
});

export const TEMPLATES: {name:string; make:(parent?:Rec)=>Rec}[] = [
  ...["Area","Zone","Stage","Destination","Scene","Beat","State","Item","Crossroad","Puzzle"].map(t=>({
    name:`New ${displayType(t)}`, make:(p?:Rec)=>{ const r=blankRecord(t,p);
      if(t==="Beat"){r.summary="Tap-level detail inside its Step (counts/gates, not a map layer).";r.minTaps=1;r.minActions=1;}
      if(t==="Crossroad"){r.summary="Fork: the Journey branches here; each branch leads to its own continuation.";}
      if(t==="Destination"){r.summary="A Place she arrives at — a super-Step on the Journey.";}
      if(t==="Scene"){r.summary="One playable screen on the Journey, between Places.";}
      if(t==="State"){r.summary="State read/written by progression.";r.persistence="Where does it persist?";}
      return r; }})),
];

export function pathOf(r:Rec, byId:Map<string,Rec>):string{
  const parts=[r.area,r.zone,r.stage,r.destination,r.scene].filter(Boolean);
  const seen:string[]=[]; for(const p of parts) if(!seen.includes(p)) seen.push(p);
  void byId; return seen.join(" › ");
}

const FIELDS:[keyof Rec,string][]=[["status","Status"],["role","Role"],["summary","Summary"],["entryGate","Entry gate"],
 ["completionGate","Completion gate"],["minTaps","Min taps"],["minActions","Min actions"],["variable","Variable taps/actions"],
 ["duration","Duration"],["failure","Failure/retry"],["persistence","Persistence/resume"],["rewards","Rewards/items"],
 ["dependencies","Dependencies"],["source","Source/evidence"],["verification","Verification"],["notes","Notes"]];

export function recordsToMarkdown(records:Rec[], edges:Edge[], title:string, intro=""):string{
  const byId=new Map(records.map(r=>[r.id,r]));
  let md=`# ${title}\n\n${intro}\n\nGenerated from ILY Atlas ${new Date().toISOString()}. Atlas edits do not change ILY itself — implement these instructions in the ILY space, then update Atlas statuses/verification.\n`;
  for(const r of records){
    md+=`\n## [${displayType(r.type)}] ${r.title} (${r.id})\n`;
    md+=`- Journey: ${pathOf(r,byId)||"—"}\n- Role: ${r.role||"—"} · World (spatial): ${r.area||"—"}\n- Parent: ${r.parentId||"—"} · Order: ${r.order} · Map: ${Math.round(r.x)},${Math.round(r.y)} · Tags: ${r.tags.join(", ")||"—"}\n`;
    for(const [k,label] of FIELDS){ const v=r[k]; if(v!==null&&v!==undefined&&v!=="") md+=`- ${label}: ${String(v).replace(/\n/g,"\n  ")}\n`; }
    // A "contains" edge that merely restates parentId duplicates the Parent
    // line above; only non-hierarchy contains edges are listed.
    const isParentDup=(e:Edge)=>e.kind==="contains"&&byId.get(e.toId)?.parentId===e.fromId;
    const out=edges.filter(e=>e.fromId===r.id&&!isParentDup(e)), inc=edges.filter(e=>e.toId===r.id&&!isParentDup(e));
    if(out.length) md+=`- Edges out: ${out.map(e=>`${e.kind} → ${e.toId}${e.label?` (${e.label})`:""}`).join("; ")}\n`;
    if(inc.length) md+=`- Edges in: ${inc.map(e=>`${e.fromId} —${e.kind}→`).join("; ")}\n`;
  }
  return md;
}
export function diffMarkdown(changes:{before:Rec|null;after:Rec|null}[]):string{
  let md=`# ILY implementation instructions — proposed Atlas changes\n\nApply these to the ILY space. Each block is one record change; verify taps/gates/persistence in source and on device, then mark verification in Atlas.\n`;
  for(const c of changes){
    if(!c.before&&c.after){ md+=`\n## ADD [${displayType(c.after.type)}] ${c.after.title} (${c.after.id})\n`; }
    else if(c.before&&!c.after){ md+=`\n## REMOVE [${displayType(c.before.type)}] ${c.before.title} (${c.before.id})\n- Was: ${c.before.summary}\n`; continue; }
    else if(c.before&&c.after){ md+=`\n## CHANGE [${displayType(c.after.type)}] ${c.after.title} (${c.after.id})\n`;
      for(const [k,label] of FIELDS){ if(String(c.before[k]??"")!==String(c.after[k]??""))
        md+=`- ${label}: ${JSON.stringify(c.before[k]??null)} → ${JSON.stringify(c.after[k]??null)}\n`; }
      if(c.before.parentId!==c.after.parentId) md+=`- Parent: ${c.before.parentId} → ${c.after.parentId}\n`;
      if(c.before.title!==c.after.title) md+=`- Title: ${JSON.stringify(c.before.title)} → ${JSON.stringify(c.after.title)}\n`;
      continue; }
    if(c.after) for(const [k,label] of FIELDS){ const v=c.after[k]; if(v!==null&&v!=="") md+=`- ${label}: ${String(v)}\n`; }
  }
  return md;
}
/** Parse Atlas-exported Markdown back into records (best-effort, our own format). */
export function parseMarkdown(md:string):{records:Rec[];edges:Edge[]}{
  const records:Rec[]=[]; const blocks=md.split(/\n## \[/).slice(1);
  for(const b of blocks){
    const head=b.match(/^([^\]]+)\] (.+?) \(([^)]+)\)/); if(!head) continue;
    const r=blankRecord(internalType(head[1]!.trim())); r.title=head[2]!.trim(); r.id=head[3]!.trim(); r.status="unknown/needs-audit";
    const get=(label:string)=>{ const m=b.match(new RegExp(`^- ${label}: (.+)$`,"m")); return m?m[1]!.trim():""; };
    r.status=get("Status")||r.status; const role=get("Role"); if((ROLES as readonly string[]).includes(role)) r.role=role as Rec["role"]; r.summary=get("Summary"); r.entryGate=get("Entry gate");
    r.completionGate=get("Completion gate"); r.failure=get("Failure/retry"); r.persistence=get("Persistence/resume");
    r.rewards=get("Rewards/items"); r.notes=get("Notes"); r.verification=get("Verification"); r.source=get("Source/evidence")||"Markdown import";
    const mt=get("Min taps"), ma=get("Min actions");
    r.minTaps=mt?Number(mt):null; r.minActions=ma?Number(ma):null;
    const parent=b.match(/- Parent: ([^·\n]+)/); if(parent&&parent[1]!.trim()!=="—") r.parentId=parent[1]!.trim();
    records.push(r);
  }
  return {records,edges:[]};
}
export function download(name:string, text:string, type="text/plain"){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement("a"); a.href=url; a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
export async function copyText(text:string):Promise<boolean>{
  try{ await navigator.clipboard.writeText(text); return true; }catch{
    const ta=document.createElement("textarea"); ta.value=text; ta.style.position="fixed"; ta.style.opacity="0";
    document.body.appendChild(ta); ta.select();
    let ok=false; try{ ok=document.execCommand("copy"); }catch{ ok=false; }
    ta.remove(); return ok;
  }
}

/** Plain-language taxonomy, two axes: WHERE — Dimension > World >
 * Region > Place; ORDER — one Journey through Places (super-Steps, stars)
 * and Steps (playable screens, dots). Everything that is neither a
 * place she can get to nor a step in the sequence (systems, menu,
 * retention, state, mechanics, optional paths, notes) belongs to the
 * Concept map; tap detail belongs under its Step. */
export const TYPE_DEFS: Record<string,string> = {
  "Dimension":"Everything — the whole of ILY. Contains every World; not a record itself.",
  "Area":"A World: broad territory inside the Dimension — drawn once, as an outline around everything inside it (its Regions nested within). Dark World contains The Dark Room and The Surgery Theatre; World 2 is organised like World 1: The Astral Plane half and the Kafka House half (Lab stage end gates into World 3); World 3 is the Tiny Planet, starting at the Terrarium. World balance: every World holds 2–4 Regions, every Region 2–5 Stages, and Worlds whose Regions carry more Stages have fewer Regions so totals stay roughly equal — World 1 has 4 Stages (~40% of the 10.25-Stage average of Worlds 3–10), World 2 has 4 Stages in 2 Regions like World 1, the rest 8–13 (70–130%). The selected Worlds' Regions form one perfect hexagon tessellation: a solver folds the Region sequence (Worlds in number order, Regions in Journey order) onto a hex lattice for the current selection and screen shape, so every Region hexagon shares exact edges with its neighbours — no gaps, overlaps or holes — and each World border is the traced union of its Region hexagons. Toggling Worlds in the numbered selector re-solves the arrangement for just that selection; All solves all ten. The search favours compact World shapes and contact between shortcut-connected Worlds (wormhole 2↔7, sealed unlocks 8→6, 8→7, 5→4, 10→9, Bleak return 9→3), with a snake folding as the guaranteed fallback for any selection. Only the World borders go through the rainbow: Worlds 1–5 darkened (red → orange → green → blue → violet), then back in reverse for Worlds 6–10 brighter (violet → blue → green → orange → red). Contents keep one fixed complementary relation to their World\u2019s base hue (complement + split-complementary pair, deep then light) — the same relation in every World, never a rainbow inside a World. Two other global schemes (Triadic contrast, Analogous + warm accent) keep the same structure. The seven planned example Worlds are drawn with dashed outlines because they are planned example contents, not playable yet. The numbered selector above the map can instead display just one World full screen at a time — tap its number, or cycle with the ‹ › arrows (All returns to the full tessellation).",
  "Zone":"A Region: sub-place inside exactly one World — drawn once, as a dashed outline inside its World's outline, around the Places and Steps in it (The Dark Room and The Surgery Theatre in Dark World, The Astral Plane and Kafka House in World 2 — one Kafka House Region, fork inside the Astral Plane — and the Terrarium in the Tiny Planet). Every Region holds 2–5 Stages (its pill shows the count, e.g. · 4S); every World holds 2–4 Regions. The Terrarium is the rainforest interior entered shrunk from the Kafka House Lab — initially virtually penetrable; it is not “Organ Zones”. Planned Regions sit inside their planned Worlds in the same perfect tessellation, 5 Places each; sealed ones (🔒 Deep Cave, Beyond the Limit, Boogaloo Deep, Far Bleak) are inaccessible until a different World unlocks the path back. Region outline colour comes from its World\u2019s complementary content family (complement/split-complementary of the border hue).",
  "Stage":"One Stage of the Journey, shown by its decimal code (T0.1, 1.2, T1.5, 2A.3, 9.7, 2B.4, RW.9) on a pill at its gate: a named section of the single Journey, entered through that gate. A Stage is order, not a place. Every Region holds 2–5 Stages; Stage colour cycles its World\u2019s complementary content family (complement + split-complementary hues of the World border colour, deep then light). The planned Worlds in the tessellation carry their own Stage codes (9.1–9.11, 10.1–10.9, 11.1–11.13, 12.1–12.8, 13.1–13.12, 2B.1–2B.10, RW.1–RW.9) on dashed gates. Other optional Stages (the proposed extras) are concepts reached via the menu — they live on the Concept map, not the Gameplay Journey. Role transit = calm A-side, stage = active B-side, placeholder = deferred old Stages 6–8 grouping.",
  "System":"Cross-cutting system (diegetic menu, retention loop) — a concept, drawn on the Concept map, never a step she walks to on the Gameplay map.",
  "Destination":"A Place: a super-Step — a named location she arrives at / travels to, drawn as a large landmark star on the Journey.",
  "Scene":"A Step: one playable screen, drawn as a small dot on the Journey in order between Place stars. Retention/concept Steps (Quiz Step, Coupon Step, Terrarium Garden revisit) live on the Concept map instead — interspersed or revisited, never trail steps. Every Step hides one torn picture fragment.",
  "Connector Scene":"Connector Step: a Step sitting between two Places, connecting them.",
  "Beat":"Tap detail: the taps/actions inside one Step (counts, gates, failure). Detail under a Step in the inspector and Journey audit — not a place, not a map layer.",
  "Narration":"One narration line shown to her in a Stage (Story tab): text, order inside its set, enabled flag and trigger (opening progress threshold / Beat entry / manual), parented to its Stage. Detail under a Stage — neither map draws it; synced from ILY (opening sets Original + Reset 1–20, Beat narrations) with Atlas edits preserved across syncs.",
  "Route":"Retired legacy type: a Route record duplicated the Journey itself, so they were deduped away. The Journey is the route; order is edited via each record's Order field.",
  "Crossroad":"Fork: the Journey branches here (Transit 1: 1A rose / 1B pearl diverge to different continuations).",
  "Checkpoint":"Resume point — flag badge on the Gameplay map at its Place.",
  "State":"Saved value the game reads/writes — a concept (Concept map), not a place.",
  "Item":"Thing she can hold/use — a concept (Concept map); menu items sit under Menu & unlocks.",
  "Puzzle":"Puzzle inside a Step/Place — concept detail.",
  "Message":"Words shown to her at a point in the journey — concept detail.",
  "Question":"Question asked of her in a Quiz Step between Stages; answers persist in the Collection Log — retention loop (Concept map).",
  "Coupon":"Redeemable coupon dealt in a Coupon Step, kept in the live Coupon Pile — retention loop (Concept map).",
  "Photo/Fragment":"Torn fragment of a picture (piece of a random photo) hidden in every Step, kept for the Photo Album object; plus locked photo-slot metadata. Metadata only in Atlas — Concept map.",
  "Reward":"Awarded for completing something — Concept map (incl. Terrarium Garden plants, one per Stage + Collection Log thing).",
  "Hint":"Guidance shown when she is stuck — Concept map.",
  "Mechanic":"Reusable interaction rule — a concept (Concept map), not a place.",
  "Note/Instruction":"Atlas note — not part of the playable world (Concept map, loose ends).",
};
export const STAGE_COLORS = ["#ff4d8d","#ff9f43","#e84393","#7d5cff","#00b8a9","#2ed573","#1e90ff","#ffa502","#eccc68","#ff6b81"];
export const AREA_COLORS = ["#8e6cc8","#3d7bd6","#e91e7f","#0a7d5f","#b97d10","#00a8b5","#c0392b","#6d4fc2"];
/* World colours (2026-12-30, Dayne; corrected 2026-12-31):
 * ONLY the World borders go through the rainbow — Worlds 1–5
 * red → orange → green → blue → violet, darkened (L≈34%), then
 * Worlds 6–10 back in reverse violet → blue → green → orange →
 * red, brighter (L≈58%), so each pair shares a hue, dark/bright.
 * The previous internal palette (six hues 60° apart from the
 * complement) put a whole rainbow inside every World — exactly
 * what Dayne flagged. Contents now use ONE fixed relation to the
 * World's base hue H, identical for every World: the complement
 * (H+180) and its split-complementary neighbours (H+150, H+210),
 * each in a deep and a light step — six entries distinguished by
 * hue-within-the-complementary-family plus lightness/saturation,
 * never by wandering round the wheel. No internal hue comes
 * within 150° of the border hue, so contents always contrast
 * with their own World's outline while neighbouring Worlds are
 * told apart by their borders. Regions take entries in order
 * (adjacent Regions differ: complement, split-left, split-right,
 * then the light steps); Stages cycle the same entries in Stage
 * order; Place/Step rings take their Stage colour. Status
 * colours stay on node fill (colour + shape + label, never
 * colour alone). */
export const WORLD_RAINBOW_HUES = [0, 45, 120, 220, 280] as const;
/** Fixed internal relation to the base hue: complement,
 * split-complementary pair, then the same three in a lighter,
 * softer step. Same offsets for every World. */
export const WORLD_INTERNAL_OFFSETS = [180,150,210,180,150,210] as const;
/** Global colour schemes (2026-12-31, Dayne: at least two others
 * besides the corrected rainbow). Every scheme keeps the same
 * structure — ONLY World borders carry the scheme's hue sequence
 * (Worlds 1–5 darkened, 6–10 back in reverse brighter), contents
 * use one fixed hue relation to their World's base hue, identical
 * for every World — so switching scheme recolours the whole map
 * coherently and Worlds/Regions/Stages stay distinguishable by
 * border hue + content relation + pill/number, never colour
 * alone. Status colours stay semantic in every scheme. */
export type WorldSchemeId="rainbow-complement"|"triadic-contrast"
  |"analogous-accent";
export interface WorldScheme { id:WorldSchemeId; label:string;
  blurb:string; borderHues:readonly number[];
  internalOffsets:readonly number[];
  borderSat:[number,number]; borderLight:[number,number];
  internalSat:number; internalLight:number }
export const WORLD_SCHEMES:WorldScheme[]=[
  {id:"rainbow-complement",label:"Rainbow + complement",
   blurb:"Borders through the rainbow (dark 1–5, bright reverse 6–10); contents in the complementary family of each border",
   borderHues:WORLD_RAINBOW_HUES,internalOffsets:WORLD_INTERNAL_OFFSETS,
   borderSat:[72,92],borderLight:[34,58],internalSat:1,internalLight:0},
  {id:"triadic-contrast",label:"Triadic contrast",
   blurb:"Jewel border hues evenly stepped; contents on the two triadic hues (+120°/+240°) of each border, deep then light",
   borderHues:[348,24,96,168,252],internalOffsets:[120,240,120,240,120,240],
   borderSat:[64,80],borderLight:[32,52],internalSat:0.92,internalLight:2},
  {id:"analogous-accent",label:"Analogous + warm accent",
   blurb:"Borders drift through analogous cool hues; contents answer with the warm split-complementary accent of each border",
   borderHues:[186,208,232,258,286],internalOffsets:[168,192,150,168,192,150],
   borderSat:[58,74],borderLight:[32,54],internalSat:1.05,internalLight:4},
];
export const worldScheme=(id?:string):WorldScheme=>
  WORLD_SCHEMES.find(s=>s.id===id)??WORLD_SCHEMES[0]!;
/* The active global scheme: App sets it from its persisted
 * selector so every surface (map, palettes, balance, planned
 * Worlds) recolours together without threading a prop through
 * every component. Explicit scheme arguments (validation) win. */
let activeWorldScheme:WorldSchemeId="rainbow-complement";
export const setActiveWorldScheme=(id:WorldSchemeId)=>{
  activeWorldScheme=id; };
export const getActiveWorldScheme=():WorldSchemeId=>activeWorldScheme;
export interface WorldPalette {
  num:number; hue:number; dark:boolean; scheme:WorldSchemeId;
  primary:string; onPrimary:string;
  /** Six content colours: complement + split-complementary
   * family of the border hue, deep then light steps. */
  internal:string[]; internalHues:number[];
  /** The exact complement of the border hue (main content colour). */
  complement:string;
}
const hsl=(h:number,s:number,l:number)=>
  `hsl(${((h%360)+360)%360} ${s}% ${l}%)`;
export function worldPalette(num:number,
    schemeId:WorldSchemeId=activeWorldScheme):WorldPalette{
  const scheme=worldScheme(schemeId);
  const idx=Math.max(0,num-1), dark=idx<5;
  /* Down the left column forwards, up the right in reverse. */
  const hue=scheme.borderHues[dark?idx:9-idx]!;
  const sat=scheme.borderSat[dark?0:1], light=scheme.borderLight[dark?0:1];
  const internalHues=scheme.internalOffsets.map(o=>(hue+o)%360);
  /* Deep step (entries 0–2) then light step (3–5): same three
   * complementary hues, separated by lightness so a 4th Region /
   * 4th Stage never repeats the 1st exactly. Saturation eases on
   * the light step so it reads as a tint, not a second rainbow. */
  const steps=dark
    ?[[74,40],[70,46],[70,34],[58,58],[54,64],[54,52]]
    :[[86,46],[82,52],[82,40],[66,64],[62,70],[62,58]];
  return { num, hue, dark, scheme:scheme.id,
    primary:hsl(hue,sat,light),
    /* White text on the darkened half; near-black on the bright
     * half, where white on bright yellow/green would be unreadable. */
    onPrimary:dark?"#ffffff":"#201018",
    complement:hsl(hue+180,dark?74:86,dark?40:46),
    internal:internalHues.map((h,i)=>hsl(h,
      Math.min(96,Math.round(steps[i]![0]!*scheme.internalSat)),
      Math.min(78,steps[i]![1]!+scheme.internalLight))),
    internalHues };
}
/** World number (1–10) for a World name, in display order. */
export const WORLD_ORDER = ["Dark World","The Astral Interior","Tiny Planet",
  "The Moon Pool Caves","Caldera Minima","The Tiny Limit",
  "Astral Plane 2: Electric Boogaloo","The Galactic World",
  "The Bleak Wasteland World","The Robot World"] as const;
export const worldNumOf=(name:string)=>{
  const i=WORLD_ORDER.indexOf(displayWorldName(name) as typeof WORLD_ORDER[number]);
  return i>=0?i+1:0;
};
export const worldPrimaryColor=(name:string)=>{
  const n=worldNumOf(name); return n?worldPalette(n).primary:AREA_COLORS[0]!;
};
/** Internal palette colour for the i-th Region/Stage of a World. */
export const worldInternalColor=(name:string,i:number)=>{
  const n=worldNumOf(name); if(!n) return STAGE_COLORS[i%STAGE_COLORS.length]!;
  const pal=worldPalette(n);
  return pal.internal[((i%pal.internal.length)+pal.internal.length)%pal.internal.length]!;
};

export interface Pt { x:number; y:number }
export interface Rect { x:number; y:number; w:number; h:number }
/** The Gameplay map NESTS (2026-12-29), its Regions are a
 * HEXAGON GRID (2026-12-30, Dayne: "organize the zones within the
 * worlds as a hexagon grid instead and then draw the world borders
 * around them"), and the grid now TESSELLATES PERFECTLY for the
 * current selection (2026-12-30 follow-up: "make the hexagon grid
 * both dynamically update with your selection and always find an
 * arrangement to fit together perfectly"). Each Region (the stored
 * Zone) is one flat-top hexagon cell. The selected Worlds' Regions,
 * taken in order (Worlds by number, Regions in Journey order), are
 * folded onto a hex lattice by solveHexArrangement below: a beam
 * search over foldings of that Region sequence, scored for screen
 * aspect, compact World shapes and contact between
 * shortcut-connected Worlds, with a plain snake folding as the
 * guaranteed fallback — so ANY toggled selection, and any screen
 * shape, gets an arrangement where every hexagon shares exact
 * edges with its neighbours: no gaps between Worlds, no overlaps,
 * no holes, consecutive Regions (and consecutive Worlds) always
 * touching. The World border is drawn AROUND its hexagons exactly:
 * the traced union outline of its Region cells, no offset, no
 * gutter — neighbouring Worlds share the border segment between
 * them. Dark World and The Dark Room therefore appear exactly
 * once each, the room's hexagon visibly inside the world's border.
 * Inside a Region hexagon the Journey is still one line that
 * turns: straight rows justified to the hexagon's width at that
 * row's height (narrower near the flat top/bottom, widest through
 * the middle), U-turn inside the slanted side, back the other way
 * (forward, back, forward; chevrons show direction). Between
 * Regions — and between Worlds — the line crosses the shared hex
 * edge at its midpoint; a Stage code pill sits on that gate
 * (Stages are order, not containers: Stage 2A crosses from The
 * Astral Interior into the Tiny Planet, so a Stage is a coloured
 * stretch of line + one code pill, never a box). Every Region cell
 * in a display is the same size (a grid, not a stack of boxes
 * sized to their contents); a World with fewer Regions simply has
 * a shorter border around fewer hexagons. Fitted, the tessellation
 * fills the map rectangle with only label-pill clearance around
 * it. The hex-cell aspect (the `cols` knob: target columns in a
 * typical 15-node Region) and the arrangement both reflow to the
 * rectangle the map owns (drawer open/resized, rotation, World
 * toggles), so the nested Journey fills the screen. Only genuine
 * branches leave the line: the Transit 1 fork (1A rose above its
 * row rejoining, 1B pearl below exiting to optional Stage 2B), the
 * deferred Spine spur inside its own Region hexagon's bottom
 * padding, off-Journey expansions, and checkpoint flags. Position
 * is derived from Order + selection + aspect alone — nothing is
 * hand-placed. Stored records/parents/edges untouched. */
export const SERP_COLS = 4;
export const LINE_DX = 118;
export const PATH_PX = 5;
/** Content padding inside a Region hexagon. */
export const REGION_PAD = 22;
/* Pill clearance: a Region pill sits just inside its hexagon's
 * flat top (never covering the neighbour above, since hexagons now
 * share exact edges), so REGION_TOP must clear the pill plus a
 * Place star at the minimum vertical pitch scale (v≥0.75);
 * REGION_BOTTOM likewise clears the last row's stars and labels
 * from the shared edge below. A World pill sits on its border at
 * the clearest point the layout finds (see nestedLayout), and the
 * fit bounds carry BOUNDS_PAD clearance around the tessellation
 * for pills on its outer edge. Pill font caps live here so
 * layoutValidation can assert the geometry. */
export const WORLD_PILL_FONT_MAX = 40;
export const REGION_PILL_FONT_MAX = 34;
export const STAGE_PILL_FONT_MAX = 30;
export const REGION_TOP = 124;
export const REGION_BOTTOM = 84;
export const ROW_PITCH = 124;
export const BOUNDS_PAD_X = 28;
export const BOUNDS_PAD_Y = 40;
/** Hexagon geometry: a Region cell is a flat-top hexagon — flat
 * top/bottom edges for the label pill, pointed left/right sides —
 * with chamfer HEX_CHAMFER_FRAC of its width cut from each
 * top/bottom corner. Cells are addressed in offset coordinates
 * (col,row): the next column sits (width − chamfer) to the right
 * and half a cell height down when the column is odd, so
 * neighbouring hexagons share an edge exactly (for any
 * width/height — the fit's vertical stretch is an affine map of
 * the tiling, so adjacency survives it). The drawn Region hexagon
 * IS its cell, and the World border IS the union outline of its
 * cells: the tessellation has no gutter and no border offset. */
export const HEX_CHAMFER_FRAC = 0.16;
/** Fallback x for records with no map position of their own. */
export const CONTENT_X = BOUNDS_PAD_X + REGION_PAD;
export const contentWidth = (cols:number)=>cols*LINE_DX;
export const mapWidth = (cols:number)=>contentWidth(cols)+2*CONTENT_X;
export interface ContainerRect extends Rect { name:string; world:string;
  kind:"world"|"region"|"place"; from:number; to:number; entryDir:number; rows:number;
  /** Places only (hex resolution 3): its Region and Place record. */
  region?:string; recordId?:string;
  planned?:boolean; sealed?:boolean; chain?:string;
  /** The drawn outline as a polygon: a Region's hexagon cell
   * exactly, a World's border traced around the union of its
   * Region hexagons exactly. x/y/w/h are its bounding box. */
  poly:Pt[];
  /** Label-pill centre: a Region pill centres just inside its
   * hexagon's flat top; a World pill sits on its border at the
   * clearest boundary point (away from Region pills and nodes). */
  pillX:number; pillY:number;
  /** Regions only: this hexagon's cell in the solved tessellation
   * (offset coordinates). */
  hexCol?:number; hexRow?:number;
  /** Worlds only: 1-based World number in display order (1–10),
   * and the top-left cell of its cluster in the solved
   * tessellation. */
  num?:number; col?:number; gridRow?:number;
  /** World balance counts for the label pills: Regions in the
   * World, Stages in the World/Region, % of the average. */
  regionCount?:number; stageCount?:number; pctOfAverage?:number }
export interface TrailMeta { region:number; unit:number; row:number; col:number; dir:number; colsR:number; dx:number }
/** Resolution-3 grouping mode (explicit, 2026-12-31): Dayne's
 * spec is "stage-section" — Places visited in the same Stage
 * share one cell, one path section per cell (World 1 solo res 3
 * = exactly 3 cells). ChatGPT's fix plan proposed
 * "per-place" — each Destination starts its own Place cell,
 * child Steps belong to it, Crossroads/pre-Place nodes explicit.
 * Per-place would make World 1 five cells, the exact bug Dayne
 * reported, so stage-section stays the default and per-place is
 * an explicit opt-in mode, never a silent override. */
export type PlaceGrouping="stage-section"|"per-place";
/** A real adjacency between two tessellation cells, derived from
 * their actual polygons: the shared edge segment and its
 * midpoint. Gates route through midpoint; consecutive units with
 * no CellContact are an invalid layout, not a long connector. */
export interface CellContact { fromUnit:number; toUnit:number;
  sharedEdge:[Pt,Pt]; midpoint:Pt }
export interface NestedLayout { pos:Map<string,Pt>; bounds:Rect;
  worlds:ContainerRect[]; regions:ContainerRect[];
  /** The hexagon cells themselves, at the effective resolution:
   * Worlds (1), Regions (2) or Places (3). */
  units:ContainerRect[]; places:ContainerRect[];
  /** Effective hexagon resolution this layout was solved at. */
  hexRes:1|2|3;
  /** Tile shape this layout was solved with. */
  shape:TileShape;
  /** Resolution-3 grouping this layout was solved with. */
  grouping:PlaceGrouping;
  /** Every real shared-edge adjacency between unit cells,
   * from the cell polygons (see CellContact). */
  contacts:CellContact[];
  /** Consecutive units (in sequence order) that share no edge —
   * an invalid layout flag; the path must not streak across. */
  invalidAdjacency:{fromUnit:number;toUnit:number}[];
  /** Blend frames between lattice-incompatible layouts crossfade
   * (geometry swaps at the midpoint under an opacity dip) rather
   * than interpolating polygons into gaps/overlaps. Present only
   * mid-blend; t is the blend parameter. */
  crossfade?:{t:number};
  meta:Map<string,TrailMeta>;
  seq:Rec[]; gridRows:number; gridCols:number;
  arrangement:HexArrangement }
/** Hexagon resolution slider (2026-12-30, Dayne): 1 = World
 * hexagons, 2 = Region hexagons (the original grid), 3 = Place
 * hexagons. Nesting bumps the effective resolution down one —
 * nest tier 1: 2→1 and 3→2; nest tier 2: 3→2 and 4→3, so the
 * slider gains a 4 (Step) stop at nest tier 2 whose effective
 * resolution is 3 (Place). Slider 1 with nesting on stays 1
 * (there is no coarser tier). */
export const HEX_RES_LABELS:Record<number,string>={1:"World",2:"Region",3:"Place",4:"Step",5:"Sub-step"};
/** Nesting bumps the effective resolution down one PER nest tier
 * (2026-12-30 fix, Dayne: "changing nest tier should also redraw
 * the hexagons" — nest 1→2 previously kept the same effective
 * resolution, so the cells never redrew): nest 1 turns 2→1 and
 * 3→2, nest 2 turns 3→1 and 4→2, and the slider gains one stop
 * per nest tier (4 Step at nest 1, 5 Sub-step at nest 2) so the
 * Place resolution is always reachable. Slider 1 stays 1. */
export function effectiveHexRes(slider:number,nestTiers:number):1|2|3{
  return Math.max(1,Math.min(3,
    Math.round(slider-nestTiers))) as 1|2|3;
}
/** Fractional effective resolution while the slider is being
 * dragged (or nesting animates): the map blends the two integer
 * layouts either side, so it resizes dynamically and smoothly
 * under the finger instead of jumping between stops. */
export function effectiveHexResFloat(slider:number,nestTiers:number):number{
  return Math.max(1,Math.min(3,slider-nestTiers));
}
/** Tile shape (2026-12-30, Dayne: "maybe add an option to change
 * to squares or triangles"): the tessellation cells can be
 * hexagons, squares or triangles. All three tile the plane with
 * exact shared edges, so the solver, union borders, gate
 * crossings and fit work the same — only the cell polygon, the
 * lattice offsets and the adjacency differ. */
export type TileShape="hexagon"|"square"|"triangle";
export const TILE_SHAPES:TileShape[]=["hexagon","square","triangle"];
export const TILE_SHAPE_LABELS:Record<TileShape,string>=
  {hexagon:"Hexagons",square:"Squares",triangle:"Triangles"};
const TILE_SIDES:Record<TileShape,number>={hexagon:6,square:4,triangle:3};
/** Fraction of a cell's width a path row can use at its height:
 * a hexagon narrows at its flat top/bottom, a square is full
 * width, a triangle averages half width. Cell width is sized
 * from the widest row divided by this, per shape. */
const TILE_USABLE:Record<TileShape,number>=
  {hexagon:0.72,square:0.94,triangle:0.55};
/** Vertical stretch clamp for the fit: triangles are wide cells,
 * so they may stretch taller before letterboxing. */
const tileMaxV=(shape:TileShape)=>shape==="triangle"?4.5:2.4;
/** Cell polygon for a tile whose bounding box is (x,y,w,h) at
 * lattice (col,row). Triangles alternate pointing up/down with
 * (col+row) parity so neighbouring triangles share exact edges. */
export const tileCellPoly=(shape:TileShape,x:number,y:number,
    w:number,h:number,col:number,row:number):Pt[]=>{
  if(shape==="square") return [{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
  /* Consistent winding for both orientations (2026-12-31
   * validator find): the up triangle used to wind opposite the
   * down triangle, so a shared edge appeared in the SAME
   * direction in both cells — union-outline cancellation and
   * shared-edge contacts never matched for triangles. */
  if(shape==="triangle") return (col+row)%2===0
    ?[{x,y:y+h},{x:x+w/2,y},{x:x+w,y:y+h}]
    :[{x,y},{x:x+w,y},{x:x+w/2,y:y+h}];
  return hexCellPoly(x,y,w,h);
};
/** Lattice neighbours of a cell, as [dcol,drow] offsets sharing
 * an exact edge. A triangle's base neighbour is below it when it
 * points up and above it when it points down. */
const tileDirs=(shape:TileShape,col:number,row:number):[number,number][]=>{
  if(shape==="square") return [[1,0],[0,1],[-1,0],[0,-1]];
  if(shape==="triangle") return [[-1,0],[1,0],
    (col+row)%2===0?[0,1]:[0,-1]];
  const [q,r]=hexAxial(col,row);
  return HEX_DIRS.map(([dq,dr])=>{
    const [c,rr]=hexOffset(q+dq,r+dr); return [c-col,rr-row] as [number,number]; });
};
/** Bounding size of an arrangement in cell units, per shape. */
const tileWidthUnits=(shape:TileShape,cols:number)=>cols<=0?0
  :shape==="hexagon"?1+(cols-1)*(1-HEX_CHAMFER_FRAC)
  :shape==="triangle"?1+(cols-1)*0.5:cols;
const tileHeightUnits=(shape:TileShape,cols:number,rows:number)=>
  rows<=0?0:shape==="hexagon"&&cols>1?rows+0.5:rows;
/** Flat-top hexagon cell with bounding box (x,y,w,h): flat
 * top/bottom, pointed sides. Vertices run clockwise from the
 * top-left corner of the flat top. */
export const hexCellPoly=(x:number,y:number,w:number,h:number):Pt[]=>{
  const c=w*HEX_CHAMFER_FRAC;
  return [{x:x+c,y},{x:x+w-c,y},{x:x+w,y:y+h/2},
    {x:x+w-c,y:y+h},{x:x+c,y:y+h},{x,y:y+h/2}];
};
/** Union outline of tiling hexagon cells: collect every cell edge,
 * cancel edges shared with a neighbour (the same segment walked
 * the other way), and chain what remains into one loop. This is
 * the shape the World border is drawn around. */
export function unionOutline(cells:Pt[][]):Pt[]{
  const key=(p:Pt)=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  const edges=new Map<string,{a:Pt;b:Pt}>();
  for(const cell of cells) for(let i=0;i<cell.length;i++){
    const a=cell[i]!, b=cell[(i+1)%cell.length]!;
    const fwd=`${key(a)}>${key(b)}`, rev=`${key(b)}>${key(a)}`;
    if(edges.has(rev)) edges.delete(rev); else edges.set(fwd,{a,b});
  }
  const byStart=new Map<string,{a:Pt;b:Pt}[]>();
  for(const e of edges.values()){
    const list=byStart.get(key(e.a))??[]; list.push(e);
    byStart.set(key(e.a),list);
  }
  const first=edges.values().next().value as {a:Pt;b:Pt}|undefined;
  if(!first) return [];
  const loop:Pt[]=[first.a];
  let cur=first;
  for(let guard=0;guard<edges.size+2;guard++){
    loop.push(cur.b);
    if(key(cur.b)===key(loop[0]!)) break;
    const next=(byStart.get(key(cur.b))??[])
      .find(e=>key(e.b)!==key(cur.a))??(byStart.get(key(cur.b))??[])[0];
    if(!next) break;
    cur=next;
  }
  if(loop.length>1&&key(loop[loop.length-1]!)===key(loop[0]!)) loop.pop();
  return loop;
}
export const polyBBox=(poly:Pt[]):Rect=>{
  const xs=poly.map(p=>p.x), ys=poly.map(p=>p.y);
  const x=Math.min(...xs), y=Math.min(...ys);
  return {x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};
};
/** Horizontal span of a container's outline at height y — how wide
 * a hexagon is where a row of the Journey runs. */
export function containerSpanAt(c:ContainerRect,y:number):{x0:number;x1:number}{
  let x0=Infinity,x1=-Infinity;
  const poly=c.poly;
  for(let i=0;i<poly.length;i++){
    const a=poly[i]!, b=poly[(i+1)%poly.length]!;
    if((a.y<=y&&b.y>y)||(b.y<=y&&a.y>y)){
      const x=a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
      x0=Math.min(x0,x); x1=Math.max(x1,x);
    }
  }
  return x0===Infinity?{x0:c.x,x1:c.x+c.w}:{x0,x1};
}
export const pointInPoly=(p:Pt,poly:Pt[]):boolean=>{
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i]!, b=poly[j]!;
    if((a.y>p.y)!==(b.y>p.y)
      &&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside=!inside;
  }
  return inside;
};
/** Inside or on the boundary — Region hexagon vertices lie exactly
 * on their World border in the perfect tessellation. */
export const pointInOrOnPoly=(p:Pt,poly:Pt[]):boolean=>{
  if(pointInPoly(p,poly)) return true;
  for(let i=0;i<poly.length;i++){
    const a=poly[i]!, b=poly[(i+1)%poly.length]!;
    const dx=b.x-a.x, dy=b.y-a.y, len2=dx*dx+dy*dy||1;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len2));
    if(Math.hypot(p.x-(a.x+dx*t),p.y-(a.y+dy*t))<1.5) return true;
  }
  return false;
};
/** Region → World (Tiny Planet update 2026-12-29: World 3 is the
 * Tiny Planet, its first Region is the Kafka House; the Astral
 * Region is The Astral Plane. Terrarium correction 2026-12-29:
 * the next Region is the Terrarium, not "Organ Zones" — initially
 * a virtually penetrable rainforest when entered). Legacy names
 * stay mapped so a not-yet-migrated Atlas still nests correctly. */
export const ZONE_AREA: Record<string,string> = {
  "The Dark Room":"Dark World",
  "The Surgery Theatre":"Dark World",
  /* Stage-2 reorganisation (2026-12-31): World 2 is organised like
   * World 1 — two Regions, two Stages each. The Astral Plane is
   * the first half (about as long as The Dark Room + Revelation),
   * the Kafka House fills the other half, and the Lab is the
   * stage end that gates into World 3 (Tiny Planet). The fork at
   * the end of the Astral Plane chooses Kafka House (2A) or the
   * Barren/Bleak Wasteland (2B). */
  "The Astral Plane":"The Astral Interior",
  "The Fork of Rose & Pearl":"The Astral Interior",
  "Astral Plane & Tiny Planet":"The Astral Interior",
  "Kafka House":"The Astral Interior",
  "Heart-Seed & Tiny House":"The Astral Interior",
  "Terrarium":"Tiny Planet",
  "Organ Zones":"Tiny Planet",
  "Reef, Memories & Coupons":"Tiny Planet",
  "Finale":"Tiny Planet",
};
/** Canonical Region names. Stored zone strings drifted across
 * updates (Heart-Seed & Tiny House vs Kafka House, Organ Zones vs
 * Terrarium, the Fork as its own Region), and deriving Regions
 * from consecutive runs of those strings split one Region into
 * several drawn hexagons — three Kafka House Regions on the live
 * map. Geography is now derived canonically: alias first, then
 * merge by canonical name, so a Region is drawn exactly once
 * however its records spell it. */
export const REGION_ALIASES: Record<string,string> = {
  "Heart-Seed & Tiny House":"Kafka House",
  "The Kafka House":"Kafka House",
  "Inside the Tiny House":"Kafka House",
  "End of the Tiny House":"Kafka House",
  "Inside the Glass":"Kafka House",
  "The Fork of Rose & Pearl":"The Astral Plane",
  "Astral Plane & Tiny Planet":"The Astral Plane",
  "Organ Zones":"Terrarium",
};
export const canonicalRegionName=(name:string)=>
  REGION_ALIASES[name]??name;
/** Superseded single-Place inset Worlds (Inside/End of the Tiny
 * House, Inside the Glass): their Places now sit directly in the
 * Tiny Planet World, Kafka House Region; the Area records are
 * preserved and nested under that Region in the tree. */
export const INSET_AREAS: Record<string,string> = {
  "Inside the Tiny House":"The Astral Interior",
  "End of the Tiny House":"The Astral Interior",
  "Inside the Glass":"The Astral Interior",
};
/** Legacy data stored World 1 as "The Dark Room" (its Region's name)
 * and World 3 as "Inside the Heart"; the Worlds are Dark World and
 * Tiny Planet. Map legacy values until the update actions rewrite
 * them in the data. */
export const displayWorldName=(name:string)=>
  name==="The Dark Room"?"Dark World":name==="Inside the Heart"?"Tiny Planet":name;
export const broadAreaOf=(r:Rec):string=>
  ZONE_AREA[canonicalRegionName(r.zone)]
  ??INSET_AREAS[r.area]??displayWorldName(r.area);
/** A record's canonical Region: alias-resolved zone string, so
 * Heart-Seed & Tiny House records nest inside the one Kafka
 * House Region instead of drawing their own. */
export const regionOf=(r:Rec):string=>
  canonicalRegionName(r.zone)||broadAreaOf(r);
/** Branch scenes (rose/pearl): targets of branch-of edges. They leave
 * the main trail at the fork and merge back — drawn as a loop, never
 * as a zigzag across the trail. */
export const branchSceneIds=(edges:Edge[]):Set<string>=>
  new Set(edges.filter(e=>e.kind==="branch-of").map(e=>e.toId));

/** The two maps. Gameplay map = where she goes: Worlds, Regions, the
 * Journey and its Stage gates, Places, Steps, the fork, checkpoints —
 * and, in the same perfect tessellation (all Worlds displayed
 * at once), the seven planned
 * example Worlds in dashed outlines with their Regions, Places and Steps (they
 * are geography, so they belong on the map; hiding them on the
 * Concept map only made them invisible — 2026-12-30). Concept map =
 * how it works: systems, menu/unlocks, optional paths, retention
 * contents, state/mechanics, notes, and the planned Worlds' example
 * contents (mechanics/items). Tap detail (Beat) is on neither map —
 * it is detail under a Step. Every record is exactly one of
 * gameplay / concept / tap detail, so no record silently vanishes
 * and no layer toggle is dead. */
export const isGameplayRecord=(r:Rec):boolean=>
  r.extra?.optional!==true&&r.extra?.conceptStep!==true
  &&(["Area","Zone","Destination","Scene","Crossroad","Checkpoint"].includes(r.type)
   ||r.type==="Stage"
   ||(r.type==="Connector Scene"&&!!r.parentId));
export const CONCEPT_GROUPS = ["Systems","Menu & unlocks","Optional stages","Planned worlds",
  "Retention contents","State, mechanics & hints","In-world items & rewards",
  "Photos & fragments","Atlas-owned (removed from ILY)","Notes & loose ends"] as const;
export type ConceptGroup = typeof CONCEPT_GROUPS[number];
export const CONCEPT_GROUP_DEFS: Record<ConceptGroup,string> = {
  "Systems":"The cross-cutting systems themselves: diegetic menu, retention loop.",
  "Menu & unlocks":"Menu icons/slots and unlocks: ★ Star Map, 📖 Collection Book, 🌱 Terrarium Garden (revisitable, plants per Stage + Collection Log), 📔 Photo Album, Frame/Photo + Note/Wave slots.",
  "Optional stages":"Stages reached through the menu (2B + proposed extras) with their expanded Places, Steps and mechanics — never gates on the main Journey.",
  "Planned worlds":"Example contents (mechanics, items, rewards) of the seven planned Worlds drawn dashed in the Gameplay map's perfect hexagon tessellation: Terrarium → Alice in Wonderland (Stage AW.1, chain/Item Map/Story world, not in the tessellation) → Caldera Minima (microscopic volcano world) → The Tiny Temple → wormhole back into space (Astral Plane 2: Electric Boogaloo pocket universe) → Galactic World; Moon Pool Caves post-Finale branch, Tiny Limit branches from the Temple; Bleak Wasteland World → Robot World. Each 3–4 Regions × 5 Places with 2–5 Stages per Region (8–13 Stages per World, 70–130% of the 10.25 average), at least 2 Steps between Places; sealed return-Regions (Deep Cave, Beyond the Limit, Boogaloo Deep, Far Bleak) stay inaccessible until a different World unlocks the path back. Example contents only, planned-proposed, never Cut Line gates.",
  "Retention contents":"The Quiz Step and Coupon Step interspersed between Stages, plus the 28 questions and 31 coupons they draw from.",
  "State, mechanics & hints":"Saved values, reusable rules and stuck-help — how Steps behave, not where they are.",
  "In-world items & rewards":"Things she holds or is awarded inside Steps.",
  "Photos & fragments":"Torn picture fragment in every Step (piece of a random photo, for the Photo Album object) plus locked photo-slot metadata. No images, no captions in Atlas.",
  "Atlas-owned (removed from ILY)":"Material removed from ILY as Atlas material (vD:0.19.3): navigation taxonomy, graph/progression map + authoring, overview/terminology, Stage 2–5 audits, generate connector/crossroad, refinement editor, planned Spine/puzzles, Dev sidebar items, ProgressionPanel/Map. Saved records/actions remain in ILY so accepted connectors play.",
  "Notes & loose ends":"Atlas notes, cut lines, and anything not yet placed in the sequence.",
};
export function conceptGroupOf(r:Rec, byId?:Map<string,Rec>):ConceptGroup|null{
  if(isGameplayRecord(r)||r.type==="Beat"||r.type==="Narration") return null;
  if(r.extra?.plannedWorld===true&&r.type!=="Photo/Fragment") return "Planned worlds";
  if(r.id==="system-atlas-owned-material"||r.parentId==="system-atlas-owned-material"
     ||r.tags?.includes("atlas-owned"))
    return "Atlas-owned (removed from ILY)";
  /* Planned expansion (2026-12-29): an optional Stage's Place, Steps
   * and mechanic stay with their Stage here, not scattered by type. */
  if(r.extra?.optional===true) return "Optional stages";
  if(byId){ let cur=byId.get(r.parentId); const seen=new Set<string>();
    while(cur&&!seen.has(cur.id)){ seen.add(cur.id);
      if(cur.type==="Stage"&&cur.extra?.optional===true) return "Optional stages";
      if(cur.id==="system-diegetic-menu") return "Menu & unlocks";
      if(cur.id==="system-retention-loop") return "Retention contents";
      cur=byId.get(cur.parentId); } }
  if(r.type==="System") return "Systems";
  if(r.parentId==="system-retention-loop"||r.type==="Question"||r.type==="Coupon")
    return "Retention contents";
  if(r.parentId==="system-diegetic-menu"
     ||r.id==="item-window-star"||r.id==="item-starmap-shortcut")
    return "Menu & unlocks";
  if(["State","Mechanic","Hint"].includes(r.type)) return "State, mechanics & hints";
  if(["Item","Reward"].includes(r.type)) return "In-world items & rewards";
  if(r.type==="Photo/Fragment") return "Photos & fragments";
  return "Notes & loose ends";
}

/** The one trail: every destination, scene and crossroad in journey
 * order, START to END. Stages are consecutive coloured stretches of
 * this sequence, so stage N ends exactly where stage N+1 begins.
 * Excluded: branch scenes (fork loop), deferred records (dashed spur),
 * and unparented scenes — none of those are steps on
 * the required journey. */
/* Sequence/layout caches (2026-12-30, "make it less laggy"): the map
 * refits on every drawer-animation frame and re-renders on every pan
 * frame; recomputing the trail (filter+sort over every record) and
 * the nested layout from scratch each time was the lag. Records and
 * edges arrays keep their identity between data loads, so cache on
 * them with WeakMaps — a data change is a new array, a cache miss. */
const seqCache=new WeakMap<Rec[],WeakMap<Edge[],Map<string,Rec[]>>>();
function cachedSeq(key:string,records:Rec[],edges:Edge[],make:()=>Rec[]):Rec[]{
  let byEdges=seqCache.get(records);
  if(!byEdges){ byEdges=new WeakMap(); seqCache.set(records,byEdges); }
  let byKey=byEdges.get(edges);
  if(!byKey){ byKey=new Map(); byEdges.set(edges,byKey); }
  const hit=byKey.get(key); if(hit) return hit;
  const out=make(); byKey.set(key,out); return out;
}
/** Graph-aware ordering (2026-12-31): authored numeric order is
 * the spine and is never overridden or discarded; the edge graph
 * breaks ties and is audited (sequenceDiagnostics). Priority for
 * equal authored order: explicit route-to predecessor first,
 * then branch/merge structure, then Stage, then Place (a Place
 * before its Steps), then id as the deterministic fallback. */
function graphAwareSort(recs:Rec[],edges:Edge[]):Rec[]{
  const inSet=new Set(recs.map(r=>r.id));
  const routePred=new Map<string,string>();
  const branchPred=new Map<string,string>();
  for(const e of edges){
    if(!inSet.has(e.fromId)||!inSet.has(e.toId)) continue;
    if(e.kind==="route-to"&&!routePred.has(e.toId))
      routePred.set(e.toId,e.fromId);
    if((e.kind==="branch-of"||e.kind==="merges-into")
      &&!branchPred.has(e.toId)) branchPred.set(e.toId,e.fromId);
  }
  const typeRank=(r:Rec)=>r.type==="Destination"?0
    :r.type==="Crossroad"?1:2;
  return [...recs].sort((a,b)=>{
    if(a.order!==b.order) return a.order-b.order;
    /* Equal authored order: if one routes/branches into the
     * other, the predecessor comes first. */
    if(routePred.get(b.id)===a.id||branchPred.get(b.id)===a.id) return -1;
    if(routePred.get(a.id)===b.id||branchPred.get(a.id)===b.id) return 1;
    const stageCmp=(a.stage||"").localeCompare(b.stage||"");
    if(stageCmp) return stageCmp;
    const rank=typeRank(a)-typeRank(b);
    if(rank) return rank;
    return a.id.localeCompare(b.id);
  });
}
export function trailSequence(records:Rec[], edges:Edge[]):Rec[]{
  return cachedSeq("trail",records,edges,()=>{
    const branch=branchSceneIds(edges); const byId=new Map(records.map(r=>[r.id,r]));
    return graphAwareSort(records
      .filter(r=>["Destination","Scene","Crossroad"].includes(r.type)
        &&r.status!=="deferred"&&!branch.has(r.id)&&r.extra?.offTrail!==true
        &&r.extra?.optional!==true&&r.extra?.plannedWorld!==true
        &&(r.type==="Destination"||byId.get(r.parentId)?.type==="Destination")),
      edges);
  });
}
/** Planned Worlds' Places and Steps in Order (main chain Worlds,
 * then the pearl branch; Regions in listed order inside each World).
 * Drawn dashed in the perfect tessellation on the Gameplay map. True
 * visit order interleaves sealed Regions — route-to/unlocks edges
 * draw those connectors; this sequence is the geography. */
export function plannedSequence(records:Rec[], edges:Edge[]):Rec[]{
  return cachedSeq("planned",records,edges,()=>{
    const byId=new Map(records.map(r=>[r.id,r]));
    return graphAwareSort(records
      .filter(r=>r.extra?.plannedWorld===true
        &&(r.type==="Destination"
          ||(r.type==="Scene"&&byId.get(r.parentId)?.type==="Destination"))),
      edges);
  });
}
/** Everything drawn as a node on the Gameplay map, in map order:
 * the playable Journey first, then the planned Worlds. Container
 * from/to indices and TrailMeta index into this sequence. */
export function mapSequence(records:Rec[], edges:Edge[]):Rec[]{
  return cachedSeq("map",records,edges,()=>
    [...trailSequence(records,edges),...plannedSequence(records,edges)]);
}
export interface SequenceDiagnostics {
  /** route-to cycles among sequence records (each a list of ids). */
  cycles:string[][];
  /** Sequence records (not last) with no route-to successor in
   * the sequence — the authored order carries them. */
  missingSuccessor:string[];
  /** Records with more than one route-to successor in sequence. */
  multipleSuccessors:{id:string;successors:string[]}[];
  /** Sequence records unreachable from the first via route-to /
   * branch / merge edges (authored order still places them). */
  disconnected:string[];
  /** route-to edges whose target is authored BEFORE the source
   * (a return/shortcut, or a Stage-order conflict to review). */
  stageConflicts:{fromId:string;toId:string;fromStage:string;toStage:string}[];
  routeEdges:number; branchEdges:number; mergeEdges:number;
}
/** Audit the sequence graph without changing it: cycle detection
 * over route-to edges, missing/multiple successors, disconnected
 * records, and Stage conflicts. Nothing is discarded and
 * authored order is never overridden — findings are reported. */
export function sequenceDiagnostics(records:Rec[],edges:Edge[]):SequenceDiagnostics{
  const seq=mapSequence(records,edges);
  const inSeq=new Set(seq.map(r=>r.id));
  const byId=new Map(seq.map(r=>[r.id,r]));
  const succ=new Map<string,string[]>();
  const adj=new Map<string,string[]>();
  let routeEdges=0,branchEdges=0,mergeEdges=0;
  const stageConflicts:SequenceDiagnostics["stageConflicts"]=[];
  for(const e of edges){
    if(!inSeq.has(e.fromId)||!inSeq.has(e.toId)) continue;
    if(e.kind==="route-to"){
      routeEdges++;
      const list=succ.get(e.fromId)??[]; list.push(e.toId);
      succ.set(e.fromId,list);
      const a=byId.get(e.fromId)!, b=byId.get(e.toId)!;
      if(b.order<a.order) stageConflicts.push({fromId:e.fromId,
        toId:e.toId,fromStage:a.stage,toStage:b.stage});
    }else if(e.kind==="branch-of") branchEdges++;
    else if(e.kind==="merges-into") mergeEdges++;
    else continue;
    const list=adj.get(e.fromId)??[]; list.push(e.toId);
    adj.set(e.fromId,list);
  }
  /* Cycle detection: iterative DFS with colours over route-to. */
  const cycles:string[][]=[];
  const colour=new Map<string,number>(); /* 1 = on stack, 2 = done */
  for(const start of seq){
    if(colour.has(start.id)) continue;
    const stack:{id:string;next:number}[]=[{id:start.id,next:0}];
    const path=[start.id]; colour.set(start.id,1);
    while(stack.length){
      const top=stack[stack.length-1]!;
      const outs=succ.get(top.id)??[];
      if(top.next>=outs.length){
        colour.set(top.id,2); stack.pop(); path.pop(); continue;
      }
      const to=outs[top.next++]!;
      const c=colour.get(to)??0;
      if(c===1){
        const at=path.indexOf(to);
        if(at>=0) cycles.push([...path.slice(at),to]);
      }else if(c===0){
        colour.set(to,1); path.push(to);
        stack.push({id:to,next:0});
      }
    }
  }
  const missingSuccessor=seq.slice(0,-1)
    .filter(r=>!(succ.get(r.id)?.length)).map(r=>r.id);
  const multipleSuccessors=[...succ.entries()]
    .filter(([,v])=>v.length>1)
    .map(([id,successors])=>({id,successors}));
  const reached=new Set<string>();
  if(seq.length){
    const queue=[seq[0]!.id]; reached.add(seq[0]!.id);
    while(queue.length){
      const cur=queue.pop()!;
      for(const to of adj.get(cur)??[])
        if(!reached.has(to)){ reached.add(to); queue.push(to); }
    }
  }
  const disconnected=seq.filter(r=>!reached.has(r.id)).map(r=>r.id);
  return {cycles,missingSuccessor,multipleSuccessors,disconnected,
    stageConflicts,routeEdges,branchEdges,mergeEdges};
}
/** Deferred destinations and their scenes: a spur off the trail. */
export function spurSequence(records:Rec[]):Rec[]{
  const byId=new Map(records.map(r=>[r.id,r]));
  return records
    .filter(r=>(r.type==="Destination"&&r.status==="deferred")
      ||(["Scene","Crossroad"].includes(r.type)&&byId.get(r.parentId)?.status==="deferred"))
    .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
}

/** Dynamic fit-to-fill (2026-12-29, regression fix): a discrete
 * column count alone can only approximate the rectangle the map
 * owns, so fit letterboxed — on a phone the outlines sat in a
 * centred strip with dead margins on both axes. Rows are already
 * justified horizontally (spacing stretches to the Region width);
 * now the vertical pitch is justified too: given the target aspect
 * (width/height of the padded map rectangle), solve the vertical
 * scale v so bounds aspect matches it exactly, and a uniform fit
 * then fills BOTH axes with the outermost outline one path
 * thickness from every edge. v is clamped so rows never crush or
 * balloon absurdly; the column count is chosen (in MapView) to keep
 * the required v closest to natural pitch (1 desktop / 1.32 phone,
 * where label pills need the room), so filling the screen spreads
 * or tightens rows only as much as the rectangle demands. */
export interface JourneyFit { bounds:Rect; v:number; vRequired:number; vNatural:number;
  arrangementScore:number; shapeScore:number }
/** Worlds in display order are numbered 1–10: the three playable
 * Journey Worlds, then the seven planned example Worlds in Order.
 * Whichever of them are selected, their Regions tessellate
 * perfectly (see solveHexArrangement). */
export interface WorldSpec { num:number; name:string; planned:boolean; chain:string;
  regions:{name:string; nodes:Rec[]; sealed:boolean; chain:string;
    stageCount:number}[] }
/** Worlds in display order (1…N): playable Worlds in Journey order,
 * then planned Worlds in Order. */
export function worldSpecs(records:Rec[], edges:Edge[]):WorldSpec[]{
  const trail=trailSequence(records,edges);
  const seq=mapSequence(records,edges);
  const specs:WorldSpec[]=[];
  /* Canonical geography (2026-12-31): Worlds and Regions merge by
   * canonical name, not by consecutive runs of stored strings.
   * The old run-based derivation drew a new Region hexagon every
   * time the zone spelling changed mid-Journey — Kafka House,
   * Heart-Seed & Tiny House, Kafka House again = three Regions.
   * Nodes keep Journey order inside their one Region. */
  for(const r of trail){
    const world=broadAreaOf(r), zone=regionOf(r);
    let spec=specs.find(s=>!s.planned&&s.name===world);
    if(!spec){
      spec={num:specs.length+1,name:world,planned:false,chain:"",regions:[]}; specs.push(spec); }
    let region=spec.regions.find(g=>g.name===zone);
    if(!region){
      region={name:zone,nodes:[],sealed:false,chain:"",stageCount:0};
      spec.regions.push(region); }
    region.nodes.push(r);
  }
  const plannedWorlds=records
    .filter(r=>r.type==="Area"&&r.extra?.plannedWorld===true)
    .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
  for(const worldRec of plannedWorlds){
    const zoneRecs=records
      .filter(r=>r.type==="Zone"&&r.parentId===worldRec.id)
      .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
    specs.push({num:specs.length+1,name:worldRec.title,planned:true,
      chain:String(worldRec.extra?.chain??""),
      regions:zoneRecs.map(zoneRec=>({name:canonicalRegionName(zoneRec.title),
        nodes:seq.filter(r=>r.extra?.plannedWorld===true
          &&regionOf(r)===canonicalRegionName(zoneRec.title)
          &&broadAreaOf(r)===worldRec.title),
        sealed:zoneRec.extra?.sealed===true,
        chain:String(zoneRec.extra?.chain??""),stageCount:0}))});
  }
  for(const spec of specs) for(const region of spec.regions)
    region.stageCount=new Set(region.nodes.map(r=>r.stage).filter(Boolean)).size;
  return specs;
}
/** Short World name for the outline pill at whole-map zoom (the
 * full name stays in the aria label and the selection card). */
export const worldShortName=(name:string)=>
  name.replace(/^The /,"").replace(/: Electric Boogaloo$/,"")
    .replace(/ World$/,"");

/* ---- Perfect hexagon tessellation solver (2026-12-30) ----
 * Dayne: "make the hexagon grid both dynamically update with your
 * selection and always find an arrangement to fit together
 * perfectly".
 *
 * The selected Worlds' Regions, in order (Worlds by number,
 * Regions in Journey order), form one sequence. An arrangement
 * folds that sequence onto the hex lattice: consecutive Regions
 * always share an edge (so the Journey crosses shared edges, and
 * consecutive Worlds touch at their gate), no two Regions share a
 * cell, and the occupied cells are one connected cluster — by
 * construction there are no gaps between Worlds, no overlaps and
 * (scored, and checked) no enclosed holes. A plain snake folding
 * (rows or columns, any span) always exists for any selection and
 * any Region counts, which is the guarantee; a beam search over
 * foldings inside near-rectangular bounds usually beats it,
 * favouring compact World shapes and contact between
 * shortcut-connected Worlds (chain gates, wormhole, sealed
 * unlocks, pearl branch, Bleak return). Candidates are generated
 * once per selection + screen-shape bucket and cached; scoring
 * them against the exact aspect and hex-cell aspect is cheap, so
 * toggling Worlds, resizing the drawer and rotating all re-solve
 * live without re-searching on every frame. */
export interface HexCellCoord { col:number; row:number }
export interface HexArrangement {
  /** One cell per Region, in Region-sequence order. */
  cells:HexCellCoord[]; cols:number; rows:number; method:string;
  /** Occupied fraction of the bounding grid; enclosed empty cells. */
  fill:number; holes:number;
  perimeter:number; worldPerimeter:number;
  /** Weighted shortcut/chain World pairs in contact, of those
   * whose both Worlds are selected. */
  desiredWeight:number; desiredTotal:number;
  contacts:[number,number][];
  /** Path quality of the folded sequence: summed direction-change
   * cost between consecutive cell steps (0 = straight on,
   * 1 = full reversal). Sharp folds make the Journey double back
   * across cells it just crossed, so the solver prices them. */
  turnCost:number;
  /** Bounding size in cell units, for aspect scoring. */
  widthUnits:number; heightUnits:number;
  score:number; shapeScore:number;
}
type HexCandidate = Omit<HexArrangement,"score"|"shapeScore">;
/** World pairs that want to touch. Derived from the edge graph
 * (2026-12-31), not hardcoded: cross-World route-to chain gates,
 * wormhole-labelled edges, sealed unlocks, returns/revisits,
 * branch/merge entries and shortcut-to edges each contribute
 * weight, so editing the graph re-weights the solver. The static
 * list remains only as the empty-graph fallback. */
const DESIRED_WORLD_CONTACTS:[number,number,number][]=[
  [1,2,10],[2,3,10],[3,4,10],[4,5,14],[5,6,10],[6,7,10],
  [7,8,14],[9,10,14],[2,9,8],[3,9,8],[2,7,10],[6,8,8]];
export type DesiredContact=[number,number,number,string];
const worldNumOfRecord=(r:Rec):number=>{
  if(r.type==="Area") return worldNumOf(r.title);
  if(r.type==="Zone")
    return worldNumOf(ZONE_AREA[canonicalRegionName(r.title)]
      ??broadAreaOf(r));
  return worldNumOf(broadAreaOf(r));
};
export function desiredWorldContacts(records:Rec[],edges:Edge[]):DesiredContact[]{
  const byId=new Map(records.map(r=>[r.id,r]));
  const acc=new Map<string,{a:number;b:number;w:number;labels:Set<string>}>();
  const add=(a:number,b:number,w:number,label:string)=>{
    if(!a||!b||a===b) return;
    const lo=Math.min(a,b), hi=Math.max(a,b);
    const key=`${lo}|${hi}`;
    const cur=acc.get(key)??{a:lo,b:hi,w:0,labels:new Set<string>()};
    cur.w=Math.min(18,cur.w+w); cur.labels.add(label);
    acc.set(key,cur);
  };
  for(const e of edges){
    const ra=byId.get(e.fromId), rb=byId.get(e.toId);
    if(!ra||!rb) continue;
    const a=worldNumOfRecord(ra), b=worldNumOfRecord(rb);
    if(!a||!b||a===b) continue;
    if(/wormhole/i.test(e.label)||/wormhole/i.test(e.id))
      add(a,b,10,"wormhole");
    else if(e.kind==="unlocks") add(a,b,8,"sealed unlock");
    else if(e.kind==="shortcut-to") add(a,b,8,"shortcut");
    else if(e.kind==="revisit-from") add(a,b,8,"return");
    else if(e.kind==="branch-of"||e.kind==="merges-into")
      add(a,b,8,"branch entry");
    else if(e.kind==="route-to"){
      if(Math.abs(a-b)===1) add(a,b,10,"chain gate");
      else if(rb.extra?.plannedWorld!==true
        &&ra.extra?.plannedWorld===true) add(a,b,8,"return");
      else add(a,b,8,"cross-World route");
    }
  }
  if(!acc.size)
    return DESIRED_WORLD_CONTACTS.map(([a,b,w])=>[a,b,w,"fallback"]);
  return [...acc.values()]
    .sort((x,y)=>x.a-y.a||x.b-y.b)
    .map(({a,b,w,labels})=>[a,b,w,[...labels].join(" + ")] as DesiredContact);
}
const HEX_DIRS:[number,number][]=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const hexAxial=(col:number,row:number):[number,number]=>
  [col,row-Math.floor(col/2)];
const hexOffset=(q:number,r:number):[number,number]=>
  [q,r+Math.floor(q/2)];
const hexCellKey=(col:number,row:number)=>(col+64)*256+(row+64);
function hexArrangementMetrics(cells:HexCellCoord[],seq:number[],
    nums:number[],counts:number[],method:string,
    shape:TileShape="hexagon",
    desiredContacts:readonly (readonly [number,number,number] | DesiredContact)[]
      =DESIRED_WORLD_CONTACTS):HexCandidate{
  const owner=new Map<number,number>();
  cells.forEach((c,i)=>owner.set(hexCellKey(c.col,c.row),seq[i]!));
  const contacts=new Map<number,number>();
  const worldInternal=new Map<number,number>();
  let minCol=Infinity,maxCol=-Infinity,minRow=Infinity,maxRow=-Infinity;
  let minY=Infinity,maxY=-Infinity;
  cells.forEach((c,i)=>{
    minCol=Math.min(minCol,c.col); maxCol=Math.max(maxCol,c.col);
    minRow=Math.min(minRow,c.row); maxRow=Math.max(maxRow,c.row);
    const y=shape==="hexagon"?c.row+(Math.abs(c.col)%2)*0.5:c.row;
    minY=Math.min(minY,y); maxY=Math.max(maxY,y);
    const w=seq[i]!;
    for(const [dc,dr] of tileDirs(shape,c.col,c.row)){
      const ow=owner.get(hexCellKey(c.col+dc,c.row+dr));
      if(ow===undefined) continue;
      if(ow===w) worldInternal.set(w,(worldInternal.get(w)??0)+1);
      else { const k=Math.min(w,ow)*64+Math.max(w,ow);
        contacts.set(k,(contacts.get(k)??0)+1); }
    }
  });
  let internal=0; for(const v of worldInternal.values()) internal+=v/2;
  let cross=0; for(const v of contacts.values()) cross+=v/2;
  const desired=desiredContacts.filter(([a,b])=>
    nums.includes(a)&&nums.includes(b));
  const cols=cells.length?maxCol-minCol+1:0;
  const rows=cells.length?maxRow-minRow+1:0;
  /* Enclosed holes: empty bounding-grid cells unreachable from
   * outside the cluster through empty cells. */
  let holes=0;
  if(cells.length&&cells.length<cols*rows){
    const seen=new Set<number>(), stack:[number,number][]=[];
    for(let c=minCol-1;c<=maxCol+1;c++) stack.push([c,minRow-1],[c,maxRow+1]);
    for(let r=minRow;r<=maxRow;r++) stack.push([minCol-1,r],[maxCol+1,r]);
    while(stack.length){
      const [c,r]=stack.pop()!, k=hexCellKey(c,r);
      if(seen.has(k)||owner.has(k)
        ||c<minCol-1||c>maxCol+1||r<minRow-1||r>maxRow+1) continue;
      seen.add(k);
      for(const [dc,dr] of tileDirs(shape,c,r)) stack.push([c+dc,r+dr]);
    }
    for(let c=minCol;c<=maxCol;c++) for(let r=minRow;r<=maxRow;r++)
      if(!owner.has(hexCellKey(c,r))&&!seen.has(hexCellKey(c,r))) holes++;
  }
  /* Turn cost along the folded sequence, from cell-centre steps. */
  const centreOf=(c:HexCellCoord):[number,number]=>
    shape==="hexagon"?[c.col*(1-HEX_CHAMFER_FRAC),c.row+(Math.abs(c.col)%2)*0.5]
    :shape==="triangle"?[c.col*0.5,c.row]:[c.col,c.row];
  let turnCost=0;
  for(let i=2;i<cells.length;i++){
    const [ax,ay]=centreOf(cells[i-2]!),[bx,by]=centreOf(cells[i-1]!),
      [cx,cy]=centreOf(cells[i]!);
    const v1=[bx-ax,by-ay],v2=[cx-bx,cy-by];
    const l1=Math.hypot(v1[0]!,v1[1]!)||1,l2=Math.hypot(v2[0]!,v2[1]!)||1;
    const cos=Math.max(-1,Math.min(1,
      (v1[0]!*v2[0]!+v1[1]!*v2[1]!)/(l1*l2)));
    turnCost+=(1-cos)/2;
  }
  return {cells,cols,rows,method,turnCost,
    fill:cols&&rows?cells.length/(cols*rows):0,holes,
    perimeter:TILE_SIDES[shape]*cells.length-2*(internal+cross),
    worldPerimeter:nums.reduce((sum,w,i)=>
      sum+TILE_SIDES[shape]*(counts[i]??0)-(worldInternal.get(w)??0),0),
    desiredWeight:desired.reduce((sum,[a,b,w])=>
      sum+(contacts.has(a*64+b)?w:0),0),
    desiredTotal:desired.reduce((sum,p)=>sum+p[2],0),
    contacts:[...contacts.keys()].map(k=>
      [Math.floor(k/64),k%64] as [number,number]),
    widthUnits:cells.length?tileWidthUnits(shape,maxCol-minCol+1):0,
    heightUnits:cells.length?maxY-minY+1:0};
}
/** Snake folding: the guaranteed arrangement. Row snake spans
 * `span` columns; column snake spans `span` rows. Consecutive
 * cells always share an edge, whatever the Region counts. */
function hexSnakeCells(n:number,span:number,mode:"row"|"col"):HexCellCoord[]{
  const cells:HexCellCoord[]=[];
  if(mode==="row"){
    const rows=Math.ceil(n/span);
    for(let row=0;row<rows;row++){
      const cols=Array.from({length:span},(_,i)=>i);
      if(row%2) cols.reverse();
      for(const col of cols) if(cells.length<n) cells.push({col,row});
    }
  }else{
    const cols=Math.ceil(n/span);
    for(let col=0;col<cols;col++){
      const rows=Array.from({length:span},(_,i)=>i);
      if(col%2) rows.reverse();
      for(const row of rows) if(cells.length<n) cells.push({col,row});
    }
  }
  return cells;
}
/** Square snake: rows or columns, consecutive cells share an
 * edge. Triangle strips: two bands (or two columns) threaded so
 * consecutive triangles share an edge — the guaranteed fallback
 * for triangles, whose lattice has no plain row snake (every
 * other row transition would meet only at a point). */
function tileSnakeCells(shape:TileShape,n:number,span:number,
    mode:"row"|"col"):HexCellCoord[]{
  if(shape==="hexagon") return hexSnakeCells(n,span,mode);
  if(shape==="square"){
    const cells:HexCellCoord[]=[];
    if(mode==="row"){ const rows=Math.ceil(n/span);
      for(let row=0;row<rows;row++){ const cols=Array.from({length:span},(_,i)=>i);
        if(row%2) cols.reverse();
        for(const col of cols) if(cells.length<n) cells.push({col,row}); } }
    else{ const cols=Math.ceil(n/span);
      for(let col=0;col<cols;col++){ const rows=Array.from({length:span},(_,i)=>i);
        if(col%2) rows.reverse();
        for(const row of rows) if(cells.length<n) cells.push({col,row}); } }
    return cells;
  }
  /* Two-band strip walker (2026-12-31 validator find: the old
   * hand-rolled row pattern repeated a cell every four —
   * (2,0) appeared twice — so triangle snakes overlapped).
   * Walk lattice neighbours inside the band, preferring the
   * base crossing (row mode) / horizontal crossing (col mode);
   * every step shares an exact edge and no cell repeats:
   * row: (0,1)(0,0)(1,0)(2,0)(2,1)(3,1)(4,1)(4,0)(5,0)…
   * col: (1,0)(0,0)(0,1)(1,1)(1,2)(0,2)(0,3)(1,3)… */
  const cells:HexCellCoord[]=[];
  const visited=new Set<string>();
  let cur:HexCellCoord=mode==="row"?{col:0,row:1}:{col:1,row:0};
  while(cells.length<n){
    cells.push(cur); visited.add(`${cur.col},${cur.row}`);
    if(cells.length>=n) break;
    const options=tileDirs("triangle",cur.col,cur.row)
      .map(([dc,dr])=>({col:cur.col+dc,row:cur.row+dr,dc,dr}))
      .filter(c=>!visited.has(`${c.col},${c.row}`)
        &&(mode==="row"?(c.row===0||c.row===1)&&(c.col>=0)
          :(c.col===0||c.col===1)&&(c.row>=0)));
    const next=mode==="row"
      ?options.find(c=>c.dr!==0)??options.sort((a,b)=>b.col-a.col)[0]
      :options.find(c=>c.dc!==0)??options.sort((a,b)=>b.row-a.row)[0];
    if(!next) break;
    cur={col:next.col,row:next.row};
  }
  return cells.slice(0,n);
}
/** Beam search over foldings of the Region sequence inside a
 * cols×rows bounding grid, starting at its top-left cell. Scoring
 * rewards desired World contacts, extra same-World adjacency
 * (compact World shapes) and hugging occupied cells/boundaries
 * (compact cluster, no holes); dead ends are pruned. Returns the
 * best few complete foldings, best first. Deterministic. */
function hexBeamFold(seq:number[],nums:number[],cols:number,rows:number,
    width:number,shape:TileShape="hexagon",
    desiredContacts:readonly (readonly [number,number,number] | DesiredContact)[]
      =DESIRED_WORLD_CONTACTS):HexCellCoord[][]{
  const n=seq.length, total=cols*rows;
  if(n<2||total>170||total<n) return [];
  const neighbours:number[][]=[];
  for(let row=0;row<rows;row++) for(let col=0;col<cols;col++){
    const ns:number[]=[];
    for(const [dc,dr] of tileDirs(shape,col,row)){
      const c=col+dc, rr=row+dr;
      if(c>=0&&c<cols&&rr>=0&&rr<rows) ns.push(rr*cols+c);
    }
    neighbours.push(ns);
  }
  const bits=Array.from({length:total},(_,i)=>1n<<BigInt(i));
  const pairIndex=new Map<number,number>(), pairWeight:number[]=[];
  for(const [a,b,w] of desiredContacts)
    if(nums.includes(a)&&nums.includes(b)){
      pairIndex.set(a*64+b,pairWeight.length); pairWeight.push(w); }
  interface BeamState { score:number; path:number[]; mask:bigint;
    owner:Int8Array; contacts:number }
  const owner0=new Int8Array(total); owner0[0]=seq[0]!;
  let states:BeamState[]=[{score:0,path:[0],mask:bits[0]!,
    owner:owner0,contacts:0}];
  for(let i=1;i<n;i++){
    const w=seq[i]!;
    const cand=new Map<bigint,{score:number;parent:BeamState;
      cell:number;mask:bigint;contacts:number}>();
    for(const st of states){
      const last=st.path[st.path.length-1]!;
      const prevCell=st.path[st.path.length-2];
      for(const nb of neighbours[last]!){
        if(st.mask&bits[nb]!) continue;
        let add=0, contacts=st.contacts;
        /* Path continuity: continuing in the same lattice
         * direction reads as a straight run of Regions; a sharp
         * fold doubles the Journey back across cells it just
         * crossed. Price the turn into the fold search itself,
         * not just the final candidate score. */
        if(prevCell!==undefined){
          const cx=(id:number)=>shape==="hexagon"
              ?(id%cols)*(1-HEX_CHAMFER_FRAC)
              :shape==="triangle"?(id%cols)*0.5:id%cols;
          const cy=(id:number)=>shape==="hexagon"
              ?Math.floor(id/cols)+((id%cols)%2)*0.5:Math.floor(id/cols);
          const v1=[cx(last)-cx(prevCell),cy(last)-cy(prevCell)];
          const v2=[cx(nb)-cx(last),cy(nb)-cy(last)];
          const l1=Math.hypot(v1[0]!,v1[1]!)||1,
            l2=Math.hypot(v2[0]!,v2[1]!)||1;
          const cos=(v1[0]!*v2[0]!+v1[1]!*v2[1]!)/(l1*l2);
          add+=cos*0.85;
        }
        for(const nn of neighbours[nb]!){
          const ow=st.owner[nn]!;
          if(!ow) continue;
          if(ow===w) add+=2.6;
          else {
            const pi=pairIndex.get(Math.min(w,ow)*64+Math.max(w,ow));
            if(pi!==undefined){
              if(!(contacts>>pi&1)){ add+=pairWeight[pi]!*0.55; contacts|=1<<pi; }
              else add+=pairWeight[pi]!*0.04;
              add+=0.5;
            }else if(Math.abs(w-ow)===1) add+=0.5;
            /* Contact between Worlds with no chain/shortcut
             * relationship interleaves unrelated zones — the
             * tessellation still has to fill, but prefer those
             * shared edges to be chain/shortcut borders. */
            else add-=0.22;
          }
        }
        let free=0;
        for(const x of neighbours[nb]!)
          if(x!==nb&&!(st.mask&bits[x]!)) free++;
        if(i<n-1&&free===0) continue;
        add+=(TILE_SIDES[shape]-1-free)*0.30;
        const col=nb%cols, row=Math.floor(nb/cols);
        if(col===0||row===0||col===cols-1||row===rows-1) add+=0.16;
        /* Penalise sealing an empty cell into a hole. */
        for(const nn of neighbours[nb]!){
          if(st.owner[nn]) continue;
          let blocked=TILE_SIDES[shape]-neighbours[nn]!.length;
          for(const x of neighbours[nn]!)
            if(st.owner[x]||x===nb) blocked++;
          if(blocked>=(shape==="triangle"?3:TILE_SIDES[shape]-1)) add-=2.5;
        }
        const mask=st.mask|bits[nb]!;
        const key=(mask<<6n)|BigInt(nb);
        const val={score:st.score+add,parent:st,cell:nb,mask,contacts};
        const prev=cand.get(key);
        if(!prev||val.score>prev.score) cand.set(key,val);
      }
    }
    const top=[...cand.values()].sort((a,b)=>b.score-a.score).slice(0,width);
    states=top.map(v=>{
      const owner=v.parent.owner.slice(); owner[v.cell]=w;
      return {score:v.score,path:[...v.parent.path,v.cell],
        mask:v.mask,owner,contacts:v.contacts};
    });
    if(!states.length) break;
  }
  return states.filter(s=>s.path.length===n)
    .map(s=>s.path.map(id=>({col:id%cols,row:Math.floor(id/cols)})));
}
const hexCandidateCache=new Map<string,HexCandidate[]>();
function hexArrangementCandidates(nums:number[],counts:number[],
    bucketAspect:number,shape:TileShape="hexagon",
    desiredContacts:readonly (readonly [number,number,number] | DesiredContact)[]
      =DESIRED_WORLD_CONTACTS):HexCandidate[]{
  const seq:number[]=[];
  nums.forEach((w,i)=>{ for(let j=0;j<(counts[i]??0);j++) seq.push(w); });
  const n=seq.length, out:HexCandidate[]=[], seen=new Set<string>();
  const addOne=(cells:HexCellCoord[],method:string)=>{
    if(cells.length!==n) return null;
    const sig=cells.map(c=>`${c.col},${c.row}`).join(";");
    if(seen.has(sig)) return null;
    seen.add(sig);
    const cand=hexArrangementMetrics(cells,seq,nums,counts,method,shape,desiredContacts);
    out.push(cand);
    return cand;
  };
  /* Rotated/reflected copies of every folding: the beam search
   * starts at the bounding grid's top-left, which pins World 1
   * to a corner and only ever explores one orientation of each
   * shape. Lattice rotations preserve adjacency, contacts, fill,
   * holes, perimeters and turn cost exactly — only the bounding
   * size changes — so transformed candidates derive from the
   * base metrics instead of recomputing them (recomputing made
   * candidate generation ~6x slower and froze How to read). */
  const add=(cells:HexCellCoord[],method:string)=>{
    if(cells.length!==n) return;
    const normalise=(cs:HexCellCoord[])=>{
      /* Hexagon offset coordinates: shifting columns by an odd
       * amount flips column parity and breaks edge adjacency
       * (neighbours become diagonals), so shift by an even
       * column count only — min col lands on 0 or 1. */
      const mc=Math.min(...cs.map(c=>c.col)),
        mr=Math.min(...cs.map(c=>c.row));
      /* Triangles: shifting by an odd col+row flips every
       * cell's orientation parity and breaks base adjacency, so
       * keep the shift parity even (min col lands on 0 or 1). */
      const shiftCol=(shape==="hexagon"&&Math.abs(mc)%2===1)
        ||(shape==="triangle"&&Math.abs(mc+mr)%2===1)?mc-1:mc;
      return cs.map(c=>({col:c.col-shiftCol,row:c.row-mr})); };
    const base=addOne(normalise(cells),method);
    if(!base||shape==="triangle"||n<3) return;
    const addTransformed=(cs:HexCellCoord[])=>{
      const norm=normalise(cs);
      const sig=norm.map(c=>`${c.col},${c.row}`).join(";");
      if(seen.has(sig)) return;
      seen.add(sig);
      const cols=Math.max(...norm.map(c=>c.col))
        -Math.min(...norm.map(c=>c.col))+1;
      const rows=Math.max(...norm.map(c=>c.row))
        -Math.min(...norm.map(c=>c.row))+1;
      const ys=norm.map(c=>shape==="hexagon"
        ?c.row+(Math.abs(c.col)%2)*0.5:c.row);
      out.push({...base,cells:norm,cols,rows,
        widthUnits:tileWidthUnits(shape,cols),
        heightUnits:Math.max(...ys)-Math.min(...ys)+1});
    };
    if(shape==="square"){
      let cur=cells;
      for(let k=0;k<3;k++){
        cur=cur.map(c=>({col:c.row,row:-c.col}));
        addTransformed(cur); }
      addTransformed(cells.map(c=>({col:-c.col,row:c.row})));
      return;
    }
    let cur=cells;
    for(let k=0;k<5;k++){
      cur=cur.map(c=>{ const [q,r]=hexAxial(c.col,c.row);
        const [cc,rr]=hexOffset(q+r,-q); return {col:cc,row:rr}; });
      addTransformed(cur);
    }
  };
  if(shape==="triangle"){
    add(tileSnakeCells(shape,n,2,"row"),"snake");
    add(tileSnakeCells(shape,n,2,"col"),"snake");
  }else{
    /* Snake spans near the screen-shape bucket's ideal, plus the
     * extremes as the guarantee. Every span × every rotation was
     * ~1,200 metric evaluations at Place resolution — seconds of
     * solver time for foldings no aspect would ever pick. */
    const ba=Math.max(0.2,Math.min(5,bucketAspect||1));
    const spans=new Set([1,n]);
    for(const ideal of [Math.sqrt(n*ba),Math.sqrt(n/ba)])
      for(let span=Math.max(1,Math.floor(ideal/3));
          span<=Math.min(n,Math.ceil(ideal*3));span++) spans.add(span);
    for(const span of spans){
      add(tileSnakeCells(shape,n,span,"row"),"snake");
      add(tileSnakeCells(shape,n,span,"col"),"snake");
    }
  }
  if(n>=6){
    /* Fold inside the two near-rectangular bounds whose shape best
     * matches the screen-shape bucket at a nominal cell aspect
     * (the exact cell aspect is scored later, per cols knob). */
    const nominal=Math.max(0.65,Math.min(1.6,Math.sqrt(bucketAspect||1)));
    const rects:{cols:number;rows:number;fill:number;err:number}[]=[];
    for(let cols=1;cols<=n;cols++) for(let rows=1;rows<=n;rows++){
      if(cols*rows<n) continue;
      const fill=n/(cols*rows);
      if(fill<(shape==="triangle"?0.62:0.78)) continue;
      const natural=(tileWidthUnits(shape,cols)*nominal)
        /tileHeightUnits(shape,cols,rows);
      rects.push({cols,rows,fill,
        err:Math.abs(Math.log(natural/(bucketAspect||1)))});
    }
    rects.sort((a,b)=>a.err-b.err||b.fill-a.fill);
    const width=shape==="triangle"?(n>24?320:260)
      :n>40?32:n>24?48:n>14?96:192;
    for(const rect of rects.slice(0,n>40?2:3))
      for(const cells of hexBeamFold(seq,nums,rect.cols,rect.rows,width,shape,desiredContacts)
          .slice(0,8))
        add(cells,`folded ${rect.cols}×${rect.rows}`);
  }
  return out;
}
/** Solve the perfect tessellation for a selection of Worlds
 * (numbers + Region counts, in order) at a screen aspect and
 * hex-cell aspect. Always returns an arrangement: the snake
 * fallback guarantees one for any selection. */
export function solveHexArrangement(nums:number[],counts:number[],
    aspect:number,cellAspect:number,
    shape:TileShape="hexagon",
    desiredContacts:readonly (readonly [number,number,number] | DesiredContact)[]
      =DESIRED_WORLD_CONTACTS):HexArrangement{
  const n=counts.reduce((sum,c)=>sum+c,0);
  if(!n) return {cells:[],cols:0,rows:0,method:"none",fill:0,holes:0,
    perimeter:0,worldPerimeter:0,desiredWeight:0,desiredTotal:0,
    contacts:[],turnCost:0,widthUnits:0,heightUnits:0,score:0,shapeScore:0};
  const targetAspect=aspect>0?aspect:1;
  const bucket=Math.round(Math.log2(targetAspect)*2)/2;
  const cacheKey=`${nums.join(",")}|${counts.join(",")}|${bucket}|${shape}|${desiredContacts.map(d=>d.join(":")).join(",")}`;
  let candidates=hexCandidateCache.get(cacheKey);
  if(!candidates){
    candidates=hexArrangementCandidates(nums,counts,Math.pow(2,bucket),shape,desiredContacts);
    if(hexCandidateCache.size>24) hexCandidateCache.clear();
    hexCandidateCache.set(cacheKey,candidates);
  }
  const ca=cellAspect>0?cellAspect:1;
  let best:HexArrangement|null=null;
  for(const cand of candidates){
    const natural=(cand.widthUnits*ca)/Math.max(0.5,cand.heightUnits);
    const v=natural/targetAspect;
    const shapeScore=(1-cand.fill)*2.2+cand.holes*60
      +cand.worldPerimeter*0.022+cand.perimeter*0.008
      +cand.turnCost*0.05
      -cand.desiredWeight*0.09
      +0.35*Math.abs(Math.log(ca/1.05))
      +(cand.method.startsWith("folded")?0.015:0)
      +((cand.cells[0]?.col??0)+(cand.cells[0]?.row??0))*0.01;
    let aspectScore=4*Math.abs(Math.log(v));
    if(v<0.75) aspectScore+=6*Math.abs(Math.log(v/0.75));
    if(v>tileMaxV(shape))
      aspectScore+=6*Math.abs(Math.log(v/tileMaxV(shape)));
    const score=shapeScore+aspectScore;
    if(!best||score<best.score) best={...cand,score,shapeScore};
  }
  return best!;
}
interface SizedRegion { name:string; nodes:Rec[]; sealed:boolean; chain:string;
  stageCount:number }
/** One hexagon cell at the effective resolution: a World (1), a
 * Region (2) or a Place with its Steps (3). Nodes before a
 * Region's first Place (the fork) form their own Place cell. */
interface SizedUnit { name:string; nodes:Rec[];
  kind:"world"|"region"|"place";
  worldNum:number; worldName:string; planned:boolean;
  regionName:string; regionIndex:number; recordId?:string;
  sealed:boolean; chain:string; stageCount:number;
  rows:number; colsR:number; topCoef:number; bottomCoef:number;
  cell:HexCellCoord;
  /** Resolution 1 only: the World's Regions as stacked bands
   * partitioning the World cell, each with its own serpentine.
   * Region outlines fitted around placed nodes overlapped and
   * stacked (nest tier 2's bands filled those outlines, so the
   * bands stacked too); a partition cannot overlap. */
  groups?:{name:string; regionIndex:number; nodes:Rec[];
    rows:number; colsR:number}[] }
interface SizedWorld { num:number; name:string; planned:boolean; chain:string;
  regions:SizedRegion[]; units:SizedUnit[]; col:number; gridRow:number }
interface SizedLayout { worlds:SizedWorld[]; units:SizedUnit[];
  hexRes:1|2|3; boundsW:number;
  hCoef:number; constH:number; gridRows:number; gridCols:number;
  /** The one hexagon cell size for this display: every cell at
   * the effective resolution is this hexagon, sized from the
   * fullest unit. cellHCoef is its height before the fit's
   * vertical scale v. */
  cellW:number; cellHCoef:number;
  arrangement:HexArrangement;
  /** Tessellation origin: leftmost cell column, and topmost cell
   * y-offset in cell heights (row + half for odd columns). */
  originCol:number; originYOffset:number }
/** onlyWorlds (1-based World numbers, the top-bar multi-select):
 * size and tessellate just the selected Worlds, so toggling a
 * World re-solves the perfect arrangement for the new selection
 * and it reflows to the whole map rectangle. One selected World
 * fills the screen on its own; All tessellates all ten. Numbers —
 * and therefore rainbow colours — are preserved.
 *
 * hexRes is the EFFECTIVE hexagon resolution (see
 * effectiveHexRes): 1 = one hexagon per World (Regions drawn as
 * outlines inside it), 2 = one per Region (World border traced
 * around the union), 3 = one per Place (Region and World borders
 * traced around their unions). The solver always folds the unit
 * sequence grouped by World, so consecutive units — and chain
 * Worlds at their gates — share exact edges at every resolution.
 *
 * `cols` is the hex-cell aspect knob: the target column count in a
 * typical 15-node unit. Each unit's rows/columns balance around
 * it (a fuller unit gets proportionally more columns), and the
 * one shared cell size follows the fullest unit — its width from
 * the widest row (rows near the flat top/bottom are narrower than
 * the cell, hence the 0.72 usable fraction), its height from the
 * most turning rows. Turning the knob up makes wider, shorter
 * hexagons; down, narrower, taller ones — which is how the fit
 * matches the map rectangle's aspect. */
function sizedWorlds(records:Rec[], edges:Edge[], cols:number,
  onlyWorlds?:readonly number[], aspect?:number,
  hexRes:1|2|3=2, shape:TileShape="hexagon",
  grouping:PlaceGrouping="stage-section"):SizedLayout{
  const allSpecs=worldSpecs(records,edges);
  const wanted=onlyWorlds?.length?new Set(onlyWorlds):null;
  const specs=wanted?allSpecs.filter(spec=>wanted.has(spec.num)):allSpecs;
  const spur=spurSequence(records); const spurZone=spur[0]?regionOf(spur[0]):undefined;
  const topCoef=hexRes===3?58:REGION_TOP;
  const baseBottom=hexRes===3?46:REGION_BOTTOM;
  let maxColsR=1, maxHCoef=topCoef+baseBottom;
  let regionCursor=0;
  const worlds:SizedWorld[]=specs.map(spec=>{
    const units:SizedUnit[]=[];
    const pushUnit=(u:Omit<SizedUnit,"rows"|"colsR"|"topCoef"|"bottomCoef"|"cell">)=>{
      const n=Math.max(1,u.nodes.length);
      /* Resolution 3 (2026-12-30 fix): one path section per cell,
       * balanced — at most two rows, never one cell crammed with
       * three rows while its neighbours carry one (World 1's
       * Operating Theatre did exactly that). The cols knob does
       * not reflow res-3 cells, so their positioning is stable
       * while the slider/nest/shape controls move. */
      const target=hexRes===3?Math.ceil(n/(n<=4?1:2))
        :Math.max(1,Math.min(n,Math.round(cols*Math.sqrt(n/15))));
      let rows=hexRes===3?(n<=4?1:2):Math.ceil(n/target);
      let colsR=Math.ceil(n/rows);
      /* Resolution 1: size the World cell from its Region bands
       * (each band serpentines like a Region cell, plus pill
       * headroom), not from one serpentine over the whole World. */
      let groups=u.groups;
      if(groups?.length){
        groups=groups.map(g=>{
          const gn=Math.max(1,g.nodes.length);
          const gt=Math.max(1,Math.min(gn,
            Math.round(cols*Math.sqrt(gn/15))));
          const gr=Math.ceil(gn/gt);
          return {...g,rows:gr,colsR:Math.ceil(gn/gr)}; });
        rows=groups.reduce((s,g)=>s+g.rows,0);
        colsR=Math.max(...groups.map(g=>g.colsR));
      }
      maxColsR=Math.max(maxColsR,colsR);
      const bottomCoef=spur.length&&spurZone===u.regionName&&hexRes!==3
        ?132:baseBottom;
      const groupHead=groups?.length?(groups.length-1)*64:0;
      maxHCoef=Math.max(maxHCoef,
        topCoef+(rows-1)*ROW_PITCH+bottomCoef+groupHead);
      units.push({...u,groups,rows,colsR,topCoef,bottomCoef,
        cell:{col:0,row:0}});
    };
    if(hexRes===1){
      pushUnit({name:spec.name,kind:"world",
        nodes:spec.regions.flatMap(r=>r.nodes),
        worldNum:spec.num,worldName:spec.name,planned:spec.planned,
        regionName:spec.regions[0]?.name??spec.name,
        regionIndex:regionCursor,sealed:false,chain:spec.chain,
        groups:spec.regions.map((r,i)=>({name:r.name,
          regionIndex:regionCursor+i,nodes:r.nodes,rows:1,colsR:1})),
        stageCount:spec.regions.reduce((n,r)=>n+r.stageCount,0)});
      regionCursor+=spec.regions.length;
    }else{
      for(const region of spec.regions){
        if(hexRes===2){
          pushUnit({name:region.name,kind:"region",nodes:region.nodes,
            worldNum:spec.num,worldName:spec.name,planned:spec.planned,
            regionName:region.name,regionIndex:regionCursor,
            sealed:region.sealed,chain:region.chain,
            stageCount:region.stageCount});
        }else{
          /* Resolution 3 units are Place sections (2026-12-30
           * fix, Dayne: World 1 at res 3 "should change to 3
           * hexagons and have one path section per hexagon, but
           * it makes 5 and puts 1 path in 4 and 3 in the 1"):
           * consecutive Places visited in the same Stage share
           * one cell — one Stage stretch of path per cell — so
           * World 1 is 3 cells (Transit 0.1's three Places,
           * Transit 0.2's Rainbow Bloom, Surgery's Operating
           * Theatre), not 5. A Place crossing a Stage boundary
           * keeps its Steps in its own cell. Nodes before a
           * Region's first Place (the fork) form their own cell. */
          let cur:Rec[]=[]; let curPlaces:Rec[]=[];
          let curStage:string|null=null;
          const flush=()=>{ if(!cur.length) return;
            pushUnit({name:curPlaces.length
                ?curPlaces.map(pl=>pl.title).join(" + ")
                :cur[0]!.title,
              kind:"place",nodes:cur,worldNum:spec.num,
              worldName:spec.name,planned:spec.planned,
              regionName:region.name,regionIndex:regionCursor,
              recordId:curPlaces[0]?.id,
              sealed:region.sealed,chain:region.chain,
              stageCount:new Set(cur.map(r=>r.stage)
                .filter(Boolean)).size});
            cur=[]; curPlaces=[]; curStage=null; };
          for(const node of region.nodes){
            if(grouping==="per-place"){
              /* Per-Place mode (explicit opt-in): each Destination
               * starts a new Place cell and its child Steps belong
               * to it; a Crossroad starts its own explicit cell;
               * pre-Place nodes form their own cell. Stage never
               * merges Places here. */
              if(node.type==="Destination"||node.type==="Crossroad"){
                flush(); curStage=node.stage;
              }
            }else if(node.type==="Destination"
              &&(curStage===null||node.stage!==curStage
                ||!curPlaces.length)){
              if(curPlaces.length||curStage!==null) flush();
              curStage=node.stage;
            }
            if(node.type==="Destination") curPlaces.push(node);
            cur.push(node);
          }
          flush();
          if(!region.nodes.length)
            pushUnit({name:region.name,kind:"place",nodes:[],
              worldNum:spec.num,worldName:spec.name,
              planned:spec.planned,regionName:region.name,
              regionIndex:regionCursor,sealed:region.sealed,
              chain:region.chain,stageCount:0});
        }
        regionCursor++;
      }
    }
    return {num:spec.num,name:spec.name,planned:spec.planned,chain:spec.chain,
      regions:spec.regions,units,col:0,gridRow:0};
  });
  const units=worlds.flatMap(w=>w.units);
  const cellW=Math.max(220,
    (maxColsR*LINE_DX+2*REGION_PAD)/TILE_USABLE[shape]);
  const cellHCoef=maxHCoef;
  const arrangement=solveHexArrangement(worlds.map(w=>w.num),
    worlds.map(w=>w.units.length),aspect??1,cellW/cellHCoef,shape,
    desiredWorldContacts(records,edges));
  let cellIndex=0;
  let originCol=Infinity, originYOffset=Infinity;
  let maxCol=-Infinity, maxYOffset=-Infinity;
  for(const world of worlds){
    let worldCol=Infinity, worldRow=Infinity;
    for(const unit of world.units){
      const cell=arrangement.cells[cellIndex++]??{col:0,row:0};
      unit.cell=cell;
      worldCol=Math.min(worldCol,cell.col);
      worldRow=Math.min(worldRow,cell.row);
      originCol=Math.min(originCol,cell.col);
      maxCol=Math.max(maxCol,cell.col);
      const y=shape==="hexagon"
        ?cell.row+(Math.abs(cell.col)%2)*0.5:cell.row;
      originYOffset=Math.min(originYOffset,y);
      maxYOffset=Math.max(maxYOffset,y);
    }
    world.col=worldCol===Infinity?0:worldCol;
    world.gridRow=worldRow===Infinity?0:worldRow;
  }
  if(!worlds.length){ originCol=0; originYOffset=0; maxCol=0; maxYOffset=0; }
  const unionW=tileWidthUnits(shape,maxCol-originCol+1)*cellW;
  const boundsW=unionW+2*BOUNDS_PAD_X;
  /* Bounds height = hCoef·v + constH: the tessellation's cell
   * rows scale with v; label-pill clearance does not. */
  const hCoef=(maxYOffset-originYOffset+1)*cellHCoef;
  const constH=2*BOUNDS_PAD_Y;
  return {worlds,units,hexRes,boundsW,hCoef,constH,
    gridRows:arrangement.rows,gridCols:arrangement.cols,
    cellW,cellHCoef,arrangement,originCol,originYOffset};
}
const fitCache=new WeakMap<Rec[],WeakMap<Edge[],Map<string,JourneyFit>>>();
export function journeyFit(records:Rec[], edges:Edge[], cols:number=SERP_COLS,
  aspect?:number, onlyWorlds?:readonly number[], hexRes:1|2|3=2,
  shape:TileShape="hexagon",
  grouping:PlaceGrouping="stage-section"):JourneyFit{
  let byEdges=fitCache.get(records);
  if(!byEdges){ byEdges=new WeakMap(); fitCache.set(records,byEdges); }
  let byKey=byEdges.get(edges);
  if(!byKey){ byKey=new Map(); byEdges.set(edges,byKey); }
  const cacheKey=`${cols}|${aspect??""}|${onlyWorlds?.join(",")??""}|${hexRes}|${shape}|${grouping}`;
  const hit=byKey.get(cacheKey); if(hit) return hit;
  const out=journeyFitUncached(records,edges,cols,aspect,onlyWorlds,hexRes,shape,grouping);
  byKey.set(cacheKey,out); return out;
}
function journeyFitUncached(records:Rec[], edges:Edge[], cols:number,
  aspect:number|undefined, onlyWorlds?:readonly number[],
  hexRes:1|2|3=2, shape:TileShape="hexagon",
  grouping:PlaceGrouping="stage-section"):JourneyFit{
  const vNatural=1;
  const sized=sizedWorlds(records,edges,cols,onlyWorlds,aspect,hexRes,shape,grouping);
  const {boundsW,hCoef,constH,worlds,arrangement}=sized;
  if(!worlds.length||!hCoef)
    return {bounds:{x:0,y:0,w:240,h:240},v:vNatural,vRequired:vNatural,
      vNatural,arrangementScore:0,shapeScore:0};
  /* bounds.h = hCoef·v + constH (label-pill clearance). The fit
   * bounds are the whole tessellation — or, with onlyWorlds, just
   * the toggled selection's tessellation — filling both axes
   * either way. v stretches every hexagon vertically by the same
   * affine map, so the tessellation stays perfect at any v. */
  const vRequired=aspect&&aspect>0?(boundsW/aspect-constH)/hCoef:vNatural;
  const v=Math.max(0.75,Math.min(tileMaxV(shape),vRequired));
  return {bounds:{x:0,y:-BOUNDS_PAD_Y,w:boundsW,h:hCoef*v+constH},
    v,vRequired,vNatural,
    arrangementScore:arrangement.score,shapeScore:arrangement.shapeScore};
}
/** Bounds of the nested map at a given hex-cell aspect (and target
 * aspect, when fitting to a rectangle): the whole tessellation,
 * label-pill clearance included. */
export function journeyBounds(records:Rec[], edges:Edge[], cols:number=SERP_COLS,
  aspect?:number, onlyWorlds?:readonly number[], hexRes:1|2|3=2,
  shape:TileShape="hexagon",
  grouping:PlaceGrouping="stage-section"):Rect{
  return journeyFit(records,edges,cols,aspect,onlyWorlds,hexRes,shape,grouping).bounds;
}

/** Hex-cell aspect whose required vertical stretch sits closest to
 * natural (v=1, hexagons at their authored proportions), heavily
 * penalising aspects whose stretch would clamp (clamping
 * letterboxes one axis), and favouring the better tessellation
 * (compact Worlds, shortcut contacts) when stretches are close.
 * Shared by MapView's fit and the layout checks so they can never
 * disagree. */
export function chooseFitCols(records:Rec[], edges:Edge[], aspect:number,
  onlyWorlds?:readonly number[], hexRes:1|2|3=2,
  shape:TileShape="hexagon",
  grouping:PlaceGrouping="stage-section"):number{
  let best=SERP_COLS,bestScore=Infinity;
  /* Wider knob range at the coarser/finer resolutions: World
   * units hold ~4× a Region's nodes, Place units ~⅕. */
  const [lo,hi]=hexRes===1?[3,16]:hexRes===3?[2,14]:[2,10];
  for(let c=lo;c<=hi;c++){
    const f=journeyFit(records,edges,c,aspect,onlyWorlds,hexRes,shape,grouping);
    let score=Math.abs(Math.log(f.vRequired/f.vNatural))
      +0.45*f.shapeScore;
    if(f.vRequired<0.75) score+=3*Math.abs(Math.log(f.vRequired/0.75));
    if(f.vRequired>tileMaxV(shape))
      score+=3*Math.abs(Math.log(f.vRequired/tileMaxV(shape)));
    if(score<bestScore-1e-9){ bestScore=score; best=c; } }
  return best;
}

/** The shared edge between two cell polygons, if any: a segment
 * of A that appears reversed (same endpoints) in B. Exact for
 * lattice cells; null when the cells only meet at a point or not
 * at all. */
export function sharedEdgeBetween(a:Pt[],b:Pt[]):[Pt,Pt]|null{
  const key=(p:Pt)=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  const bEdges=new Set<string>();
  for(let i=0;i<b.length;i++)
    bEdges.add(`${key(b[i]!)}>${key(b[(i+1)%b.length]!)}`);
  for(let i=0;i<a.length;i++){
    const p=a[i]!, q=a[(i+1)%a.length]!;
    if(bEdges.has(`${key(q)}>${key(p)}`)) return [p,q];
  }
  return null;
}
/** All real adjacencies among unit cell polygons. Edge-map based:
 * every directed edge is registered once; a reversed twin is a
 * contact. O(total edges), no pairwise scan. */
export function cellContactsFromPolys(polys:Pt[][]):CellContact[]{
  const key=(p:Pt)=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  const seen=new Map<string,{unit:number;a:Pt;b:Pt}>();
  const out:CellContact[]=[];
  polys.forEach((poly,unit)=>{
    for(let i=0;i<poly.length;i++){
      const a=poly[i]!, b=poly[(i+1)%poly.length]!;
      const rev=`${key(b)}>${key(a)}`;
      const twin=seen.get(rev);
      if(twin&&twin.unit!==unit){
        out.push({fromUnit:twin.unit,toUnit:unit,
          sharedEdge:[twin.a,twin.b],
          midpoint:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}});
        seen.delete(rev);
      }else seen.set(`${key(a)}>${key(b)}`,{unit,a,b});
    }
  });
  return out;
}
/** Longest shared boundary segment between two container
 * polygons (World borders are unions of cell edges, so touching
 * Worlds share whole cell edges, possibly several collinear
 * ones). Returns the longest single shared segment + midpoint,
 * or null when the polygons do not touch — the honest test for
 * "connect at the common boundary vs draw an arc", replacing
 * the old distance-only heuristic. */
export function sharedBoundaryBetween(a:Pt[],b:Pt[]):
    {segment:[Pt,Pt];midpoint:Pt;length:number}|null{
  const key=(p:Pt)=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  const bEdges=new Map<string,[Pt,Pt]>();
  for(let i=0;i<b.length;i++){
    const p=b[i]!, q=b[(i+1)%b.length]!;
    bEdges.set(`${key(p)}>${key(q)}`,[p,q]);
  }
  let best:{segment:[Pt,Pt];midpoint:Pt;length:number}|null=null;
  for(let i=0;i<a.length;i++){
    const p=a[i]!, q=a[(i+1)%a.length]!;
    if(!bEdges.has(`${key(q)}>${key(p)}`)) continue;
    const length=Math.hypot(q.x-p.x,q.y-p.y);
    if(!best||length>best.length)
      best={segment:[p,q],length,
        midpoint:{x:(p.x+q.x)/2,y:(p.y+q.y)/2}};
  }
  return best;
}
/** Constrained band allocation (2026-12-31): partition a parent
 * span into `weights`-proportional segments with gaps, NEVER
 * exceeding the parent. When room is insufficient the gaps
 * shrink first (to zero), then segment widths scale down —
 * no minimum width/height may push a band outside its parent
 * (the old Math.max(60)/Math.max(30)/Math.max(4) minimums did).
 * Returns segment [start,width] pairs inside [x0,x1]. */
export function allocateBand(x0:number,x1:number,weights:number[],
    desiredGap:number):{start:number;width:number;gap:number}[]{
  const span=Math.max(0,x1-x0);
  const n=weights.length;
  if(!n) return [];
  const total=weights.reduce((s,w)=>s+Math.max(0,w),0)||1;
  /* Gap budget: at most a quarter of the span in total. */
  const gap=n>1?Math.min(Math.max(0,desiredGap),span/(4*(n-1))):0;
  const usable=Math.max(0,span-gap*(n-1));
  let cursor=x0;
  return weights.map(w=>{
    const width=usable*Math.max(0,w)/total;
    const seg={start:cursor,width,gap};
    cursor+=width+gap;
    return seg;
  });
}

/** Deterministic nested layout. The selected Worlds' Regions form
 * one perfect hexagon tessellation (solveHexArrangement): each
 * Region ONE dashed hexagon around its Places and Steps, sharing
 * exact edges with its neighbours, and each World border traced
 * around the union of its Region hexagons exactly. Steps run in
 * turning rows inside their hexagon, justified to its width at
 * that row's height. A Region's first row starts on whichever
 * side the previous Region's line exited, so the gate connector
 * across the shared hex edge stays short. Fork branches offset
 * above/below their row; the deferred spur sits in its own
 * hexagon's bottom padding; off-Journey Steps beside their
 * Place/branch; checkpoints flagged ahead of their Place;
 * World/Region anchors at their label pill, Stage anchors at
 * their first step; everything else (concept records, tap detail)
 * orbits its parent or grids below — drawn on neither map row.
 * Stored x/y is never read. */
const layoutCache=new WeakMap<Rec[],WeakMap<Edge[],Map<string,NestedLayout>>>();
export function nestedLayout(records:Rec[], edges:Edge[], cols:number=SERP_COLS,
  aspect?:number, onlyWorlds?:readonly number[], hexRes:1|2|3=2,
  shape:TileShape="hexagon",
  grouping:PlaceGrouping="stage-section"):NestedLayout{
  let byEdges=layoutCache.get(records);
  if(!byEdges){ byEdges=new WeakMap(); layoutCache.set(records,byEdges); }
  let byKey=byEdges.get(edges);
  if(!byKey){ byKey=new Map(); byEdges.set(edges,byKey); }
  const cacheKey=`${cols}|${aspect??""}|${onlyWorlds?.join(",")??""}|${hexRes}|${shape}|${grouping}`;
  const hit=byKey.get(cacheKey); if(hit) return hit;
  const out=nestedLayoutUncached(records,edges,cols,aspect,onlyWorlds,hexRes,shape,grouping);
  /* Cap the cache: drawer-resize frames mint a new aspect each frame,
   * and stale geometries are worthless once superseded. */
  if(byKey.size>24) byKey.clear();
  byKey.set(cacheKey,out); return out;
}
function nestedLayoutUncached(records:Rec[], edges:Edge[], cols:number,
  aspect:number|undefined, onlyWorlds?:readonly number[],
  hexRes:1|2|3=2, shape:TileShape="hexagon",
  grouping:PlaceGrouping="stage-section"):NestedLayout{
  const pos=new Map<string,Pt>(); const byId=new Map(records.map(r=>[r.id,r]));
  const trail=trailSequence(records,edges);
  const seq=mapSequence(records,edges);
  const spur=spurSequence(records); const spurZone=spur[0]?regionOf(spur[0]):undefined;
  const meta=new Map<string,TrailMeta>();
  const worlds:ContainerRect[]=[]; const regions:ContainerRect[]=[];
  const seqIndex=new Map(seq.map((r,i)=>[r.id,i]));
  /* Vertical pitch: natural pitch is 1 (hexagons at their authored
   * proportions). When an aspect is given (fit mode), v is solved
   * so the bounds aspect matches the map rectangle exactly — every
   * hexagon stretches vertically by the same affine map, so the
   * tessellation stays perfect and the fit fills the screen on
   * both axes instead of letterboxing. See journeyFit. Hexagons
   * are one uniform size in every World; a World with fewer
   * Regions has a shorter border, not stretched hexagons. */
  const v=journeyFit(records,edges,cols,aspect,onlyWorlds,hexRes,shape,grouping).v;
  const sized=sizedWorlds(records,edges,cols,onlyWorlds,aspect,hexRes,shape,grouping);
  const {boundsW,gridRows,gridCols,cellW,cellHCoef,arrangement,
    originCol,originYOffset}=sized;
  const cellH=cellHCoef*v;
  const cellOrigin=(cell:HexCellCoord):Pt=>({
    x:BOUNDS_PAD_X+(cell.col-originCol)*cellW
      *(shape==="hexagon"?1-HEX_CHAMFER_FRAC:shape==="triangle"?0.5:1),
    y:((shape==="hexagon"
      ?cell.row+(Math.abs(cell.col)%2)*0.5:cell.row)
      -originYOffset)*cellH});
  const units:ContainerRect[]=[];
  /* Region containers first (meta.region indexes them): at
   * resolution 2 a Region IS its hexagon cell; at 3 its border is
   * traced around the union of its Place hexagons; at 1 it is an
   * outline inside its World hexagon, fitted around its nodes
   * once they are placed (placeholder poly until then). */
  const unitPolys=sized.units.map(unit=>{
    const o=cellOrigin(unit.cell);
    return tileCellPoly(shape,o.x,o.y,cellW,cellH,
      unit.cell.col,unit.cell.row);
  });
  /* Units belong to Regions by identity (regionIndex), never by
   * name matching: two Regions sharing a name used to union each
   * other's cells, stacking identical outlines and pills. */
  let regionGlobalIndex=0;
  sized.worlds.forEach(spec=>{
    for(const region of spec.regions){
      const myIndex=regionGlobalIndex++;
      const regionUnits=sized.units
        .map((u,i)=>({u,poly:unitPolys[i]!}))
        .filter(({u})=>u.regionIndex===myIndex);
      const own=hexRes===1
        ?sized.units.map((u,i)=>({u,poly:unitPolys[i]!}))
          .filter(({u})=>u.worldNum===spec.num)
        :regionUnits;
      const poly=hexRes===1?own[0]!.poly
        :unionOutline(own.map(({poly})=>poly));
      const rb=polyBBox(poly);
      const idx=region.nodes.map(r=>seqIndex.get(r.id)??0);
      const firstUnit=own[0]?.u;
      regions.push({kind:"region",name:region.name,
        world:spec.name,x:rb.x,y:rb.y,w:rb.w,h:rb.h,poly,
        pillX:rb.x+rb.w/2,pillY:hexRes===3?rb.y:rb.y+30,
        hexCol:hexRes===2?firstUnit?.cell.col:undefined,
        hexRow:hexRes===2?firstUnit?.cell.row:undefined,
        from:idx.length?Math.min(...idx):0,
        to:idx.length?Math.max(...idx):0,
        entryDir:1,rows:1,
        planned:spec.planned||undefined,
        sealed:region.sealed||undefined,chain:region.chain||undefined,
        stageCount:region.stageCount});
    }
  });
  /* Real adjacency gates (2026-12-31): CellContacts derived from
   * the actual cell polygons — an edge of one cell that appears
   * reversed in another is their shared edge, and its midpoint
   * is the gate. This replaces the old bbox-centre midpoint
   * (which only lies on the shared edge for symmetric cells and
   * was duplicated in App.tsx segRoute). Consecutive units with
   * no contact are flagged invalidAdjacency instead of getting a
   * long connector. Each unit's serpentine orientation is chosen
   * so its first node sits near the entry gate and its last near
   * the exit gate. */
  const contacts=cellContactsFromPolys(unitPolys);
  const contactByPair=new Map(contacts.map(c=>
    [`${c.fromUnit}|${c.toUnit}`,c]));
  const contactBetween=(a:number,b:number):CellContact|undefined=>
    contactByPair.get(`${a}|${b}`)??contactByPair.get(`${b}|${a}`);
  const invalidAdjacency:{fromUnit:number;toUnit:number}[]=[];
  for(let i=0;i+1<sized.units.length;i++)
    if(!contactBetween(i,i+1))
      invalidAdjacency.push({fromUnit:i,toUnit:i+1});
  const gateBetween=(i:number):Pt|null=>
    contactBetween(i,i+1)?.midpoint??null;
  let unitCursor=0;
  sized.worlds.forEach(spec=>{
    /* Unit hexagon cells exactly as solved, then the World
     * border: the union outline of those cells, no offset (at
     * resolution 1 the single cell IS the World hexagon). */
    const cells=spec.units.map(unit=>{
      const o=cellOrigin(unit.cell);
      return tileCellPoly(shape,o.x,o.y,cellW,cellH,
        unit.cell.col,unit.cell.row);
    });
    const borderPoly=unionOutline(cells);
    let wFrom=Infinity,wTo=-Infinity,firstEntryDir=1;
    spec.units.forEach((unit,ui)=>{
      const globalUnit=unitCursor++;
      const o=cellOrigin(unit.cell);
      const cellX=o.x, cellY=o.y;
      const poly=cells[ui]!;
      const ub=polyBBox(poly);
      const idx=unit.nodes.map(r=>seqIndex.get(r.id)??0);
      const unitRect:ContainerRect={kind:unit.kind,name:unit.name,
        world:spec.name,region:unit.regionName,recordId:unit.recordId,
        x:ub.x,y:ub.y,w:ub.w,h:ub.h,poly,
        pillX:cellX+cellW/2,pillY:cellY+30,
        hexCol:unit.cell.col,hexRow:unit.cell.row,
        from:idx.length?Math.min(...idx):0,
        to:idx.length?Math.max(...idx):0,
        entryDir:1,rows:unit.rows,
        planned:spec.planned||undefined,
        sealed:unit.sealed||undefined,chain:unit.chain||undefined,
        stageCount:unit.stageCount,
        num:unit.kind==="world"?spec.num:undefined,
        regionCount:unit.kind==="world"?spec.regions.length:undefined};
      const unitIndex=units.length;
      units.push(unitRect);
      /* Place one serpentine (a whole unit, or one Region band
       * inside a resolution-1 World cell) with the orientation
       * whose first/last nodes land closest to the entry/exit
       * gates. exitY-only scoring (Region bands) prefers ending
       * low in the band; the next band then aligns to that exit. */
      const placeSerpentine=(nodes:Rec[],rows:number,colsR:number,
          rect:ContainerRect,topInset:number,bottomInset:number,
          entryGate:Pt|null,exitGate:Pt|null,exitY:number|null,
          regionIndex:number,rowOffset:number)=>{
        const pitch=rows>1
          ?(rect.h-topInset-bottomInset)/(rows-1):ROW_PITCH*v;
        const triUp=shape==="triangle"
          &&(unit.cell.col+unit.cell.row)%2===0;
        const rowY=(physicalRow:number)=>{
          if(shape!=="triangle")
            return rows>1?rect.y+topInset+physicalRow*pitch
              :rect.y+rect.h/2;
          if(rows===1) return rect.y+rect.h*0.5;
          const f=(physicalRow+0.5)/rows;
          const biased=triUp?Math.pow(f,0.72):1-Math.pow(1-f,0.72);
          return rect.y+rect.h*(0.16+0.68*biased);
        };
        const nodeAt=(within:number,entryDir:number,flipY:boolean)=>{
          const logicalRow=Math.floor(within/colsR),
            inRow=within%colsR;
          const dir=entryDir*(logicalRow%2===0?1:-1);
          const rowCount=Math.min(colsR,nodes.length-logicalRow*colsR);
          const physicalRow=flipY?rows-1-logicalRow:logicalRow;
          const y=rowY(physicalRow);
          const span=containerSpanAt(rect,y);
          const pad=Math.min(REGION_PAD,(span.x1-span.x0)*0.18);
          const x0=span.x0+pad, x1=span.x1-pad;
          const dx=(x1-x0)/Math.max(1,rowCount);
          const col=dir>0?inRow:rowCount-1-inRow;
          return {q:{x:x0+dx/2+col*dx,y} as Pt,dir,rowCount,dx,col,
            physicalRow};
        };
        let best={entryDir:1,flipY:false,score:Infinity};
        if(nodes.length){
          for(const entryDir of [1,-1]) for(const flipY of [false,true]){
            const first=nodeAt(0,entryDir,flipY).q;
            const last=nodeAt(nodes.length-1,entryDir,flipY).q;
            let score=flipY?2:0;
            score+=entryGate
              ?Math.hypot(first.x-entryGate.x,first.y-entryGate.y)
              :(flipY?rect.h*0.35:0)+(entryDir<0?rect.w*0.15:0);
            if(exitGate)
              score+=Math.hypot(last.x-exitGate.x,last.y-exitGate.y);
            else if(exitY!==null) score+=Math.max(0,exitY-last.y);
            if(score<best.score) best={entryDir,flipY,score};
          }
        }
        let firstPos:Pt|null=null,lastPos:Pt|null=null;
        nodes.forEach((r,within)=>{
          const at=nodeAt(within,best.entryDir,best.flipY);
          pos.set(r.id,at.q);
          if(within===0) firstPos=at.q;
          lastPos=at.q;
          meta.set(r.id,{region:regionIndex,unit:unitIndex,
            row:rowOffset+at.physicalRow,col:at.col,dir:at.dir,
            colsR:at.rowCount,dx:at.dx});
          const si=seqIndex.get(r.id)!;
          wFrom=Math.min(wFrom,si); wTo=Math.max(wTo,si);
        });
        return {entryDir:best.entryDir,firstPos,lastPos};
      };
      const entryGate=globalUnit>0?gateBetween(globalUnit-1):null;
      const exitGate=gateBetween(globalUnit);
      if(unit.groups?.length){
        /* Resolution 1: Regions partition the World cell into
         * stacked bands (proportional to their row counts), each
         * band its own serpentine and outline — no fitted
         * outlines overlapping or stacking, and nest tier 2's
         * segment band fills exactly one partition band. The
         * stack reverses when the entry/exit gates favour it
         * (entered from below, leaving upward), so the first and
         * last Regions sit beside their gates instead of across
         * the cell from them. */
        const totalRows=Math.max(1,unit.rows);
        /* Partition the actual usable interior: insets shrink
         * with the cell so the partition can never invert or
         * exceed the World cell, however flat the fit stretches. */
        const topInsetAll=Math.min(34*v,cellH*0.22);
        const bottomInsetAll=Math.min(26*v,cellH*0.18);
        const contentTop=cellY+topInsetAll;
        const contentBottom=Math.max(contentTop,cellY+cellH-bottomInsetAll);
        const normalCost=(entryGate?entryGate.y-cellY:0)
          +(exitGate?(cellY+cellH)-exitGate.y:0);
        const reverseCost=(entryGate?(cellY+cellH)-entryGate.y:0)
          +(exitGate?exitGate.y-cellY:0);
        const reversed=unit.groups.length>1
          &&reverseCost<normalCost-cellH*0.15;
        const displayOrder=unit.groups.map((_,i)=>i);
        if(reversed) displayOrder.reverse();
        const bandGeom=new Map<number,{bandY:number;bandH:number;
          rowOffset:number}>();
        let cursorY=contentTop, cursorRow=0;
        for(const gi of displayOrder){
          const group=unit.groups[gi]!;
          const bandH=(contentBottom-contentTop)*group.rows/totalRows;
          bandGeom.set(gi,{bandY:cursorY,bandH,rowOffset:cursorRow});
          cursorY+=bandH; cursorRow+=group.rows;
        }
        let prevLast:Pt|null=null;
        unit.groups.forEach((group,gi)=>{
          const {bandY,bandH,rowOffset}=bandGeom.get(gi)!;
          const isLast=gi===unit.groups!.length-1;
          /* Band rect inside the cell: intersect the cell spans
           * at the band's top, middle and bottom so chamfered
           * corners never leave the hexagon. */
          const spans=[bandY+Math.min(6,bandH/4),bandY+bandH/2,
            bandY+bandH-Math.min(6,bandH/4)]
            .map(y=>containerSpanAt(unitRect,y));
          const rawX0=Math.max(...spans.map(s=>s.x0));
          const rawX1=Math.min(...spans.map(s=>s.x1));
          /* Constrained allocation: the side inset shrinks with
           * the available span; the band never exceeds the cell
           * interior (a minimum width here used to push narrow
           * triangle bands outside their World cell). */
          const sideInset=Math.min(8,Math.max(0,(rawX1-rawX0)/8));
          const bx0=rawX0+sideInset;
          const bx1=Math.max(bx0,rawX1-sideInset);
          const chamfer=Math.max(0,Math.min(36,(bx1-bx0)/5,bandH/3));
          const bandPoly:Pt[]=[
            {x:bx0+chamfer,y:bandY},{x:bx1-chamfer,y:bandY},
            {x:bx1,y:bandY+chamfer},{x:bx1,y:bandY+bandH-chamfer},
            {x:bx1-chamfer,y:bandY+bandH},{x:bx0+chamfer,y:bandY+bandH},
            {x:bx0,y:bandY+bandH-chamfer},{x:bx0,y:bandY+chamfer}];
          const bandRect:ContainerRect={...unitRect,kind:"region",
            name:group.name,x:bx0,y:bandY,w:bx1-bx0,h:bandH,
            poly:bandPoly,pillX:(bx0+bx1)/2,pillY:bandY,
            rows:group.rows};
          const regionRect=regions[group.regionIndex];
          if(regionRect){
            regionRect.poly=bandPoly;
            regionRect.x=bx0; regionRect.y=bandY;
            regionRect.w=bx1-bx0; regionRect.h=bandH;
            regionRect.pillX=(bx0+bx1)/2; regionRect.pillY=bandY;
            regionRect.rows=group.rows;
          }
          const topInset=Math.min(64*v,bandH*0.34);
          const bottomInset=Math.min(30*v,bandH*0.2);
          const placed=placeSerpentine(group.nodes,group.rows,
            group.colsR,bandRect,topInset,bottomInset,
            gi===0?entryGate:prevLast,
            isLast?exitGate:{x:(bx0+bx1)/2,
              y:reversed?bandY:bandY+bandH},
            null,
            group.regionIndex,rowOffset);
          if(regionRect) regionRect.entryDir=placed.entryDir;
          if(gi===0){ unitRect.entryDir=placed.entryDir;
            if(ui===0) firstEntryDir=placed.entryDir; }
          prevLast=placed.lastPos;
        });
      }else{
        const placed=placeSerpentine(unit.nodes,unit.rows,unit.colsR,
          unitRect,unit.topCoef*v,unit.bottomCoef*v,
          entryGate,exitGate,null,unit.regionIndex,0);
        unitRect.entryDir=placed.entryDir;
        if(ui===0) firstEntryDir=placed.entryDir;
        const regionRect=regions[unit.regionIndex];
        if(regionRect&&hexRes!==1){
          if(unitRect.from===regionRect.from)
            regionRect.entryDir=placed.entryDir;
          regionRect.rows=Math.max(regionRect.rows,unit.rows);
        }
      }
    });
    const stageTotal=spec.regions.reduce((n,r)=>n+r.stageCount,0);
    const wb=borderPoly.length?polyBBox(borderPoly)
      :{x:BOUNDS_PAD_X,y:0,w:cellW,h:cellH};
    worlds.push({kind:"world",name:spec.name,world:spec.name,
      x:wb.x,y:wb.y,w:wb.w,h:wb.h,poly:borderPoly,
      pillX:wb.x+wb.w/2,pillY:wb.y,
      from:wFrom===Infinity?0:wFrom,to:wTo<0?0:wTo,
      entryDir:firstEntryDir,rows:spec.regions.length,
      planned:spec.planned||undefined,chain:spec.chain||undefined,
      num:spec.num,col:spec.col,gridRow:spec.gridRow,
      regionCount:spec.regions.length,stageCount:stageTotal,
      pctOfAverage:Math.round(stageTotal/10.25*100)});
  });
  const places=hexRes===3?units:[];
  /* Bounds are the tessellation plus label-pill clearance. The
   * whole arrangement is inside the bounds, so a fit displays
   * every selected World at once, edge to edge. */
  const bounds:Rect={x:0,y:worlds.length?-BOUNDS_PAD_Y:0,w:boundsW,
    h:worlds.length?sized.hCoef*v+sized.constH:240};
  const dirOf=(id:string)=>meta.get(id)?.dir??1;
  /* Clamp a point's x inside its Region hexagon at its height, so
   * branches/expansions/checkpoints never cross a slanted side. */
  const clampInRegion=(id:string,x:number,y:number)=>{ const m=meta.get(id);
    if(!m) return x; const g=regions[m.region]!;
    const span=containerSpanAt(g,y);
    const pad=Math.min(20,(span.x1-span.x0)*0.2);
    return Math.max(span.x0+pad,Math.min(span.x1-pad,x)); };
  // Fork branches: rose above the line, pearl below it, both between
  // the fork and the next trail step, inside their Region hexagon.
  // 1A rejoins at the arrival resolve; 1B does not merge — it exits
  // below toward Stage 2B.
  for(const e of edges.filter(e=>e.kind==="branch-of")){
    const fork=pos.get(e.fromId); if(!fork||pos.has(e.toId)) continue;
    const above=!/pearl/i.test(e.toId)&&!/pearl/i.test(e.label);
    const y=fork.y+(above?-46:48);
    pos.set(e.toId,{
      x:clampInRegion(e.fromId,
        fork.x+dirOf(e.fromId)*(meta.get(e.fromId)?.dx??LINE_DX)/2,y),
      y});
  }
  // Deferred spur: inside its own Region hexagon's bottom padding
  // (Spine Zone is in the Terrarium), dashed back to the step it was
  // deferred after — nested where it belongs, never a row of its
  // own and never a long diagonal across other containers.
  if(spur.length&&regions.length){
    /* In a toggled selection the spur belongs only to its own
     * World (Terrarium, World 3) — never to whichever Worlds are
     * shown. */
    const region=regions.find(r=>r.name===spurZone)
      ??(onlyWorlds?.length?undefined:regions[regions.length-1]!);
    if(region){
    const anchor=[...trail.slice(region.from,region.to+1)].reverse()
      .find(r=>r.order<spur[0]!.order)??trail[region.to]!;
    const ax=pos.get(anchor.id)?.x??CONTENT_X+LINE_DX/2;
    const sy=region.y+region.h-40;
    const span=containerSpanAt(region,sy);
    const lo=span.x0+REGION_PAD+LINE_DX/2;
    const hi=span.x1-REGION_PAD-LINE_DX/2-(spur.length-1)*LINE_DX;
    const startX=hi<lo?(span.x0+span.x1)/2-(spur.length-1)*LINE_DX/2
      :Math.max(lo,Math.min(hi,ax));
    spur.forEach((r,i)=>pos.set(r.id,{x:startX+i*LINE_DX,y:sy}));
    } }
  // Off-Journey Steps (1B arrival resolve below, Wonderland above):
  // beside their Place, on the side their branch runs, clamped
  // inside their Region hexagon's slanted sides.
  for(const r of records.filter(r=>r.extra?.offTrail===true).sort((a,b)=>a.order-b.order)){
    if(pos.has(r.id)) continue;
    const parent=byId.get(r.parentId); const pp=parent?pos.get(parent.id):undefined;
    const dir=parent?dirOf(parent.id):1;
    const below=/pearl/i.test(r.id);
    const fork=trail.find(t=>t.type==="Crossroad");
    const fp=fork?pos.get(fork.id):undefined;
    const fdir=fork?dirOf(fork.id):dir;
    const pdx=(parent?meta.get(parent.id)?.dx:undefined)??LINE_DX;
    const rawX=below&&fp?fp.x+fdir*(meta.get(fork!.id)?.dx??LINE_DX)*1.5:(pp?.x??CONTENT_X+LINE_DX/2)+dir*pdx/2;
    const baseY=below&&fp?fp.y:(pp?.y??REGION_TOP);
    const y=baseY+(below?48:-46);
    pos.set(r.id,{x:clampInRegion(below&&fork?fork.id:r.parentId,rawX,y),y});
  }
  // Checkpoints: flag ahead of their Place (opposite the Stage gate
  // pill behind it), inside the Region hexagon.
  for(const r of records.filter(r=>r.type==="Checkpoint")){
    const parent=byId.get(r.parentId); const pp=parent?pos.get(parent.id):undefined;
    if(pp){ const y=pp.y-48;
      pos.set(r.id,{x:clampInRegion(parent!.id,
        pp.x+dirOf(parent!.id)*52,y),y}); }
  }
  /* World label pills sit ON the World border. In a perfect
   * tessellation there is no empty margin around a World to put
   * its pill in, so each pill is placed at the clearest point on
   * its border: sampled along every boundary edge, scored against
   * Region pills, node positions, the fit bounds and text squeeze,
   * preferring the top of the World. The pill is opaque and
   * straddles the shared edge — a label tab on the border. */
  {
    const regionPills=regions.map(g=>{
      const label=`${g.sealed?"🔒":"◌"} ${g.name} · ${g.stageCount??"?"}S`;
      const w=Math.min(g.w-12,
        label.length*REGION_PILL_FONT_MAX*0.56+REGION_PILL_FONT_MAX*1.3);
      const h=REGION_PILL_FONT_MAX*1.55;
      return {x0:g.pillX-w/2,x1:g.pillX+w/2,y0:g.pillY-h/2,y1:g.pillY+h/2};
    });
    const nodePts=[...pos.values()];
    const placedWorldPills:{x0:number;x1:number;y0:number;y1:number}[]=[];
    for(const world of worlds){
      if(!world.poly.length) continue;
      const label=`${world.num??""} ${world.planned?"◇":"◎"} ${worldShortName(world.name)} · ${world.regionCount??"?"}R ${world.stageCount??"?"}S ${world.pctOfAverage??"?"}%`;
      const desiredW=label.length*WORLD_PILL_FONT_MAX*0.56
        +WORLD_PILL_FONT_MAX*1.3;
      const pillH=WORLD_PILL_FONT_MAX*1.55;
      const firstRegion=regions.find(g=>g.world===world.name);
      const anchor=firstRegion
        ?{x:firstRegion.x+firstRegion.w/2,y:firstRegion.y+firstRegion.h/2}
        :{x:world.x+world.w/2,y:world.y+world.h/2};
      let best={x:world.pillX,y:world.pillY}, bestScore=Infinity;
      const seenCand=new Set<string>();
      for(let i=0;i<world.poly.length;i++){
        const a=world.poly[i]!, b=world.poly[(i+1)%world.poly.length]!;
        for(const t of [0,0.125,0.25,0.375,0.5,0.625,0.75,0.875,1]){
          const cx=a.x+(b.x-a.x)*t, cy=a.y+(b.y-a.y)*t;
          const key=`${Math.round(cx)},${Math.round(cy)}`;
          if(seenCand.has(key)) continue;
          seenCand.add(key);
          /* The pill may straddle the border over neighbouring
           * Worlds; only the fit bounds cap its width. Squeeze is
           * penalised hard so edge candidates lose to interior
           * border points where the full label fits. */
          const allowedW=Math.min(desiredW,
            2*Math.max(0,Math.min(cx-bounds.x,bounds.x+bounds.w-cx))-12);
          const pillW=Math.max(80,allowedW);
          const x0=cx-pillW/2,x1=cx+pillW/2,y0=cy-pillH/2,y1=cy+pillH/2;
          let score=0;
          score+=Math.max(0,desiredW-allowedW)*0.6;
          score+=(cy-world.y)/Math.max(1,cellH)*16;
          score+=Math.hypot(cx-anchor.x,cy-anchor.y)*0.008;
          if(Math.abs(b.y-a.y)<1) score-=6;
          /* Covering a Region pill (or an already-placed World
           * pill) is the main label-overlap failure at whole-map
           * fit — penalise it hard enough that a clear border
           * point always wins over a merely nearer one. */
          for(const rp of [...regionPills,...placedWorldPills]){
            const ox=Math.min(x1,rp.x1)-Math.max(x0,rp.x0);
            const oy=Math.min(y1,rp.y1)-Math.max(y0,rp.y0);
            if(ox>0&&oy>0) score+=ox*oy*0.3+400;
          }
          for(const q of nodePts){
            if(q.x>x0-30&&q.x<x1+30&&q.y>y0-30&&q.y<y1+30){
              const dx=Math.max(x0-q.x,0,q.x-x1);
              const dy=Math.max(y0-q.y,0,q.y-y1);
              score+=900-Math.hypot(dx,dy)*12;
            }
          }
          if(x0<bounds.x) score+=(bounds.x-x0)*4;
          if(x1>bounds.x+bounds.w) score+=(x1-(bounds.x+bounds.w))*4;
          if(y0<bounds.y) score+=(bounds.y-y0)*4;
          if(y1>bounds.y+bounds.h) score+=(y1-(bounds.y+bounds.h))*4;
          if(score<bestScore){ bestScore=score; best={x:cx,y:cy}; }
        }
      }
      world.pillX=best.x; world.pillY=best.y;
      placedWorldPills.push({x0:best.x-desiredW/2,x1:best.x+desiredW/2,
        y0:best.y-pillH/2,y1:best.y+pillH/2});
    }
  }
  // Container anchors: World/Region records sit at their border's
  // label pill; single-Place inset Worlds at their Place; Stages at
  // their first step (the gate pill).
  for(const r of records){
    if(r.type==="Area"){
      const world=worlds.find(w=>w.name===displayWorldName(r.title));
      if(world) pos.set(r.id,{x:world.pillX,y:world.pillY});
      else { const t=trail.find(t=>t.area===r.title);
        if(t&&pos.has(t.id)) pos.set(r.id,{...pos.get(t.id)!}); }
    }else if(r.type==="Zone"){
      const region=regions.find(g=>g.name===canonicalRegionName(r.title)&&g.world===broadAreaOf(r));
      if(region) pos.set(r.id,{x:region.pillX,y:region.pillY});
    }else if(r.type==="Stage"){
      const t=seq.find(t=>t.stage===r.stage);
      if(t&&pos.has(t.id)) pos.set(r.id,{...pos.get(t.id)!});
    }
  }
  // Everything else orbits its parent (tap detail, concept records);
  // unparented records grid below the map. None of these are drawn
  // as gameplay nodes.
  const siblings=new Map<string,Rec[]>();
  const siblingIndex=new Map<string,number>();
  for(const r of records){ if(pos.has(r.id)) continue;
    const a=siblings.get(r.parentId)??[]; siblingIndex.set(r.id,a.length);
    a.push(r); siblings.set(r.parentId,a); }
  let grid=0;
  for(let pass=0;pass<8;pass++){
    for(const r of records){ if(pos.has(r.id)) continue;
      const parent=byId.get(r.parentId); const pp=parent?pos.get(parent.id):undefined;
      if(!pp){ if(pass===7){ pos.set(r.id,{x:CONTENT_X+LINE_DX/2+(grid%16)*LINE_DX,
          y:bounds.h+260+Math.floor(grid/16)*72}); grid++; } continue; }
      const idx=siblingIndex.get(r.id)??0;
      const ring=Math.floor(idx/8);
      const radius=44+ring*30;
      const ang=((idx%8)/8)*Math.PI*2-Math.PI/2+ring*0.4;
      pos.set(r.id,{x:Math.round(pp.x+Math.cos(ang)*radius),
        y:Math.round(pp.y+Math.sin(ang)*radius)}); } }
  return {pos,bounds,worlds,regions,units,places,hexRes,shape,grouping,
    contacts,invalidAdjacency,meta,seq,gridRows,gridCols,arrangement};
}
export function computeLayout(records:Rec[], edges:Edge[], cols:number=SERP_COLS):Map<string,Pt>{
  return nestedLayout(records,edges,cols).pos;
}

/* Smooth movement between configurations (2026-12-30, Dayne:
 * "animate the map moving between configurations smoothly").
 * blendLayouts interpolates two solved layouts at t (0 = from,
 * 1 = to): node positions, Region hexagon vertices, World border
 * polygons, pill centres and bounds all glide, so every map layer
 * derived from the layout moves together. Worlds/Regions/nodes
 * present in both glide across; entering ones grow out of their
 * own centre, leaving ones collapse into theirs (appended after
 * the target containers, so the target's meta indices stay valid
 * and the leaving Journey segments still draw while collapsing).
 * World borders have variable vertex counts, so both outlines are
 * resampled by direction from their centroid (farthest boundary
 * hit per angle) before interpolating — the border inflates/
 * deflates toward its new shape instead of twisting. Pure: the
 * caller drives t with requestAnimationFrame and an easing. */
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const lerpPt=(a:Pt,b:Pt,t:number):Pt=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)});
const centreOf=(c:Rect):Pt=>({x:c.x+c.w/2,y:c.y+c.h/2});
function resampleByAngle(poly:Pt[],centre:Pt,n=72):Pt[]{
  if(poly.length<3) return Array.from({length:n},()=>({...centre}));
  const out:Pt[]=[];
  for(let i=0;i<n;i++){
    const ang=(i/n)*Math.PI*2-Math.PI/2;
    const dx=Math.cos(ang), dy=Math.sin(ang);
    let best=0;
    for(let j=0;j<poly.length;j++){
      const a=poly[j]!, b=poly[(j+1)%poly.length]!;
      const ex=b.x-a.x, ey=b.y-a.y;
      const den=dx*ey-dy*ex;
      if(Math.abs(den)<1e-9) continue;
      const s=((a.x-centre.x)*ey-(a.y-centre.y)*ex)/den;
      const u=((a.x-centre.x)*dy-(a.y-centre.y)*dx)/den;
      if(s>best&&u>=-0.001&&u<=1.001) best=s;
    }
    out.push({x:centre.x+dx*best,y:centre.y+dy*best});
  }
  return out;
}
function blendContainer(from:ContainerRect|undefined,to:ContainerRect,t:number):ContainerRect{
  const tc=centreOf(to);
  const fc=from?centreOf(from):tc;
  const direct=from&&to.kind!=="world"
    &&from.poly.length===to.poly.length;
  const fromPoly=from
    ?(direct?from.poly:resampleByAngle(from.poly,fc))
    :to.poly.map(()=>({...tc}));
  const toPoly=direct?to.poly
    :from?resampleByAngle(to.poly,tc):to.poly;
  const n=Math.max(fromPoly.length,toPoly.length);
  const poly=Array.from({length:n},(_,i)=>lerpPt(
    fromPoly[Math.min(i,fromPoly.length-1)]!,
    toPoly[Math.min(i,toPoly.length-1)]!,t));
  return {...to,
    x:lerp(from?from.x:tc.x,to.x,t), y:lerp(from?from.y:tc.y,to.y,t),
    w:lerp(from?from.w:0,to.w,t), h:lerp(from?from.h:0,to.h,t),
    pillX:lerp(from?from.pillX:tc.x,to.pillX,t),
    pillY:lerp(from?from.pillY:tc.y,to.pillY,t),
    poly};
}
function collapseContainer(c:ContainerRect,t:number):ContainerRect{
  const cc=centreOf(c);
  const flat:ContainerRect={...c,x:cc.x,y:cc.y,w:0,h:0,
    pillX:cc.x,pillY:cc.y,poly:c.poly.map(()=>({...cc}))};
  return blendContainer(c,flat,t);
}
export function blendLayouts(from:NestedLayout,to:NestedLayout,t:number):NestedLayout{
  if(t<=0) return from;
  if(t>=1) return to;
  /* Blend validity (2026-12-31): interpolating cell polygons
   * between lattice-incompatible layouts (different resolution,
   * shape, grouping or unit set) creates gaps and positive-area
   * overlaps mid-frame. Two honest options only:
   *  - shared-lattice interpolation when both layouts have the
   *    same units in the same order: shared-edge endpoints are
   *    identical in both, so their interpolations stay identical
   *    and the tessellation remains exact at every t;
   *  - a short crossfade otherwise: node positions and bounds
   *    glide, container geometry swaps at the midpoint under an
   *    opacity dip (crossfade.t), so every drawn frame is one of
   *    the two valid layouts, never an invalid in-between. */
  const unitKeyOf=(c:ContainerRect)=>
    `${c.kind}|${c.world}|${c.region??""}|${c.recordId??c.name}`;
  const compatible=from.shape===to.shape&&from.hexRes===to.hexRes
    &&from.grouping===to.grouping
    &&from.units.length===to.units.length
    &&from.units.every((c,i)=>unitKeyOf(c)===unitKeyOf(to.units[i]!))
    &&from.worlds.length===to.worlds.length
    &&from.worlds.every((c,i)=>c.name===to.worlds[i]!.name);
  if(!compatible){
    const chosen=t<0.5?from:to;
    const pos=new Map<string,Pt>();
    for(const [id,q] of to.pos){
      const fq=from.pos.get(id);
      pos.set(id,fq?lerpPt(fq,q,t):q);
    }
    for(const [id,q] of from.pos)
      if(!pos.has(id)) pos.set(id,q);
    return {...chosen,pos,crossfade:{t},
      bounds:{x:lerp(from.bounds.x,to.bounds.x,t),
        y:lerp(from.bounds.y,to.bounds.y,t),
        w:lerp(from.bounds.w,to.bounds.w,t),
        h:lerp(from.bounds.h,to.bounds.h,t)}};
  }
  const regionKey=(c:ContainerRect)=>`${c.world}|${c.name}`;
  const fromRegions=new Map(from.regions.map(c=>[regionKey(c),c]));
  const toRegionKeys=new Set(to.regions.map(regionKey));
  const regions=to.regions.map(c=>blendContainer(fromRegions.get(regionKey(c)),c,t));
  const leavingRegionIndex=new Map<string,number>();
  for(const c of from.regions){
    if(toRegionKeys.has(regionKey(c))) continue;
    leavingRegionIndex.set(regionKey(c),regions.length);
    regions.push(collapseContainer(c,t));
  }
  const unitKey=(c:ContainerRect)=>
    `${c.kind}|${c.world}|${c.region??""}|${c.recordId??c.name}`;
  const fromUnits=new Map(from.units.map(c=>[unitKey(c),c]));
  const toUnitKeys=new Set(to.units.map(unitKey));
  const units=to.units.map(c=>blendContainer(fromUnits.get(unitKey(c)),c,t));
  for(const c of from.units)
    if(!toUnitKeys.has(unitKey(c))) units.push(collapseContainer(c,t));
  const places=(from.hexRes===3||to.hexRes===3)
    ?units.filter(c=>c.kind==="place"):[];
  const fromWorlds=new Map(from.worlds.map(c=>[c.name,c]));
  const toWorldNames=new Set(to.worlds.map(c=>c.name));
  const worlds=to.worlds.map(c=>blendContainer(fromWorlds.get(c.name),c,t));
  for(const c of from.worlds)
    if(!toWorldNames.has(c.name)) worlds.push(collapseContainer(c,t));
  const pos=new Map<string,Pt>();
  const meta=new Map<string,TrailMeta>();
  for(const [id,q] of to.pos){
    const fq=from.pos.get(id);
    if(fq) pos.set(id,lerpPt(fq,q,t));
    else{
      const m=to.meta.get(id);
      const g=m?to.regions[m.region]:undefined;
      pos.set(id,lerpPt(g?centreOf(g):q,q,t));
    }
  }
  for(const [id,m] of to.meta) meta.set(id,m);
  for(const [id,q] of from.pos){
    if(to.pos.has(id)) continue;
    const fm=from.meta.get(id);
    const g=fm?from.regions[fm.region]:undefined;
    pos.set(id,lerpPt(q,g?centreOf(g):q,t));
    if(fm&&g){
      const idx=leavingRegionIndex.get(regionKey(g));
      if(idx!==undefined) meta.set(id,{...fm,region:idx});
    }
  }
  return {pos,
    bounds:{x:lerp(from.bounds.x,to.bounds.x,t),
      y:lerp(from.bounds.y,to.bounds.y,t),
      w:lerp(from.bounds.w,to.bounds.w,t),
      h:lerp(from.bounds.h,to.bounds.h,t)},
    worlds,regions,units,places,hexRes:to.hexRes,shape:to.shape,
    grouping:to.grouping,
    contacts:cellContactsFromPolys(units.map(c=>c.poly)),
    invalidAdjacency:to.invalidAdjacency,
    meta,seq:to.seq,
    gridRows:to.gridRows,gridCols:to.gridCols,
    arrangement:to.arrangement};
}

export interface TessellationReport {
  ok:boolean; cellCount:number; expectedCells:number;
  duplicateCells:number; overlapPairs:number; maxOverlapArea:number;
  sharedEdgeMismatches:number; connected:boolean; holes:number;
  parentOutlineErrors:string[]; unitsInMultipleWorlds:number;
  triangleParityErrors:number; invalidAdjacency:number;
  detail:string;
}
const polyArea=(poly:Pt[]):number=>{
  let s=0;
  for(let i=0;i<poly.length;i++){
    const a=poly[i]!, b=poly[(i+1)%poly.length]!;
    s+=a.x*b.y-b.x*a.y;
  }
  return s/2;
};
/** Intersection area of two convex polygons (Sutherland–Hodgman;
 * every tile cell is convex). */
const convexOverlapArea=(a:Pt[],b:Pt[]):number=>{
  const orient=polyArea(b)>=0?1:-1;
  let subject=[...a];
  for(let i=0;i<b.length&&subject.length;i++){
    const p=b[i]!, q=b[(i+1)%b.length]!;
    const inside=(pt:Pt)=>orient*((q.x-p.x)*(pt.y-p.y)
      -(q.y-p.y)*(pt.x-p.x))>=-1e-9;
    const cross=(s:Pt,e:Pt)=>{
      const d1=(q.x-p.x)*(s.y-p.y)-(q.y-p.y)*(s.x-p.x);
      const d2=(q.x-p.x)*(e.y-p.y)-(q.y-p.y)*(e.x-p.x);
      const t=d1/(d1-d2||1e-12);
      return {x:s.x+(e.x-s.x)*t,y:s.y+(e.y-s.y)*t};
    };
    const next:Pt[]=[];
    for(let j=0;j<subject.length;j++){
      const cur=subject[j]!, prev=subject[(j+subject.length-1)%subject.length]!;
      if(inside(cur)){
        if(!inside(prev)) next.push(cross(prev,cur));
        next.push(cur);
      }else if(inside(prev)) next.push(cross(prev,cur));
    }
    subject=next;
  }
  return Math.abs(polyArea(subject));
};
/** Tessellation validator (2026-12-31): exact cell count against
 * the arrangement, no duplicate lattice cells, zero positive-area
 * overlap between cells, shared-edge endpoints matching for every
 * lattice neighbour pair, one connected cluster, no unintended
 * holes, each World/Region outline equal to the union boundary
 * of its cells (area equality + every outline edge lying on a
 * cell edge), each unit in exactly one World, and alternating
 * lattice parity for triangles. */
export function validateTessellation(layout:NestedLayout):TessellationReport{
  const units=layout.units;
  const expectedCells=layout.arrangement.cells.length;
  const latticeKeys=units.map(c=>`${c.hexCol},${c.hexRow}`);
  const duplicateCells=latticeKeys.length-new Set(latticeKeys).size;
  let overlapPairs=0, maxOverlapArea=0;
  const cellArea=units.length?Math.abs(polyArea(units[0]!.poly)):0;
  for(let i=0;i<units.length;i++) for(let j=i+1;j<units.length;j++){
    const a=units[i]!, b=units[j]!;
    if(a.x+a.w<b.x+0.5||b.x+b.w<a.x+0.5
      ||a.y+a.h<b.y+0.5||b.y+b.h<a.y+0.5) continue;
    const area=convexOverlapArea(a.poly,b.poly);
    if(area>Math.max(1,cellArea*0.001)){
      overlapPairs++; maxOverlapArea=Math.max(maxOverlapArea,area);
    }
  }
  /* Shared-edge endpoints: every lattice-neighbour pair must
   * share a full edge (identical endpoints, reversed). */
  const byLattice=new Map(units.map((c,i)=>
    [`${c.hexCol},${c.hexRow}`,i]));
  let sharedEdgeMismatches=0, triangleParityErrors=0;
  const adjacency=new Map<number,Set<number>>();
  units.forEach((c,i)=>{
    if(c.hexCol===undefined||c.hexRow===undefined) return;
    for(const [dc,dr] of tileDirs(layout.shape,c.hexCol,c.hexRow)){
      const j=byLattice.get(`${c.hexCol+dc},${c.hexRow+dr}`);
      if(j===undefined) continue;
      const set=adjacency.get(i)??new Set<number>();
      set.add(j); adjacency.set(i,set);
      if(j>i){
        if(!sharedEdgeBetween(c.poly,units[j]!.poly))
          sharedEdgeMismatches++;
        if(layout.shape==="triangle"){
          const o=units[j]!;
          if(((c.hexCol+c.hexRow)%2+2)%2
            ===(((o.hexCol??0)+(o.hexRow??0))%2+2)%2)
            triangleParityErrors++;
        }
      }
    }
  });
  let connected=units.length<=1;
  if(units.length>1){
    const seen=new Set([0]); const queue=[0];
    while(queue.length){
      const cur=queue.pop()!;
      for(const nb of adjacency.get(cur)??[])
        if(!seen.has(nb)){ seen.add(nb); queue.push(nb); }
    }
    connected=seen.size===units.length;
  }
  /* Parent outline = union boundary: outline area equals the
   * summed cell areas, and every outline edge is a cell edge. */
  const parentOutlineErrors:string[]=[];
  const edgeKey=(a:Pt,b:Pt)=>
    `${a.x.toFixed(1)},${a.y.toFixed(1)}>${b.x.toFixed(1)},${b.y.toFixed(1)}`;
  const checkParent=(name:string,poly:Pt[],cells:ContainerRect[])=>{
    if(!cells.length||poly.length<3) return;
    const cellEdges=new Set<string>();
    for(const c of cells) for(let i=0;i<c.poly.length;i++){
      cellEdges.add(edgeKey(c.poly[i]!,c.poly[(i+1)%c.poly.length]!));
      cellEdges.add(edgeKey(c.poly[(i+1)%c.poly.length]!,c.poly[i]!));
    }
    const outlineArea=Math.abs(polyArea(poly));
    const cellsArea=cells.reduce((s,c)=>s+Math.abs(polyArea(c.poly)),0);
    if(Math.abs(outlineArea-cellsArea)>Math.max(2,cellsArea*0.002))
      parentOutlineErrors.push(
        `${name} area ${Math.round(outlineArea)}≠cells ${Math.round(cellsArea)}`);
    for(let i=0;i<poly.length;i++){
      const a=poly[i]!, b=poly[(i+1)%poly.length]!;
      /* Union outlines may merge collinear cell edges into one
       * longer segment: accept an outline edge whose endpoints
       * both lie on cell edges and which is collinear with one. */
      if(cellEdges.has(edgeKey(a,b))) continue;
      const onCellEdge=(pt:Pt)=>cells.some(c=>pointInOrOnPoly(pt,c.poly));
      if(!(onCellEdge(a)&&onCellEdge(b)))
        parentOutlineErrors.push(`${name} outline edge off cells`);
    }
  };
  for(const w of layout.worlds)
    checkParent(`World ${w.name}`,w.poly,
      units.filter(u=>u.world===w.name));
  if(layout.hexRes!==1)
    for(const r of layout.regions)
      checkParent(`Region ${r.name}`,r.poly,
        units.filter(u=>u.world===r.world&&u.region===r.name));
  const worldNames=new Set(layout.worlds.map(w=>w.name));
  const unitsInMultipleWorlds=units
    .filter(u=>!worldNames.has(u.world)).length;
  const holes=layout.arrangement.holes;
  const ok=units.length===expectedCells&&duplicateCells===0
    &&overlapPairs===0&&sharedEdgeMismatches===0&&connected
    &&holes===0&&parentOutlineErrors.length===0
    &&unitsInMultipleWorlds===0&&triangleParityErrors===0
    &&layout.invalidAdjacency.length===0;
  return {ok,cellCount:units.length,expectedCells,duplicateCells,
    overlapPairs,maxOverlapArea,sharedEdgeMismatches,connected,
    holes,parentOutlineErrors,unitsInMultipleWorlds,
    triangleParityErrors,
    invalidAdjacency:layout.invalidAdjacency.length,
    detail:`${units.length}/${expectedCells} cells · overlaps ${overlapPairs}`
      +` · edge mismatches ${sharedEdgeMismatches} · holes ${holes}`
      +` · connected ${connected?"yes":"NO"}`
      +` · parent errors ${parentOutlineErrors.length}`
      +(parentOutlineErrors.length
        ?` (${parentOutlineErrors.slice(0,2).join("; ")})`:"")
      +` · invalid adjacency ${layout.invalidAdjacency.length}`};
}

/** Layout validation assertions, shown in the legend: Worlds and
 * Regions are nested outlines drawn once around their contents (no
 * repeated band rows), the Journey turns inside each Region in
 * Order, and only branches leave the line. */
export function layoutValidation(records:Rec[], edges:Edge[]):{label:string;ok:boolean;detail:string}[]{
  const layout=nestedLayout(records,edges); const pos=layout.pos;
  const byId=new Map(records.map(r=>[r.id,r]));
  const dests=records.filter(r=>r.type==="Destination").sort((a,b)=>a.order-b.order);
  const checks:{label:string;ok:boolean;detail:string}[]=[];
  const trail=trailSequence(records,edges);
  const orderBad=trail.filter((r,i)=>i>0&&r.order<trail[i-1]!.order);
  const gameplayRegions=layout.regions.filter(g=>!g.planned);
  const totalRows=gameplayRegions.reduce((n,g)=>n+g.rows,0);
  const turns=trail.filter((r,i)=>i>0
    &&layout.meta.get(r.id)!.region===layout.meta.get(trail[i-1]!.id)!.region
    &&layout.meta.get(r.id)!.row!==layout.meta.get(trail[i-1]!.id)!.row).length;
  checks.push({label:`One turning line inside the Region hexagons: straight rows justified to the hexagon's width at that height, U-turn inside its slanted side, back the other way (forward → back → forward)`,
    ok:orderBad.length===0&&turns===totalRows-gameplayRegions.length,
    detail:`${trail.length} steps in ${totalRows} rows across ${gameplayRegions.length} Regions, ${turns} turns, ${orderBad.length} out of Order`});
  const worldNames=layout.worlds.map(w=>w.name), regionNames=layout.regions.map(g=>g.name);
  const dupNames=[...worldNames,...regionNames]
    .filter((n,i,a)=>a.indexOf(n)!==i);
  /* World border around the hexagons: every Region hexagon's
   * vertices lie inside its World's traced border polygon. */
  const regionOutside=layout.regions.filter(g=>{ const w=layout.worlds
      .find(w=>w.name===g.world);
    return !w||g.poly.some(pt=>!pointInOrOnPoly(pt,w.poly)); });
  const stageRuns:string[]=[];
  for(const r of trail) if(stageRuns[stageRuns.length-1]!==r.stage) stageRuns.push(r.stage);
  checks.push({label:"Nested, drawn once: one border per World traced around its Region hexagons, one dashed hexagon per Region inside it — Dark World and The Dark Room appear exactly once, no repeated band rows",
    ok:dupNames.length===0&&regionOutside.length===0,
    detail:`Worlds ${worldNames.join(" → ")} · Regions ${regionNames.join(" → ")} · Stages ${stageRuns.map(stageCodeOfName).join(" → ")} (code pill at each gate)`});
  /* Perfect tessellation (2026-12-30): Regions are uniform
   * flat-top hexagon cells solved onto one hex lattice for the
   * current selection — unique cells (no overlaps), consecutive
   * Regions sharing an exact edge, no enclosed holes, World
   * borders traced around the union exactly, rows justified to
   * the hexagon's width at their height. */
  const hexSizes=new Set(layout.regions.map(g=>
    `${Math.round(g.w)}x${Math.round(g.h)}`));
  const nonHex=layout.regions.filter(g=>g.poly.length!==6);
  const cellKeys=layout.regions.map(g=>`${g.hexCol},${g.hexRow}`);
  const dupCells=cellKeys.filter((k,i)=>cellKeys.indexOf(k)!==i);
  const neighbourBad=layout.regions.slice(1).filter((g,i)=>{
    const a=layout.regions[i]!;
    const dx=(g.x+g.w/2)-(a.x+a.w/2), dy=(g.y+g.h/2)-(a.y+a.h/2);
    /* Neighbour centres: straight below (shared flat edge), or one
     * column-step across and half a cell down/up (shared slanted
     * edge). Anything else is a gap or an overlap. */
    const flat=Math.abs(dx)<3&&Math.abs(Math.abs(dy)-g.h)<3;
    const slanted=Math.abs(Math.abs(dx)-g.w*(1-HEX_CHAMFER_FRAC))<3
      &&Math.abs(Math.abs(dy)-g.h/2)<3;
    return !flat&&!slanted;
  });
  const rowSpans=new Map<string,{lo:number;hi:number;dx:number;g:ContainerRect;y:number}>();
  for(const r of layout.seq){ const m=layout.meta.get(r.id)!, q=pos.get(r.id)!;
    const key=`${m.region}:${m.row}`, g=layout.regions[m.region]!;
    const cur=rowSpans.get(key)??{lo:q.x,hi:q.x,dx:m.dx,g,y:q.y};
    cur.lo=Math.min(cur.lo,q.x); cur.hi=Math.max(cur.hi,q.x); rowSpans.set(key,cur); }
  // Justified: span + one spacing = the hexagon's content width
  // at that row's height.
  const slackRows=[...rowSpans.values()].filter(({lo,hi,dx,g,y})=>{
    const span=containerSpanAt(g,y);
    return Math.abs(hi-lo+dx-((span.x1-span.x0)-2*REGION_PAD))>2; });
  checks.push({label:"Zones in a perfect hexagon tessellation, World borders around them: every Region a uniform flat-top hexagon sharing exact edges with its neighbours — no gaps, no overlaps, no holes — consecutive Regions touching, the World border traced around the union exactly, every row justified to its hexagon's width",
    ok:hexSizes.size<=1&&nonHex.length===0&&dupCells.length===0
      &&neighbourBad.length===0&&slackRows.length===0
      &&layout.arrangement.holes===0
      &&regionOutside.length===0,
    detail:`${layout.regions.length} Region hexagons (${[...hexSizes].join(", ")||"none"}) in ${layout.worlds.length} World borders · ${layout.arrangement.method} ${layout.arrangement.cols}×${layout.arrangement.rows} grid, ${Math.round(layout.arrangement.fill*100)}% filled, ${layout.arrangement.holes} holes · ${rowSpans.size} rows justified · ${neighbourBad.length} non-neighbour steps · ${dupCells.length} overlapping cells · ${slackRows.length} slack rows`});
  /* Solver contacts: the arrangement search favours contact
   * between shortcut-connected Worlds. Chain gates touch by
   * construction (consecutive Worlds in the folded sequence);
   * wormhole/sealed/return contacts are scored, not guaranteed —
   * reported honestly with the weighted total. */
  /* Desired contacts derived from the edge graph (chain gates,
   * wormhole, sealed unlocks, returns, branch entries), weighted
   * in the solver — no hardcoded pair list. */
  const shortcutPairs=desiredWorldContacts(records,edges)
    .map(([a,b,,label])=>[a,b,label] as [number,number,string]);
  const chainPairs=shortcutPairs
    .filter(([, ,label])=>label.includes("chain gate"));
  const contactSet=new Set(layout.arrangement.contacts
    .map(([a,b])=>`${a}-${b}`));
  const touching=shortcutPairs.filter(([a,b])=>
    contactSet.has(`${Math.min(a,b)}-${Math.max(a,b)}`));
  const chainTouching=chainPairs.filter(([a,b])=>
    contactSet.has(`${Math.min(a,b)}-${Math.max(a,b)}`));
  checks.push({label:"Tessellation solver: arrangement found for the current selection and screen shape (folded search, snake fallback guarantees any selection fits), chain Worlds touching at their gates, shortcut Worlds (derived from wormhole/sealed-unlock/return/cross-World edges, weighted in the solver) in contact where the folding allows",
    ok:layout.worlds.length<10||chainTouching.length===chainPairs.length,
    detail:`${layout.arrangement.method} arrangement · weighted contacts ${layout.arrangement.desiredWeight}/${layout.arrangement.desiredTotal} · fold turn cost ${layout.arrangement.turnCost.toFixed(1)} · touching: ${touching.map(([a,b,k])=>`${a}↔${b} ${k}`).join(", ")||"none"}${touching.length<shortcutPairs.length?` · not touching: ${shortcutPairs.filter(p=>!touching.includes(p)).map(([a,b,k])=>`${a}↔${b} ${k}`).join(", ")}`:""}`});
  /* Path quality (2026-12-31): each unit's serpentine orientation
   * is chosen against its entry/exit gates, so gate connectors
   * stay short instead of streaking diagonally across cells;
   * and at resolution 1 Regions partition their World cell into
   * stacked bands, so Region outlines (and nest tier 2's segment
   * bands inside them) cannot overlap or stack. */
  const gateLens:number[]=[];
  for(let i=0;i<trail.length-1;i++){
    const ma=layout.meta.get(trail[i]!.id)!,
      mb=layout.meta.get(trail[i+1]!.id)!;
    if(ma.unit===mb.unit) continue;
    const pa=pos.get(trail[i]!.id)!, pb=pos.get(trail[i+1]!.id)!;
    const ga=layout.units[ma.unit]!, gb=layout.units[mb.unit]!;
    const gate={x:(ga.x+ga.w/2+gb.x+gb.w/2)/2,
      y:(ga.y+ga.h/2+gb.y+gb.h/2)/2};
    gateLens.push((Math.hypot(pa.x-gate.x,pa.y-gate.y)
      +Math.hypot(pb.x-gate.x,pb.y-gate.y))/ga.w);
  }
  const gateMean=gateLens.length
    ?gateLens.reduce((s,v)=>s+v,0)/gateLens.length:0;
  const res1=nestedLayout(records,edges,SERP_COLS,undefined,undefined,1);
  let bandOverlaps=0;
  for(let i=0;i<res1.regions.length;i++)
    for(let j=i+1;j<res1.regions.length;j++){
      const a=res1.regions[i]!, b=res1.regions[j]!;
      if(a.world!==b.world) continue;
      const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
      const oy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
      if(ox>2&&oy>2) bandOverlaps++;
    }
  checks.push({label:"Path + nested display: serpentine orientations align to entry/exit gates (short orthogonal gate elbows, no diagonal streaks across cells), and at World resolution Regions partition their World cell into stacked bands so outlines and nest-tier segment bands never overlap or stack",
    ok:gateMean<=0.75&&bandOverlaps===0,
    detail:`Journey gate connectors mean ${gateMean.toFixed(2)} cell-widths, max ${gateLens.length?Math.max(...gateLens).toFixed(2):"0"} over ${gateLens.length} gates · resolution-1 Region band overlaps ${bandOverlaps}`});
  const outside=trail.filter((r,i)=>{ const q=pos.get(r.id)!;
    const g=layout.regions[layout.meta.get(r.id)!.region]!;
    const w=layout.worlds.find(w=>w.name===g.world)!;
    return !pointInPoly(q,g.poly)||!pointInPoly(q,w.poly)
      ||i<g.from||i>g.to
      ||(ZONE_AREA[r.zone]&&ZONE_AREA[r.zone]!==broadAreaOf(r)); });
  checks.push({label:"Every step sits inside exactly one Region hexagon, inside exactly one World border",
    ok:outside.length===0,
    detail:outside.length?outside.map(r=>r.title).join(", "):`${trail.length}/${trail.length} steps nested`});
  const branch=records.filter(r=>branchSceneIds(edges).has(r.id));
  const forkRec=trail.find(r=>r.type==="Crossroad");
  const forkY=forkRec?pos.get(forkRec.id)!.y:0;
  const forkRegion=forkRec
    ?layout.regions[layout.meta.get(forkRec.id)!.region]:undefined;
  const branchBad=branch.filter(r=>pos.get(r.id)!.y===forkY
    ||(forkRegion&&!pointInPoly(pos.get(r.id)!,forkRegion.poly)));
  checks.push({label:"Only branches leave the line (fork above/below its row inside its Region hexagon, spur in its hexagon's padding, expansions off-line)",
    ok:branchBad.length===0,
    detail:branch.map(r=>`${r.title} ${pos.get(r.id)!.y<forkY?"above":"below"} its row`).join(", ")||"no branches"});
  // Change-spec checks (Section 8.6): hygiene + fork split + systems.
  const boiler=records.filter(r=>!["stage-1-opening-approach","mech-accuracy-rings","mech-triple-30"].includes(r.id)
    &&/accuracy target: centred circles/.test(`${r.notes} ${r.summary}`));
  const undef=records.filter(r=>r.summary.includes("undefined."));
  checks.push({label:"Hygiene: no Stage 1 boilerplate outside Transit 0, no undefined. summaries",
    ok:boiler.length===0&&undef.length===0,
    detail:`${boiler.length} boilerplate, ${undef.length} undefined.`});
  const pearlMerge=edges.filter(e=>e.kind==="merges-into"&&e.fromId==="scene-astral-plane-astral-pearl");
  const brokenRoute=edges.filter(e=>(e.kind==="route-to"||e.kind==="merges-into")
    &&(!byId.has(e.fromId)||!byId.has(e.toId)));
  checks.push({label:"Fork split: Transit 1B does not merge into 1A; no broken route/merges edges",
    ok:pearlMerge.length===0&&brokenRoute.length===0,
    detail:`${pearlMerge.length} pearl merges, ${brokenRoute.length} broken route/merges edges`});
  // Two-map purity: the Gameplay map draws only the sequence; every
  // other record (except tap detail under a Step) is on the Concept
  // map, and every gameplay layer toggle has records behind it — a
  // dead toggle (Routes/Interactions) cannot regress unnoticed.
  const gameplay=records.filter(isGameplayRecord);
  const concept=records.filter(r=>conceptGroupOf(r,byId)!==null);
  const tapDetail=records.filter(r=>r.type==="Beat");
  const storyLines=records.filter(r=>r.type==="Narration");
  const unaccounted=records.filter(r=>!isGameplayRecord(r)&&conceptGroupOf(r,byId)===null&&r.type!=="Beat"&&r.type!=="Narration");
  checks.push({label:"Two maps: Gameplay = Journey + planned Worlds geography, Concept = everything else, tap detail under Steps, narration under Stages (Story tab)",
    ok:unaccounted.length===0&&gameplay.length+concept.length+tapDetail.length+storyLines.length===records.length,
    detail:`${gameplay.length} gameplay + ${concept.length} concept + ${tapDetail.length} tap detail + ${storyLines.length} narration = ${records.length} records; ${unaccounted.length} unaccounted`});
  const orphanLines=storyLines.filter(r=>byId.get(r.parentId)?.type!=="Stage");
  checks.push({label:"Story: every narration line is parented to a Stage",
    ok:orphanLines.length===0,
    detail:storyLines.length
      ?`${storyLines.length} lines under ${new Set(storyLines.map(r=>r.parentId)).size} stages; ${orphanLines.length} orphaned`
      :"no narration lines yet — sync from ILY in the Story tab"});
  const layerCounts:[string,number][]=[
    ["Worlds",records.filter(r=>r.type==="Area").length],
    ["Regions",records.filter(r=>r.type==="Zone").length],
    ["Journey (checkbox overlay)",records.filter(r=>r.type==="Stage"&&r.extra?.optional!==true).length],
    ["Places",records.filter(r=>r.type==="Destination"&&isGameplayRecord(r)).length],
    ["Steps",records.filter(r=>["Scene","Connector Scene"].includes(r.type)&&isGameplayRecord(r)).length],
    ["Fork",records.filter(r=>r.type==="Crossroad").length],
    ["Checkpoints",records.filter(r=>r.type==="Checkpoint").length]];
  const deadLayers=layerCounts.filter(([,n])=>n===0).map(([n])=>n);
  checks.push({label:"Every Gameplay layer toggle (and the Journey checkbox) has records behind it (no dead toggles)",
    ok:deadLayers.length===0,
    detail:layerCounts.map(([n,c])=>`${n} ${c}`).join(" · ")+(deadLayers.length?` — DEAD: ${deadLayers.join(", ")}`:"")});
  /* Planned expansion (2026-12-29): optional Stages carry Places,
   * Steps, tap detail and mechanics, but none of it joins the
   * Journey — it lives on the Concept map under Optional stages. */
  const optionalRecs=records.filter(r=>r.extra?.optional===true);
  const optionalLeaked=optionalRecs.filter(r=>isGameplayRecord(r)
    ||trail.some(t=>t.id===r.id));
  const expandedStages=records.filter(r=>r.type==="Stage"&&r.extra?.optional===true
    &&records.some(c=>c.parentId===r.id&&c.type==="Destination"));
  checks.push({label:"Planned expansion stays off the Journey: optional Places/Steps live on the Concept map, never as trail steps",
    ok:optionalLeaked.length===0,
    detail:`${expandedStages.length} optional Stages expanded with a Place, ${optionalRecs.length} optional records, ${optionalLeaked.length} leaked onto the Gameplay map`});
  const darkWorld=records.find(r=>r.id==="area-dark-room");
  const darkRoom=records.find(r=>r.id==="zone-dark-room");
  checks.push({label:"Dark World (World) contains The Dark Room (Region)",
    ok:!!darkWorld&&!!darkRoom&&displayWorldName(darkWorld.title)==="Dark World"
      &&darkRoom.title==="The Dark Room"&&darkRoom.parentId===darkWorld.id,
    detail:darkWorld&&darkRoom?`World “${displayWorldName(darkWorld.title)}” › Region “${darkRoom.title}”`
      :"Dark World / Dark Room records missing"});
  const spur=spurSequence(records);
  checks.push({label:"Deferred content is a spur, not a trail step",
    ok:spur.every(r=>!trail.some(t=>t.id===r.id)),
    detail:spur.length?spur.map(r=>r.title).join(", "):"no deferred spur"});
  const fork=trail.find(r=>r.type==="Crossroad");
  const astral=dests.find(d=>d.title==="The Astral Plane"), planet=dests.find(d=>d.title==="Tiny Planet House");
  let forkOk=false, forkDetail="fork/destinations missing";
  if(fork&&astral&&planet){
    const fi=trail.findIndex(t=>t.id===fork.id), ai=trail.findIndex(t=>t.id===astral.id),
      bi=trail.findIndex(t=>t.id===planet.id), m=layout.meta.get(fork.id)!;
    const region=layout.regions[m.region]!;
    forkOk=fi>ai&&fi<bi&&["The Fork of Rose & Pearl","The Astral Plane","Astral Plane & Tiny Planet"].includes(region.name);
    forkDetail=`fork is Journey step ${fi+1}, between Astral Plane (${ai+1}) and Tiny Planet House (${bi+1}), inside the ${region.name} outline running ${m.dir>0?"left → right":"right → left"}`; }
  checks.push({label:"Transit 1 fork on the line between Astral Plane and Tiny Planet House, inside The Astral Plane Region (1A rose above its row / 1B pearl below)",ok:forkOk,detail:forkDetail});
  /* Tiny Planet update (2026-12-29): World 3 + Kafka House Region,
   * Terrarium Garden unlock with a plant per Stage + Collection Log
   * thing, quiz/coupon Steps started, torn fragment in every Step
   * for the Photo Album object. */
  const tinyPlanet=records.find(r=>r.id==="area-inside-the-heart");
  const kafkaHouse=records.find(r=>r.id==="zone-heart-seed-house");
  checks.push({label:"World 3 is the Tiny Planet (Terrarium first); the Kafka House Region fills the other half of World 2",
    ok:!!tinyPlanet&&!!kafkaHouse&&displayWorldName(tinyPlanet.title)==="Tiny Planet"
      &&["Kafka House","Heart-Seed & Tiny House"].includes(kafkaHouse.title)
      &&kafkaHouse.parentId==="area-astral-interior",
    detail:tinyPlanet&&kafkaHouse?`World “${displayWorldName(tinyPlanet.title)}” › Region “${kafkaHouse.title}”`
      :"Tiny Planet / Kafka House records missing"});
  const garden=records.find(r=>r.id==="item-terrarium-garden");
  const stagePlants=records.filter(r=>r.extra?.plantForStage);
  const collectionPlants=records.filter(r=>r.extra?.plantForCollection);
  const stageCount=records.filter(r=>r.type==="Stage").length;
  checks.push({label:"Terrarium is an unlock: revisitable garden growing a plant per Stage + per Collection Log thing",
    ok:!!garden&&garden.parentId==="system-diegetic-menu"&&stagePlants.length>=17
      &&collectionPlants.length>=6
      &&records.some(r=>r.id==="scene-terrarium-garden-revisit"),
    detail:garden?`🌱 garden unlock + revisit Step, ${stagePlants.length} Stage plants (${stageCount} Stage records incl. Transit 0 ×2), ${collectionPlants.length} Collection Log plants`
      :"Terrarium Garden unlock missing — apply the Tiny Planet update (Export)"});
  /* Terrarium correction (2026-12-29): the Region after the Kafka
   * House is the Terrarium, not "Organ Zones" — the rainforest
   * interior entered shrunk from the Lab, initially virtually
   * penetrable. Terrarium Rainforest Place + Stage 3A sit in it. */
  const terrariumRegion=records.find(r=>r.id==="zone-organ");
  const terrariumPlace=records.find(r=>r.id==="dest-terrarium");
  const organZonesLeft=records.filter(r=>r.zone==="Organ Zones"||r.stage.includes("Organ Zones"));
  checks.push({label:"The Region is the Terrarium, not the Organ Zones (initially a virtually penetrable rainforest when entered)",
    ok:!!terrariumRegion&&terrariumRegion.title==="Terrarium"&&organZonesLeft.length===0
      &&terrariumPlace?.zone==="Terrarium",
    detail:terrariumRegion&&terrariumRegion.title==="Terrarium"
      ?`Region “Terrarium” holds ${records.filter(r=>r.zone==="Terrarium").length} records incl. Terrarium Rainforest + Stage 3A; ${organZonesLeft.length} records still say Organ Zones`
      :"Terrarium correction not applied yet — apply it from Export (Terrarium + vD:0.19.7)"});
  const quizStep=records.find(r=>r.id==="scene-quiz-step");
  const couponStep=records.find(r=>r.id==="scene-coupon-step");
  checks.push({label:"Quiz + coupon Steps started (retention Steps between Stages, never trail steps)",
    ok:!!quizStep&&!!couponStep&&!isGameplayRecord(quizStep)&&!isGameplayRecord(couponStep)
      &&!trail.some(t=>t.id===quizStep.id||t.id===couponStep.id),
    detail:quizStep&&couponStep?`Quiz Step + Coupon Step under the retention loop, drawing on ${records.filter(r=>r.type==="Question").length} questions / ${records.filter(r=>r.type==="Coupon").length} coupons`
      :"Quiz/coupon Steps missing — apply the Tiny Planet update (Export)"});
  const allSteps=records.filter(r=>["Scene","Crossroad"].includes(r.type));
  const torn=records.filter(r=>r.extra?.tornFragment===true);
  const stepsMissingFragment=allSteps.filter(s=>!records.some(r=>r.id===`torn-fragment-${s.id}`));
  const album=records.find(r=>r.id==="item-photo-album");
  checks.push({label:"Torn picture fragment in every Step, for the Photo Album object she gets eventually",
    ok:stepsMissingFragment.length===0&&!!album,
    detail:`${torn.length} torn fragments for ${allSteps.length} Steps, ${stepsMissingFragment.length} Steps missing one; Photo Album object ${album?"present (planned unlock)":"missing"}`});

  /* Planned worlds (2026-12-29): 7 example Worlds, each at least
   * 2 Regions, each Region at least 5 Places, at least 2 Steps
   * between consecutive Places in visit order, sealed
   * return-Regions unlocked from a different World, wormhole
   * linking the two universes, Wasteland → Robot. */
  /* World balance (2026-12-30): 2–5 Stages per Region, 2–5 Regions
   * per World (3–4 in practice), denser Regions ⇒ fewer Regions,
   * Worlds 1–2 ≈40% each of the Worlds 3–10 average (Stage 2 organised like Stage 1),
   * the rest 70–130%. Colours: rainbow downwards (Worlds 1–5
   * darkened) then back in reverse upwards (6–10 brighter),
   * internal palette equally spaced from the complement of each
   * World's primary border hue. */
  const balanceWorlds=layout.worlds.map(w=>{
    const regs=layout.regions.filter(g=>g.world===w.name);
    return {w,regs,total:regs.reduce((n,g)=>n+(g.stageCount??0),0)}; });
  const balanceAvg=balanceWorlds.slice(2).length
    ?balanceWorlds.slice(2).reduce((n,x)=>n+x.total,0)/balanceWorlds.slice(2).length:0;
  const balanceBad=balanceWorlds.filter(({regs,total},i)=>{
    const pct=balanceAvg?total/balanceAvg*100:0;
    return regs.length<2||regs.length>5
      ||regs.some(g=>(g.stageCount??0)<2||(g.stageCount??0)>5)
      ||(i<2&&(pct<30||pct>50))
      ||(i>=2&&(pct<70||pct>130)); });
  const palettes=balanceWorlds.map(({w})=>worldPalette(w.num??0));
  const activeScheme=worldScheme(getActiveWorldScheme());
  const colourBad=palettes.filter((pal,i)=>{
    /* Only borders carry the scheme hue sequence; contents keep
     * the scheme's fixed relation to the base hue, identical for
     * every World, and never come near the border hue itself
     * (no rainbow inside a World). */
    const offsetsOk=pal.internalHues.every((h,j)=>
      h===(pal.hue+activeScheme.internalOffsets[j]!)%360);
    const clearOfBorder=pal.internalHues.every(h=>{
      const d=Math.abs(((h-pal.hue)%360+360)%360);
      return Math.min(d,360-d)>=100; });
    return pal.hue!==activeScheme.borderHues[i<5?i:9-i]
      ||pal.dark!==(i<5)||!offsetsOk||!clearOfBorder; });
  checks.push({label:"World balance + colours: 2–5 Stages per Region, 2–5 Regions per World, denser Regions ⇒ fewer Regions (Worlds 1–2 ≈40% each, rest 70–130% of the average); only World borders carry the scheme hue sequence (darkened 1–5, reverse brighter 6–10), contents keep the same complementary/contrasting relation to each base hue in every World",
    ok:balanceWorlds.length===10&&balanceBad.length===0&&colourBad.length===0,
    detail:balanceWorlds.length
      ?`average ${balanceAvg.toFixed(2)} Stages · ${balanceWorlds.map(({w,regs,total})=>
        `${w.num} ${worldShortName(w.name)} ${regs.length}R[${regs.map(g=>g.stageCount).join(",")}] ${total}S ${balanceAvg?Math.round(total/balanceAvg*100):0}%`).join(" · ")} · hues ${palettes.map(p=>`${p.hue}°${p.dark?" dark":" bright"}`).join(" → ")}`
      :"no Worlds drawn"});
  const plannedWorlds=records.filter(r=>r.type==="Area"&&r.extra?.plannedWorld===true);
  const pwRegions=plannedWorlds.flatMap(w=>records.filter(r=>r.type==="Zone"&&r.parentId===w.id)
    .map(region=>({world:w,region,
      places:records.filter(r=>r.type==="Destination"&&r.parentId===region.id)})));
  const pwStructureBad=[
    ...plannedWorlds.filter(w=>records.filter(r=>r.type==="Zone"&&r.parentId===w.id).length<2),
    ...pwRegions.filter(({places})=>places.length<5).map(({region})=>region)];
  const pwChains=(["main","pearl"] as const).map(chain=>records
    .filter(r=>r.type==="Destination"&&r.extra?.plannedWorld===true&&r.extra?.chain===chain)
    .sort((a,b)=>Number(a.extra?.visitIndex??0)-Number(b.extra?.visitIndex??0)));
  const pwBadGaps=pwChains.flatMap(seq=>seq.slice(0,-1).filter(place=>
    records.filter(r=>r.type==="Scene"&&r.parentId===place.id).length<2));
  const sealedRegions=pwRegions.filter(({region})=>region.extra?.sealed===true);
  const sealedBad=sealedRegions.filter(({world,region})=>{
    const unlock=edges.find(e=>e.kind==="unlocks"&&e.toId===region.id);
    const from=unlock?byId.get(unlock.fromId):undefined;
    return !unlock||!from||from.area===world.title
      ||!edges.some(e=>e.kind==="requires"&&e.fromId===region.id); });
  const wormholeIn=edges.some(e=>e.id==="e-pw-wormhole-in"&&e.fromId==="dest-astral-plane");
  const wormholeBack=edges.some(e=>e.id==="e-pw-wormhole-back"&&e.toId==="dest-astral-plane");
  const wasteToRobot=pwChains[1]!.some((place,i,seq)=>place.area==="The Bleak Wasteland World"
    &&seq[i+1]?.area==="The Robot World");
  const pwExampleBad=plannedWorlds.filter(w=>
    !records.some(r=>r.type==="Mechanic"&&r.extra?.plannedWorld===true&&r.area===w.title)
    ||!records.some(r=>r.type==="Item"&&r.extra?.plannedWorld===true&&r.area===w.title));
  checks.push({label:"Planned worlds: each World 3–4 Regions, each Region ≥5 Places and 2–5 Stages, ≥2 Steps between Places, sealed Regions unlocked from a different World, wormhole links the two universes, Wasteland → Robot",
    ok:plannedWorlds.length===7&&pwStructureBad.length===0&&pwBadGaps.length===0
      &&sealedRegions.length>=3&&sealedBad.length===0&&wormholeIn&&wormholeBack
      &&wasteToRobot&&pwExampleBad.length===0
      &&plannedWorlds.every(w=>isGameplayRecord(w)
        &&layout.worlds.some(c=>c.planned&&c.name===w.title))
      &&layout.regions.filter(g=>g.planned).length===pwRegions.length
      &&plannedSequence(records,edges).every(r=>{ const q=pos.get(r.id)!;
        const g=layout.regions[layout.meta.get(r.id)!.region]!;
        return g.planned&&pointInPoly(q,g.poly); }),
    detail:plannedWorlds.length
      ?`${plannedWorlds.map(w=>w.title.replace(/^The /,"")).join(" → ")} drawn dashed in the perfect tessellation on the Gameplay map, Regions as hexagon cells inside each World border · ${pwRegions.length} Regions · ${pwChains.flat().length} Places · ${pwBadGaps.length} gaps under 2 Steps · sealed: ${sealedRegions.map(({region})=>region.title).join(", ")} (${sealedBad.length} without a cross-World unlock) · wormhole ${wormholeIn&&wormholeBack?"both ways":"MISSING"} · Wasteland → Robot ${wasteToRobot?"yes":"NO"}`
      :"Planned worlds missing — apply them from Export (planned worlds + vD:0.19.9)"});
  /* ILY vD:0.19.9: shimmer retune, cube room, 7 rings. */
  const rings0199=records.find(r=>r.id==="mech-accuracy-rings");
  const shimmers0199=records.find(r=>r.id==="mech-rainbow-sparkles");
  const cube0199=records.find(r=>r.id==="scene-listening-room-room");
  const ringExtra=rings0199?.extra?.rings as {count?:number;diametersPct?:number[];
    awards?:number[];meanAwardPerTap?:number;previousMeanAwardPerTap?:number;
    version?:string;holesOpenPct?:number}|undefined;
  const rings0199Ok=ringExtra?.count===7&&ringExtra.diametersPct?.join("/")==="1.5/13.75/26/38.25/50.5/62.75/75"
      &&ringExtra.awards?.join("/")==="3/1.1/0.7/0.5/0.3/0.2/0.1"
      &&ringExtra.meanAwardPerTap===1.39&&ringExtra.previousMeanAwardPerTap===1.46;
  /* vD:0.19.10 supersedes the ring tuning (rings halved 7→4); the
   * 0.19.9 shimmer/cube-room parts carry forward unchanged. */
  const rings01910Ok=ringExtra?.version==="vD:0.19.10"&&ringExtra.count===4
      &&ringExtra.diametersPct?.join("/")==="1.5/26/50.5/75"
      &&ringExtra.awards?.join("/")==="3/1.1/0.5/0.2"
      &&ringExtra.meanAwardPerTap===1.41&&ringExtra.holesOpenPct===32.5;
  checks.push({label:"ILY vD:0.19.9 recorded (shimmers smaller/fainter half frequency full-width top; cube room no rotation/roll; 7 rings, mean 1.39 vs 1.46, 50/50 gaps — ring tuning superseded by vD:0.19.10; moto owed, not ✅)",
    ok:(rings0199Ok||rings01910Ok)
      &&String((shimmers0199?.extra?.shimmers as {frequency?:string}|undefined)?.frequency??"").includes("half")
      &&(cube0199?.extra?.cubeRoom as {rotation?:string;roll?:string}|undefined)?.rotation==="none"
      &&(cube0199?.extra?.cubeRoom as {roll?:string}|undefined)?.roll==="none",
    detail:ringExtra?`rings ${ringExtra.count} at ${ringExtra.diametersPct?.join("/")}%, awards +${ringExtra.awards?.join("/+")}, mean ${ringExtra.meanAwardPerTap} vs ${ringExtra.previousMeanAwardPerTap}${rings01910Ok?" (vD:0.19.10, superseding 0.19.9 rings)":""}; moto owed`
      :"vD:0.19.9 not applied yet — apply it from Export (planned worlds + vD:0.19.9)"});
  /* ILY vD:0.19.10: rings halved, owner sidebar FPS/reset. */
  const devNote01910=records.find(r=>r.id==="note-ily-dev-navigation-v0193");
  const sidebar01910=devNote01910?.extra?.ownerSidebar as
    {fps?:string;instantFullReset?:string;ringsToggle?:string}|undefined;
  checks.push({label:"ILY vD:0.19.10 recorded (rings half: 4 at 1.5/26/50.5/75, awards 3/1.1/0.5/0.2, mean 1.41, gaps 2.5 every 7.5 tiled 13, 32.5% open; sidebar FPS always visible owner, rings toggle moved, instant full reset owner; moto rail owed, not ✅)",
    ok:rings01910Ok&&!!sidebar01910?.fps?.includes("always visible")
      &&!!sidebar01910?.instantFullReset?.includes("owner")
      &&!!sidebar01910?.ringsToggle?.includes("moved"),
    detail:rings01910Ok?`4 rings 1.5/26/50.5/75 awards +3/+1.1/+0.5/+0.2 mean 1.41, gaps 32.5% open; owner sidebar FPS always visible, rings toggle moved, instant full reset; moto rail owed`
      :"vD:0.19.10 not applied yet — apply it from Export (ILY vD:0.19.10)"});
  /* ILY vD:0.19.11: rapid-tap ripple merge/charge, combo tether. */
  const ripples01911=records.find(r=>r.id==="mech-tap-ripples");
  const merge01911=ripples01911?.extra?.rippleMergeCharge as
    {mergeWindowMs?:number;heldAt?:string;
     charge?:{thicknessMultiplier?:number;colour?:number;
       brightnessMultiplier?:number;speedPxPerSec?:number;
       previousSpeedPxPerSec?:number}}|undefined;
  const combo01911=records.find(r=>r.id==="state-combo")?.extra?.comboBar as
    {colour?:string;tether?:string;motoStreakVisual?:string}|undefined;
  const merge01911Ok=merge01911?.mergeWindowMs===350
    &&!!merge01911?.heldAt?.includes("minimum radius")
    &&merge01911?.charge?.thicknessMultiplier===4
    &&merge01911?.charge?.colour===95
    &&merge01911?.charge?.brightnessMultiplier===2.4
    &&merge01911?.charge?.speedPxPerSec===60
    &&merge01911?.charge?.previousSpeedPxPerSec===10;
  /* vD:0.19.12 removes the tether; the 0.19.11 merge/charge and
   * combo-bar colour carry forward. */
  const tetherRemoved01912=!!combo01911?.tether?.includes("removed");
  checks.push({label:"ILY vD:0.19.11 recorded (taps<350ms merge ripple held min radius; charge thickness ×4 colour 95 brightness ×2.4 speed 10→60; combo-bar colour + tether to border — tether removed in vD:0.19.12; moto streak visual owed, not ✅)",
    ok:merge01911Ok&&!!combo01911?.colour?.includes("colour")
      &&(!!combo01911?.tether?.includes("border")||tetherRemoved01912)
      &&(combo01911?.motoStreakVisual==="owed"
        ||(combo01911 as {motoCheck?:string}|undefined)?.motoCheck==="owed"),
    detail:merge01911Ok?`taps<350ms merge held at minimum radius; charge ×4 thickness, colour 95, ×2.4 brightness, 10→60px/s; combo-bar colour${tetherRemoved01912?"; tether removed in vD:0.19.12":" + tether to border"}; moto owed`
      :"vD:0.19.11 not applied yet — apply it from Export (ILY vD:0.19.11)"});
  /* ILY vD:0.19.12: tether removed, bar shimmer/release timer,
   * frozen satellites, Astral space FX. */
  const combo01912=records.find(r=>r.id==="state-combo");
  const barShimmer01912=combo01912?.extra?.barShimmer as
    {direction?:string;releaseTimerHoldMs?:number[];
     releaseTimerBy?:string;speedMultiplierMax?:number}|undefined;
  const satellites01912=combo01912?.extra?.frozenSatellites as
    {firstAtCombo?:number;everyFurtherCombo?:number;cap?:number;
     thresholdsCombo?:number[]}|undefined;
  const astralFx01912=records.find(r=>r.id==="mech-astral-space-fx");
  const astralFxData01912=astralFx01912?.extra?.astralSpaceFx as
    {effects?:string[];motoCheck?:string}|undefined;
  const update01912Ok=tetherRemoved01912
    &&barShimmer01912?.direction==="highest→bottom"
    &&barShimmer01912?.releaseTimerHoldMs?.join("/") ==="350/1600"
    &&barShimmer01912?.releaseTimerBy==="bar height"
    &&barShimmer01912?.speedMultiplierMax===1.5
    &&satellites01912?.firstAtCombo===20
    &&satellites01912?.everyFurtherCombo===20
    &&satellites01912?.cap===5
    &&satellites01912?.thresholdsCombo?.join("/") ==="20/40/60/80/100"
    &&astralFxData01912?.effects?.join("/")===
      "stardust/orbital rings/moonlets/nebula dust/comets/pulsar diffraction"
    &&astralFxData01912?.motoCheck==="owed"
    &&astralFx01912?.status==="implemented-unverified";
  checks.push({label:"ILY vD:0.19.12 recorded (ripple tether removed; bar shimmer highest→bottom, release hold 350–1600ms by bar height, speed ×1.5 max; frozen satellites 20 combo +every 20 cap 5; Astral space FX stardust/orbital rings/moonlets/nebula dust/comets/pulsar diffraction; moto owed, not ✅)",
    ok:update01912Ok,
    detail:update01912Ok?`tether removed; bar shimmer highest→bottom, release 350–1600ms by bar height, speed ×1.5 max; frozen satellites at 20/40/60/80/100 combo (cap 5); Astral FX ${astralFxData01912?.effects?.join(", ")}; moto owed`
      :"vD:0.19.12 not applied yet — apply it from Export (ILY vD:0.19.12)"});
  /* ILY vD:0.19.13: shimmer shared current flow + ribbon
   * bursts, FPS allocation-free/adaptive resolution/explosion
   * uncapped, bench shimmer 5.34→1.18ms, moto FPS owed. */
  const shimmers01913=records.find(r=>r.id==="mech-rainbow-sparkles");
  const shimmerData01913=shimmers01913?.extra?.shimmers as
    {version?:string;flow?:string;bursts?:string;cap?:number;
     bench?:{shimmerMsBefore?:number;shimmerMsAfter?:number;
       motoFps?:string}}|undefined;
  const fps01913=records.find(r=>r.id==="mech-fps-performance");
  const fpsData01913=fps01913?.extra?.fpsPerformance as
    {allocationFree?:string;adaptiveResolution?:string;
     explosion?:string;motoFps?:string}|undefined;
  /* vD:0.19.14 bumps the shimmers version; flow/bursts/bench
   * carry forward. */
  const update01913Ok=(shimmerData01913?.version==="vD:0.19.13"
      ||shimmerData01913?.version==="vD:0.19.14"
      ||shimmerData01913?.version==="vD:0.19.15")
    &&!!shimmerData01913?.flow?.includes("shared current flow")
    &&!!shimmerData01913?.bursts?.includes("ribbon bursts")
    &&shimmerData01913?.cap===520
    &&shimmerData01913?.bench?.shimmerMsBefore===5.34
    &&shimmerData01913?.bench?.shimmerMsAfter===1.18
    &&shimmerData01913?.bench?.motoFps==="owed"
    &&!!fpsData01913?.allocationFree?.includes("allocation-free")
    &&!!fpsData01913?.adaptiveResolution?.includes("adaptive resolution")
    &&!!fpsData01913?.explosion?.includes("uncapped")
    &&fpsData01913?.motoFps==="owed"
    &&fps01913?.status==="implemented-unverified"
    &&shimmers01913?.status==="implemented-unverified";
  checks.push({label:"ILY vD:0.19.13 recorded (shimmer shared current flow, ribbon bursts, cap 520 unchanged; FPS allocation-free, adaptive resolution, explosion uncapped; bench shimmer 5.34→1.18ms; moto FPS owed, not ✅)",
    ok:update01913Ok,
    detail:update01913Ok?`shimmers in a shared current flow with ribbon bursts (cap ${shimmerData01913?.cap}); FPS allocation-free, adaptive resolution, explosion uncapped; bench shimmer ${shimmerData01913?.bench?.shimmerMsBefore}→${shimmerData01913?.bench?.shimmerMsAfter}ms (bench, not moto); moto FPS owed`
      :"vD:0.19.13 not applied yet — apply it from Export (ILY vD:0.19.13)"});
  /* ILY vD:0.19.14: satellites per-ripple streak fix, shimmer
   * 2 passes brighter iridescent, red dot +60 total 340
   * bouncing bottom half rainbow/hint, second centre pixel
   * grows merge 98–130, messages every 18, moto
   * FPS/sequence owed. */
  const combo01914=records.find(r=>r.id==="state-combo");
  const satellitesFix01914=combo01914?.extra?.satellitesStreakFix as
    {basis?:string;motoCheck?:string}|undefined;
  const shimmerData01914=shimmers01913?.extra?.shimmers as
    {version?:string;passes?:number;brightness?:string;
     finish?:string;cap?:number}|undefined;
  const centrePixel01914=records.find(r=>r.id==="mech-second-centre-pixel");
  const sequence01914=centrePixel01914?.extra?.openingSequence01914 as
    {redDot?:{addedProgress?:number;totalProgress?:number;
       bouncing?:string;rainbowHint?:string};
     secondCentrePixel?:{grows?:boolean;mergeProgress?:number[]};
     messages?:{every?:number};motoFpsSequence?:string}|undefined;
  const narration01914=records.find(r=>r.id==="mech-narration-decay");
  const cadence01914=narration01914?.extra?.messageCadence01914 as
    {every?:number;motoSequence?:string}|undefined;
  const update01914Ok=satellitesFix01914?.basis==="per-ripple streak"
    &&satellitesFix01914?.motoCheck==="owed"
    &&(shimmerData01914?.version==="vD:0.19.14"
      ||shimmerData01914?.version==="vD:0.19.15")
    &&shimmerData01914?.passes===2
    &&!!shimmerData01914?.brightness?.includes("brighter")
    &&shimmerData01914?.finish==="iridescent"
    &&shimmerData01914?.cap===520
    &&sequence01914?.redDot?.addedProgress===60
    &&sequence01914?.redDot?.totalProgress===340
    &&!!sequence01914?.redDot?.bouncing?.includes("bottom half")
    &&!!sequence01914?.redDot?.rainbowHint?.includes("rainbow/hint")
    &&sequence01914?.secondCentrePixel?.grows===true
    &&sequence01914?.secondCentrePixel?.mergeProgress?.join("/") ==="98/130"
    &&sequence01914?.messages?.every===18
    &&sequence01914?.motoFpsSequence==="owed"
    &&cadence01914?.every===18
    &&cadence01914?.motoSequence==="owed"
    &&centrePixel01914?.status==="implemented-unverified"
    &&shimmers01913?.status==="implemented-unverified";
  checks.push({label:"ILY vD:0.19.14 recorded (satellites per-ripple streak fix; shimmer 2 passes brighter iridescent, cap 520; red dot +60 total 340 bouncing bottom half rainbow/hint; second centre pixel grows, merge 98–130; messages every 18; moto FPS/sequence owed, not ✅)",
    ok:update01914Ok,
    detail:update01914Ok?`satellites per-ripple streak; shimmer ${shimmerData01914?.passes} passes, brighter, iridescent (cap ${shimmerData01914?.cap}); red dot +${sequence01914?.redDot?.addedProgress} total ${sequence01914?.redDot?.totalProgress} bouncing bottom half rainbow/hint; second centre pixel grows, merge ${sequence01914?.secondCentrePixel?.mergeProgress?.join("–")}; messages every ${sequence01914?.messages?.every}; moto FPS/sequence owed`
      :"vD:0.19.14 not applied yet — apply it from Export (ILY vD:0.19.14)"});
  /* ILY vD:0.19.15: shimmers 4x, bar drop 8 passes, orb a
   * third smaller flat minimalist erratic faster, moto feel
   * owed. */
  const shimmerData01915=shimmers01913?.extra?.shimmers as
    {version?:string;multiplier?:string;motoCheck?:string}|undefined;
  const barDrop01915=combo01914?.extra?.barDrop as
    {passes?:number;motoFeel?:string}|undefined;
  const orbScene01915=records.find(r=>r.id==="scene-listening-room-orb");
  const orbData01915=orbScene01915?.extra?.orb01915 as
    {size?:string;style?:string;motion?:string;
     motoFeel?:string}|undefined;
  const devNote01915=records.find(r=>
    r.id==="note-ily-dev-navigation-v0193");
  const update01915Ok=shimmerData01915?.version==="vD:0.19.15"
    &&!!shimmerData01915?.multiplier?.includes("4x")
    &&barDrop01915?.passes===8
    &&!!orbData01915?.size?.includes("third smaller")
    &&orbData01915?.style==="flat, minimalist"
    &&!!orbData01915?.motion?.includes("erratic, faster")
    &&orbData01915?.motoFeel==="owed"
    &&orbScene01915?.status==="implemented-unverified"
    &&["vD:0.19.15","vD:0.19.16","vD:0.19.17","vD:0.19.18",
      "vD:0.19.19","vD:0.19.20","vD:0.19.21","vD:0.19.22","vD:0.19.23","vD:0.19.24"]
      .includes(String(devNote01915?.extra?.ilyDevVersion))
    &&records.every(r=>r.status!=="implemented-live");
  checks.push({label:"ILY vD:0.19.15 recorded (shimmers 4x; bar drop 8 passes; orb a third smaller, flat minimalist, erratic faster; moto feel owed, not ✅)",
    ok:update01915Ok,
    detail:update01915Ok?`shimmers ${shimmerData01915?.multiplier}; bar drop ${barDrop01915?.passes} passes; orb ${orbData01915?.size}, ${orbData01915?.style}, ${orbData01915?.motion}; moto feel owed`
      :"vD:0.19.15 not applied yet — apply it from Export (ILY vD:0.19.15)"});
  /* ILY vD:0.19.16: first dot half start red→pink, half
   * growth jump-off, half rate jumping full ~87; multiplier
   * rings recentre orb, awards 3/1.1/.5/.2. */
  const firstDotScene01916=records.find(r=>r.id==="scene-red-dot-circle");
  const firstDot01916=firstDotScene01916?.extra?.firstDot01916 as
    {start?:string;growth?:string;jumping?:string;
     fullAt?:number}|undefined;
  const rings01916=combo01914?.extra?.multiplierRings01916 as
    {recentre?:string;awards?:number[]}|undefined;
  const update01916Ok=!!firstDot01916?.start?.includes("red→pink")
    &&!!firstDot01916?.growth?.includes("jump-off")
    &&!!firstDot01916?.jumping?.includes("half rate")
    &&firstDot01916?.fullAt===87
    &&!!rings01916?.recentre?.includes("recentre on the orb")
    &&rings01916?.awards?.join("/") ==="3/1.1/0.5/0.2"
    &&firstDotScene01916?.status==="implemented-unverified"
    &&["vD:0.19.16","vD:0.19.17","vD:0.19.18","vD:0.19.19",
      "vD:0.19.20","vD:0.19.21","vD:0.19.22","vD:0.19.23","vD:0.19.24"]
      .includes(String(devNote01915?.extra?.ilyDevVersion))
    &&records.every(r=>r.status!=="implemented-live");
  checks.push({label:"ILY vD:0.19.16 recorded (first dot half start red→pink, half growth jump-off, half rate jumping full ~87; multiplier rings recentre orb, awards 3/1.1/.5/.2; moto checks still owed, not ✅)",
    ok:update01916Ok,
    detail:update01916Ok?`first dot ${firstDot01916?.start}; ${firstDot01916?.growth}; ${firstDot01916?.jumping}; rings awards ${rings01916?.awards?.join("/")}`
      :"vD:0.19.16 not applied yet — apply it from Export (ILY vD:0.19.16)"});
  /* ILY vD:0.19.17: all-4 progress bonus bounce 8, bar 10,
   * frozen 10, charge 8, max 36; base ×0.81, pacing 241 taps
   * preserved. */
  const bonus01917=combo01914?.extra?.progressBonus01917 as
    {bounce?:number;bar?:number;frozen?:number;charge?:number;
     max?:number;baseMultiplier?:number;pacingTaps?:number}|undefined;
  const ripples01917=records.find(r=>r.id==="mech-tap-ripples");
  const update01917Ok=bonus01917?.bounce===8
    &&bonus01917?.bar===10
    &&bonus01917?.frozen===10
    &&bonus01917?.charge===8
    &&bonus01917?.max===36
    &&bonus01917.bounce+bonus01917.bar+bonus01917.frozen
      +bonus01917.charge===bonus01917.max
    &&bonus01917?.baseMultiplier===0.81
    &&bonus01917?.pacingTaps===241
    &&(ripples01917?.extra?.progressBonus01917 as
      {max?:number}|undefined)?.max===36
    &&combo01914?.status==="implemented-unverified"
    &&["vD:0.19.17","vD:0.19.18","vD:0.19.19","vD:0.19.20","vD:0.19.21","vD:0.19.22","vD:0.19.23","vD:0.19.24"]
      .includes(String(devNote01915?.extra?.ilyDevVersion))
    &&records.every(r=>r.status!=="implemented-live");
  checks.push({label:"ILY vD:0.19.17 recorded (all-4 progress bonus bounce 8 · bar 10 · frozen 10 · charge 8, max 36; base ×0.81; pacing 241 taps preserved; moto checks still owed, not ✅)",
    ok:update01917Ok,
    detail:update01917Ok?`bounce ${bonus01917?.bounce} · bar ${bonus01917?.bar} · frozen ${bonus01917?.frozen} · charge ${bonus01917?.charge} · max ${bonus01917?.max}; base ×${bonus01917?.baseMultiplier}; pacing ${bonus01917?.pacingTaps} taps`
      :"vD:0.19.17 not applied yet — apply it from Export (ILY vD:0.19.17)"});
  /* ILY vD:0.19.20: soft caps + milestones, base
   * 2.07/.76/.35/.14, avg .81/1.05/1.36/2.00 at
   * 10/100/200/400, reference 195, flash off, ball bounce
   * 0/1/2/3, Prism all layers. */
  const softCap01920=records.find(r=>r.id==="mech-accuracy-rings")
    ?.extra?.softCap01920 as {baseAwards?:{bullseye?:number;
      ring1?:number;ring2?:number;ring3?:number};
      sustainedFirstRingAvg?:{taps:number;avgPerTap:number}[];
      referenceRunTaps?:number;flash?:{enabled?:boolean;
      probability?:number};ballBounceReaction?:{reaction:number}[];
      prismLayers?:string[];milestones?:{streakTaps:number;
      multiplier:number}[];maxBonusPercent?:number|null}|undefined;
  const flash01920=records.find(r=>r.id==="mech-tap-flash");
  const prism01920=records.find(r=>r.id==="system-shimmer-prism");
  const update01920Ok=softCap01920?.baseAwards?.bullseye===2.07
    &&softCap01920?.baseAwards?.ring1===0.76
    &&softCap01920?.baseAwards?.ring2===0.35
    &&softCap01920?.baseAwards?.ring3===0.14
    &&softCap01920?.sustainedFirstRingAvg
      ?.map(a=>`${a.avgPerTap}@${a.taps}`).join("/")
      ==="0.81@10/1.05@100/1.36@200/2@400"
    &&softCap01920?.referenceRunTaps===195
    &&softCap01920?.flash?.enabled===false
    &&softCap01920?.flash?.probability===0
    &&!!flash01920?.title.includes("flash OFF")
    &&softCap01920?.ballBounceReaction?.map(b=>b.reaction)
      .join("/")==="0/1/2/3"
    &&softCap01920?.milestones?.map(m=>`${m.multiplier}@${m.streakTaps}`)
      .join("/")==="1.25@50/1.5@100/2@200"
    &&softCap01920?.maxBonusPercent===null
    &&softCap01920?.prismLayers?.length===5
    &&!!prism01920?.extra?.softCap01920
    &&["vD:0.19.20","vD:0.19.21","vD:0.19.22","vD:0.19.23","vD:0.19.24"].includes(String(devNote01915?.extra?.ilyDevVersion))
    &&records.every(r=>r.status!=="implemented-live");
  checks.push({label:"ILY vD:0.19.20 recorded (soft caps + milestones ×1.25/×1.5/×2 at 50/100/200, no maximum bonus; base 2.07/.76/.35/.14; avg .81/1.05/1.36/2.00 at 10/100/200/400; reference 195; flash off; bounce 0/1/2/3; Prism all 5 tapper layers; moto owed, not ✅)",
    ok:update01920Ok,
    detail:update01920Ok?`base 2.07/.76/.35/.14 · avg .81@10/1.05@100/1.36@200/2.00@400 · reference 195 · flash off · bounce 0/1/2/3 · Prism ${softCap01920?.prismLayers?.join(", ")}`
      :"vD:0.19.20 not applied yet — apply it from Export (ILY vD:0.19.20)"});
  /* ILY vD:0.19.21: ceilings +200/100 zero +300/200 max,
   * base 1.80/.66/.30/.12, avg .69/1.07/1.43/2.00 at
   * 10/100/200/400, reference 186, hold throw ball at other. */
  const ceiling01921=records.find(r=>r.id==="mech-accuracy-rings")
    ?.extra?.softCeiling01921 as {ceilingsZeroUpgrades?:
      {roamingPercent?:number;latePercent?:number};
      ceilingsMaxPrism?:{roamingPercent?:number;
      latePercent?:number};baseAwards?:{bullseye?:number;
      ring1?:number;ring2?:number;ring3?:number};
      sustainedFirstRingAvg?:{taps:number;avgPerTap:number}[];
      referenceRunTaps?:number;shimmer?:
      {bonusProgressPerShimmer?:number};throwBall?:
      {grabHoldMs?:number;grabDragPx?:number;
      throwMaxSpeedPxPerSec?:number}}|undefined;
  const orb01921=records.find(r=>r.id==="scene-listening-room-orb");
  const update01921Ok=ceiling01921?.ceilingsZeroUpgrades
      ?.roamingPercent===200
    &&ceiling01921?.ceilingsZeroUpgrades?.latePercent===100
    &&ceiling01921?.ceilingsMaxPrism?.roamingPercent===300
    &&ceiling01921?.ceilingsMaxPrism?.latePercent===200
    &&ceiling01921?.baseAwards?.bullseye===1.8
    &&ceiling01921?.baseAwards?.ring1===0.66
    &&ceiling01921?.baseAwards?.ring2===0.3
    &&ceiling01921?.baseAwards?.ring3===0.12
    &&ceiling01921?.sustainedFirstRingAvg
      ?.map(a=>`${a.avgPerTap}@${a.taps}`).join("/")
      ==="0.69@10/1.07@100/1.43@200/2@400"
    &&ceiling01921?.referenceRunTaps===186
    &&ceiling01921?.shimmer?.bonusProgressPerShimmer===1.5
    &&ceiling01921?.throwBall?.grabHoldMs===160
    &&ceiling01921?.throwBall?.grabDragPx===14
    &&ceiling01921?.throwBall?.throwMaxSpeedPxPerSec===2600
    &&!!orb01921?.tags.includes("throw-ball")
    &&["vD:0.19.21","vD:0.19.22","vD:0.19.23","vD:0.19.24"].includes(String(devNote01915?.extra?.ilyDevVersion))
    &&records.every(r=>r.status!=="implemented-live");
  checks.push({label:"ILY vD:0.19.21 recorded (ceilings +200/100 zero · +300/200 max Prism; base 1.80/.66/.30/.12; avg .69/1.07/1.43/2.00 at 10/100/200/400; reference 186; Shimmer 1.50 each; hold throw ball at other dot; moto owed, not ✅)",
    ok:update01921Ok,
    detail:update01921Ok?`ceilings +200/100 zero · +300/200 max · base 1.80/.66/.30/.12 · avg .69@10/1.07@100/1.43@200/2.00@400 · reference 186 · throw grab 160ms/14px max 2600px/s`
      :"vD:0.19.21 not applied yet — apply it from Export (ILY vD:0.19.21)"});
  /* ILY vD:0.19.22: dot 0.9px pop 14 full 96, ball
   * perspective, hoops lit 2.70 unlit/dot 1.80, Prism
   * hidden rainbow sparkle unlock, prism talent tree. */
  const update01922=records.find(r=>r.id==="system-shimmer-prism")
    ?.extra?.update01922 as {dot?:{startRadiusPx?:number;
      popOutProgress?:number;fullGrowthProgress?:number};
      perspective?:{depthScale?:{scale:number}[]};
      hoops?:{count?:number;awards?:{litHoop?:number;
      unlitHoop?:number;directDotHit?:number}};
      prism?:{talentTree?:{branches?:number;
      tiersPerBranch?:number;totalNodes?:number}}}|undefined;
  const dot01922=records.find(r=>r.id==="scene-red-dot-circle");
  const orb01922=records.find(r=>r.id==="scene-listening-room-orb");
  const prism01922=records.find(r=>r.id==="system-shimmer-prism");
  const update01922Ok=update01922?.dot?.startRadiusPx===0.9
    &&update01922?.dot?.popOutProgress===14
    &&update01922?.dot?.fullGrowthProgress===96
    &&update01922?.perspective?.depthScale
      ?.map(d=>d.scale).join("/")==="1.14/1/0.62/0.55"
    &&update01922?.hoops?.count===3
    &&update01922?.hoops?.awards?.litHoop===2.7
    &&update01922?.hoops?.awards?.unlitHoop===1.8
    &&update01922?.hoops?.awards?.directDotHit===1.8
    &&update01922?.prism?.talentTree?.branches===6
    &&update01922?.prism?.talentTree?.tiersPerBranch===3
    &&update01922?.prism?.talentTree?.totalNodes===18
    &&!!dot01922?.title.includes("0.9px")
    &&!!orb01922?.tags.includes("throw-hoops")
    &&!!prism01922?.tags.includes("hidden-prism")
    &&!!prism01922?.tags.includes("rainbow-sparkle")
    &&["vD:0.19.22","vD:0.19.23","vD:0.19.24"].includes(String(devNote01915?.extra?.ilyDevVersion))
    &&records.every(r=>r.status!=="implemented-live");
  checks.push({label:"ILY vD:0.19.22 recorded (dot 0.9px · pop 14 · full 96; ball perspective x1.14/x1.00/x0.62/x0.55; hoops lit 2.70 / unlit 1.80 / dot 1.80; Prism hidden, rainbow sparkle unlock, prism talent tree 6×3; moto owed, not ✅)",
    ok:update01922Ok,
    detail:update01922Ok?`dot 0.9px pop 14 full 96 · perspective 1.14/1/0.62/0.55 · hoops lit 2.70 unlit 1.80 dot 1.80 · Prism hidden rainbow sparkle unlock · talent tree 6×3`
      :"vD:0.19.22 not applied yet — apply it from Export (ILY vD:0.19.22)"});
  /* ILY vD:0.19.23: ball bonus hoops 47% shrink 20% both
   * gone 20s flat 0.25 no Shimmer; Prism Lens 5 reveal
   * tree/values icon border; Wonderland 90 psychedelic
   * between rainforest and Caldera. */
  const update01923=records.find(r=>r.id==="system-shimmer-prism")
    ?.extra?.update01923 as {ballBonus?:{tapsToAppear?:number;
      hoopCount?:number;hoopWidthFraction?:number;
      shrinkPercentPerCycle?:number;ballGoneSeconds?:number;
      awards?:{hoop?:number;directDotHit?:number};
      shimmerCredit?:boolean};
      prismLens?:{lensCostShimmer?:number};
      wonderland?:{total?:number;target?:string}}|undefined;
  const orb01923=records.find(r=>r.id==="scene-listening-room-orb");
  const prism01923=records.find(r=>r.id==="system-shimmer-prism");
  const alice01923=records.find(r=>r.id==="stage-alice-in-wonderland");
  const update01923Ok=update01923?.ballBonus?.tapsToAppear===10
    &&update01923?.ballBonus?.hoopCount===2
    &&update01923?.ballBonus?.hoopWidthFraction===0.47
    &&update01923?.ballBonus?.shrinkPercentPerCycle===20
    &&update01923?.ballBonus?.ballGoneSeconds===20
    &&update01923?.ballBonus?.awards?.hoop===0.25
    &&update01923?.ballBonus?.awards?.directDotHit===0.12
    &&update01923?.ballBonus?.shimmerCredit===false
    &&update01923?.prismLens?.lensCostShimmer===5
    &&update01923?.wonderland?.total===90
    &&update01923?.wonderland?.target==="cheshire grin"
    &&!!orb01923?.tags.includes("ball-bonus-hoops")
    &&!!prism01923?.tags.includes("prism-lens")
    &&!!prism01923?.title.startsWith("Prism —")
    &&alice01923?.status==="implemented-unverified"
    &&["vD:0.19.23","vD:0.19.24"].includes(String(devNote01915?.extra?.ilyDevVersion))
    &&records.every(r=>r.status!=="implemented-live");
  checks.push({label:"ILY vD:0.19.23 recorded (ball bonus hoops 47% · shrink 20%/cycle · both scored ball gone 20s · flat +0.25/hoop, no Shimmer; Prism Lens 5 reveals tree + earning values, lens icon/gold border; Wonderland 90 psychedelic between rainforest and Caldera; moto owed, not ✅)",
    ok:update01923Ok,
    detail:update01923Ok?`ball bonus 10 taps · 2 hoops 47% · shrink 20% · gone 20s · flat 0.25/0.12 no Shimmer · Lens 5 tree+values icon/border · Wonderland 90 psychedelic rainforest→Caldera`
      :"vD:0.19.23 not applied yet — apply it from Export (ILY vD:0.19.23)"});
  /* ILY vD:0.19.24: instructions removed, orbit dot
   * 36deg/tap, hoops top, perspective slow, streak Lens
   * only, Lens dev default owner. */
  const update01924=records.find(r=>r.id==="system-shimmer-prism")
    ?.extra?.update01924 as {instructions?:{approachInstructionText?:boolean};
      orbitDot?:{stepDegreesPerCountedTap?:number;tapsForFullOrbit?:number};
      hoopsTop?:{topEdgePxFromTop?:number;restCentreY390x844?:number};
      perspectiveSlow?:{throwReachUnchanged?:boolean;
        timeScale?:{heightFraction:number;scale:number}[]};
      streakLensOnly?:{gatedSurfaces?:string[]};
      lensDevDefault?:{value?:boolean;persisted?:boolean;
        charged?:boolean}}|undefined;
  const orb01924=records.find(r=>r.id==="scene-listening-room-orb");
  const prism01924=records.find(r=>r.id==="system-shimmer-prism");
  const update01924Ok=update01924?.instructions?.approachInstructionText===false
    &&update01924?.orbitDot?.stepDegreesPerCountedTap===36
    &&update01924?.orbitDot?.tapsForFullOrbit===10
    &&update01924?.hoopsTop?.topEdgePxFromTop===18
    &&update01924?.hoopsTop?.restCentreY390x844===57.75
    &&update01924?.perspectiveSlow?.throwReachUnchanged===true
    &&update01924?.perspectiveSlow?.timeScale?.[0]?.scale===0.55
    &&update01924?.perspectiveSlow?.timeScale?.[3]?.scale===1.14
    &&(update01924?.streakLensOnly?.gatedSurfaces?.length??0)===3
    &&update01924?.lensDevDefault?.value===true
    &&update01924?.lensDevDefault?.persisted===false
    &&update01924?.lensDevDefault?.charged===false
    &&!!orb01924?.tags.includes("orbit-dot")
    &&!!orb01924?.tags.includes("hoops-top")
    &&!!prism01924?.tags.includes("streak-lens-only")
    &&!!prism01924?.tags.includes("lens-dev-default")
    &&devNote01915?.extra?.ilyDevVersion==="vD:0.19.24"
    &&records.every(r=>r.status!=="implemented-live");
  checks.push({label:"ILY vD:0.19.24 recorded (instructions removed · orbit dot 36°/tap, 10 taps = full orbit · hoops at the very top · perspective slow x0.55 ceiling/x1.14 floor, reach unchanged · streak Lens only · Lens dev default owner; moto owed, not ✅)",
    ok:update01924Ok,
    detail:update01924Ok?`no instructions · orbit 36°/tap · hoops top edge 18px · slow x0.55→x1.14 · streak Lens-only · Lens dev-default owner unpersisted`
      :"vD:0.19.24 not applied yet — apply it from Export (ILY vD:0.19.24)"});
  /* Hexagon resolution slider 1–3 (World/Region/Place) with
   * nesting bumping the effective resolution down one: nest 1
   * 2→1, 3→2; nest 2 3→2, 4→3 (slider gains a Step stop). */
  const hexLayouts=([1,2,3] as const).map(res=>{
    const c=chooseFitCols(records,edges,390/714,undefined,res);
    return nestedLayout(records,edges,c,390/714,undefined,res); });
  const hexSpecs=worldSpecs(records,edges);
  const hexRegionTotal=hexSpecs.reduce((n,w)=>n+w.regions.length,0);
  const hexPlaceTotal=hexLayouts[2]!.places.length;
  const hexNodesInside=hexLayouts.every(lay=>lay.seq.every(r=>{
    const q=lay.pos.get(r.id), m=lay.meta.get(r.id);
    return !q||!m||pointInOrOnPoly(q,lay.units[m.unit]!.poly); }));
  const hexResOk=effectiveHexRes(1,0)===1&&effectiveHexRes(2,0)===2
    &&effectiveHexRes(3,0)===3
    &&effectiveHexRes(2,1)===1&&effectiveHexRes(3,1)===2
    &&effectiveHexRes(4,1)===3
    &&effectiveHexRes(3,2)===1&&effectiveHexRes(4,2)===2
    &&effectiveHexRes(5,2)===3
    &&effectiveHexRes(1,1)===1&&effectiveHexRes(1,2)===1
    &&hexLayouts[0]!.units.length===hexSpecs.length
    &&hexLayouts[0]!.units.every(c=>c.kind==="world")
    &&hexLayouts[1]!.units.length===hexRegionTotal
    &&hexLayouts[1]!.units.every(c=>c.kind==="region")
    &&hexPlaceTotal>hexRegionTotal
    &&hexLayouts[2]!.units.every(c=>c.kind==="place")
    &&hexLayouts.every(lay=>lay.arrangement.holes===0)
    &&hexNodesInside;
  checks.push({label:"Tile resolution slider 1–3 (1 World · 2 Region · 3 Place sections, perfect tessellation at each) and nesting bumps effective resolution down one per nest tier, so changing nest tier always redraws the cells (nest 1: 2→1, 3→2, 4→3; nest 2: 3→1, 4→2, 5→3)",
    ok:hexResOk,
    detail:hexResOk?`res 1: ${hexLayouts[0]!.units.length} World cells · res 2: ${hexLayouts[1]!.units.length} Region cells · res 3: ${hexPlaceTotal} Place-section cells, 0 holes, every node inside its cell; nest bumps one per tier`
      :"tile resolution layouts failed — check units/holes/nesting bump"});
  /* Res-3 Place sections (2026-12-30 fix): World 1 alone is
   * exactly 3 cells — Transit 0.1's Places, Rainbow Bloom,
   * Operating Theatre — one Stage path section per cell, at most
   * two rows each, in every tile shape; squares and triangles
   * tessellate perfectly too (no holes, no duplicate cells,
   * every node inside its cell, consecutive cells share an edge
   * along the chain Worlds 1–3). */
  const shapeLayouts=TILE_SHAPES.map(shape=>{
    const w1=nestedLayout(records,edges,2,390/714,[1],3,shape);
    const chain=nestedLayout(records,edges,2,390/714,[1,2,3],3,shape);
    const all=nestedLayout(records,edges,2,390/714,undefined,2,shape);
    const inside=(lay:NestedLayout)=>lay.seq
      .filter(r=>lay.meta.has(r.id)).every(r=>
        pointInOrOnPoly(lay.pos.get(r.id)!,
          lay.units[lay.meta.get(r.id)!.unit]!.poly));
    const adjacent=(lay:NestedLayout)=>{
      for(let i=0;i<lay.seq.length-1;i++){
        const a=lay.meta.get(lay.seq[i]!.id);
        const b=lay.meta.get(lay.seq[i+1]!.id);
        if(!a||!b||a.unit===b.unit) continue;
        const pa=new Set(lay.units[a.unit]!.poly
          .map(q=>`${q.x.toFixed(1)},${q.y.toFixed(1)}`));
        const common=lay.units[b.unit]!.poly
          .filter(q=>pa.has(`${q.x.toFixed(1)},${q.y.toFixed(1)}`))
          .length;
        if(common<2) return false;
      }
      return true;
    };
    return {shape,w1,chain,all,
      ok:w1.units.length===3
        &&w1.units.every(c=>c.rows<=2)
        &&[w1,chain,all].every(lay=>lay.arrangement.holes===0
          &&new Set(lay.units.map(c=>`${c.hexCol},${c.hexRow}`)).size
            ===lay.units.length&&inside(lay))
        &&adjacent(chain)};
  });
  checks.push({label:"Res 3 Place sections + tile shapes: World 1 alone is 3 cells (one Stage path section per cell, ≤2 rows — no 5 cells with 3 rows crammed in one), and hexagon/square/triangle cells all tessellate perfectly with the path crossing shared edges",
    ok:shapeLayouts.every(x=>x.ok),
    detail:shapeLayouts.map(x=>
      `${x.shape}: W1 res3 ${x.w1.units.length} cells [${x.w1.units.map(c=>c.rows).join("/")} rows], chain 1–3 ${x.chain.units.length} cells, all res2 ${x.all.units.length} cells, holes ${x.all.arrangement.holes}`).join(" · ")});
  /* Tessellation validator sweep (2026-12-31): every shape ×
   * resolution at phone (390/412), landscape and desktop aspects,
   * both grouping modes at res 3 — exact cell count, zero
   * positive-area overlap, shared-edge endpoints matching,
   * connectivity, no holes, parent outline = union boundary,
   * each unit in exactly one World, triangle parity alternating,
   * and real CellContacts for every consecutive unit pair. */
  const sweepAspects:[string,number][]=[["390px",390/714],
    ["412px",412/915],["landscape",915/412],["desktop",1440/900]];
  const sweepResults:{label:string;report:TessellationReport}[]=[];
  for(const shape of TILE_SHAPES)
    for(const res of [1,2,3] as const)
      for(const [name,aspect] of sweepAspects){
        const lay=nestedLayout(records,edges,2,aspect,undefined,res,shape);
        sweepResults.push({label:`${shape} res${res} ${name}`,
          report:validateTessellation(lay)});
      }
  for(const shape of TILE_SHAPES){
    const lay=nestedLayout(records,edges,2,390/714,undefined,3,shape,
      "per-place");
    sweepResults.push({label:`${shape} res3 per-place 390px`,
      report:validateTessellation(lay)});
  }
  const sweepBad=sweepResults.filter(x=>!x.report.ok);
  checks.push({label:"Tessellation validator: exact cell count, zero positive-area overlap, shared-edge endpoints match, connected, no unintended holes, parent outline = union boundary, each unit in exactly one World, triangles alternating parity — all shapes × resolutions × 390/412px, landscape, desktop, both grouping modes",
    ok:sweepBad.length===0,
    detail:sweepBad.length
      ?sweepBad.map(x=>`${x.label}: ${x.report.detail}`).join(" · ")
      :`${sweepResults.length} layouts valid · e.g. ${sweepResults[0]!.label}: ${sweepResults[0]!.report.detail}`});
  /* Grouping modes explicit (2026-12-31): stage-section (Dayne's
   * spec, default) keeps World 1 at exactly 3 res-3 cells;
   * per-place gives exactly one cell per Place (plus explicit
   * Crossroad/pre-Place cells) and would make World 1 five-plus
   * cells — the conflict is surfaced, not silently overridden. */
  const w1Section=nestedLayout(records,edges,2,390/714,[1],3);
  const w1PerPlace=nestedLayout(records,edges,2,390/714,[1],3,
    "hexagon","per-place");
  const w1Places=w1PerPlace.seq.filter(r=>r.type==="Destination"
    &&w1PerPlace.meta.has(r.id)).length;
  const perPlaceCellsWithPlace=w1PerPlace.units
    .filter(c=>c.recordId).length;
  checks.push({label:"Res-3 grouping explicit: Stage-section (default, Dayne's spec) = World 1 exactly 3 cells, one path section per cell; per-Place (opt-in) = exactly one cell per Place with Crossroads/pre-Place explicit, Stage never merging Places",
    ok:w1Section.units.length===3
      &&perPlaceCellsWithPlace===w1Places
      &&w1PerPlace.units.every(c=>c.kind==="place"),
    detail:`stage-section W1 ${w1Section.units.length} cells · per-place W1 ${w1PerPlace.units.length} cells (${perPlaceCellsWithPlace} Place cells for ${w1Places} Places + ${w1PerPlace.units.length-perPlaceCellsWithPlace} explicit Crossroad/pre-Place)`});
  /* Graph-aware sequencing diagnostics: cycles, missing/multiple
   * successors, disconnected records and Stage conflicts are
   * reported; authored order is never overridden or discarded. */
  const seqDiag=sequenceDiagnostics(records,edges);
  checks.push({label:"Graph-aware sorting: route-to > branch/merge > Stage > Place > numeric fallback for ties, authored order never overridden; cycle detection + missing/multiple successor, disconnected and Stage-conflict diagnostics",
    ok:seqDiag.cycles.length===0,
    detail:`${seqDiag.routeEdges} route-to · ${seqDiag.branchEdges} branch · ${seqDiag.mergeEdges} merge edges in sequence · cycles ${seqDiag.cycles.length} · missing successor ${seqDiag.missingSuccessor.length} · multiple successors ${seqDiag.multipleSuccessors.length} · disconnected ${seqDiag.disconnected.length} · Stage conflicts (returns/shortcuts) ${seqDiag.stageConflicts.length}`});
  /* Bounded nested bands: constrained allocation never exceeds
   * the parent span, gaps shrink before segments do, at every
   * nest tier's segment counts and parent widths. */
  const bandCases:[number,number[]][]=[[0,[1,1]],[12,[3,1,2]],
    [60,[1,1,1,1,1]],[240,[5,3,8,2]],[900,[1,2,3,4,5,6]]];
  const bandOk=bandCases.every(([span,weights])=>{
    const segs=allocateBand(100,100+span,weights,6);
    return segs.every(sg=>sg.start>=100-1e-9
      &&sg.start+sg.width<=100+span+1e-9&&sg.width>=0);
  });
  checks.push({label:"Bounded nested bands: segment allocation partitions the actual usable interior and never exceeds its parent (gaps/type shrink first; no minimum width/height pushes a band outside) at nest tiers 1 and 2",
    ok:bandOk,
    detail:bandCases.map(([span,w])=>
      `${span}px/${w.length} segs gap ${allocateBand(0,span,w,6)[0]?.gap.toFixed(1)}`).join(" · ")});
  /* Global colour schemes: three schemes, each with border-only
   * hue sequence and the same content relation for every World. */
  const schemeResults=WORLD_SCHEMES.map(scheme=>{
    const pals=Array.from({length:10},(_,i)=>
      worldPalette(i+1,scheme.id));
    const ok=pals.every((pal,i)=>
      pal.hue===scheme.borderHues[i<5?i:9-i]
      &&pal.internalHues.every((h,j)=>
        h===(pal.hue+scheme.internalOffsets[j]!)%360)
      &&new Set(pal.internal).size===6);
    return {scheme,ok,
      detail:`${scheme.label}: borders ${pals.map(p=>p.hue).join("→")} · content offsets ${scheme.internalOffsets.join("/")}`};
  });
  checks.push({label:"Global colour schemes (3): Rainbow + complement, Triadic contrast, Analogous + warm accent — only World borders carry the hue sequence, contents keep the same complementary/contrasting relation to each base colour in every World",
    ok:schemeResults.every(x=>x.ok),
    detail:schemeResults.map(x=>x.detail).join(" · ")});
  /* Dynamic smooth resize: fractional effective resolution
   * blends the integer layouts either side (slider drag / nest
   * animation); midpoint finite, bounds exactly interpolated,
   * place hexagons grow and collapse in both directions. */
  const fracLo=nestedLayout(records,edges,4,390/714,undefined,2);
  const fracHi=nestedLayout(records,edges,4,390/714,undefined,3);
  const fracMid=blendLayouts(fracLo,fracHi,0.5);
  const fracBack=blendLayouts(fracHi,fracLo,0.5);
  const fracOk=effectiveHexResFloat(2.5,0)===2.5
    &&effectiveHexResFloat(4.5,2)===2.5
    &&effectiveHexResFloat(5,2)===3
    &&effectiveHexResFloat(1,2)===1
    &&[...fracMid.pos.values()].every(q=>
      Number.isFinite(q.x)&&Number.isFinite(q.y))
    &&Math.abs(fracMid.bounds.w-(fracLo.bounds.w+fracHi.bounds.w)/2)<1e-6
    /* Lattice-incompatible blends crossfade: mid-frame geometry
     * is exactly one valid layout (validator-clean), never an
     * interpolated gap/overlap frame. */
    &&fracMid.crossfade?.t===0.5&&fracBack.crossfade?.t===0.5
    &&validateTessellation(fracMid).ok
    &&validateTessellation(fracBack).ok
    &&validateTessellation(blendLayouts(fracLo,fracHi,0.25)).ok
    &&validateTessellation(blendLayouts(fracLo,fracHi,0.75)).ok;
  checks.push({label:"Dynamic smooth resize: adjusting the hexagon slider or nest tier blends fractional effective resolutions live (finite midpoint, interpolated bounds; lattice-incompatible frames crossfade between valid layouts, never interpolated gaps/overlaps)",
    ok:fracOk,
    detail:fracOk?`midpoint ${fracMid.pos.size} nodes finite, bounds interpolated, crossfade frames validator-clean at t=0.25/0.5/0.75 both ways; drag snaps on release, nest animates the bump`
      :"fractional hex-res blend failed"});
  /* Smooth movement between configurations + palettes together:
   * blendLayouts endpoints are exact, the midpoint is finite
   * geometry with entering/leaving containers present, and all
   * ten World palettes exist with six internal colours each. */
  const blendTarget=worldSpecs(records,edges).length>=3
    ?nestedLayout(records,edges,SERP_COLS,undefined,[1,2,3]):layout;
  const blendMid=blendLayouts(layout,blendTarget,0.5);
  const blendFinite=[...blendMid.pos.values()]
    .every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y))
    &&blendMid.worlds.every(c=>c.poly.every(q=>
      Number.isFinite(q.x)&&Number.isFinite(q.y)))
    &&blendMid.regions.every(c=>c.poly.every(q=>
      Number.isFinite(q.x)&&Number.isFinite(q.y)));
  const allPalettes=Array.from({length:10},(_,i)=>worldPalette(i+1));
  checks.push({label:"Map glides smoothly between configurations (blend endpoints exact; shared-lattice interpolation when units match, short crossfade between valid layouts otherwise) and all ten World palettes are shown together (border + six content colours each)",
    ok:blendLayouts(layout,blendTarget,0)===layout
      &&blendLayouts(layout,blendTarget,1)===blendTarget
      &&blendFinite
      &&validateTessellation(blendMid).ok
      &&allPalettes.every(pal=>pal.internal.length===6
        &&pal.internalHues.length===6),
    detail:`blend all→Worlds 1–3 midpoint: ${blendMid.pos.size} node positions, ${blendMid.worlds.length} World borders, ${blendMid.regions.length} Region cells, validator-clean ${blendMid.crossfade?"(crossfade)":"(shared-lattice)"}; palettes ${allPalettes.map(pal=>`W${pal.num} ${pal.hue}°${pal.dark?"d":"b"}`).join(" ")}`});
  const orphans=records.filter(r=>!r.parentId&&r.type!=="Area");
  const orphanOnGameplay=orphans.filter(isGameplayRecord);
  checks.push({label:"Loose ends live on the Concept map, never floating on the Gameplay map",
    ok:orphanOnGameplay.length===0,
    detail:`${orphans.length} unparented records (${orphans.map(r=>displayType(r.type)).join(", ")||"none"}), ${orphanOnGameplay.length} drawn as gameplay`});
  /* Dynamic fit-to-fill regression check: at phone, phone-with-
   * drawer/detail, desktop and desktop-with-drawer rectangles, the
   * chosen column count + solved vertical pitch must fill both axes
   * (outermost outline one path thickness from every edge). */
  const fitRects:[string,number,number][]=[["phone",390,714],
    ["phone+drawer/detail",390,374],["desktop",1440,900],["desktop+drawer",1100,900]];
  const fitResults=fitRects.map(([name,w,h])=>{
    const aspect=(w-PATH_PX*2)/(h-PATH_PX*2);
    const c=chooseFitCols(records,edges,aspect);
    const best={c,b:journeyFit(records,edges,c,aspect).bounds};
    const kk=Math.min((w-PATH_PX*2)/best!.b.w,(h-PATH_PX*2)/best!.b.h);
    return {name,c:best!.c,fillW:best!.b.w*kk/w,fillH:best!.b.h*kk/h}; });
  checks.push({label:"Dynamic fit fills the screen on both axes (no letterbox) as the drawer/detail opens, closes and resizes — the opening fit is the whole tessellation, all ten Worlds at once, re-solved for each rectangle",
    ok:fitResults.every(r=>r.fillW>=0.96&&r.fillH>=0.96),
    detail:`tessellation:  ${fitResults.map(r=>`${r.name} hex${r.c} ${Math.round(r.fillW*100)}%×${Math.round(r.fillH*100)}%`).join(" · ")}`});
  /* World multi-select (2026-12-30): each numbered button in the
   * top bar toggles its World in/out of the displayed set (All =
   * all ten tessellated; ‹ › cycle one World on its own). A
   * toggled selection is re-solved into a perfect tessellation
   * for just those Worlds (not a zoom into the full arrangement),
   * so every single World — and
   * every tested subset — must fill both axes at phone and
   * desktop rectangles, keeping numbers/colours. */
  const soloSpecs=worldSpecs(records,edges);
  const soloResults=soloSpecs.map(spec=>{
    const perRect=fitRects.filter(([name])=>name==="phone"||name==="desktop")
      .map(([name,w,h])=>{
        const aspect=(w-PATH_PX*2)/(h-PATH_PX*2);
        const c=chooseFitCols(records,edges,aspect,[spec.num]);
        const best={c,b:journeyFit(records,edges,c,aspect,[spec.num]).bounds};
        const kk=Math.min((w-PATH_PX*2)/best!.b.w,(h-PATH_PX*2)/best!.b.h);
        return {name,c:best!.c,fillW:best!.b.w*kk/w,fillH:best!.b.h*kk/h}; });
    return {spec,perRect}; });
  checks.push({label:"World multi-select, one at a time: each World alone (‹ › arrows cycle it) re-solves and fills both axes, keeping its number and rainbow colour, its Regions tessellating inside its border; All returns to the full tessellation",
    ok:soloSpecs.length===10&&soloResults.every(r=>
      r.perRect.every(x=>x.fillW>=0.96&&x.fillH>=0.96)),
    detail:soloResults.map(r=>`${r.spec.num} ${worldShortName(r.spec.name)} ${
      r.perRect.map(x=>`${x.name} hex${x.c} ${Math.round(x.fillW*100)}%×${Math.round(x.fillH*100)}%`).join("/")}`).join(" · ")});
  const subsets=[[1,2],[2,7],[1,2,3],[3,7,9],[1,2,3,4,5],[6,7,8,9,10],
    [1,3,5,7,9],[2,4,6,8,10]];
  const subsetResults=subsets.map(sel=>{
    const perRect=fitRects.filter(([name])=>name==="phone"||name==="desktop")
      .map(([name,w,h])=>{
        const aspect=(w-PATH_PX*2)/(h-PATH_PX*2);
        const c=chooseFitCols(records,edges,aspect,sel);
        const b=journeyFit(records,edges,c,aspect,sel).bounds;
        const kk=Math.min((w-PATH_PX*2)/b.w,(h-PATH_PX*2)/b.h);
        const lay=nestedLayout(records,edges,c,aspect,sel);
        const cells=lay.regions.map(g=>`${g.hexCol},${g.hexRow}`);
        const perfect=new Set(cells).size===cells.length
          &&lay.arrangement.holes===0;
        return {name,c,fillW:b.w*kk/w,fillH:b.h*kk/h,
          drawn:lay.worlds.map(x=>x.num).join(","),
          perfect,method:lay.arrangement.method,
          contacts:`${lay.arrangement.desiredWeight}/${lay.arrangement.desiredTotal}`}; });
    return {sel,perRect}; });
  checks.push({label:"World multi-select, subsets: every toggled set re-solves into a perfect tessellation (exact shared edges, no gaps/overlaps/holes) filling both axes, only the selected Worlds drawn; toggling every World back on returns to the full tessellation",
    ok:subsetResults.every(r=>r.perRect.every(x=>
      x.fillW>=0.96&&x.fillH>=0.96&&x.perfect
      &&x.drawn===r.sel.join(","))),
    detail:subsetResults.map(r=>`{${r.sel.join(",")}} ${
      r.perRect.map(x=>`${x.name} ${x.method} contacts ${x.contacts} ${Math.round(x.fillW*100)}%×${Math.round(x.fillH*100)}%`).join("/")}`).join(" · ")});
  /* Nest-tiers option (2026-12-30): 0–2 lowest tiers can collapse
   * as segments on a band attached to the level above — Steps as
   * segments on their Place's band (1), Places (subdivided into
   * their Steps) as segments on their Region's band (2). The data
   * behind it: every Place's Steps, every Region's Places. */
  const bandPlaces=layout.seq.filter(r=>r.type==="Destination");
  const bandSteps=bandPlaces.reduce((n,place)=>n+records.filter(r=>
    r.type==="Scene"&&r.parentId===place.id).length,0);
  const bandRegions=layout.regions.filter(g=>layout.seq.some(r=>
    r.type==="Destination"&&layout.meta.get(r.id)?.region
      ===layout.regions.indexOf(g)));
  checks.push({label:"Nest 0–2 tiers as segments on a band attached to the level above: Steps → Place band (1), Places subdivided into Steps → Region band (2)",
    ok:bandPlaces.length>0&&bandSteps>0&&bandRegions.length>=layout.regions.length-1,
    detail:`${bandSteps} Step segments across ${bandPlaces.length} Place bands · ${bandPlaces.length} Place segments across ${bandRegions.length} Region bands`});
  /* Canonical geography + Stage-2 reorganisation (2026-12-31):
   * no Region name drawn twice in a World (the three-Kafka-House
   * bug), World 2 organised like World 1 (Astral Plane first
   * half ≈ Dark Room + Revelation length, Kafka House other
   * half, Lab last before World 3), fork to Kafka (2A) or the
   * Barren/Bleak Wasteland (2B). */
  const geoSpecs=worldSpecs(records,edges);
  const dupRegions=geoSpecs.flatMap(w=>{
    const seen=new Set<string>(); const dups:string[]=[];
    for(const g of w.regions){ if(seen.has(g.name)) dups.push(`${w.name} › ${g.name}`);
      seen.add(g.name); }
    return dups; });
  const geoW1=geoSpecs[0], geoW2=geoSpecs[1], geoW3=geoSpecs[2];
  const geoDark=geoW1?.regions.find(g=>g.name==="The Dark Room");
  const geoAstral=geoW2?.regions.find(g=>g.name==="The Astral Plane");
  const geoKafka=geoW2?.regions.find(g=>g.name==="Kafka House");
  const geoLabLast=!!geoKafka&&geoKafka.nodes[geoKafka.nodes.length-1]?.id==="scene-lab-lab";
  const geoFork=records.find(r=>r.id==="scene-astral-plane-astral-fork");
  const stage2Ok=dupRegions.length===0
    &&geoW2?.regions.length===2&&!!geoAstral&&!!geoKafka&&geoLabLast
    &&geoW3?.regions[0]?.name==="Terrarium"
    &&Math.abs((geoAstral?.nodes.length??0)-(geoDark?.nodes.length??0))<=3
    &&Math.abs((geoKafka?.nodes.length??0)-(geoAstral?.nodes.length??0))<=3
    &&/2A/.test(geoFork?.summary??"")&&/2B/.test(geoFork?.summary??"");
  checks.push({label:"Canonical geography, Stage 2 like Stage 1: one hexagon per Region (no duplicate Kafka House Regions), World 2 = Astral Plane half (≈ Dark Room + Revelation) + Kafka House half ending at the Lab gate into World 3, fork to Kafka House (2A) or Barren Wasteland (2B)",
    ok:stage2Ok,
    detail:stage2Ok
      ?`Dark Room ${geoDark!.nodes.length} nodes · Astral Plane ${geoAstral!.nodes.length} · Kafka House ${geoKafka!.nodes.length} (Lab last) · World 3 starts Terrarium · 0 duplicate Regions`
      :`duplicate Regions: ${dupRegions.join(", ")||"none"} · World 2 Regions: ${geoW2?.regions.map(g=>`${g.name} (${g.nodes.length})`).join(", ")||"—"} · World 3 first Region: ${geoW3?.regions[0]?.name??"—"} — apply the Stage-2 reorganisation from Export`});
  /* Label-pill geometry: pill heights are font×1.55 at the caps
   * above. A Region pill sits just inside its hexagon's flat top,
   * so REGION_TOP must clear it plus a Place star at the minimum
   * vertical pitch scale (v=0.75); a World pill sits on its border
   * at the clearest sampled point, inside the bounds clearance.
   * Semantic zoom in MapView keeps Place labels and non-entry
   * Stage pills off the whole-map fit, where spacing is narrower
   * than the text. */
  const worldPillHalf=WORLD_PILL_FONT_MAX*1.55/2;
  const regionPillHalf=REGION_PILL_FONT_MAX*1.55/2;
  checks.push({label:"Label pills clear the content: Region pills inside their hexagon's flat top clear the first row, World pills sit on the border at its clearest point (semantic zoom hides Place labels + non-entry Stage pills at whole-map fit)",
    ok:REGION_TOP*0.75>=30+regionPillHalf+34
      &&REGION_BOTTOM*0.75>=34
      &&BOUNDS_PAD_Y>=worldPillHalf,
    detail:`Region pill centre 30 inside the flat top, ±${regionPillHalf.toFixed(0)}; REGION_TOP×0.75=${(REGION_TOP*0.75).toFixed(0)} clears pill + star 34; bounds clearance ${BOUNDS_PAD_Y} ≥ World pill ±${worldPillHalf.toFixed(0)}`});
  void byId;
  return checks;
}

/** Taxonomy problems in the stored data and how presentation resolves them
 * (records preserved, never silently rewritten). */
export function taxonomyIssues(records:Rec[]):string[]{
  const issues:string[]=[]; const byId=new Map(records.map(r=>[r.id,r]));
  const dests=records.filter(r=>r.type==="Destination");
  const legacyDark=records.filter(r=>r.area==="The Dark Room").length;
  if(legacyDark)
    issues.push(`${legacyDark} records still store the World as “The Dark Room” in their area field. The World is Dark World; The Dark Room is the Region inside it. Presentation already reads it that way — the semantic-rework action (Export tab) rewrites the stored value.`);
  const stageParented=dests.filter(d=>byId.get(d.parentId)?.type==="Stage");
  if(stageParented.length)
    issues.push(`${stageParented.length} Places store a Stage record as parent. Presentation reparenting: a Place's where-parent is its Region (inside one World); its Stage is the order it is visited in on the Journey — sequence, not a container.`);
  for(const [inset,broad] of Object.entries(INSET_AREAS)){
    const ds=dests.filter(d=>d.area===inset);
    if(ds.length) issues.push(`“${inset}” is a superseded single-Place inset World (${ds.map(d=>d.title).join(", ")}) — its Place sits inside the “${broad}” World outline (Kafka House Region) until the Tiny Planet update rewrites the stored area value.`);
  }
  const orphans=records.filter(r=>!r.parentId&&!["Area"].includes(r.type));
  if(orphans.length){
    const kinds=[...new Set(orphans.map(r=>displayType(r.type)))].join(", ");
    issues.push(`${orphans.length} records have no parent (${kinds}) — they live on the Concept map (systems, cut lines, notes) until placed in the sequence; none float on the Gameplay map.`);
  }
  const placeholders=records.filter(r=>r.type==="Stage"&&r.role==="placeholder");
  if(placeholders.length)
    issues.push(`${placeholders.length} placeholder Stages (${placeholders.map(r=>`${stageCode(r)} ${r.title}`).join("; ")}) are deferred groupings: their implemented content stays on the Journey as post-Cut-Line expansion, never a gate for Cut Line A/B.`);
  const beats=records.filter(r=>r.type==="Beat").length;
  if(beats)
    issues.push(`${beats} tap-detail records sit under Steps (inspector children + Journey audit). They are not a map layer: a Step is the smallest thing on either map.`);
  return issues;
}


/** Duplicate check over the live records: literal duplicates (same id,
 * same type+title, identical summary, stacked map position) and shadow
 * representations (a legacy Route record restating the Journey, a Region
 * with the same name as its World, "contains" edges restating parentId).
 * Repeated per-Step tap detail (e.g. "Coupon + fragments" inside each of the
 * 11 beat scenes) are reported as repeated titles, not merged: they are
 * distinct steps in distinct scenes. Nothing here rewrites records. */
export interface DupGroup { label:string; detail:string; ids:string[] }
export function duplicateReport(records:Rec[], edges:Edge[]):DupGroup[]{
  const groups:DupGroup[]=[]; const byId=new Map(records.map(r=>[r.id,r]));
  const groupBy=(key:(r:Rec)=>string)=>{
    const m=new Map<string,Rec[]>();
    for(const r of records){ const k=key(r); if(!k) continue;
      const a=m.get(k)??[]; a.push(r); m.set(k,a); }
    return [...m.entries()].filter(([,v])=>v.length>1); };
  for(const [id,rs] of groupBy(r=>r.id))
    groups.push({label:`Duplicate id “${id}”`,detail:`${rs.length} records share this id.`,ids:rs.map(r=>r.id)});
  // Identical summary across different types = one thing stored as several
  // record types (Scene + Puzzle + Message). Same-type generic summaries
  // (photo fragments of one slot, zone descriptions) are not duplicates.
  for(const [summary,rs] of groupBy(r=>r.type==="Narration"?"":r.summary.trim())){
    // Narration excluded: a Beat line's text is its Scene's summary by design.
    if(new Set(rs.map(r=>r.type)).size<2) continue;
    groups.push({label:`Same content as ${rs.length} record types: ${rs.map(r=>`${displayType(r.type)} “${r.title}”`).join(" = ")}`,
      detail:`Identical summary “${summary.slice(0,110)}${summary.length>110?"…":""}”`,
      ids:rs.map(r=>r.id)}); }
  for(const [key,rs] of groupBy(r=>`${r.type}|${r.title.trim().toLowerCase()}`)){
    if(rs.every(r=>r.summary.trim()&&r.summary.trim()===rs[0]!.summary.trim())) continue;
    groups.push({label:`Repeated ${displayType(key.split("|")[0]!)} title “${rs[0]!.title}” ×${rs.length}`,
      detail:`Same title in ${rs.length} places (${rs.map(r=>byId.get(r.parentId)?.title??"unparented").slice(0,4).join(", ")}${rs.length>4?", …":""}). Distinct records unless their summaries also match.`,
      ids:rs.map(r=>r.id)}); }
  for(const [,rs] of groupBy(r=>r.title.trim().toLowerCase())){
    const types=new Set(rs.map(r=>r.type));
    if(types.size<2||[...types].every(t=>t==="Area"||t==="Zone")) continue;
    /* A Region named for the Place inside it (The Astral Plane
     * Region containing The Astral Plane Place) is nesting, not a
     * duplicate — same as a World/Region name pair. */
    if(rs.length===2&&types.has("Zone")&&types.has("Destination")
      &&rs.find(r=>r.type==="Destination")!.zone===rs.find(r=>r.type==="Zone")!.title) continue;
    groups.push({label:`Same name, different types: ${rs.map(r=>`${displayType(r.type)} “${r.title}”`).join(" = ")}`,
      detail:"A Place, its Step and/or its item sharing one name — related, but reads as duplicates in the table.",
      ids:rs.map(r=>r.id)}); }
  const routeEdges=edges.filter(e=>e.kind==="route-to");
  const shadowRoutes=records.filter(r=>r.type==="Route"&&
    routeEdges.some(e=>e.label===r.title||e.fromId===r.id));
  if(shadowRoutes.length)
    groups.push({label:`${shadowRoutes.length} legacy Route records shadow the Journey itself`,
      detail:`The Journey already draws each leg (${shadowRoutes.slice(0,3).map(r=>r.title).join("; ")}${shadowRoutes.length>3?"; …":""}). Route records are retired and drawn on neither map.`,
      ids:shadowRoutes.map(r=>r.id)});
  for(const z of records.filter(r=>r.type==="Zone")){
    const area=records.find(r=>r.type==="Area"&&r.title===z.title);
    if(area) groups.push({label:`“${z.title}” is both a World and a Region`,
      detail:"A World and Region sharing one name — the World should be renamed (e.g. Dark World containing The Dark Room).",
      ids:[area.id,z.id]}); }
  const containsDup=edges.filter(e=>e.kind==="contains"&&byId.get(e.toId)?.parentId===e.fromId);
  if(containsDup.length)
    groups.push({label:`${containsDup.length} “contains” edges restate parent links`,
      detail:"Hierarchy is already stored as each record's parent; these edges duplicate it (hidden in the inspector, kept in exports).",
      ids:[]});
  const pos=computeLayout(records,edges);
  const drawn=records.filter(r=>isGameplayRecord(r)&&!["Area","Zone","Stage"].includes(r.type));
  const byPos=new Map<string,Rec[]>();
  for(const r of drawn){ const p=pos.get(r.id); if(!p) continue;
    const k=`${p.x},${p.y}`; const a=byPos.get(k)??[]; a.push(r); byPos.set(k,a); }
  for(const [k,rs] of byPos) if(rs.length>1)
    groups.push({label:`Stacked on the map at ${k}: ${rs.map(r=>`${displayType(r.type)} “${r.title}”`).join(" + ")}`,
      detail:"Different records drawn on the exact same point (position is derived from Order — check for duplicate Order/parent).",
      ids:rs.map(r=>r.id)});
  return groups;
}

/* ---------------- Story tab: narration in every Stage ----------------
 * One Narration record per line, parented to its Stage. extra.story
 * carries set / enabled / trigger plus the last-synced ILY baseline
 * (syncedText/syncedOrder/syncedTriggerValue); sync state is derived
 * by comparing the live line against that baseline, never stored. */
export interface StoryMeta {
  set:string; setOrder:number; enabled:boolean;
  triggerKind:string; triggerValue:number; phase:string; sceneId:string;
  syncedText:string; syncedOrder:number; syncedTriggerValue:number;
  ilyMissing:boolean;
}
export const storyMetaOf=(r:Rec):StoryMeta=>{
  const s=(r.extra?.story??{}) as Partial<StoryMeta>;
  return { set:String(s.set??"Manual"), setOrder:Number(s.setOrder??0),
    enabled:s.enabled!==false, triggerKind:String(s.triggerKind??"manual"),
    triggerValue:Number(s.triggerValue??0), phase:String(s.phase??""),
    sceneId:String(s.sceneId??""), syncedText:String(s.syncedText??""),
    syncedOrder:Number(s.syncedOrder??0),
    syncedTriggerValue:Number(s.syncedTriggerValue??0),
    ilyMissing:s.ilyMissing===true };
};
export type StoryState="in-sync"|"edited"|"new"|"missing";
export const storyStateOf=(r:Rec):StoryState=>{
  const m=storyMetaOf(r);
  if(m.ilyMissing) return "missing";
  if(!m.syncedText) return "new";
  return r.summary!==m.syncedText||r.order!==m.syncedOrder
    ||m.triggerValue!==m.syncedTriggerValue||!m.enabled ? "edited" : "in-sync";
};
export const storyTriggerLabel=(r:Rec):string=>{
  const m=storyMetaOf(r);
  if(m.triggerKind==="progress-threshold")
    return `progress ${m.triggerValue}/340${m.phase?` · ${m.phase}`:""}`;
  if(m.triggerKind==="beat-entry") return `Beat ${m.triggerValue} entry`;
  return m.triggerValue?`manual · ${m.triggerValue}`:"manual";
};
export interface StorySet { name:string; setOrder:number; lines:Rec[] }
export interface StoryStage { stage:Rec; world:string; worldNum:number;
  sets:StorySet[]; lines:Rec[] }
export interface StoryWorld { name:string; num:number; stages:StoryStage[];
  lineCount:number }
/** Every Stage, grouped World (1–10, then menu/optional) → Stage →
 * set → lines in order. Stages with no narration stay listed, empty. */
export function storyTree(records:Rec[]):StoryWorld[]{
  const linesByStage=new Map<string,Rec[]>();
  for(const r of records) if(r.type==="Narration"){
    const a=linesByStage.get(r.parentId)??[]; a.push(r);
    linesByStage.set(r.parentId,a); }
  const stages=records.filter(r=>r.type==="Stage")
    .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
  const worlds=new Map<string,StoryWorld>();
  for(const stage of stages){
    const world=broadAreaOf(stage)||"Menu & optional";
    const num=worldNumOf(world);
    let w=worlds.get(world);
    if(!w){ w={name:world,num,stages:[],lineCount:0}; worlds.set(world,w); }
    const lines=(linesByStage.get(stage.id)??[]).slice()
      .sort((a,b)=>storyMetaOf(a).setOrder-storyMetaOf(b).setOrder
        ||a.order-b.order||a.id.localeCompare(b.id));
    const sets:StorySet[]=[];
    for(const line of lines){
      const m=storyMetaOf(line);
      let set=sets[sets.length-1];
      if(!set||set.name!==m.set){
        set={name:m.set,setOrder:m.setOrder,lines:[]}; sets.push(set); }
      set.lines.push(line);
    }
    w.stages.push({stage,world,worldNum:num,sets,lines});
    w.lineCount+=lines.length;
  }
  /* Journey order by first Stage order, so a chain World without a
   * gameplay number (Alice in Wonderland, AW.1 right after 3A.1)
   * sits between Terrarium/Tiny Planet and Caldera Minima instead
   * of last; menu/optional Stages (low orders) stay last. */
  const firstOrder=(w:StoryWorld)=>Math.min(...w.stages.map(s=>s.stage.order));
  return [...worlds.values()]
    .sort((a,b)=>{
      const ao=firstOrder(a), bo=firstOrder(b);
      const ak=ao>=3000?ao:100000+ao, bk=bo>=3000?bo:100000+bo;
      return ak-bk||a.name.localeCompare(b.name); });
}
export const blankNarration=(stage:Rec,set="Manual",setOrder=0,order=1):Rec=>({
  id:`story-${stage.id.replace(/^stage-/,"")}-${Date.now().toString(36)}`,
  type:"Narration", title:"New narration line", parentId:stage.id,
  area:stage.area, zone:stage.zone, stage:stage.stage, destination:"",
  scene:"", order, status:"planned-proposed", role:"",
  summary:"New narration line", entryGate:"", completionGate:"",
  minTaps:null, minActions:null, variable:"", duration:"", failure:"",
  persistence:"", rewards:"", dependencies:"",
  source:"Atlas Story tab (manual — not in ILY yet)",
  verification:"not verified", notes:"", tags:["story","narration"],
  x:0, y:0, createdAt:"", updatedAt:"",
  extra:{ chapterId:stage.id, story:{ set, setOrder, enabled:true,
    triggerKind:"manual", triggerValue:0, phase:"", sceneId:"",
    syncedText:"", syncedOrder:0, syncedTriggerValue:0,
    ilyMissing:false } satisfies StoryMeta },
});
const storyLineJson=(r:Rec)=>{
  const m=storyMetaOf(r);
  return { id:r.id, stageId:r.parentId, set:m.set, setOrder:m.setOrder,
    order:r.order, text:r.summary, enabled:m.enabled,
    triggerKind:m.triggerKind, triggerValue:m.triggerValue,
    phase:m.phase, sceneTitle:r.scene, sceneId:m.sceneId,
    state:storyStateOf(r), sourceRef:r.source };
};
/** Runtime payload for the ILY builder: every line, grouped
 * World → Stage → set, in play order, disabled lines marked. The
 * flat `lines` array is the sync shape (paste it back into the Story
 * tab's sync box, or feed it to syncStoryLines). */
export function storyExportJson(records:Rec[]):string{
  const worlds=storyTree(records);
  return JSON.stringify({ kind:"ily-narration", version:1,
    generatedAt:new Date().toISOString(),
    contract:"Apply in ILY (vD:0.19.18): stage cues live in server/src/story.ts STORY_STAGES (96 cues, override key story:<cue-id> in dev_content; exportStory action returns the registry with overrides resolved — paste that export's lines into the Atlas Story sync box to re-baseline); opening sets → server/src/openingNarration.ts OPENING_NARRATION_SETS (lines in order, triggerValue = fresh progress threshold of 340; Reset N = deaths N, Reset 20 is the floor); Beat narration → client/src/content.ts BEATS[triggerValue-1].narration; manual/new lines need a trigger wired in their Stage. enabled:false = remove/skip the line in ILY. After applying, export the same shape back and paste it into the Atlas Story tab sync box to re-baseline.",
    worlds:worlds.map(w=>({ world:w.name, worldNum:w.num||null,
      stages:w.stages.map(s=>({ stageId:s.stage.id,
        code:stageCode(s.stage), title:s.stage.title,
        region:s.stage.zone, stageLabel:s.stage.stage,
        status:s.stage.status,
        sets:s.sets.map(set=>({ set:set.name, setOrder:set.setOrder,
          lines:set.lines.map(storyLineJson) })) })) })),
    lines:worlds.flatMap(w=>w.stages.flatMap(s=>s.lines.map(storyLineJson))),
  },null,2);
}
/** Builder instructions: contract, then every change vs the synced
 * ILY baseline, then (unless changesOnly) the full listing. */
export function storyExportMarkdown(records:Rec[],changesOnly=false):string{
  const worlds=storyTree(records);
  const all=worlds.flatMap(w=>w.stages.flatMap(s=>
    s.lines.map(r=>({w,s,r,m:storyMetaOf(r),state:storyStateOf(r)}))));
  const changed=all.filter(x=>x.state!=="in-sync");
  let md=`# ILY narration instructions — Atlas Story tab\n\n`+
    `Generated ${new Date().toISOString()}. Atlas edits do not change ILY itself — implement below in the ILY space, then sync back (Story tab → paste sync, or a builder regenerates the snapshot) so the baseline moves.\n\n`+
    `## Runtime contract\n\n`+
    `- Opening narration (Transit 0.1): sets **Original** (24 lines) and **Reset 1–20** (23→4, one fewer per death, Reset 20 reused beyond) live in \`server/src/openingNarration.ts\` \`OPENING_NARRATION_SETS\`; line order is array order and each line's trigger is its fresh progress threshold (of 340) in \`freshThresholds\` — keep lines and thresholds index-aligned, thresholds strictly increasing.\n`+
    `- Beat narration: \`client/src/content.ts\` \`BEATS[n-1].narration\`, shown on Beat entry.\n`+
    `- Stage cues (vD:0.19.18, set **ILY cues**): \`server/src/story.ts\` \`STORY_STAGES\` — 96 cues across opening/revelation/surgery/astral/nested+rainforest/organ zones/reef-memories-coupons/finale; overrides via \`story:<cue-id>\` in dev_content (value = replacement text, enabled = shown), clearing restores the authored line. The **exportStory** action returns this registry with overrides resolved plus the opening sets — that export is the sync-back shape for the Atlas Story tab.\n`+
    `- **enabled: false** = remove/skip that line in ILY (do not just hide it in Atlas). **new/manual** lines have no ILY home yet — wire their trigger in the named Stage.\n`+
    `- Deleting a synced line in Atlas is temporary (sync restores it); disabling is the durable removal instruction.\n\n`+
    `## Changes vs synced ILY (${changed.length})\n\n`;
  if(!changed.length) md+=`None — Atlas narration matches the last ILY sync exactly.\n`;
  for(const {w,s,r,m,state} of changed){
    md+=`- **${state}** · World ${w.num||"—"} ${w.name} · Stage ${stageCode(s.stage)} ${s.stage.title} · set ${m.set} · #${r.order} · ${storyTriggerLabel(r)}${m.enabled?"":" · DISABLED"}\n`+
      `  - now: ${JSON.stringify(r.summary)}\n`;
    if(m.syncedText&&m.syncedText!==r.summary)
      md+=`  - was (ILY): ${JSON.stringify(m.syncedText)}\n`;
    if(m.syncedText&&r.order!==m.syncedOrder)
      md+=`  - moved: position ${m.syncedOrder} → ${r.order}\n`;
    if(state==="missing")
      md+=`  - this line no longer exists in ILY; delete it from Atlas or re-add it to ILY.\n`;
    md+=`  - id \`${r.id}\` · source ${r.source}\n`;
  }
  if(!changesOnly){
    md+=`\n## Full narration listing (${all.length} lines, ${all.filter(x=>x.m.enabled).length} enabled)\n`;
    for(const w of worlds){
      md+=`\n### World ${w.num||"—"} · ${w.name} (${w.lineCount} lines)\n`;
      for(const s of w.stages){
        md+=`\n#### Stage ${stageCode(s.stage)} · ${s.stage.title} (${s.stage.id}, ${s.lines.length} lines)\n`;
        if(!s.lines.length){ md+=`\n_No narration in this stage yet._\n`; continue; }
        for(const set of s.sets){
          md+=`\n**${set.name}** (${set.lines.length})\n\n`;
          for(const r of set.lines){
            const m=storyMetaOf(r);
            md+=`${r.order}. ${m.enabled?"":"~~disabled~~ "}${JSON.stringify(r.summary)} — ${storyTriggerLabel(r)}${storyStateOf(r)!=="in-sync"?` _(${storyStateOf(r)})_`:""}\n`;
          }
        }
      }
    }
  }
  return md;
}

/* Metaphor exploration (Story → Metaphors): theme / metaphor /
 * meaning / intent per Stage, stored on the Stage record as
 * extra.metaphor. Authored = reading of the playable Journey;
 * planned-draft = proposed reading of a planned World's example
 * content, editable in place. */
export interface MetaphorEntry { theme:string; metaphor:string;
  meaning:string; intent:string; source:string }
export const metaphorOf=(r:Rec):MetaphorEntry|null=>{
  const m=r.extra?.metaphor as Partial<MetaphorEntry>|undefined;
  if(!m||typeof m!=="object") return null;
  return { theme:String(m.theme??""), metaphor:String(m.metaphor??""),
    meaning:String(m.meaning??""), intent:String(m.intent??""),
    source:String(m.source??"authored") };
};
export const WORLD_THEMES: Record<string,string> = {
  "Dark World":"Approach and vulnerability — love begins as noticing something alive in the dark, then daring to open it.",
  "The Astral Interior":"Distance and orientation — finding each other across interior space, guided by heartbeat rather than sight.",
  "Tiny Planet":"Nested domesticity — a whole world inside a heart, a house inside the world, a garden inside the house; care at every scale.",
  "The Moon Pool Caves":"Tides and return — what the sea of feeling covers and uncovers; some rooms only open at low tide.",
  "Caldera Minima":"Life at the edge — the microscopic volcano world the Terrarium leads to, ending at The Tiny Temple and the wormhole back into space; love as extremophile biology, blooming in heat and acid that should kill it.",
  "The Tiny Limit":"Quantum intimacy — entanglement, uncertainty, and being changed by being observed by the right person.",
  "Astral Plane 2: Electric Boogaloo":"The pocket universe — the private world two people make that no one else can enter, with its own sky.",
  "The Galactic World":"Scale and awe — the same love at galactic size; nurseries, gravity, and conducting light.",
  "The Bleak Wasteland World":"Love after damage — the pearl branch: salt, ruins, and what still grows in glass.",
  "The Robot World":"Maintenance as love — Cupid as a machine that must be repaired, oiled and tended, not just fired.",
  "Menu & optional":"Side rooms — small devotions reached through the diegetic menu, never gates.",
};
export function metaphorExportMarkdown(records:Rec[]):string{
  const worlds=storyTree(records);
  let md=`# ILY metaphor exploration — theme, metaphor, meaning, intent per Stage\n\n`+
    `Generated ${new Date().toISOString()} from ILY Atlas (Story → Metaphors). `+
    `Authored = reading of the playable Journey; planned-draft = proposed reading of planned content, open to argument.\n\n`+
    `Through-line: a love letter structured as nested scale — a heart containing a planet containing a house `+
    `containing a terrarium containing a garden — and every Stage is one way of paying attention to another person.\n`;
  for(const w of worlds){
    md+=`\n## World ${w.num||"—"} · ${w.name}\n\n_${WORLD_THEMES[w.name]??""}_\n`;
    for(const s of w.stages){
      const m=metaphorOf(s.stage);
      md+=`\n### Stage ${stageCode(s.stage)} · ${s.stage.title} (${s.stage.id})\n\n`;
      if(!m){ md+=`_No metaphor entry yet._\n`; continue; }
      md+=`- **Theme:** ${m.theme}\n- **Metaphor:** ${m.metaphor}\n`+
        `- **Meaning:** ${m.meaning}\n- **Intent:** ${m.intent}\n`+
        `- _${m.source} · ${s.lines.length} narration lines_\n`;
    }
  }
  return md;
}
