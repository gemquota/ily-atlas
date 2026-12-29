import type { ApiResponse } from "./api";
import type { api } from "./api";

export type AtlasData = ApiResponse<typeof api, "getAll">;
export type Rec = AtlasData["records"][number];
export type Edge = AtlasData["edges"][number];

export const TYPES = ["Area","Zone","Stage","Destination","Scene","Beat","Route","Connector Scene","Crossroad","State","Item","Checkpoint","Puzzle","Message","Question","Coupon","Photo/Fragment","Reward","Hint","Mechanic","Note/Instruction","System"] as const;
/** Role (change spec 2026-12-29) is decoupled from world (spatial
 * containment, the area field) and order (progression sequence):
 * transit = calm A-side, stage = active B-side, retention-loop =
 * quiz/coupon/log, unlock, system, placeholder. */
export const ROLES = ["transit","stage","retention-loop","unlock","system","placeholder"] as const;
export const STATUSES = ["implemented-live","implemented-unverified","in-progress/building","planned-approved","planned-proposed","requested","draft","ready","blocked","deferred","retired/superseded","unknown/needs-audit"] as const;
/** Display names (2026-12-29 rename): Dimension > World > Region >
 * Chapter > Place > Moment > Interaction. Dimension is the whole of ILY
 * (not a record); every stored level bumped one name down — Area→World,
 * Zone→Region, Stage→Chapter, Destination→Place, Scene→Moment,
 * Beat→Interaction. Stored type strings/ids/parents are unchanged, so
 * existing records, saved views and imports keep working; only what the
 * user reads changed. */
export const TYPE_LABELS: Record<string,string> = {
  "Area":"World","Zone":"Region","Stage":"Chapter","Destination":"Place",
  "Scene":"Moment","Connector Scene":"Connector Moment","Beat":"Interaction",
};
export const displayType=(t:string)=>TYPE_LABELS[t]??t;
export const HIERARCHY = ["Dimension","World","Region","Chapter","Place","Moment","Interaction"] as const;
/** Accept new display names (and old ones) when importing Markdown. */
export const internalType=(label:string)=>Object.entries(TYPE_LABELS)
  .find(([,v])=>v===label)?.[0]??label;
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
  ...["Area","Zone","Stage","Scene","Beat","State","Item","Route","Crossroad","Puzzle"].map(t=>({
    name:`New ${displayType(t)}`, make:(p?:Rec)=>{ const r=blankRecord(t,p);
      if(t==="Beat"){r.summary="One interaction inside its moment.";r.minTaps=1;r.minActions=1;}
      if(t==="Crossroad"){r.summary="Branching node: routes split here and merge later; unchosen branch revisit-able.";}
      if(t==="Route"){r.summary="Link between places.";}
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
    md+=`- Path: ${pathOf(r,byId)||"—"}\n- Role: ${r.role||"—"} · World (spatial): ${r.area||"—"}\n- Parent: ${r.parentId||"—"} · Order: ${r.order} · Map: ${Math.round(r.x)},${Math.round(r.y)} · Tags: ${r.tags.join(", ")||"—"}\n`;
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

/** Plain-language taxonomy: Dimension > World > Region > Chapter > Place >
 * Moment > Interaction. World/Region/Place are places; Chapter is time
 * (an ordered stretch drawn as trail, never a container); Moment is one
 * playable screen (small dot between places); Interaction is one step
 * inside a moment (tiny tick, high zoom only). */
export const TYPE_DEFS: Record<string,string> = {
  "Dimension":"Everything — the whole of ILY. Contains every World; not a record itself.",
  "Area":"A World: broad territory inside the Dimension — drawn as a large labelled territory.",
  "Zone":"A Region: sub-place inside a World — drawn as a smaller dashed sub-region.",
  "Stage":"A Chapter: ordered stretch of the journey over time, NOT a place — drawn as one coloured stretch of the single trail, entered through its gate (T0/S1/T1/2A/3A…). Role transit = calm A-side, stage = active B-side, placeholder = deferred old Stages 6–8 grouping.",
  "System":"Cross-cutting system (diegetic menu, retention loop) — lives in the systems tray, attaches by unlock/shortcut edges, never a trail step.",
  "Destination":"A Place: named location she can arrive at / travel to — drawn as a large landmark star on the trail.",
  "Scene":"A Moment: one playable screen — drawn as a small dot on the trail, in journey order between place stars.",
  "Connector Scene":"Connector Moment: sits between two places, connecting them.",
  "Beat":"An Interaction: one tap/step inside a moment — tiny tick, only visible zoomed in.",
  "Route":"One leg of the trail between places/moments.",
  "Crossroad":"Fork: the path branches here and merges later.",
  "Checkpoint":"Resume point — flag badge on its place.",
  "State":"Saved value the game reads/writes — badge attached to its node, not a place.",
  "Item":"Thing she can hold/use — badge attached to its node, not a place.",
  "Puzzle":"Puzzle inside a moment/place.",
  "Message":"Words shown to her at a point in the journey.",
  "Question":"Question asked of her; answers persist.",
  "Coupon":"Redeemable coupon awarded at a point in the journey.",
  "Photo/Fragment":"Photo fragment record (locked metadata in Atlas).",
  "Reward":"Awarded for completing something.",
  "Hint":"Guidance shown when she is stuck.",
  "Mechanic":"Reusable interaction rule.",
  "Note/Instruction":"Atlas note — not part of the playable world.",
};
export const STAGE_COLORS = ["#ff4d8d","#ff9f43","#e84393","#7d5cff","#00b8a9","#2ed573","#1e90ff","#ffa502","#eccc68","#ff6b81"];
export const AREA_COLORS = ["#8e6cc8","#3d7bd6","#e91e7f","#0a7d5f","#b97d10","#00a8b5","#c0392b","#6d4fc2"];

export interface Pt { x:number; y:number }
export interface Rect { x:number; y:number; w:number; h:number }
/** Canonical presentation territories. Broad Areas are disjoint; Zones are
 * dashed sub-regions nested inside exactly one Area; single-destination
 * "areas" (Kafka house / Lab / Terrarium) become labelled insets inside the
 * Heart-Seed zone of Inside the Heart; the duplicate Dark Room area=zone is
 * drawn once. Stored records/parents are preserved — this is the canonical
 * presentation/reparenting layer (destination place-parent = its Zone,
 * stage = path relationship), reported in taxonomyIssues. */
export const WORLD: Rect = {x:0,y:0,w:1620,h:2180};
export const AREA_RECTS: Record<string,Rect> = {
  "The Dark Room":{x:30,y:30,w:760,h:430},
  "The Astral Interior":{x:830,y:30,w:760,h:430},
  "Inside the Heart":{x:30,y:490,w:1560,h:960},
};
/* Zone positions follow trail order in a snake — Dark Room (stages 1–3)
 * left→right into Astral (4), down the right side into Heart-Seed (5),
 * right→left through Organ Zones (6), down the left side into Reef (7),
 * left→right through Finale (8) — so the one trail winds through the
 * territories without ever jumping back across the map. */
export const ZONE_RECTS: Record<string,Rect> = {
  "The Dark Room":{x:55,y:105,w:710,h:330},
  "Astral Plane & Tiny Planet":{x:855,y:105,w:710,h:330},
  "Heart-Seed & Tiny House":{x:825,y:575,w:735,h:400},
  "Organ Zones":{x:60,y:575,w:735,h:400},
  "Reef, Memories & Coupons":{x:60,y:1005,w:735,h:400},
  "Finale":{x:825,y:1005,w:735,h:400},
};
/** Destination stars placed by hand on the one trail (journey order):
 * each zone is entered at the side the trail arrives from and left at
 * the side it continues to, so consecutive stages physically join.
 * Spine Zone is deferred — a dashed spur off Butterfly Cave, not on
 * the main trail. Unknown/new destinations fall back to serpentine
 * placement inside their zone; the trail still connects them in order. */
export const TRAIL_DEST_POS: Record<string,Pt> = {
  "dest-red-dot":{x:205,y:225}, "dest-listening-room":{x:420,y:205},
  "dest-podium-heart":{x:635,y:225}, "dest-rainbow-bloom":{x:425,y:350},
  "dest-operating-theatre":{x:640,y:350},
  "dest-astral-plane":{x:985,y:260}, "dest-planet-house":{x:1400,y:260},
  "dest-heart-seed":{x:1400,y:710}, "dest-kafka-house":{x:1155,y:710},
  "dest-lab":{x:1155,y:890}, "dest-terrarium":{x:905,y:890},
  "dest-garden":{x:665,y:710}, "dest-lungs":{x:430,y:710},
  "dest-house":{x:200,y:710}, "dest-kaleidoscope":{x:200,y:890},
  "dest-stomach":{x:435,y:890}, "dest-spine":{x:610,y:890},
  "dest-reef":{x:220,y:1130}, "dest-memories":{x:435,y:1250},
  "dest-coupons":{x:650,y:1130},
  "dest-star-meadow":{x:990,y:1130}, "dest-endless-garden":{x:1310,y:1130},
};
export const ZONE_AREA: Record<string,string> = {
  "The Dark Room":"The Dark Room",
  "Astral Plane & Tiny Planet":"The Astral Interior",
  "Heart-Seed & Tiny House":"Inside the Heart",
  "Organ Zones":"Inside the Heart",
  "Reef, Memories & Coupons":"Inside the Heart",
  "Finale":"Inside the Heart",
};
/** Single-destination areas drawn as insets inside Inside the Heart. */
export const INSET_AREAS: Record<string,string> = {
  "Inside the Tiny House":"Inside the Heart",
  "End of the Tiny House":"Inside the Heart",
  "Inside the Glass":"Inside the Heart",
};
export const TRAY: Rect = {x:30,y:1480,w:1560,h:660};
const ZONE_COLS: Record<string,number> = {
  "The Dark Room":3,"Astral Plane & Tiny Planet":2,"Heart-Seed & Tiny House":2,
  "Organ Zones":3,"Reef, Memories & Coupons":3,"Finale":2,
};
export const broadAreaOf=(r:Rec):string=>INSET_AREAS[r.area]??r.area;
const inRect=(p:Pt,r:Rect)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
const rectsOverlap=(a:Rect,b:Rect)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;

/** Manual drag pins are only honoured when made under the current
 * layout: coordinates pinned in a previous geography (pre-trail
 * territories) would strand nodes in the wrong zone and break the
 * trail, so stale pins fall back to auto-layout until re-dragged. */
export const LAYOUT_VERSION="spec-v1";

/** Branch scenes (rose/pearl): targets of branch-of edges. They leave
 * the main trail at the fork and merge back — drawn as a loop, never
 * as a zigzag across the trail. */
export const branchSceneIds=(edges:Edge[]):Set<string>=>
  new Set(edges.filter(e=>e.kind==="branch-of").map(e=>e.toId));

/** The one trail: every destination, scene and crossroad in journey
 * order, START to END. Stages are consecutive coloured stretches of
 * this sequence, so stage N ends exactly where stage N+1 begins.
 * Excluded: branch scenes (fork loop), deferred records (dashed spur),
 * and unparented scenes (Unplaced tray) — none of those are steps on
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

/** Deterministic trail layout: destination stars on the one winding
 * trail (TRAIL_DEST_POS, serpentine fallback in-zone for new ones);
 * scenes/crossroads as dots ON the trail segment from their destination
 * to the next main-trail destination, evenly spaced in journey order
 * (branch scenes share one slot, offset either side of the fork);
 * beats orbiting their scene; states/items/etc as badges orbiting
 * their parent; orphans gridded in the Unplaced tray below all
 * territories. Owner-dragged nodes (extra.manual) keep stored x/y and
 * the trail redraws through them. */
export function computeLayout(records:Rec[], edges:Edge[]):Map<string,Pt>{
  const pos=new Map<string,Pt>(); const byId=new Map(records.map(r=>[r.id,r]));
  const dests=records.filter(r=>r.type==="Destination").sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
  const byZone=new Map<string,Rec[]>();
  for(const d of dests){ const fixed=TRAIL_DEST_POS[d.id];
    if(fixed){ pos.set(d.id,{...fixed}); continue; }
    const a=byZone.get(d.zone)??[]; a.push(d); byZone.set(d.zone,a); }
  for(const [zone,ds] of byZone){
    const rect=ZONE_RECTS[zone];
    if(!rect){ ds.forEach((d,i)=>pos.set(d.id,{x:TRAY.x+90+(i%12)*120,y:TRAY.y+120+Math.floor(i/12)*60})); continue; }
    const cols=ZONE_COLS[zone]??Math.min(3,ds.length);
    const rows=Math.ceil(ds.length/cols);
    ds.forEach((d,i)=>{ const row=Math.floor(i/cols);
      const inRow=Math.min(cols,ds.length-row*cols);
      const col=row%2===0?i%cols:inRow-1-(i%cols);
      const x=rect.x+rect.w*(inRow===1?0.5:(col+0.5)/cols);
      const y=rect.y+95+(rect.h-150)*(rows===1?0.5:row/(rows-1));
      pos.set(d.id,{x:Math.round(x),y:Math.round(y)}); });
  }
  // Scenes + crossroads: dots ON the trail, evenly spaced in journey
  // order along the segment from their destination to the next
  // main-trail destination (deferred destinations are a spur, skipped
  // by the main trail — Butterfly Cave's scene sits on the leg to Pink
  // Reef, not on the spur to Spine). Branch scenes share one slot,
  // offset either side of the fork. The last destination's scenes
  // continue past its star toward END.
  const branch=branchSceneIds(edges);
  const mainDests=dests.filter(d=>d.status!=="deferred");
  const sceneLike=records.filter(r=>["Scene","Connector Scene","Crossroad"].includes(r.type));
  const byDest=new Map<string,Rec[]>();
  for(const s of sceneLike){ if(s.extra?.offTrail===true) continue; const p=byId.get(s.parentId);
    if(p?.type==="Destination"){ const a=byDest.get(p.id)??[]; a.push(s); byDest.set(p.id,a); } }
  dests.forEach((d)=>{ const scenes=(byDest.get(d.id)??[]).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
    if(!scenes.length) return;
    const a=pos.get(d.id)!;
    const mi=mainDests.findIndex(x=>x.id===d.id);
    const next=mi>=0?mainDests[mi+1]:mainDests.find(x=>x.order>d.order);
    const prev=mi>0?mainDests[mi-1]:[...mainDests].reverse().find(x=>x.order<d.order);
    if(d.status==="deferred"){
      // Spur: scenes continue past the deferred star, away from the
      // main-trail destination the spur branches from.
      const from=prev?pos.get(prev.id)!:{x:a.x-200,y:a.y};
      const dx=a.x-from.x, dy=a.y-from.y, len=Math.hypot(dx,dy)||1;
      scenes.forEach((s,j)=>pos.set(s.id,{
        x:Math.round(a.x+dx/len*105*(j+1)), y:Math.round(a.y+dy/len*105*(j+1))}));
      return;
    }
    if(!next){
      // Last destination: scenes run on past the star toward END,
      // continuing the direction the trail arrived from.
      const from=prev?pos.get(prev.id)!:{x:a.x-200,y:a.y};
      const dx=a.x-from.x, dy=a.y-from.y, len=Math.hypot(dx,dy)||1;
      scenes.forEach((s,j)=>pos.set(s.id,{
        x:Math.round(a.x+dx/len*105*(j+1)), y:Math.round(a.y+dy/len*105*(j+1))}));
      return;
    }
    const b=pos.get(next.id)!;
    const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy)||1, px=-dy/len, py=dx/len;
    // Slots in journey order; branch scenes share the first branch slot
    // so rose and pearl sit side by side across the fork, same progress.
    let slot=-1, branchSlot=-1;
    const slots=scenes.map(s=>{ if(branch.has(s.id)){
        if(branchSlot<0) branchSlot=++slot; return branchSlot; }
      return ++slot; });
    const total=slot+1;
    scenes.forEach((s,j)=>{ const t=(slots[j]!+1)/(total+1);
      let off=(slots[j]!%2===0?1:-1)*15;
      if(branch.has(s.id)) off=(/pearl/i.test(s.id)||/pearl/i.test(s.title)?-1:1)*88;
      if(s.type==="Crossroad") off=0;
      pos.set(s.id,{x:Math.round(a.x+dx*t+px*off),y:Math.round(a.y+dy*t+py*off)}); }); });
  for(const r of records.filter(r=>r.type==="Route")){
    const inc=edges.find(e=>e.toId===r.id&&e.kind==="route-to"), out=edges.find(e=>e.fromId===r.id&&e.kind==="route-to");
    const a=inc?pos.get(inc.fromId):undefined, b=out?pos.get(out.toId):undefined;
    if(a&&b) pos.set(r.id,{x:(a.x+b.x)/2,y:(a.y+b.y)/2}); }
  for(const r of records){
    if(r.type==="Area"){ const rect=AREA_RECTS[r.title];
      if(rect) pos.set(r.id,{x:rect.x+rect.w/2,y:rect.y+40});
      else { const d=dests.find(d=>d.area===r.title); if(d) pos.set(r.id,{...pos.get(d.id)!}); } }
    if(r.type==="Zone"){ const rect=ZONE_RECTS[r.title];
      if(rect) pos.set(r.id,{x:rect.x+rect.w/2,y:rect.y+34}); }
    if(r.type==="Stage"){ const d=dests.find(d=>d.stage===r.stage);
      // Offset from the destination star: stage badges (states/mechanics)
      // orbit this anchor, and sharing the destination's exact centre
      // stacked them on the destination's own badges.
      if(d){ const q=pos.get(d.id)!; pos.set(r.id,{x:q.x+118,y:q.y+118}); } } }
  // Systems tray (change spec): diegetic menu + retention loop anchors,
  // optional proposed chapters, the quiz grid (y 1760+) and coupon pile
  // grid (y 1960+) — cross-cutting systems, never trail steps.
  for(const r of records.filter(r=>r.type==="System"))
    pos.set(r.id,{x:r.x||150,y:r.y||TRAY.y+110});
  records.filter(r=>r.type==="Stage"&&r.extra?.optional===true)
    .sort((a,b)=>a.order-b.order)
    .forEach((r,i)=>pos.set(r.id,{x:112+(i%9)*160,y:TRAY.y+228+Math.floor(i/9)*56}));
  records.filter(r=>r.parentId==="system-diegetic-menu"&&r.type==="Item")
    .sort((a,b)=>a.order-b.order)
    .forEach((r,i)=>pos.set(r.id,{x:100+i*75,y:TRAY.y+150}));
  const retention=records.filter(r=>r.parentId==="system-retention-loop")
    .sort((a,b)=>a.order-b.order);
  retention.filter(r=>r.type==="Question").forEach((r,i)=>
    pos.set(r.id,{x:100+(i%14)*108,y:1760+Math.floor(i/14)*64}));
  retention.filter(r=>r.type==="Coupon").forEach((r,i)=>
    pos.set(r.id,{x:100+(i%14)*108,y:1960+Math.floor(i/14)*64}));
  // Off-trail scenes (Pearl arrival resolve, Wonderland expansion) sit
  // beside their parent place, reached by dashed route lines.
  for(const r of records.filter(r=>r.extra?.offTrail===true))
    pos.set(r.id,{x:r.x,y:r.y});
  // Orphans: explicit Unplaced tray, never floating inside a territory.
  const orphans=records.filter(r=>!r.parentId&&r.type!=="Area"&&!pos.has(r.id))
    .sort((a,b)=>a.type.localeCompare(b.type)||a.order-b.order);
  orphans.forEach((r,i)=>pos.set(r.id,{x:TRAY.x+820+(i%8)*94,y:TRAY.y+110+Math.floor(i/8)*54}));
  // Beats orbit their scene; everything else badges around its parent.
  // Badge angle is indexed across ALL badge siblings of a parent (not per
  // type): per-type indexing stacked a State, Item and Route badge of the
  // same parent on the exact same point, drawing apparent duplicates.
  const siblings=new Map<string,Rec[]>();
  for(const r of records){ if(pos.has(r.id)) continue;
    const a=siblings.get(r.parentId)??[]; a.push(r); siblings.set(r.parentId,a); }
  for(let pass=0;pass<6;pass++){
    for(const r of records){ if(pos.has(r.id)) continue;
      const parent=byId.get(r.parentId); const pp=parent?pos.get(parent.id):undefined;
      if(!pp){ if(pass===5) pos.set(r.id,{x:TRAY.x+70,y:TRAY.y+105}); continue; }
      const sibs=(siblings.get(r.parentId)??[]).filter(s=>(s.type==="Beat")===(r.type==="Beat"));
      const idx=Math.max(0,sibs.findIndex(s=>s.id===r.id));
      const ring=Math.floor(idx/8);
      const radius=r.type==="Beat"?38+ring*26:56+ring*34;
      const ang=((idx%8)/8)*Math.PI*2-Math.PI/2+ring*0.4;
      pos.set(r.id,{x:Math.round(pp.x+Math.cos(ang)*radius),y:Math.round(pp.y+Math.sin(ang)*radius)}); } }
  for(const r of records)
    if(r.extra?.manual===true&&r.extra?.manualLayout===LAYOUT_VERSION) pos.set(r.id,{x:r.x,y:r.y});
  return pos;
}

/** Layout validation assertions, shown in the legend: containment exactly
 * one broad Area + one Zone per destination, territories disjoint, zones
 * nested, labels inside world/fit bounds, scene dots on the segment
 * between destinations, fork between Astral Plane and Tiny Planet House. */
export function layoutValidation(records:Rec[], edges:Edge[]):{label:string;ok:boolean;detail:string}[]{
  const pos=computeLayout(records,edges); const byId=new Map(records.map(r=>[r.id,r]));
  const dests=records.filter(r=>r.type==="Destination").sort((a,b)=>a.order-b.order);
  const checks:{label:string;ok:boolean;detail:string}[]=[];
  const badContain=dests.filter(d=>{ const p=pos.get(d.id)!;
    const areas=Object.entries(AREA_RECTS).filter(([,r])=>inRect(p,r)).map(([n])=>n);
    const zones=Object.entries(ZONE_RECTS).filter(([,r])=>inRect(p,r)).map(([n])=>n);
    return !(areas.length===1&&areas[0]===broadAreaOf(d)&&zones.length===1&&zones[0]===d.zone); });
  checks.push({label:"Every place inside exactly one World + one Region",ok:badContain.length===0,
    detail:badContain.length?badContain.map(d=>d.title).join(", "):`${dests.length}/${dests.length} places contained`});
  const areaNames=Object.keys(AREA_RECTS); let overlaps=0;
  for(let i=0;i<areaNames.length;i++) for(let j=i+1;j<areaNames.length;j++)
    if(rectsOverlap(AREA_RECTS[areaNames[i]!]!,AREA_RECTS[areaNames[j]!]!)) overlaps++;
  checks.push({label:"World territories disjoint (insets excepted)",ok:overlaps===0,detail:`${overlaps} overlaps`});
  const badZone=Object.entries(ZONE_RECTS).filter(([z,r])=>{ const a=AREA_RECTS[ZONE_AREA[z]!]!;
    return !(r.x>=a.x&&r.y>=a.y&&r.x+r.w<=a.x+a.w&&r.y+r.h<=a.y+a.h); });
  const zoneNames=Object.keys(ZONE_RECTS); let zOver=0;
  for(let i=0;i<zoneNames.length;i++) for(let j=i+1;j<zoneNames.length;j++)
    if(rectsOverlap(ZONE_RECTS[zoneNames[i]!]!,ZONE_RECTS[zoneNames[j]!]!)) zOver++;
  checks.push({label:"Regions nested in one World, mutually disjoint",ok:badZone.length===0&&zOver===0,
    detail:`${badZone.length} unnested, ${zOver} zone overlaps`});
  // Label boxes at whole-map fit: area labels in top gutters, destination
  // labels centred on stars (short form), all inside WORLD bounds.
  const labelBad:string[]=[];
  for(const [name,r] of Object.entries(AREA_RECTS))
    if(r.x+20<WORLD.x||r.x+20+name.length*30>WORLD.x+WORLD.w||r.y+16<WORLD.y) labelBad.push(name);
  for(const d of dests){ const p=pos.get(d.id)!; const half=Math.min(d.title.length,12)*13;
    if(p.x-half<WORLD.x||p.x+half>WORLD.x+WORLD.w||p.y-70<WORLD.y||p.y+80>WORLD.y+WORLD.h) labelBad.push(d.title); }
  checks.push({label:"World/place labels inside fit bounds",ok:labelBad.length===0,
    detail:labelBad.length?labelBad.join(", "):"no clipped labels at fit"});
  const sceneBad:string[]=[];
  const mainDests=dests.filter(d=>d.status!=="deferred");
  mainDests.forEach((d,i)=>{ const next=mainDests[i+1]; if(!next) return;
    const a=pos.get(d.id)!, b=pos.get(next.id)!;
    for(const s of records.filter(r=>["Scene","Crossroad"].includes(r.type)&&r.parentId===d.id&&r.extra?.offTrail!==true)){
      const p=pos.get(s.id)!; const dx=b.x-a.x, dy=b.y-a.y, len2=dx*dx+dy*dy||1;
      const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/len2;
      const dist=Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)/Math.sqrt(len2);
      if(t<-0.02||t>1.02||dist>95) sceneBad.push(s.title); } });
  checks.push({label:"Moment dots on the trail between places",ok:sceneBad.length===0,
    detail:sceneBad.length?sceneBad.join(", "):"all moment dots between endpoints"});
  // One connected trail: stages are consecutive stretches (no stage
  // reappears after the next begins), every stage on the trail joins
  // the next through a shared segment, and no step jumps across the map.
  const trail=trailSequence(records,edges);
  const runs:string[]=[]; for(const r of trail) if(runs[runs.length-1]!==r.stage) runs.push(r.stage);
  const stageCount=new Set(trail.map(r=>r.stage)).size;
  let maxStep=0, maxStepLabel="";
  for(let i=1;i<trail.length;i++){ const a=pos.get(trail[i-1]!.id)!, b=pos.get(trail[i]!.id)!;
    const d=Math.hypot(b.x-a.x,b.y-a.y);
    if(d>maxStep){ maxStep=d; maxStepLabel=`${trail[i-1]!.title} → ${trail[i]!.title}`; } }
  checks.push({label:"One trail: chapters join end to end, START to END",
    ok:runs.length===stageCount&&maxStep<560,
    detail:`${trail.length} trail steps, ${runs.length} chapter stretches in order (${runs.join(" → ")}), longest step ${Math.round(maxStep)} (${maxStepLabel})`});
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
  const retention=records.filter(r=>r.parentId==="system-retention-loop");
  const retentionBad=retention.filter(r=>!inRect(pos.get(r.id)!,TRAY));
  checks.push({label:"Retention loop (quiz + coupons) grouped in systems tray",
    ok:retention.length>0&&retentionBad.length===0,
    detail:`${retention.length-retentionBad.length}/${retention.length} in tray ` +
      `(${retention.filter(r=>r.type==="Question").length} questions, ${retention.filter(r=>r.type==="Coupon").length} coupons)`});
  const spur=spurSequence(records);
  checks.push({label:"Deferred content is a spur, not a trail step",
    ok:spur.every(r=>!trail.some(t=>t.id===r.id)),
    detail:spur.length?spur.map(r=>r.title).join(", "):"no deferred spur"});
  const fork=records.find(r=>r.type==="Crossroad");
  const astral=dests.find(d=>d.title==="The Astral Plane"), planet=dests.find(d=>d.title==="Tiny Planet House");
  let forkOk=false, forkDetail="fork/destinations missing";
  if(fork&&astral&&planet){ const p=pos.get(fork.id)!, a=pos.get(astral.id)!, b=pos.get(planet.id)!;
    forkOk=p.x>Math.min(a.x,b.x)&&p.x<Math.max(a.x,b.x)&&Math.abs(p.y-(a.y+b.y)/2)<40;
    forkDetail=`fork at ${p.x},${p.y} between ${a.x},${a.y} and ${b.x},${b.y}`; }
  checks.push({label:"Transit 1 fork between Astral Plane and Tiny Planet House (1A rose / 1B pearl diverge)",ok:forkOk,detail:forkDetail});
  const orphans=records.filter(r=>!r.parentId&&r.type!=="Area");
  const orphanBad=orphans.filter(r=>!inRect(pos.get(r.id)!,TRAY));
  checks.push({label:"Orphans in Unplaced tray, outside territories",ok:orphanBad.length===0,
    detail:`${orphans.length-orphanBad.length}/${orphans.length} in tray`});
  void byId;
  return checks;
}

/** Taxonomy problems in the stored data and how presentation resolves them
 * (records preserved, never silently rewritten). */
export function taxonomyIssues(records:Rec[]):string[]{
  const issues:string[]=[]; const byId=new Map(records.map(r=>[r.id,r]));
  const dests=records.filter(r=>r.type==="Destination");
  issues.push("Duplicate place resolved in presentation: “The Dark Room” is both a World and a Region in the data — drawn once as one territory with a combined label.");
  const stageParented=dests.filter(d=>byId.get(d.parentId)?.type==="Stage");
  if(stageParented.length)
    issues.push(`${stageParented.length} places store a Chapter as parent. Presentation reparenting: place-parent is their Region (inside one World); the Chapter is drawn as a coloured numbered stretch of trail — time, not a container.`);
  for(const [inset,broad] of Object.entries(INSET_AREAS)){
    const ds=dests.filter(d=>d.area===inset);
    if(ds.length) issues.push(`“${inset}” is a single-place World (${ds.map(d=>d.title).join(", ")}) — drawn as a labelled inset inside the Heart-Seed region of “${broad}”, so the place sits in exactly one broad World + Region.`);
  }
  const orphans=records.filter(r=>!r.parentId&&!["Area"].includes(r.type));
  if(orphans.length){
    const kinds=[...new Set(orphans.map(r=>r.type))].join(", ");
    issues.push(`${orphans.length} records have no parent (${kinds}) — placed in the labelled Unplaced tray below all territories until parented; none float inside a region.`);
  }
  const placeholders=records.filter(r=>r.type==="Stage"&&r.role==="placeholder");
  if(placeholders.length)
    issues.push(`${placeholders.length} placeholder chapters (${placeholders.map(r=>r.title).join("; ")}) are deferred groupings: their implemented content stays on the trail as post-Cut-Line expansion, never a gate for Cut Line A/B.`);
  return issues;
}

/** Duplicate check over the live records: literal duplicates (same id,
 * same type+title, identical summary, stacked map position) and shadow
 * representations (a Route record restating a route-to edge, a Zone with
 * the same name as its Area, "contains" edges restating parentId).
 * Repeated per-scene steps (e.g. "Coupon + fragments" inside each of the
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
      detail:"A place, its moment and/or its item sharing one name — related, but reads as duplicates in the table.",
      ids:rs.map(r=>r.id)}); }
  const routeEdges=edges.filter(e=>e.kind==="route-to");
  const shadowRoutes=records.filter(r=>r.type==="Route"&&
    routeEdges.some(e=>e.label===r.title||e.fromId===r.id));
  if(shadowRoutes.length)
    groups.push({label:`${shadowRoutes.length} Route records shadow route lines already drawn`,
      detail:`The coloured chapter trail already draws each leg (${shadowRoutes.slice(0,3).map(r=>r.title).join("; ")}${shadowRoutes.length>3?"; …":""}). Route badges are off by default (Layers → Routes).`,
      ids:shadowRoutes.map(r=>r.id)});
  for(const z of records.filter(r=>r.type==="Zone")){
    const area=records.find(r=>r.type==="Area"&&r.title===z.title);
    if(area) groups.push({label:`“${z.title}” is both a World and a Region`,
      detail:"Drawn once on the map and merged in the tree; both records remain in the table.",
      ids:[area.id,z.id]}); }
  const containsDup=edges.filter(e=>e.kind==="contains"&&byId.get(e.toId)?.parentId===e.fromId);
  if(containsDup.length)
    groups.push({label:`${containsDup.length} “contains” edges restate parent links`,
      detail:"Hierarchy is already stored as each record's parent; these edges duplicate it (hidden in the inspector, kept in exports).",
      ids:[]});
  const pos=computeLayout(records,edges);
  const drawn=records.filter(r=>!["Area","Zone","Stage"].includes(r.type));
  const byPos=new Map<string,Rec[]>();
  for(const r of drawn){ const p=pos.get(r.id); if(!p) continue;
    const k=`${p.x},${p.y}`; const a=byPos.get(k)??[]; a.push(r); byPos.set(k,a); }
  for(const [k,rs] of byPos) if(rs.length>1)
    groups.push({label:`Stacked on the map at ${k}: ${rs.map(r=>`${displayType(r.type)} “${r.title}”`).join(" + ")}`,
      detail:"Different records drawn on the exact same point (drag one to pin it elsewhere).",
      ids:rs.map(r=>r.id)});
  return groups;
}
