import type { ApiResponse } from "./api";
import type { api } from "./api";

export type AtlasData = ApiResponse<typeof api, "getAll">;
export type Rec = AtlasData["records"][number];
export type Edge = AtlasData["edges"][number];

export const TYPES = ["Area","Zone","Stage","Destination","Scene","Beat","Connector Scene","Crossroad","State","Item","Checkpoint","Puzzle","Message","Question","Coupon","Photo/Fragment","Reward","Hint","Mechanic","Note/Instruction","System"] as const;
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
 * and map gates show (T0, 1, T1, 2A, 3A, 6, 7, 8). Full names stay in
 * titles, tooltips and the inspector. S1 normalises to 1. */
export function stageCode(r:Rec):string{
  const gate=String(r.extra?.gateLabel??"");
  if(gate) return gate==="S1"?"1":gate;
  return stageCodeOfName(r.stage);
}
export function stageCodeOfName(stage:string):string{
  const transit=/^Transit\s+(\d+)/.exec(stage); if(transit) return `T${transit[1]}`;
  const numbered=/^Stage\s+(\d+[A-Z]?)/.exec(stage); if(numbered) return numbered[1]!;
  if(/^Placeholder/.test(stage)){
    if(/Organ Zones/.test(stage)) return "6";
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
  "Area":"A World: broad territory inside the Dimension — drawn once, as an outline around everything inside it (its Regions nested within). Dark World contains the Region The Dark Room (the room is inside the world, not the other way round).",
  "Zone":"A Region: sub-place inside exactly one World — drawn once, as a dashed outline inside its World's outline, around the Places and Steps in it.",
  "Stage":"One Stage of the Journey, shown by its number/letter code (T0, 1, T1, 2A, 3A, 6, 7, 8) on a pill at its gate: a named section of the single Journey, entered through that gate. A Stage is order, not a place. Optional Stages (2B and the proposed extras) are concepts reached via the menu — they live on the Concept map, not the Gameplay Journey. Role transit = calm A-side, stage = active B-side, placeholder = deferred old Stages 6–8 grouping.",
  "System":"Cross-cutting system (diegetic menu, retention loop) — a concept, drawn on the Concept map, never a step she walks to on the Gameplay map.",
  "Destination":"A Place: a super-Step — a named location she arrives at / travels to, drawn as a large landmark star on the Journey.",
  "Scene":"A Step: one playable screen, drawn as a small dot on the Journey in order between Place stars.",
  "Connector Scene":"Connector Step: a Step sitting between two Places, connecting them.",
  "Beat":"Tap detail: the taps/actions inside one Step (counts, gates, failure). Detail under a Step in the inspector and Journey audit — not a place, not a map layer.",
  "Route":"Retired legacy type: a Route record duplicated the Journey itself, so they were deduped away. The Journey is the route; order is edited via each record's Order field.",
  "Crossroad":"Fork: the Journey branches here (Transit 1: 1A rose / 1B pearl diverge to different continuations).",
  "Checkpoint":"Resume point — flag badge on the Gameplay map at its Place.",
  "State":"Saved value the game reads/writes — a concept (Concept map), not a place.",
  "Item":"Thing she can hold/use — a concept (Concept map); menu items sit under Menu & unlocks.",
  "Puzzle":"Puzzle inside a Step/Place — concept detail.",
  "Message":"Words shown to her at a point in the journey — concept detail.",
  "Question":"Question asked of her; answers persist — part of the retention loop (Concept map).",
  "Coupon":"Redeemable coupon — part of the retention loop (Concept map).",
  "Photo/Fragment":"Photo fragment record (locked metadata in Atlas) — Concept map.",
  "Reward":"Awarded for completing something — Concept map.",
  "Hint":"Guidance shown when she is stuck — Concept map.",
  "Mechanic":"Reusable interaction rule — a concept (Concept map), not a place.",
  "Note/Instruction":"Atlas note — not part of the playable world (Concept map, loose ends).",
};
export const STAGE_COLORS = ["#ff4d8d","#ff9f43","#e84393","#7d5cff","#00b8a9","#2ed573","#1e90ff","#ffa502","#eccc68","#ff6b81"];
export const AREA_COLORS = ["#8e6cc8","#3d7bd6","#e91e7f","#0a7d5f","#b97d10","#00a8b5","#c0392b","#6d4fc2"];

export interface Pt { x:number; y:number }
export interface Rect { x:number; y:number; w:number; h:number }
/** The Gameplay map NESTS (2026-12-29): not band strips repeated
 * above every row of a timeline — a World is drawn ONCE, as an
 * outline around its contents, with each Region drawn once as a
 * dashed outline inside it, around its Places and Steps. Dark World
 * and The Dark Room therefore appear exactly once each, the room
 * visibly inside the world. Inside a Region the Journey is still one
 * line that turns: straight rows, U-turn in the Region's side
 * padding, back the other way (forward, back, forward; chevrons show
 * direction). Between Regions/Worlds the line leaves through the
 * outlines at a gate and enters the next container — a Stage code
 * pill sits on that gate (Stages are order, not containers: Stage 2A
 * crosses from The Astral Interior into Inside the Heart, so a Stage
 * is a coloured stretch of line + one code pill, never a box).
 * Padding on the two outlines is tight (WORLD_PAD around Regions,
 * REGION_PAD around the line) and every World/Region spans the full
 * width with each row justified edge to edge, so there is no dead
 * space beside a short Region or under a single-row outline;
 * fitted, the outermost World outline still sits
 * one path thickness (PATH_PX) from the screen edge. Column count
 * reflows to the rectangle the map owns (drawer open/resized,
 * rotation), so the nested Journey fills the screen. Only genuine
 * branches leave the line: the Transit 1 fork (1A rose above its row
 * rejoining, 1B pearl below exiting to optional Stage 2B), the
 * deferred Spine spur inside its own Region's bottom padding,
 * off-Journey expansions, and checkpoint flags. Position is derived
 * from Order alone — nothing is hand-placed. Stored
 * records/parents/edges untouched. */
export const SERP_COLS = 15;
export const LINE_DX = 118;
export const PATH_PX = 5;
/** Padding spent on the two nested outlines. */
export const WORLD_PAD = 22;
export const REGION_PAD = 22;
export const WORLD_TOP = 46;
export const WORLD_BOTTOM = 20;
export const WORLD_GAP = 18;
export const REGION_GAP = 16;
export const REGION_TOP = 62;
export const REGION_BOTTOM = 62;
export const ROW_PITCH = 124;
/** Content (the line's columns) starts inside both outlines. */
export const CONTENT_X = WORLD_PAD + REGION_PAD;
export const contentWidth = (cols:number)=>cols*LINE_DX;
export const mapWidth = (cols:number)=>contentWidth(cols)+2*CONTENT_X;
export interface ContainerRect extends Rect { name:string; world:string;
  kind:"world"|"region"; from:number; to:number; entryDir:number; rows:number }
export interface TrailMeta { region:number; row:number; col:number; dir:number; colsR:number; dx:number }
export interface NestedLayout { pos:Map<string,Pt>; bounds:Rect;
  worlds:ContainerRect[]; regions:ContainerRect[]; meta:Map<string,TrailMeta> }
export const ZONE_AREA: Record<string,string> = {
  "The Dark Room":"Dark World",
  "Astral Plane & Tiny Planet":"The Astral Interior",
  "Heart-Seed & Tiny House":"Inside the Heart",
  "Organ Zones":"Inside the Heart",
  "Reef, Memories & Coupons":"Inside the Heart",
  "Finale":"Inside the Heart",
};
/** Single-Place Worlds: their Place sits inside the broad World's
 * outline, with the inset name labelled under the Place. */
export const INSET_AREAS: Record<string,string> = {
  "Inside the Tiny House":"Inside the Heart",
  "End of the Tiny House":"Inside the Heart",
  "Inside the Glass":"Inside the Heart",
};
/** Legacy data stored the World as "The Dark Room" (the Region's name);
 * the World is Dark World and contains that Region. Map the legacy
 * value until the semantic-rework action rewrites it in the data. */
export const displayWorldName=(name:string)=>name==="The Dark Room"?"Dark World":name;
export const broadAreaOf=(r:Rec):string=>INSET_AREAS[r.area]??displayWorldName(r.area);
/** Branch scenes (rose/pearl): targets of branch-of edges. They leave
 * the main trail at the fork and merge back — drawn as a loop, never
 * as a zigzag across the trail. */
export const branchSceneIds=(edges:Edge[]):Set<string>=>
  new Set(edges.filter(e=>e.kind==="branch-of").map(e=>e.toId));

/** The two maps. Gameplay map = the actual sequence she can get to:
 * Worlds, Regions, the Journey and its Stage gates, Places, Steps, the fork,
 * checkpoints. Concept map = how it works: systems, menu/unlocks,
 * optional paths, retention contents, state/mechanics, notes. Tap
 * detail (Beat) is on neither map — it is detail under a Step. Every
 * record is exactly one of gameplay / concept / tap detail, so no
 * record silently vanishes and no layer toggle is dead. */
export const isGameplayRecord=(r:Rec):boolean=>
  (["Area","Zone","Destination","Scene","Crossroad","Checkpoint"].includes(r.type)
   ||(r.type==="Stage"&&r.extra?.optional!==true)
   ||(r.type==="Connector Scene"&&!!r.parentId));
export const CONCEPT_GROUPS = ["Systems","Menu & unlocks","Optional stages",
  "Retention contents","State, mechanics & hints","In-world items & rewards",
  "Photos & fragments","Notes & loose ends"] as const;
export type ConceptGroup = typeof CONCEPT_GROUPS[number];
export const CONCEPT_GROUP_DEFS: Record<ConceptGroup,string> = {
  "Systems":"The cross-cutting systems themselves: diegetic menu, retention loop.",
  "Menu & unlocks":"Menu icons/slots and the stars that unlock fast travel.",
  "Optional stages":"Stages reached through the menu (2B + proposed extras) — never gates on the main Journey.",
  "Retention contents":"Quiz questions and the coupon pile the retention loop draws from.",
  "State, mechanics & hints":"Saved values, reusable rules and stuck-help — how Steps behave, not where they are.",
  "In-world items & rewards":"Things she holds or is awarded inside Steps.",
  "Photos & fragments":"Locked photo/fragment metadata.",
  "Notes & loose ends":"Atlas notes, cut lines, and anything not yet placed in the sequence.",
};
export function conceptGroupOf(r:Rec):ConceptGroup|null{
  if(isGameplayRecord(r)||r.type==="Beat") return null;
  if(r.type==="System") return "Systems";
  if(r.type==="Stage"&&r.extra?.optional===true) return "Optional stages";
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
export function trailSequence(records:Rec[], edges:Edge[]):Rec[]{
  const branch=branchSceneIds(edges); const byId=new Map(records.map(r=>[r.id,r]));
  return records
    .filter(r=>["Destination","Scene","Crossroad"].includes(r.type)
      &&r.status!=="deferred"&&!branch.has(r.id)&&r.extra?.offTrail!==true
      &&(r.type==="Destination"||byId.get(r.parentId)?.type==="Destination"))
    .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
}
/** Deferred destinations and their scenes: a spur off the trail. */
export function spurSequence(records:Rec[]):Rec[]{
  const byId=new Map(records.map(r=>[r.id,r]));
  return records
    .filter(r=>(r.type==="Destination"&&r.status==="deferred")
      ||(["Scene","Crossroad"].includes(r.type)&&byId.get(r.parentId)?.status==="deferred"))
    .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
}

/** Bounds of the nested map at a given column count: the outermost
 * World outline, padding for the two outlines included. */
export function journeyBounds(records:Rec[], edges:Edge[], cols:number=SERP_COLS):Rect{
  return nestedLayout(records,edges,cols).bounds;
}

/** Deterministic nested layout. Worlds are consecutive runs of the
 * Journey, Regions consecutive runs inside them; each Region gets
 * ONE dashed outline inside its World's ONE outline, and its steps
 * run in turning rows inside that outline. A Region's first row
 * starts on whichever side the previous Region's line exited, so
 * the gate connector between containers stays short. Fork branches
 * offset above/below their row; the deferred spur sits in its own
 * Region's bottom padding; off-Journey Steps beside their
 * Place/branch; checkpoints flagged ahead of their Place;
 * World/Region anchors at their outline's label pill, Stage anchors
 * at their first step; everything else (concept records, tap
 * detail) orbits its parent or grids below — drawn on neither map
 * row. Stored x/y is never read. */
export function nestedLayout(records:Rec[], edges:Edge[], cols:number=SERP_COLS):NestedLayout{
  const pos=new Map<string,Pt>(); const byId=new Map(records.map(r=>[r.id,r]));
  const trail=trailSequence(records,edges);
  const spur=spurSequence(records);
  const meta=new Map<string,TrailMeta>();
  const worlds:ContainerRect[]=[]; const regions:ContainerRect[]=[];
  // Consecutive Region runs, grouped into consecutive World runs.
  interface Run {name:string;world:string;from:number;to:number}
  const runs:Run[]=[];
  trail.forEach((r,i)=>{ const name=r.zone||broadAreaOf(r), world=broadAreaOf(r);
    const last=runs[runs.length-1];
    if(last&&last.name===name&&last.world===world) last.to=i;
    else runs.push({name,world,from:i,to:i}); });
  const spurZone=spur[0]?.zone;
  /* No dead space (2026-12-29): every World spans the full map
   * width and every Region the full World width, and each row is
   * justified edge to edge inside its Region (spacing stretches
   * for short Regions/partial rows instead of leaving an empty
   * half-box beside a hugging outline). Columns still balance
   * across a Region's rows, so a 24-step Region in 2 rows is
   * 12 wide at natural spacing; shorter rows simply breathe wider.
   * A Region's first row starts on the side the previous line
   * exited, so gate connectors stay short. */
  /* Phone column counts get roomier verticals: at fit-whole-Journey
   * zoom on a narrow screen the label pills are large relative to
   * the container, and tight pitch makes them collide with Place
   * labels. Desktop column counts keep the tight, no-dead-space
   * pitch exactly. */
  const v=cols>=12?1:1.32;
  interface Sized extends Run { rows:number; colsR:number; w:number; h:number }
  const sized:Sized[]=runs.map(run=>{
    const n=run.to-run.from+1, rows=Math.max(1,Math.ceil(n/cols));
    const colsR=Math.ceil(n/rows);
    return {...run,rows,colsR,w:colsR*LINE_DX+2*REGION_PAD,
      h:(REGION_TOP+(rows-1)*ROW_PITCH
        +(spur.length&&spurZone===run.name?132:REGION_BOTTOM))*v}; });
  const worldGroups:Sized[][]=[];
  for(const run of sized){
    const last=worldGroups[worldGroups.length-1];
    if(last&&last[0]!.world===run.world) last.push(run);
    else worldGroups.push([run]); }
  const boundsW=Math.max(240,...worldGroups.map(g=>
    Math.max(...g.map(r=>r.w))+2*WORLD_PAD));
  let worldY=0, prevExitX:number|null=null;
  for(const group of worldGroups){
    const worldName=group[0]!.world;
    const worldW=boundsW;
    let regionY=worldY+WORLD_TOP*v;
    for(const run of group){
      const entryDir:number=prevExitX==null||prevExitX<boundsW/2?1:-1;
      const rect:ContainerRect={kind:"region",name:run.name,world:worldName,
        x:WORLD_PAD,y:regionY,
        w:boundsW-2*WORLD_PAD,h:run.h,from:run.from,to:run.to,entryDir,rows:run.rows};
      regions.push(rect);
      for(let i=run.from;i<=run.to;i++){
        const within=i-run.from, row=Math.floor(within/run.colsR),
          inRow=within%run.colsR;
        const dir:number=entryDir*(row%2===0?1:-1);
        const rowCount=Math.min(run.colsR,run.to-run.from+1-row*run.colsR);
        const dx=(rect.w-2*REGION_PAD)/rowCount;
        const col=dir>0?inRow:rowCount-1-inRow;
        const q:Pt={x:rect.x+REGION_PAD+dx/2+col*dx,
          y:regionY+(REGION_TOP+row*ROW_PITCH)*v};
        pos.set(trail[i]!.id,q);
        meta.set(trail[i]!.id,{region:regions.length-1,row,col,dir,colsR:rowCount,dx});
        if(i===run.to) prevExitX=q.x;
      }
      regionY+=run.h+REGION_GAP*v;
    }
    const worldH=regionY-REGION_GAP*v-worldY+WORLD_BOTTOM*v;
    worlds.push({kind:"world",name:worldName,world:worldName,x:0,y:worldY,
      w:worldW,h:worldH,from:group[0]!.from,to:group[group.length-1]!.to,
      entryDir:regions[regions.length-group.length]!.entryDir,rows:group.length});
    worldY+=worldH+WORLD_GAP*v;
  }
  /* Bounds include room for the first World's label pill, which
   * sits on its top border. */
  const bounds:Rect={x:0,y:worlds.length?-44:0,w:boundsW,
    h:worlds.length?worldY-WORLD_GAP*v+44:240};
  const trailIndex=new Map(trail.map((r,i)=>[r.id,i]));
  const dirOf=(id:string)=>meta.get(id)?.dir??1;
  // Fork branches: rose above the line, pearl below it, both between
  // the fork and the next trail step, inside their Region outline.
  // 1A rejoins at the arrival resolve; 1B does not merge — it exits
  // below toward Stage 2B.
  for(const e of edges.filter(e=>e.kind==="branch-of")){
    const fork=pos.get(e.fromId); if(!fork||pos.has(e.toId)) continue;
    const above=!/pearl/i.test(e.toId)&&!/pearl/i.test(e.label);
    pos.set(e.toId,{x:fork.x+dirOf(e.fromId)*(meta.get(e.fromId)?.dx??LINE_DX)/2,
      y:fork.y+(above?-46:48)});
  }
  // Deferred spur: inside its own Region's bottom padding (Spine
  // Zone is in Organ Zones), dashed back to the step it was deferred
  // after — nested where it belongs, never a row of its own and
  // never a long diagonal across other containers.
  if(spur.length&&regions.length){
    const region=regions.find(r=>r.name===spurZone)??regions[regions.length-1]!;
    const anchor=[...trail.slice(region.from,region.to+1)].reverse()
      .find(r=>r.order<spur[0]!.order)??trail[region.to]!;
    const ax=pos.get(anchor.id)?.x??CONTENT_X+LINE_DX/2;
    const maxStart=region.x+region.w-REGION_PAD-LINE_DX/2-(spur.length-1)*LINE_DX;
    const startX=Math.max(region.x+REGION_PAD+LINE_DX/2,Math.min(maxStart,ax));
    const sy=region.y+region.h-40;
    spur.forEach((r,i)=>pos.set(r.id,{x:startX+i*LINE_DX,y:sy}));
  }
  // Off-Journey Steps (1B arrival resolve below, Wonderland above):
  // beside their Place, on the side their branch runs, clamped
  // inside the content span so they stay in their Region outline.
  const clampInRegion=(id:string,x:number)=>{ const m=meta.get(id);
    if(!m) return x; const g=regions[m.region]!;
    return Math.max(g.x+20,Math.min(g.x+g.w-20,x)); };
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
    pos.set(r.id,{x:clampInRegion(below&&fork?fork.id:r.parentId,rawX),
      y:baseY+(below?48:-46)});
  }
  // Checkpoints: flag ahead of their Place (opposite the Stage gate
  // pill behind it), inside the Region outline.
  for(const r of records.filter(r=>r.type==="Checkpoint")){
    const parent=byId.get(r.parentId); const pp=parent?pos.get(parent.id):undefined;
    if(pp) pos.set(r.id,{x:pp.x+dirOf(parent!.id)*52,y:pp.y-48});
  }
  // Container anchors: World/Region records sit at their outline's
  // label pill (top-centre of the border); single-Place inset Worlds
  // at their Place; Stages at their first step (the gate pill).
  for(const r of records){
    if(r.type==="Area"){
      const world=worlds.find(w=>w.name===displayWorldName(r.title));
      if(world) pos.set(r.id,{x:world.x+world.w/2,y:world.y});
      else { const t=trail.find(t=>t.area===r.title);
        if(t) pos.set(r.id,{...pos.get(t.id)!}); }
    }else if(r.type==="Zone"){
      const region=regions.find(g=>g.name===r.title);
      if(region) pos.set(r.id,{x:region.x+region.w/2,y:region.y});
    }else if(r.type==="Stage"&&r.extra?.optional!==true){
      const t=trail.find(t=>t.stage===r.stage);
      if(t) pos.set(r.id,{...pos.get(t.id)!});
    }
  }
  // Everything else orbits its parent (tap detail, concept records);
  // unparented records grid below the map. None of these are drawn
  // as gameplay nodes.
  const siblings=new Map<string,Rec[]>();
  for(const r of records){ if(pos.has(r.id)) continue;
    const a=siblings.get(r.parentId)??[]; a.push(r); siblings.set(r.parentId,a); }
  let grid=0;
  for(let pass=0;pass<8;pass++){
    for(const r of records){ if(pos.has(r.id)) continue;
      const parent=byId.get(r.parentId); const pp=parent?pos.get(parent.id):undefined;
      if(!pp){ if(pass===7){ pos.set(r.id,{x:CONTENT_X+LINE_DX/2+(grid%16)*LINE_DX,
          y:bounds.h+260+Math.floor(grid/16)*72}); grid++; } continue; }
      const sibs=siblings.get(r.parentId)??[];
      const idx=Math.max(0,sibs.findIndex(s=>s.id===r.id));
      const ring=Math.floor(idx/8);
      const radius=44+ring*30;
      const ang=((idx%8)/8)*Math.PI*2-Math.PI/2+ring*0.4;
      pos.set(r.id,{x:Math.round(pp.x+Math.cos(ang)*radius),
        y:Math.round(pp.y+Math.sin(ang)*radius)}); } }
  void trailIndex;
  return {pos,bounds,worlds,regions,meta};
}
export function computeLayout(records:Rec[], edges:Edge[], cols:number=SERP_COLS):Map<string,Pt>{
  return nestedLayout(records,edges,cols).pos;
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
  const totalRows=layout.regions.reduce((n,g)=>n+g.rows,0);
  const turns=trail.filter((r,i)=>i>0
    &&layout.meta.get(r.id)!.region===layout.meta.get(trail[i-1]!.id)!.region
    &&layout.meta.get(r.id)!.row!==layout.meta.get(trail[i-1]!.id)!.row).length;
  checks.push({label:`One turning line inside the outlines: straight rows that reflow to the screen, U-turn in the Region padding, back the other way (forward → back → forward)`,
    ok:orderBad.length===0&&turns===totalRows-layout.regions.length,
    detail:`${trail.length} steps in ${totalRows} rows across ${layout.regions.length} Regions, ${turns} turns, ${orderBad.length} out of Order`});
  const worldNames=layout.worlds.map(w=>w.name), regionNames=layout.regions.map(g=>g.name);
  const dupNames=[...worldNames,...regionNames]
    .filter((n,i,a)=>a.indexOf(n)!==i);
  const regionOutside=layout.regions.filter(g=>{ const w=layout.worlds
      .find(w=>w.name===g.world);
    return !w||g.x<=w.x||g.y<=w.y||g.x+g.w>=w.x+w.w||g.y+g.h>=w.y+w.h; });
  const stageRuns:string[]=[];
  for(const r of trail) if(stageRuns[stageRuns.length-1]!==r.stage) stageRuns.push(r.stage);
  checks.push({label:"Nested, drawn once: one outline per World, one dashed outline per Region inside it — Dark World and The Dark Room appear exactly once, no repeated band rows",
    ok:dupNames.length===0&&regionOutside.length===0,
    detail:`Worlds ${worldNames.join(" → ")} · Regions ${regionNames.join(" → ")} · Stages ${stageRuns.map(stageCodeOfName).join(" → ")} (code pill at each gate)`});
  const unfilled=[...layout.worlds.filter(w=>w.w!==layout.bounds.w),
    ...layout.regions.filter(g=>g.w!==layout.bounds.w-2*WORLD_PAD)];
  const rowSpans=new Map<string,{lo:number;hi:number;dx:number;g:ContainerRect}>();
  for(const r of trail){ const m=layout.meta.get(r.id)!, q=pos.get(r.id)!;
    const key=`${m.region}:${m.row}`, g=layout.regions[m.region]!;
    const cur=rowSpans.get(key)??{lo:q.x,hi:q.x,dx:m.dx,g};
    cur.lo=Math.min(cur.lo,q.x); cur.hi=Math.max(cur.hi,q.x); rowSpans.set(key,cur); }
  // Justified: span + one spacing = the Region's full content width.
  const slackRows=[...rowSpans.values()].filter(({lo,hi,dx,g})=>
    Math.abs(hi-lo+dx-(g.w-2*REGION_PAD))>2);
  checks.push({label:"No dead space: every World and Region spans the full width, every row justified edge to edge, tight outline padding",
    ok:unfilled.length===0&&slackRows.length===0,
    detail:`${layout.worlds.length} Worlds + ${layout.regions.length} Regions full-width, ${rowSpans.size} rows edge to edge, ${slackRows.length} slack rows`});
  const outside=trail.filter((r,i)=>{ const q=pos.get(r.id)!;
    const g=layout.regions[layout.meta.get(r.id)!.region]!;
    const w=layout.worlds.find(w=>w.name===g.world)!;
    const inRect=(c:Rect)=>q.x>c.x&&q.x<c.x+c.w&&q.y>c.y&&q.y<c.y+c.h;
    return !inRect(g)||!inRect(w)||i<g.from||i>g.to
      ||(ZONE_AREA[r.zone]&&ZONE_AREA[r.zone]!==broadAreaOf(r)); });
  checks.push({label:"Every step sits inside exactly one Region outline, inside exactly one World outline",
    ok:outside.length===0,
    detail:outside.length?outside.map(r=>r.title).join(", "):`${trail.length}/${trail.length} steps nested`});
  const branch=records.filter(r=>branchSceneIds(edges).has(r.id));
  const forkRec=records.find(r=>r.type==="Crossroad");
  const forkY=forkRec?pos.get(forkRec.id)!.y:0;
  const branchBad=branch.filter(r=>pos.get(r.id)!.y===forkY);
  checks.push({label:"Only branches leave the line (fork above/below its row inside its Region, spur in its Region's padding, expansions off-line)",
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
  const concept=records.filter(r=>conceptGroupOf(r)!==null);
  const tapDetail=records.filter(r=>r.type==="Beat");
  const unaccounted=records.filter(r=>!isGameplayRecord(r)&&conceptGroupOf(r)===null&&r.type!=="Beat");
  checks.push({label:"Two maps: Gameplay = sequence only, Concept = everything else, tap detail under Steps",
    ok:unaccounted.length===0&&gameplay.length+concept.length+tapDetail.length===records.length,
    detail:`${gameplay.length} gameplay + ${concept.length} concept + ${tapDetail.length} tap detail = ${records.length} records; ${unaccounted.length} unaccounted`});
  const layerCounts:[string,number][]=[
    ["Worlds",records.filter(r=>r.type==="Area").length],
    ["Regions",records.filter(r=>r.type==="Zone").length],
    ["Journey (checkbox overlay)",records.filter(r=>r.type==="Stage"&&r.extra?.optional!==true).length],
    ["Places",records.filter(r=>r.type==="Destination").length],
    ["Steps",records.filter(r=>["Scene","Connector Scene"].includes(r.type)&&isGameplayRecord(r)).length],
    ["Fork",records.filter(r=>r.type==="Crossroad").length],
    ["Checkpoints",records.filter(r=>r.type==="Checkpoint").length]];
  const deadLayers=layerCounts.filter(([,n])=>n===0).map(([n])=>n);
  checks.push({label:"Every Gameplay layer toggle (and the Journey checkbox) has records behind it (no dead toggles)",
    ok:deadLayers.length===0,
    detail:layerCounts.map(([n,c])=>`${n} ${c}`).join(" · ")+(deadLayers.length?` — DEAD: ${deadLayers.join(", ")}`:"")});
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
  const fork=records.find(r=>r.type==="Crossroad");
  const astral=dests.find(d=>d.title==="The Astral Plane"), planet=dests.find(d=>d.title==="Tiny Planet House");
  let forkOk=false, forkDetail="fork/destinations missing";
  if(fork&&astral&&planet){
    const fi=trail.findIndex(t=>t.id===fork.id), ai=trail.findIndex(t=>t.id===astral.id),
      bi=trail.findIndex(t=>t.id===planet.id), m=layout.meta.get(fork.id)!;
    const region=layout.regions[m.region]!;
    forkOk=fi>ai&&fi<bi&&region.name==="Astral Plane & Tiny Planet";
    forkDetail=`fork is Journey step ${fi+1}, between Astral Plane (${ai+1}) and Tiny Planet House (${bi+1}), inside the ${region.name} outline running ${m.dir>0?"left → right":"right → left"}`; }
  checks.push({label:"Transit 1 fork on the line between Astral Plane and Tiny Planet House, inside the Astral outline (1A rose above its row / 1B pearl below)",ok:forkOk,detail:forkDetail});
  const orphans=records.filter(r=>!r.parentId&&r.type!=="Area");
  const orphanOnGameplay=orphans.filter(isGameplayRecord);
  checks.push({label:"Loose ends live on the Concept map, never floating on the Gameplay map",
    ok:orphanOnGameplay.length===0,
    detail:`${orphans.length} unparented records (${orphans.map(r=>displayType(r.type)).join(", ")||"none"}), ${orphanOnGameplay.length} drawn as gameplay`});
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
    if(ds.length) issues.push(`“${inset}” is a single-Place World (${ds.map(d=>d.title).join(", ")}) — its Place sits inside the “${broad}” World outline with the inset name labelled under the Place, so it still sits in exactly one broad World + Region.`);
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
  for(const [summary,rs] of groupBy(r=>r.summary.trim())){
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
