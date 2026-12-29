import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { api } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
const FIELDS = actionFields<typeof Actions>();
import { TYPES, STATUSES, ROLES, EDGE_KINDS, statusMeta, isImplemented, isPlanned, blankRecord, TEMPLATES,
  AUDIT_SUMMARY, completionPctOf, isZeroPlanned, completionColor, auditEvidenceOf,
  pathOf, recordsToMarkdown, diffMarkdown, parseMarkdown, download, copyText,
  TYPE_DEFS, displayType, WHERE_AXIS, ORDER_AXIS, STAGE_COLORS, AREA_COLORS, taxonomyIssues, layoutValidation, duplicateReport,
  trailSequence, spurSequence, isGameplayRecord, conceptGroupOf, CONCEPT_GROUPS, CONCEPT_GROUP_DEFS,
  journeyBounds, nestedLayout, PATH_PX, REGION_PAD,
  type ContainerRect,
  INSET_AREAS, broadAreaOf, displayWorldName,
  stageCode, stageCodeOfName,
  type Rec, type Edge } from "./atlas";

type Tab = "map"|"concepts"|"table"|"tree"|"dashboard"|"audit"|"changes"|"export";
interface Staged { before: Rec|null; after: Rec|null }
/* Gameplay map layers only: where she is, and the order she walks it.
 * Every toggle has records behind it and changes the fit view — the old
 * Interactions toggle was zoom-gated invisible and Routes had zero
 * records left after dedupe, so both changed nothing; both concepts are
 * retired (tap detail under Steps, the Journey is the route). Systems,
 * menu, retention, state and optional stages live on the Concept map.
 * The Journey is NOT a layer or a tier: it is an overlay (the sequence
 * in Stages, gates, START/END, Stage highlight) behind its checkbox in
 * the same line as the Stage selection (codes only), so it stays out
 * of LAYER_GROUPS. It remains in LAYERS only so its Stage records
 * filter with the map and saved views keep round-tripping
 * layers.Journey (legacy layers.Path is translated on load). */
const LAYER_GROUPS: [string,[string,string[]][]][] = [
  ["Where",[["Worlds",["Area"]],["Regions",["Zone"]]]],
  ["Order",[["Places",["Destination"]],["Steps",["Scene","Connector Scene"]],
    ["Fork",["Crossroad"]],["Checkpoints",["Checkpoint"]]]]];
const LAYERS: [string,string[]][] = [...LAYER_GROUPS.flatMap(([,ls])=>ls),["Journey",["Stage"]]];
/* Status filters as completeness squares (2026-12-29): ✅ 100% done,
 * 🟨 75, 🟧 50, 🟥 25, X in a black square = blocked, ? in a white
 * square = unverified. Every stored status falls in exactly one
 * bucket: implemented-live=100, building=75, approved/ready=50,
 * proposed/requested/draft=25, blocked/retired=X,
 * implemented-unverified/needs-audit/deferred=? (done-or-not is
 * exactly what's unverified there). Specific status names stay on
 * records, chips and the table — only the filter is squares. */
const STATUS_GROUPS: [string,(s:string)=>boolean][] = [
  ["100",s=>s==="implemented-live"],
  ["75",s=>s==="in-progress/building"],
  ["50",s=>s==="planned-approved"||s==="ready"],
  ["25",s=>s==="planned-proposed"||s==="requested"||s==="draft"],
  ["blocked",s=>s==="blocked"||s==="retired/superseded"],
  ["unverified",s=>s==="implemented-unverified"||s==="unknown/needs-audit"||s==="deferred"]];
const STATUS_FILTER_META: Record<string,{glyph:string;label:string;aria:string}> = {
  "100":{glyph:"✅",label:"100",aria:"Show 100% done (implemented-live)"},
  "75":{glyph:"🟨",label:"75",aria:"Show 75% done (in-progress/building)"},
  "50":{glyph:"🟧",label:"50",aria:"Show 50% done (planned-approved, ready)"},
  "25":{glyph:"🟥",label:"25",aria:"Show 25% done (planned-proposed, requested, draft)"},
  "blocked":{glyph:"X",label:"blocked",aria:"Show blocked (blocked, retired/superseded)"},
  "unverified":{glyph:"?",label:"unverified",aria:"Show unverified (implemented-unverified, unknown/needs-audit, deferred)"},
};
/* X sits in a black square, ? in a white square; the rest are the
 * coloured-square emoji themselves. */
function StatusFilterGlyph({k}:{k:string}){
  const m=STATUS_FILTER_META[k]!;
  if(k==="blocked") return <span aria-hidden className="inline-grid place-items-center rounded-[3px] bg-black font-black text-white"
    style={{width:17,height:17,fontSize:12,lineHeight:1}}>X</span>;
  if(k==="unverified") return <span aria-hidden className="inline-grid place-items-center rounded-[3px] border border-[var(--dim)] bg-white font-black text-black"
    style={{width:17,height:17,fontSize:12,lineHeight:1}}>?</span>;
  return <span aria-hidden style={{fontSize:15,lineHeight:1}}>{m.glyph}</span>;
}

export function App(){
  const qc=useQueryClient();
  const q=useQuery({queryKey:["atlas"],queryFn:()=>api.getAll({})});
  const data=q.data; const records=useMemo(()=>data?.records??[],[data]); const edges=useMemo(()=>data?.edges??[],[data]);
  const byId=useMemo(()=>new Map(records.map(r=>[r.id,r])),[records]);
  const [tab,setTab]=useState<Tab>("map");
  const [search,setSearch]=useState(""); const [statusFilter,setStatusFilter]=useState("");
  const [areaFilter,setAreaFilter]=useState(""); const [stageFilter,setStageFilter]=useState("");
  const [typeFilter,setTypeFilter]=useState(""); const [tagFilter,setTagFilter]=useState(""); const [roleFilter,setRoleFilter]=useState("");
  const [layers,setLayers]=useState<Record<string,boolean>>(()=>Object.fromEntries(LAYERS.map(([n])=>[n,true])));
  const [statusGroups,setStatusGroups]=useState<Record<string,boolean>>(()=>Object.fromEntries(STATUS_GROUPS.map(([n])=>[n,true])));
  const [selectedId,setSelectedId]=useState<string>("");
  const [inspectorOpen,setInspectorOpen]=useState(false);
  const [cardOpen,setCardOpen]=useState(false);
  /* Tap = friendly inline selection card first (visual chips, related
   * records tappable); the full inspector is one explicit tap away,
   * so clicking something never dumps the whole form on her. */
  const select=(id:string)=>{ setSelectedId(id); setInspectorOpen(false); setCardOpen(true); };
  const openInspector=(id:string)=>{ setSelectedId(id); setInspectorOpen(true); };
  const [checked,setChecked]=useState<Set<string>>(new Set());
  const [notice,setNotice]=useState("");
  const [stageMode,setStageMode]=useState(false);
  const [staged,setStaged]=useState<Staged[]>(()=>{ try{return JSON.parse(localStorage.getItem("atlas-staged")||"[]");}catch{return[];} });
  const [showLegend,setShowLegend]=useState(false);
  const [confirmDedupeTop,setConfirmDedupeTop]=useState(false);
  const [showFilters,setShowFilters]=useState(false);
  const [zeroOnly,setZeroOnly]=useState(false);
  /* Controls drawer: the map is fullscreen and every control lives in
   * a drawer that starts minimized to a tab on the map's edge (left on
   * larger screens, bottom on phones). Opening it pushes the map
   * aside — the map container genuinely shrinks, and MapView refits /
   * reflows live through the animation and through handle drags, so
   * the nested World outlines stay fitted in whatever space remains. */
  const [drawerOpen,setDrawerOpen]=useState(false);
  const [drawerSize,setDrawerSize]=useState(()=>{ try{
    const n=Number(localStorage.getItem("atlas-drawer-size")); return n>=220&&n<=640?n:340;
  }catch{ return 340; } });
  const [drawerResizing,setDrawerResizing]=useState(false);
  const [narrow,setNarrow]=useState(()=>typeof matchMedia!=="undefined"
    &&matchMedia("(max-width:639px)").matches);
  const [mapSlot,setMapSlot]=useState<HTMLDivElement|null>(null);
  useEffect(()=>{ const mq=matchMedia("(max-width:639px)");
    const fn=()=>setNarrow(mq.matches); mq.addEventListener("change",fn);
    return ()=>mq.removeEventListener("change",fn); },[]);
  useEffect(()=>{ try{ localStorage.setItem("atlas-drawer-size",String(drawerSize)); }catch{ /* private mode */ } },[drawerSize]);
  const clampDrawer=(n:number)=>narrow
    ?Math.max(220,Math.min(n,Math.round(innerHeight*0.78)))
    :Math.max(260,Math.min(n,Math.round(innerWidth*0.72),640));
  const drawerDrag=(e:React.PointerEvent)=>{
    e.preventDefault(); setDrawerResizing(true);
    const move=(ev:PointerEvent)=>setDrawerSize(clampDrawer(
      narrow?innerHeight-ev.clientY:ev.clientX));
    const up=()=>{ setDrawerResizing(false);
      removeEventListener("pointermove",move); removeEventListener("pointerup",up); };
    addEventListener("pointermove",move); addEventListener("pointerup",up); };
  useEffect(()=>{ localStorage.setItem("atlas-staged",JSON.stringify(staged)); },[staged]);
  const say=(m:string)=>{ setNotice(m); };
  const invalidate=()=>qc.invalidateQueries({queryKey:["atlas"]});
  const mut=(fn:(a:any)=>Promise<any>,ok:string)=>({mutationFn:fn,onSuccess:(r:any)=>{say(typeof r?.summary==="string"?r.summary:ok);invalidate();},
    onError:(e:Error)=>say(`Failed: ${e.message}`)});
  const upsert=useMutation(mut((r:Rec)=>api.upsertRecord({record:r}),"Saved to Atlas (ILY itself unchanged)."));
  const del=useMutation(mut((id:string)=>api.deleteRecord({id}),"Deleted from Atlas."));
  const upsertEdge=useMutation(mut((e:Edge)=>api.upsertEdge({edge:e}),"Edge saved."));
  const delEdge=useMutation(mut((id:string)=>api.deleteEdge({id}),"Edge deleted."));
  const bulk=useMutation(mut((a:{ids:string[];status:string})=>api.bulkStatus(a),"Bulk status applied in Atlas."));
  const seed=useMutation(mut((force:boolean)=>api.seedAtlas({force}),"ILY seed loaded into Atlas."));
  const dedupe=useMutation(mut(()=>api.dedupeAtlas({}),"Duplicates removed."));
  const applySpec=useMutation(mut(()=>api.applyChangeSpec({}),"Change spec applied to Atlas."));
  const applySemantic=useMutation(mut(()=>api.applySemanticRework({}),"Semantic rework applied to Atlas."));
  const applyDarkRoom=useMutation(mut(()=>api.applyDarkRoomReport({}),"Dark Room report applied to Atlas."));
  const undo=useMutation(mut(()=>api.undo({}),"Undone.")); const redo=useMutation(mut(()=>api.redo({}),"Redone."));
  const importMut=useMutation(mut((a:any)=>api.importData(a),"Import complete."));
  const saveView=useMutation(mut((a:any)=>api.saveView(a),"View saved."));
  const deleteView=useMutation(mut((id:string)=>api.deleteView({id}),"View deleted."));

  const filtered=useMemo(()=>records.filter(r=>{
    if(statusFilter&&r.status!==statusFilter) return false;
    if(areaFilter&&displayWorldName(r.area)!==areaFilter) return false;
    if(stageFilter&&r.stage!==stageFilter) return false;
    if(typeFilter&&r.type!==typeFilter) return false;
    if(roleFilter&&r.role!==roleFilter) return false;
    if(tagFilter&&!r.tags.join(" ").toLowerCase().includes(tagFilter.toLowerCase())) return false;
    if(zeroOnly&&!isZeroPlanned(r)) return false;
    if(search){ const hay=`${r.id} ${r.title} ${r.type} ${displayType(r.type)} ${r.status} ${r.role} ${r.stage} ${r.summary} ${r.notes} ${r.tags.join(" ")} ${pathOf(r,byId)}`.toLowerCase();
      if(!search.toLowerCase().split(/\s+/).every(w=>hay.includes(w))) return false; }
    return true;
  }),[records,search,statusFilter,areaFilter,stageFilter,typeFilter,tagFilter,roleFilter,zeroOnly,byId]);
  const mapRecords=useMemo(()=>filtered.filter(r=>{
    if(!isGameplayRecord(r)) return false;
    const layerOk=LAYERS.some(([n,types])=>layers[n]&&types.includes(r.type));
    const groupOk=STATUS_GROUPS.some(([n,fn])=>statusGroups[n]&&fn(r.status)) ||
      !STATUS_GROUPS.some(([,fn])=>fn(r.status));
    return layerOk&&groupOk;
  }),[filtered,layers,statusGroups]);
  const selected=byId.get(selectedId);
  const stageChange=(after:Rec|null,before:Rec|null)=>{
    setStaged(prev=>{ const id=(after??before)!.id;
      const rest=prev.filter(s=>(s.after??s.before)!.id!==id);
      const orig=prev.find(s=>(s.after??s.before)!.id===id)?.before ?? before;
      if(JSON.stringify(orig)===JSON.stringify(after)) return rest;
      return [...rest,{before:orig,after}]; });
    say("Staged as proposed change — export it as instructions, or apply it to Atlas from Changes.");
  };
  const saveRecord=(r:Rec)=>{ const before=byId.get(r.id);
    // Position on the turning line is derived from Order alone.
    if(stageMode) stageChange(r,before??null); else upsert.mutate(r); };
  const deleteRecord=(r:Rec)=>{ if(stageMode) stageChange(null,r); else del.mutate(r.id); setSelectedId(""); };

  if(q.isPending) return <Shell><p className="p-6">Opening the atlas…</p></Shell>;
  if(q.error) return <Shell><p className="p-6">Couldn’t load the atlas: {String(q.error)}</p></Shell>;

  return <div className="relative flex h-dvh-safe flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)] sm:flex-row">
    <SafeAreaTopScrim backgroundColor="var(--bg)"/>
    {/* Controls drawer — starts minimized to the tab; opening/resizing
     * it shrinks the map area and the map repositions live. */}
    <aside aria-label="Controls drawer"
      className={`relative order-2 flex-none overflow-hidden border-[var(--border)] bg-[var(--bg)] sm:order-1 ${narrow?"border-t":"border-r"} ${drawerResizing?"":"transition-[width,height] duration-300 ease-out"}`}
      style={narrow?{height:drawerOpen?drawerSize:44}:{width:drawerOpen?drawerSize:26}}>
      <div inert={!drawerOpen} aria-hidden={!drawerOpen}
        className="absolute bottom-0 left-0 overflow-y-auto overscroll-contain pb-safe pt-safe transition-[visibility]"
        style={{...(narrow?{right:0,height:drawerSize}:{top:0,width:drawerSize}),
          visibility:drawerOpen?"visible":"hidden",
          transitionDelay:drawerOpen?"0s":"0.3s"}}>
    <header>
      <div className="px-3 py-2 flex flex-wrap items-center gap-2">
        <span className="font-atlas text-lg font-bold text-[var(--accent)]">✦ ILY Atlas</span>
        <span className="text-xs text-[var(--dim)]">{records.length} records · {edges.length} edges · {records.filter(r=>isImplemented(r.status)).length} implemented · {records.filter(r=>r.status==="in-progress/building").length} building · {records.filter(r=>isPlanned(r.status)).length} planned{staged.length?` · ${staged.length} staged`:""}</span>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--surface2)]">Audit {AUDIT_SUMMARY.ilyDevRef}: Core {AUDIT_SUMMARY.corePct}% · Pearl {AUDIT_SUMMARY.pearlPct}% · Sys {AUDIT_SUMMARY.systemsPct}% · Opt {AUDIT_SUMMARY.optionalPct}% · Total {AUDIT_SUMMARY.totalPct}% ({AUDIT_SUMMARY.plannedZeroCount}/{AUDIT_SUMMARY.trackedTotal} at 0%)</span>
        <div className="flex gap-1 ml-auto flex-wrap">
          <button aria-label="Undo" className="btn" onClick={()=>undo.mutate(undefined as never)}>↩ Undo</button>
          <button aria-label="Redo" className="btn" onClick={()=>redo.mutate(undefined as never)}>↪ Redo</button>
          <button aria-label="Toggle proposed change-set mode" aria-pressed={stageMode}
            className={`btn ${stageMode?"btn-on":""}`} onClick={()=>setStageMode(!stageMode)}>{stageMode?"Proposing: ON":"Propose changes"}</button>
          <button aria-label="Add new record" className="btn" onClick={()=>{const r=blankRecord("Scene",selected); saveRecord(r); openInspector(r.id);}}>＋ Record</button>
          <button aria-label="How to read the atlas" aria-pressed={showLegend} className={`btn ${showLegend?"btn-on":""}`} onClick={()=>setShowLegend(!showLegend)}>How to read</button>
        </div>
      </div>
      <p className="px-3 pb-1 text-xs text-[var(--dim)]" aria-label="Where: Dimension, World, Region, Place. Order: Place, Step, in Stages along the Journey overlay.">
        <b>Where:</b> {WHERE_AXIS.map((h,i)=><span key={h}>{i>0&&<span aria-hidden> › </span>}
          <b className={h==="Dimension"?"text-[var(--accent)]":""}>{h}</b>
          {h!=="Dimension"&&<span> ({records.filter(r=>displayType(r.type)===h).length})</span>}</span>)}
        <span aria-hidden> · </span><b>Order:</b> {ORDER_AXIS.map((h,i)=><span key={h}>{i>0&&<span aria-hidden> › </span>}
          <b>{h}</b>{h==="Step"&&<span> ({records.filter(r=>r.type==="Scene").length})</span>}</span>)}
        <span> — a Place is a super-Step she arrives at. The <b>Journey</b> ({records.filter(r=>r.type==="Stage"&&r.extra?.optional!==true).length} Stage records) is not a tier: it is the overlay behind its checkbox, in the same line as the Stage codes.</span></p>
      <nav aria-label="Atlas views" className="px-3 pb-2 flex gap-1 flex-wrap">
        {(["map","concepts","table","tree","dashboard","audit","changes","export"] as Tab[]).map(t=>
          <button key={t} aria-label={`View ${t==="map"?"gameplay map":t==="concepts"?"concept map":t}`} aria-pressed={tab===t} onClick={()=>setTab(t)}
            className={`btn capitalize ${tab===t?"btn-on":""}`}>{t==="map"?"Gameplay map":t==="concepts"?"Concept map":t}{t==="changes"&&staged.length?` (${staged.length})`:""}</button>)}
      </nav>
      <div ref={(el)=>setMapSlot(el)}/>
      <div className="px-3 pb-2 flex flex-wrap gap-2">
        <button aria-label="Toggle filters" aria-pressed={showFilters} className={"btn "+(showFilters?"btn-on":"")} onClick={()=>setShowFilters(!showFilters)}>Filters</button>
        <button aria-label="Filter 0% Planned items" aria-pressed={zeroOnly} className={"btn "+(zeroOnly?"btn-on":"")} onClick={()=>setZeroOnly(!zeroOnly)}>0% Planned</button>
        <input aria-label="Search records" placeholder="Search title, id, notes, tags…" value={search}
          onChange={e=>setSearch(e.target.value)} className="inp flex-1 min-w-40"/>
        <select aria-label="Filter by type" className={"inp "+(showFilters?"":"hidden")} value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}>
          <option value="">All types</option>{TYPES.map(t=><option key={t} value={t}>{displayType(t)}</option>)}</select>
        <select aria-label="Filter by status" className={"inp "+(showFilters?"":"hidden")} value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>{STATUSES.map(s=><option key={s}>{s}</option>)}</select>
        <select aria-label="Filter by world" className={"inp "+(showFilters?"":"hidden")} value={areaFilter} onChange={e=>setAreaFilter(e.target.value)}>
          <option value="">All worlds</option>{[...new Set(records.map(r=>displayWorldName(r.area)).filter(Boolean))].map(a=><option key={a}>{a}</option>)}</select>
        <select aria-label="Filter by stage" className={"inp "+(showFilters?"":"hidden")} value={stageFilter} onChange={e=>setStageFilter(e.target.value)}>
          <option value="">All stages</option>{[...new Set(records.map(r=>r.stage).filter(Boolean))].map(a=><option key={a}>{a}</option>)}</select>
        <select aria-label="Filter by role" className={"inp "+(showFilters?"":"hidden")} value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}>
          <option value="">All roles</option>{ROLES.map(r=><option key={r}>{r}</option>)}</select>
        <input aria-label="Filter by tag" placeholder="tag" value={tagFilter} onChange={e=>setTagFilter(e.target.value)} className={"inp w-24 "+(showFilters?"":"hidden")}/>
        <span className="text-xs self-center text-[var(--dim)]">{filtered.length} shown</span>
      </div>
      {showLegend&&<div className="px-3 pb-3 text-sm" aria-label="How to read the atlas">
        <p className="font-atlas font-bold">Two maps, two questions. <b>Gameplay map:</b> where does she go, in what order? <b>Concept map:</b> how does it work, what unlocks what?
          Tapping anything opens a small inline card first — what it is, where it sits, what is related — and the full editor only if you ask for it.</p>
        <p className="text-xs mt-1"><b>Where</b> — Dimension (all of ILY) › World › Region (sub-place inside one World) › Place ★.
          <b> Dark World</b> is the World; <b>The Dark Room</b> is the Region inside it — the room is in the world, not the other way round.</p>
        <p className="text-xs mt-1"><b>Order</b> — <b>Places</b> ★ (super-Steps she arrives at) › <b>Steps</b> • (one playable screen between Places).
          The <b>Journey</b> is not a tier or a layer: it is a checkbox overlay in the same line as the <b>Stage</b> selection —
          Stages are shown by number/letter code only (<b>T0 → 1 → T1 → 2A → 3A → 6 → 7 → 8</b>), START to END, coloured by Stage.
          Untick Journey and only Places and Steps remain, without the line or Stage colours.
          The map is <b>fullscreen</b> and <b>nested</b>: each <b>World</b> is drawn once, as an outline
          around its contents, with each <b>Region</b> drawn once as a dashed outline inside it —
          <b> Dark World</b> and <b>The Dark Room</b> appear exactly once each, the room inside the
          world, full-width with every row justified edge to edge and tight outline padding — no
          dead space beside a short Region or under a single-row outline. All controls live in this drawer (the tab on the map's edge minimises it), and the
          containers reflow to fill whatever space the drawer leaves.
          Inside a Region the Journey is <b>one line that turns</b>: straight rows in Journey order, a
          U-turn in the Region's padding at the end of each row, then back the other way — forward,
          back, forward (chevrons show the direction) — not one endless straight row and not a windy
          trail. Between Regions and Worlds the line leaves through the outlines at a gate; a
          <b> Stage</b> is a coloured stretch of that line with its code pill on the gate where it
          begins (Stages are order, not containers — Stage 2A crosses Worlds). Only genuine branches
          leave the line. (The cutesy release star map was
          deferred out of the Atlas to a drawer over the ILY app.)
          The gold ◆ is the Transit 1 fork:
          1A rose above its row and rejoins, 1B pearl below exits to optional Stage 2B, no forced merge. ⚑ = checkpoint.</p>
        <p className="text-xs mt-1"><b>Retired, on purpose:</b> “Chapter” and “Path” were just names for a Stage of the Journey, so the overlay is the
          <b> Journey</b> and its sections are <b>Stages</b> (codes only). “Route” records duplicated the Journey itself
          (deduped to zero — that layer toggle changed nothing), so Routes are gone; edit order via a record's Order field.
          “Interactions” were tap counts zoom-gated invisible at fit view (that toggle also changed nothing), so they are now
          <b> tap detail</b> under each Step — inspector children and the Journey audit, not a map layer. A Step is the smallest thing on either map.</p>
        <p className="text-xs mt-1"><b>Concept map</b> holds everything that is not a place she can get to: the diegetic menu (★/📖) and its unlocks,
          the retention loop (quiz + coupons), optional stages reached through the menu (2B + proposed extras), state, mechanics, photos and notes.
          The fork itself is gameplay; the menu shortcut <i>to</i> the fork is a concept edge, drawn there — not as geography here.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-1 mt-2">
          {["Dimension","Area","Zone","Stage","Destination","Scene","Beat","Crossroad","Checkpoint","System","State","Item"].map(t=>
            <p key={t} className="text-xs"><b>{displayType(t)}</b> — {TYPE_DEFS[t]}</p>)}
        </div>
        <p className="text-xs mt-2"><b>Example:</b> Where — Dimension <i>ILY</i> › World <i>Dark World</i> › Region <i>The Dark Room</i> › Place <i>The Operating Theatre</i> ★.
          Order — Stage <b>1</b> <i>Surgery</i> › Place ★ › Step <i>Surgery: scalpel</i> •, with its tap detail underneath in the inspector.</p>
        <p className="text-xs mt-1"><b>Role</b> is separate from world (where it sits) and order (when it happens):
          <b> transit</b> = calm A-side (Transit 0, Transit 1) · <b>stage</b> = active B-side (Stage 1 Surgery, 2A house, 2B wasteland, 3A terrarium) ·
          <b> retention-loop</b> = quiz/coupons/Collection Log · <b>unlock</b> = ★ Star / 📖 Book tiers · <b>system</b> = diegetic menu ·
          <b> placeholder</b> = deferred old Stages 6–8 groupings. Cut Line A = T0 → 1 → 1A → 2A → 3A + ★/📖 + Endless Garden hub;
          Cut Line B adds 1B → 2B (see “Cut Lines” on the Concept map).</p>
        <div className="mt-2" aria-label="Layout validation">
          <p className="text-xs font-bold">Layout checks: {layoutValidation(records,edges).filter(c=>c.ok).length}/{layoutValidation(records,edges).length} pass</p>
          <ul className="text-xs list-disc pl-5">{layoutValidation(records,edges).map(c=>
            <li key={c.label}>{c.ok?"✓":"✕"} {c.label} — {c.detail}</li>)}</ul></div>
        <div className="mt-2" aria-label="Duplicates check">
          <p className="text-xs font-bold">Duplicates check: {duplicateReport(records,edges).length
            ?`${duplicateReport(records,edges).length} group(s) — details in Dashboard`
            :"no duplicate ids, shadow records or stacked nodes"}</p></div>
        {!!taxonomyIssues(records).length&&<div className="mt-2">
          <p className="text-xs font-bold">Taxonomy flags in the current data (reported, not rewritten):</p>
          <ul className="text-xs list-disc pl-5">{taxonomyIssues(records).map((i,n)=><li key={n}>{i}</li>)}</ul></div>}
        <p className="text-xs mt-2"><b>Status filters</b> (in the drawer, under Map → Layers) are completeness
          squares: ✅ 100% done (implemented-live) · 🟨 75 (building) · 🟧 50 (planned-approved / ready) ·
          🟥 25 (planned-proposed / requested / draft) · <b>X in a black square</b> = blocked (or retired) ·
          <b>? in a white square</b> = unverified (implemented-unverified / needs-audit / deferred).
          Every status is in exactly one square; record chips still show the specific status:</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs mt-1" aria-label="Status legend">
          {STATUSES.map(s=>{const m=statusMeta(s);return <span key={s}><span style={{color:m.color}}>{m.shape}</span> {s}</span>;})}
        </div>
      </div>}
      {notice&&<p role="status" className="px-3 pb-2 text-sm text-[var(--accent)]">{notice}
        <button aria-label="Dismiss notice" className="ml-2 underline" onClick={()=>setNotice("")}>dismiss</button></p>}
      {!data?.isOwner&&<p className="px-3 pb-2 text-xs text-[var(--dim)]">Read-only: owner-only editing.</p>}
      {(()=>{const shadows=records.filter(r=>["Puzzle","Message","Route"].includes(r.type)).length;
        if(!shadows) return null;
        return <div className="px-3 pb-2 text-sm" role="status">
          <b>{shadows} shadow duplicate records</b> (Puzzle/Message restating their Step, legacy Route restating the Journey)
          are still in this Atlas — neither map draws them twice.{" "}
          {data?.isOwner&&(!confirmDedupeTop
            ?<button aria-label="Remove shadow duplicates" className="btn btn-on" onClick={()=>setConfirmDedupeTop(true)}>Remove them…</button>
            :<span>Merge puzzle gates/tone into each Step, then delete the shadows?{" "}
              <button aria-label="Confirm remove shadow duplicates" className="btn btn-on"
                onClick={()=>{dedupe.mutate(undefined as never);setConfirmDedupeTop(false);}}>Yes, remove</button>{" "}
              <button aria-label="Cancel remove shadow duplicates" className="btn" onClick={()=>setConfirmDedupeTop(false)}>Cancel</button></span>)}
          <span className="text-xs text-[var(--dim)]"> Details: Dashboard → Duplicates check.</span>
        </div>;})()}
    </header>
      </div>
      {drawerOpen&&<div role="separator" aria-label="Resize controls drawer"
        aria-orientation={narrow?"horizontal":"vertical"} aria-valuenow={Math.round(drawerSize)}
        aria-valuemin={220} aria-valuemax={640} tabIndex={0}
        title="Drag to resize the drawer — the map repositions as you drag. Double-click to reset."
        className={`absolute z-20 touch-none ${narrow
          ?"left-0 right-0 top-0 h-3 cursor-ns-resize":"bottom-0 right-0 top-0 w-3 cursor-ew-resize"}`}
        onPointerDown={drawerDrag}
        onDoubleClick={()=>setDrawerSize(340)}
        onKeyDown={e=>{ const d=narrow
            ?(e.key==="ArrowUp"?16:e.key==="ArrowDown"?-16:0)
            :(e.key==="ArrowRight"?16:e.key==="ArrowLeft"?-16:0);
          if(d){ e.preventDefault(); setDrawerSize(v=>clampDrawer(v+d)); } }}>
        <span aria-hidden className={`absolute rounded-full bg-[var(--accent)]/60 ${narrow
          ?"left-1/2 top-[3px] h-[5px] w-14 -translate-x-1/2"
          :"right-[3px] top-1/2 h-14 w-[5px] -translate-y-1/2"}`}/>
      </div>}
    </aside>

    <main className="relative order-1 min-h-0 min-w-0 flex-1 sm:order-2">
      <div className={tab==="map"&&records.length?"h-full":"h-full overflow-y-auto"}>
    {records.length===0&&<section className="p-6 text-center">
      <h2 className="font-atlas text-2xl mb-2">An empty chart</h2>
      <p className="text-sm text-[var(--dim)] mb-4">Load the ILY seed — worlds, regions, the Journey and its Stages, places, steps, systems, states, items, coupons, questions and fragments from ILY source — or import Atlas JSON/Markdown in Export.</p>
      <button aria-label="Load ILY seed" className="btn btn-on px-5 py-2" onClick={()=>seed.mutate(false)}>Load ILY seed</button>
    </section>}

        {tab==="map"&&records.length>0&&<MapView records={mapRecords} all={records} edges={edges} layers={layers} setLayers={setLayers}
          statusGroups={statusGroups} setStatusGroups={setStatusGroups} selectedId={selectedId}
          onSelect={select} controlsSlot={mapSlot}/>}
        {tab==="concepts"&&<ConceptView records={filtered} all={records} edges={edges}
          selectedId={selectedId} onSelect={select}/>}
        {tab==="table"&&<TableView records={filtered} byId={byId} selectedId={selectedId} onSelect={select}
          checked={checked} setChecked={setChecked} onBulk={(status)=>{
            if(stageMode){ checked.forEach(id=>{const r=byId.get(id); if(r) stageChange({...r,status},r);}); }
            else bulk.mutate({ids:[...checked],status}); }} say={say}/>}
        {tab==="tree"&&<TreeView records={filtered} all={records} selectedId={selectedId} onSelect={select}
          say={say} onMoveMany={(recs)=>recs.forEach(r=>saveRecord(r))}/>}
        {tab==="dashboard"&&<Dashboard records={records} edges={edges} changes={data?.changes??[]}
          onSelect={select} onDedupe={()=>dedupe.mutate(undefined as never)}/>}
        {tab==="audit"&&<AuditView records={records} onSelect={select}/>}
        {tab==="changes"&&<ChangesView staged={staged} setStaged={setStaged} changes={data?.changes??[]}
          applyStaged={async()=>{ for(const s of staged){ if(s.after) await api.upsertRecord({record:s.after});
            else if(s.before) await api.deleteRecord({id:s.before.id}); } setStaged([]); invalidate();
            say("Proposed changes applied to Atlas only — ILY itself is unchanged until a builder implements the exported instructions."); }}
          say={say} edges={edges}/>}
        {tab==="export"&&<ExportView records={records} filtered={filtered} edges={edges} selected={selected}
          checked={checked} staged={staged} issues={[...(data?.issues??[]),...taxonomyIssues(records)]} say={say}
          onImport={(recs,eds,mode)=>importMut.mutate({records:recs,edges:eds,mode})}
          onSeed={(force)=>seed.mutate(force)} onApplySpec={()=>applySpec.mutate(undefined as never)}
          onApplySemantic={()=>applySemantic.mutate(undefined as never)}
          onApplyDarkRoom={()=>applyDarkRoom.mutate(undefined as never)} views={data?.views??[]}
          saveView={(name)=>saveView.mutate({id:`view-${Date.now().toString(36)}`,name,
            config:JSON.stringify({search,statusFilter,areaFilter,stageFilter,typeFilter,tagFilter,roleFilter,layers,statusGroups,tab})})}
          loadView={(config)=>{ try{const c=JSON.parse(config); setSearch(c.search??"");setStatusFilter(c.statusFilter??"");
            setAreaFilter(c.areaFilter??"");setStageFilter(c.stageFilter??"");setTypeFilter(c.typeFilter??"");
            setTagFilter(c.tagFilter??""); setRoleFilter(c.roleFilter??""); if(c.layers)setLayers(prev=>({...prev,...Object.fromEntries((Object.entries(c.layers) as [string,boolean][]).map(([k,v])=>[({Areas:"Worlds",Zones:"Regions",Stages:"Journey",Chapters:"Journey",Path:"Journey",Destinations:"Places",Scenes:"Steps",Moments:"Steps",Forks:"Fork"} as Record<string,string>)[k]??k,v]))})); if(c.statusGroups)setStatusGroups(prev=>{ const g=c.statusGroups as Record<string,boolean>;
            if("100" in g) return {...prev,...g};
            return {...prev,"100":g.implemented??true,"75":g["in-progress"]??true,
              "50":g.planned??true,"25":g.planned??true,
              blocked:g.blocked??true,unverified:g.unverified??true}; });
            if(c.tab)setTab(c.tab);}catch{say("Saved view is unreadable.");} }}
          deleteView={(id)=>deleteView.mutate(id)}/>}
      </div>
    </main>
    {/* The tab: the whole drawer, minimized. It rides the drawer's
     * edge as it opens, closes and resizes. */}
    <button aria-label={drawerOpen?"Minimise controls drawer":"Open controls drawer"}
      aria-expanded={drawerOpen} onClick={()=>setDrawerOpen(!drawerOpen)}
      title={drawerOpen?"Minimise controls":"Controls"}
      className={`absolute z-40 flex items-center justify-center gap-1 bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)] shadow-lg ${narrow
        ?"h-[30px] rounded-t-xl px-4":"h-28 w-[26px] rounded-r-xl [writing-mode:vertical-rl]"} ${drawerResizing?"":"transition-[left,bottom] duration-300 ease-out"}}`}
      style={narrow
        ?{left:"50%",transform:"translateX(-50%)",bottom:drawerOpen?drawerSize-7:7}
        :{top:"50%",transform:"translateY(-50%)",left:drawerOpen?drawerSize-7:0}}>
      <span aria-hidden>{narrow?(drawerOpen?"⌄":"⌃"):(drawerOpen?"‹":"›")}</span> Controls
    </button>
    {notice&&!drawerOpen&&<p role="status"
      className="card absolute left-1/2 top-safe-offset-2 z-40 max-w-[92vw] -translate-x-1/2 shadow-2xl">
      {notice} <button aria-label="Dismiss notice" className="ml-2 underline" onClick={()=>setNotice("")}>dismiss</button></p>}
      {selected&&inspectorOpen&&<Inspector key={selected.id+selected.updatedAt} record={selected} records={records} edges={edges} byId={byId}
        onClose={()=>setInspectorOpen(false)} onSelect={openInspector} onSave={saveRecord} onDelete={()=>deleteRecord(selected)}
        onEdge={(e)=>upsertEdge.mutate(e)} onDeleteEdge={(id)=>delEdge.mutate(id)} stageMode={stageMode} say={say}
        onMoveInTree={()=>{ setTab("tree"); setInspectorOpen(false); setCardOpen(false); }}/>}
    {selected&&cardOpen&&!inspectorOpen&&<SelectionCard record={selected} records={records} edges={edges} byId={byId}
      onSelect={select} onEdit={()=>setInspectorOpen(true)} onClose={()=>setCardOpen(false)}/>}
    <style>{`.btn{flex:none;border:1px solid var(--border);border-radius:999px;padding:.3rem .7rem;font-size:.82rem;background:var(--surface);color:var(--text);white-space:nowrap}
      .btn-on{background:var(--accent);color:var(--on-accent);border-color:var(--accent);font-weight:700}
      .inp{border:1px solid var(--border);border-radius:10px;padding:.35rem .6rem;font-size:.85rem;background:var(--surface);color:var(--text)}
      .card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:.8rem}
      .lbl{font-size:.72rem;color:var(--dim);display:block;margin-bottom:.15rem}`}</style>
  </div>;
}
function Shell({children}:{children:React.ReactNode}){
  return <div className="h-dvh-safe bg-[var(--bg)] text-[var(--text)]"><SafeAreaTopScrim backgroundColor="var(--bg)"/>{children}</div>;
}
function StatusChip({status}:{status:string}){ const m=statusMeta(status);
  return <span className="text-xs whitespace-nowrap"><span style={{color:m.color}} aria-hidden>{m.shape}</span> {status}</span>; }

/* Visual glyph per record type — the same symbol on the map, in the
 * inline selection card and in related-record chips, so a thing looks
 * like itself wherever it appears. */
export const TYPE_GLYPH: Record<string,string> = {
  "Area":"◎","Zone":"◌","Stage":"▦","Destination":"★","Scene":"•",
  "Connector Scene":"◦","Beat":"👆","Crossroad":"◆","Checkpoint":"⚑",
  "System":"☰","State":"◐","Item":"✦","Puzzle":"🧩","Message":"💬",
  "Question":"?","Coupon":"🎟","Photo/Fragment":"▣","Reward":"♥",
  "Hint":"💡","Mechanic":"⚙","Note/Instruction":"✎",
};
export const typeGlyph=(t:string)=>TYPE_GLYPH[t]??"•";

/* ---------------- Inline selection card ----------------
 * Tap anything, anywhere: this small card first. What it is (glyph +
 * plain-language type), where it sits (World › Region › Stage code),
 * how far along the Journey, status, taps, summary, and its
 * related records as tappable chips. The full inspector (every field)
 * opens only from "Edit full record". */
function SelectionCard(p:{record:Rec;records:Rec[];edges:Edge[];byId:Map<string,Rec>;
  onSelect:(id:string)=>void;onEdit:()=>void;onClose:()=>void}){
  const r=p.record, m=statusMeta(r.status);
  const trail=useMemo(()=>trailSequence(p.records,p.edges),[p.records,p.edges]);
  const ti=trail.findIndex(t=>t.id===r.id);
  const prev=ti>0?trail[ti-1]:undefined, next=ti>=0?trail[ti+1]:undefined;
  const parent=p.byId.get(r.parentId);
  const children=p.records.filter(c=>c.parentId===r.id).sort((a,b)=>a.order-b.order);
  const relEdges=p.edges.filter(e=>(e.fromId===r.id||e.toId===r.id)
    &&!(e.kind==="contains"&&p.byId.get(e.toId)?.parentId===e.fromId));
  const related=[...new Map(relEdges.map(e=>{
    const other=p.byId.get(e.fromId===r.id?e.toId:e.fromId);
    return other?[other.id,{rec:other,kind:e.kind,out:e.fromId===r.id}]:null;
  }).filter(Boolean) as [string,{rec:Rec;kind:string;out:boolean}][]).values()].slice(0,8);
  const stages=p.records.filter(x=>x.type==="Stage").sort((a,b)=>a.order-b.order);
  const stageIdx=Math.max(0,stages.findIndex(x=>x.stage===r.stage));
  const stageColor=STAGE_COLORS[stageIdx%STAGE_COLORS.length]!;
  const chip=(rec:Rec,label?:string)=><button key={rec.id}
    aria-label={`Select ${displayType(rec.type)} ${rec.title}`}
    title={`${displayType(rec.type)} — ${TYPE_DEFS[rec.type]??""}`}
    className="btn !whitespace-normal text-left !rounded-xl max-w-full break-words !py-1"
    onClick={()=>p.onSelect(rec.id)}>
    <span aria-hidden>{typeGlyph(rec.type)}</span> {label??rec.title}
    <span className="text-[11px] opacity-70"> {displayType(rec.type)}</span>
  </button>;
  const fact=(icon:string,label:string,value:string)=>
    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5 text-xs"
      title={`${label}: ${value}`}><span aria-hidden>{icon}</span> {value}</span>;
  return <section aria-label={`Selected ${displayType(r.type)} ${r.title}`}
    className="fixed inset-x-2 bottom-safe-offset-2 z-40 card shadow-2xl max-h-[62vh] overflow-auto
      lg:inset-x-auto lg:right-3 lg:w-[430px]">
    <div className="flex items-start gap-2">
      <span aria-hidden className="flex-none grid place-items-center rounded-full text-xl"
        style={{width:44,height:44,background:"var(--surface2)",color:m.color,
          border:`2px solid ${m.color}`}}>{typeGlyph(r.type)}</span>
      <div className="flex-1 min-w-0">
        <h2 className="font-atlas text-lg font-bold leading-tight">{r.title}</h2>
        <p className="text-xs text-[var(--dim)]"><b>{displayType(r.type)}</b> — {TYPE_DEFS[r.type]??""}</p>
      </div>
      <button aria-label="Edit full record" className="btn btn-on flex-none" onClick={p.onEdit}>✎ Edit</button>
      <button aria-label="Close selection card" className="btn flex-none" onClick={p.onClose}>✕</button>
    </div>
    {/* where + when, as a visual breadcrumb */}
    <div className="flex flex-wrap items-center gap-1 mt-2" aria-label="Where and when">
      {r.area&&fact("◎", "World", displayWorldName(r.area))}
      {r.area&&r.zone&&<span aria-hidden className="text-[var(--dim)]">›</span>}
      {r.zone&&fact("◌","Region",r.zone)}
      {r.stage&&<span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold text-white"
        style={{background:stageColor}} title={`Stage ${stageCodeOfName(r.stage)} — ${r.stage}`}>
        Stage {stageCodeOfName(r.stage)}</span>}
      {r.role&&fact("◑","Role",r.role)}
      <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
        style={{borderColor:m.color}}><span style={{color:m.color}} aria-hidden>{m.shape}</span>{r.status}</span>
    </div>
    {ti>=0&&<div className="mt-2" aria-label={`Step ${ti+1} of ${trail.length} on the Journey`}>
      <div className="flex items-center gap-2 text-xs text-[var(--dim)]">
        <span>START</span>
        <span className="relative flex-1 h-1.5 rounded-full" style={{background:"var(--surface2)"}}>
          <span className="absolute inset-y-0 left-0 rounded-full"
            style={{width:`${trail.length>1?ti/(trail.length-1)*100:0}%`,background:stageColor}}/>
          <span className="absolute rounded-full" style={{width:11,height:11,top:-3,
            left:`calc(${trail.length>1?ti/(trail.length-1)*100:0}% - 5px)`,
            background:"var(--surface)",border:`3px solid ${stageColor}`}}/>
        </span>
        <span>END</span>
      </div>
      <p className="text-xs text-[var(--dim)] mt-0.5">{ti+1} of {trail.length} on the Journey</p>
    </div>}
    {(r.minTaps!=null||r.minActions!=null)&&<p className="text-sm mt-2" aria-label="Minimum taps and actions">
      {r.minTaps!=null&&<span title={`${r.minTaps} minimum taps`}>
        <span aria-hidden>{"👆".repeat(Math.min(10,r.minTaps))||"—"}</span> {r.minTaps} taps</span>}
      {r.minTaps!=null&&r.minActions!=null&&<span aria-hidden> · </span>}
      {r.minActions!=null&&<span>{r.minActions} actions</span>}
    </p>}
    {r.summary&&<p className="text-sm mt-2">{r.summary.slice(0,320)}{r.summary.length>320?"…":""}</p>}
    {(r.entryGate||r.completionGate)&&<div className="text-xs mt-2 space-y-1">
      {r.entryGate&&<p><span aria-hidden>🔓</span> <b>To enter:</b> {r.entryGate.slice(0,180)}</p>}
      {r.completionGate&&<p><span aria-hidden>✓</span> <b>To complete:</b> {r.completionGate.slice(0,180)}</p>}
    </div>}
    {(parent||children.length>0||related.length>0)&&<div className="mt-3">
      <h3 className="text-xs font-bold text-[var(--dim)]">Related — tap to look</h3>
      <div className="flex flex-wrap gap-1 mt-1">
        {parent&&chip(parent,`↑ ${parent.title}`)}
        {children.slice(0,5).map(c=>chip(c))}
        {children.length>5&&<span className="text-xs self-center text-[var(--dim)]">+{children.length-5} more inside</span>}
        {related.filter(x=>x.rec.id!==parent?.id&&!children.some(c=>c.id===x.rec.id))
          .map(x=>chip(x.rec,`${x.out?"→":"←"} ${x.rec.title}`))}
      </div>
    </div>}
    <div className="flex flex-wrap gap-2 mt-3">
      {prev&&<button aria-label={`Previous on Journey: ${prev.title}`} className="btn"
        onClick={()=>p.onSelect(prev.id)}>← {prev.title.slice(0,22)}</button>}
      {next&&<button aria-label={`Next on Journey: ${next.title}`} className="btn"
        onClick={()=>p.onSelect(next.id)}>{next.title.slice(0,22)} →</button>}
    </div>
  </section>;
}

/* ---------------- Gameplay map ----------------
 * FULLSCREEN and NESTED. Each World is drawn ONCE, as an outline
 * around its contents; each Region ONCE, as a dashed outline inside
 * its World, around its Places and Steps — Dark World and The Dark
 * Room appear exactly once each, the room inside the world, with
 * tight padding on the two outlines, full-width containers, rows justified edge to edge (no dead space)
 * instead of band strips repeated above every row of a timeline.
 * Inside a Region the Journey is one line that turns: straight
 * rows, U-turn in the Region's side padding, back the other way —
 * forward, back, forward, chevrons showing direction. Between
 * Regions/Worlds the line exits through the outlines at a gate and
 * enters the next container; a Stage is a coloured stretch of line
 * with its code pill on the gate where it begins (order, not a
 * container — Stage 2A crosses Worlds). Fitted, the outermost
 * World outline sits one path thickness (PATH_PX) from the screen
 * edge. Column count reflows to whatever rectangle the map owns,
 * live, as the controls drawer opens, closes and is resized (the
 * drawer pushes the map; it never covers it). All controls render
 * through a portal into the drawer; the map surface itself carries
 * nothing but the nested Journey. Pan/zoom/focus leaves fit mode:
 * columns freeze and drawer resizes then preserve the centred point
 * and scale fraction instead of refitting. Fit whole Journey
 * returns. Places are stars on the line, Steps dots on the line.
 * Only genuine branches leave it: Transit 1 fork (1A rose above its
 * row rejoining, 1B pearl below exiting to optional 2B), deferred
 * Spine spur in its Region's bottom padding, off-Journey
 * expansions, checkpoint flags. No release/star map here — deferred
 * to a drawer over the ILY app. Tap = inline selection card; the
 * Journey is a checkbox overlay beside the Stage codes, in the
 * drawer. */
function MapView(p:{records:Rec[];all:Rec[];edges:Edge[];layers:Record<string,boolean>;setLayers:any;
  statusGroups:Record<string,boolean>;setStatusGroups:any;selectedId:string;onSelect:(id:string)=>void;
  controlsSlot:HTMLElement|null}){
  const wrapRef=useRef<HTMLDivElement>(null);
  const svgRef=useRef<SVGSVGElement>(null);
  const [view,setView]=useState({k:0.35,tx:0,ty:0});
  const [size,setSize]=useState({w:0,h:0});
  const [fitMode,setFitMode]=useState(true);
  const [cols,setCols]=useState(15);
  const [showLayers,setShowLayers]=useState(true);
  const [highlightStage,setHighlightStage]=useState("");
  const pointers=useRef(new Map<number,{x:number;y:number}>());
  const gesture=useRef<{mode:string;id?:string;sx:number;sy:number;ox:number;oy:number;moved:boolean;pinch?:number}>({mode:"",sx:0,sy:0,ox:0,oy:0,moved:false});
  const trail=useMemo(()=>trailSequence(p.all,p.edges),[p.all,p.edges]);
  const spur=useMemo(()=>spurSequence(p.all),[p.all]);
  const nested=useMemo(()=>nestedLayout(p.all,p.edges,cols),[p.all,p.edges,cols]);
  const layout=nested.pos; const bounds=nested.bounds;
  const visibleIds=new Set(p.records.map(r=>r.id));
  const pos=(r:Rec)=>layout.get(r.id)??{x:r.x,y:120};
  const dests=useMemo(()=>p.all.filter(r=>r.type==="Destination").sort((a,b)=>a.order-b.order),[p.all]);
  const stages=useMemo(()=>p.all.filter(r=>r.type==="Stage").sort((a,b)=>a.order-b.order),[p.all]);
  const areas=useMemo(()=>p.all.filter(r=>r.type==="Area").sort((a,b)=>a.order-b.order),[p.all]);
  const zones=useMemo(()=>p.all.filter(r=>r.type==="Zone").sort((a,b)=>a.order-b.order),[p.all]);
  const trailPts=trail.map(r=>pos(r));
  const journeyOn=!!p.layers["Journey"];
  const k=view.k, u=1/k;
  const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
  const destR=clamp(11*u,15,34), sceneR=clamp(4.6*u,7,16),
    badgeR=clamp(7*u,9,20), crossR=clamp(9*u,11,26);
  const fitModeRef=useRef(true); fitModeRef.current=fitMode;
  const viewRef=useRef(view); viewRef.current=view;
  const sizeRef=useRef(size);
  const dataRef=useRef({all:p.all,edges:p.edges,trailLen:trail.length,spurLen:spur.length});
  dataRef.current={all:p.all,edges:p.edges,trailLen:trail.length,spurLen:spur.length};
  /* Column count whose map aspect best matches the rectangle the map
   * owns right now — this is what makes the Journey fill the screen
   * (and refill it as the drawer moves) instead of letterboxing. */
  const colsFor=(w:number,h:number)=>{
    const target=w/Math.max(1,h);
    let best=15,bestScore=Infinity;
    for(let c=6;c<=30;c++){
      const b=journeyBounds(p.all,p.edges,c);
      const score=Math.abs(Math.log((b.w/b.h)/target));
      if(score<bestScore){ bestScore=score; best=c; } }
    return best; };
  const fitView=(w:number,h:number,c:number)=>{
    const b=journeyBounds(p.all,p.edges,c);
    const kk=Math.min((w-PATH_PX*2)/b.w,(h-PATH_PX*2)/b.h);
    return {k:kk,tx:(w-b.w*kk)/2-b.x*kk,ty:(h-b.h*kk)/2-b.y*kk}; };
  const fitAll=()=>{ if(!size.w) return;
    fitModeRef.current=true; setFitMode(true);
    const c=colsFor(size.w,size.h); setCols(c);
    setView(fitView(size.w,size.h,c)); };
  const goManual=()=>{ fitModeRef.current=false; setFitMode(false); };
  const focusPt=(q:{x:number;y:number})=>{ if(!size.w) return; goManual();
    const kk=clamp(Math.min(size.w/760,size.h/980),0.3,0.85);
    setView({k:kk,tx:size.w/2-q.x*kk,ty:size.h/2-q.y*kk}); };
  const zoomBy=(f:number)=>{ if(!size.w)return; goManual();
    const cx=size.w/2,cy=size.h/2, kk=clamp(view.k*f,0.03,2.5);
    setView({k:kk,tx:cx-(cx-view.tx)*(kk/view.k),ty:cy-(cy-view.ty)*(kk/view.k)}); };
  /* Dynamic repositioning: every container resize — drawer opening
   * (animated, so this fires per frame), drawer handle drag, window
   * resize, rotation — refits/reflows in fit mode, or preserves the
   * centred world point + scale fraction when the user has taken
   * manual control. The outermost World outline therefore stays one
   * path thickness from the edges throughout, never cropped by the
   * drawer and never stranded in a letterbox. */
  useEffect(()=>{ const el=wrapRef.current; if(!el) return;
    const ro=new ResizeObserver(()=>{
      const w=el.clientWidth,h=el.clientHeight;
      if(!w||!h) return;
      const prev=sizeRef.current;
      if(prev.w===w&&prev.h===h) return;
      sizeRef.current={w,h}; setSize({w,h});
      const d=dataRef.current;
      if(fitModeRef.current){
        const target=w/h;
        let best=15,bestScore=Infinity;
        for(let c=6;c<=30;c++){
          const bb=journeyBounds(d.all,d.edges,c);
          const score=Math.abs(Math.log((bb.w/bb.h)/target));
          if(score<bestScore){ bestScore=score; best=c; } }
        setCols(best);
        const b=journeyBounds(d.all,d.edges,best);
        const kk=Math.min((w-PATH_PX*2)/b.w,(h-PATH_PX*2)/b.h);
        setView({k:kk,tx:(w-b.w*kk)/2-b.x*kk,ty:(h-b.h*kk)/2-b.y*kk});
      }else if(prev.w&&prev.h){
        const v=viewRef.current;
        const f=Math.min(w/prev.w,h/prev.h), kk=clamp(v.k*f,0.03,2.5);
        const cx=(prev.w/2-v.tx)/v.k, cy=(prev.h/2-v.ty)/v.k;
        setView({k:kk,tx:w/2-cx*kk,ty:h/2-cy*kk});
      } });
    ro.observe(el); return ()=>ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  /* Journey length changes (records added/removed) refit in fit mode. */
  useEffect(()=>{ if(fitMode&&size.w&&trail.length) fitAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[trail.length]);
  const toWorld=(cx:number,cy:number)=>{ const rect=svgRef.current!.getBoundingClientRect();
    return {x:(cx-rect.left-view.tx)/view.k,y:(cy-rect.top-view.ty)/view.k}; };
  /* Only nodes actually on screen are rendered/focusable — off-screen
   * tab stops are unreachable clutter. Pan, Stage codes and
   * START/END bring the rest into view. */
  const vis={x0:-view.tx/view.k,x1:(size.w-view.tx)/view.k,
    y0:-view.ty/view.k,y1:(size.h-view.ty)/view.k};
  const onScreen=(q:{x:number;y:number})=>q.x>=vis.x0+30&&q.x<=vis.x1-30
    &&q.y>=vis.y0+30&&q.y<=vis.y1-30;
  const selectedRec=p.all.find(r=>r.id===p.selectedId);
  const nodeRecords=[...p.records.filter(r=>!["Area","Zone","Stage"].includes(r.type)),
    ...(selectedRec&&!visibleIds.has(selectedRec.id)&&isGameplayRecord(selectedRec)
      &&!["Area","Zone","Stage"].includes(selectedRec.type)?[selectedRec]:[])]
    .filter(r=>onScreen(pos(r)));
  const dimmed=(r:Rec)=>journeyOn&&!!highlightStage&&r.stage!==highlightStage;
  const journeyStages=stages.filter((s,i)=>s.extra?.optional!==true
    &&trail.some(r=>r.stage===s.stage)&&stages.findIndex(x=>x.stage===s.stage)===i);
  const stageIndex=(stage:string)=>Math.max(0,stages.findIndex(s=>s.stage===stage));
  const stageColor=(stage:string)=>STAGE_COLORS[stageIndex(stage)%STAGE_COLORS.length]!;
  const short=(t:string,n:number)=>{ const s=t.replace(/^The /,""); return s.length>n?s.slice(0,n-1)+"…":s; };
  const highlighted=journeyStages.find(s=>s.stage===highlightStage);
  const hint=highlighted?`Stage ${stageCode(highlighted)} · ${highlighted.title}`
    :!journeyOn?"Journey off — Places and Steps only; tick Journey for the line and Stages"
    :"fullscreen, nested outlines — each World and Region drawn once around its contents · one line that turns inside them · tap anything for its card · drag to pan · minimise this drawer from its tab";
  const nodeDown=(r:Rec)=>(e:React.PointerEvent)=>{ e.stopPropagation();
    pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    gesture.current={mode:"node",id:r.id,sx:e.clientX,sy:e.clientY,ox:view.tx,oy:view.ty,moved:false}; };
  /* Nested outlines, drawn once each: World outline around its
   * Regions, Region dashed outline inside it around its Places and
   * Steps. The label is a pill sitting on the top border (centred,
   * so gate connectors crossing the border near an edge never hit
   * it) — tap it for the World/Region card. */
  const worldColor=(name:string)=>AREA_COLORS[
    Math.max(0,areas.findIndex(a=>displayWorldName(a.title)===name))%AREA_COLORS.length]!;
  const containerOutline=(c:ContainerRect,pillOnly=false)=>{
    const isWorld=c.kind==="world";
    if(isWorld?!p.layers["Worlds"]:!p.layers["Regions"]) return null;
    const rec=isWorld?areas.find(a=>displayWorldName(a.title)===c.name)
      :zones.find(z=>z.title===c.name);
    const color=worldColor(c.world);
    const sel=!!rec&&p.selectedId===rec.id;
    const font=isWorld?clamp(15*u,20,32):clamp(13.5*u,18,29);
    const label=`${isWorld?"◎":"◌"} ${c.name}`;
    const pillW=Math.min(c.w-24,label.length*font*0.56+font*1.3);
    const pillH=font*1.55, cx=c.x+c.w/2;
    const dim=journeyOn&&!!highlightStage
      &&!trail.slice(c.from,c.to+1).some(r=>r.stage===highlightStage);
    return <g key={`${c.kind}-${c.name}${pillOnly?"-pill":""}`} opacity={dim?0.3:1}
      aria-label={pillOnly?undefined:`${isWorld?"World":"Region"} ${c.name} outline`}>
      {!pillOnly&&<rect x={c.x} y={c.y} width={c.w} height={c.h} rx={isWorld?40:30}
        fill={isWorld?color:"var(--surface)"} fillOpacity={isWorld?0.07:0.55}
        stroke={sel?"var(--accent)":color}
        strokeOpacity={isWorld?0.95:0.75}
        strokeWidth={clamp((sel?4.2:isWorld?2.8:2)*u,1.4,9)}
        strokeDasharray={isWorld?"none":`${clamp(10*u,5,26)} ${clamp(7*u,3,18)}`}
        pointerEvents="none"/>}
      {pillOnly&&<g transform={`translate(${cx},${c.y})`} role={rec?"button":undefined}
        tabIndex={rec?0:undefined}
        aria-label={rec?`${isWorld?"World":"Region"} ${c.name}. ${TYPE_DEFS[rec.type]??""} Tap for its card.`:undefined}
        onPointerDown={rec?(e=>e.stopPropagation()):undefined}
        onClick={rec?(()=>p.onSelect(rec.id)):undefined}
        onKeyDown={rec?(e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(rec.id);}}):undefined}
        style={{cursor:rec?"pointer":"default"}}>
        <rect x={-pillW/2} y={-pillH/2} width={pillW} height={pillH} rx={pillH/2}
          fill={isWorld?color:"var(--surface)"}
          stroke={sel?"var(--accent)":color}
          strokeWidth={clamp((sel?3.4:2)*u,1.2,8)}
          strokeDasharray={isWorld?"none":`${clamp(8*u,4,20)} ${clamp(6*u,3,16)}`}/>
        <text textAnchor="middle" dy={font*0.36} fontSize={font} fontWeight={800}
          fill={isWorld?"#fff":color} pointerEvents="none"
          className={isWorld?"font-atlas":""} fontStyle={isWorld?"italic":"normal"}
          textLength={label.length*font*0.56>pillW-font?pillW-font:undefined}
          lengthAdjust="spacingAndGlyphs">{label}</text>
      </g>}
    </g>; };
  /* One Journey segment as a path. Within a Region row it is
   * straight; at a row end it U-turns in the Region's side padding;
   * between Regions/Worlds it exits through the outlines, runs
   * across the neutral gap between containers, and enters the next
   * outline at its first step. */
  const roundedPath=(pts:{x:number;y:number}[],r:number):string=>{
    if(pts.length<2) return "";
    let d=`M${pts[0]!.x} ${pts[0]!.y}`;
    for(let i=1;i<pts.length-1;i++){
      const a=pts[i-1]!, b=pts[i]!, c=pts[i+1]!;
      const d1=Math.hypot(b.x-a.x,b.y-a.y)||1, d2=Math.hypot(c.x-b.x,c.y-b.y)||1;
      const rr=Math.min(r,d1/2,d2/2);
      const p1={x:b.x-(b.x-a.x)/d1*rr,y:b.y-(b.y-a.y)/d1*rr};
      const p2={x:b.x+(c.x-b.x)/d2*rr,y:b.y+(c.y-b.y)/d2*rr};
      d+=` L${p1.x} ${p1.y} Q${b.x} ${b.y} ${p2.x} ${p2.y}`;
    }
    const z=pts[pts.length-1]!;
    return d+` L${z.x} ${z.y}`; };
  const segRoute=(i:number):{pts:{x:number;y:number}[];kind:string;gapY?:number}=>{
    const a=trailPts[i]!, b=trailPts[i+1]!;
    const ma=nested.meta.get(trail[i]!.id)!, mb=nested.meta.get(trail[i+1]!.id)!;
    if(ma.region===mb.region&&ma.row===mb.row) return {pts:[a,b],kind:"row"};
    if(ma.region===mb.region){
      const g=nested.regions[ma.region]!;
      const cx=ma.dir>0?g.x+g.w-REGION_PAD/2:g.x+REGION_PAD/2;
      return {pts:[a,{x:cx,y:a.y},{x:cx,y:b.y},b],kind:"turn"}; }
    const ga=nested.regions[ma.region]!, gb=nested.regions[mb.region]!;
    const gapY=ga.world===gb.world?(ga.y+ga.h+gb.y)/2
      :((nested.worlds.find(w=>w.name===ga.world)!.y
        +nested.worlds.find(w=>w.name===ga.world)!.h
        +nested.worlds.find(w=>w.name===gb.world)!.y)/2);
    return {pts:[a,{x:a.x,y:gapY},{x:b.x,y:gapY},b],kind:"gate",gapY}; };
  const segPath=(i:number):string=>roundedPath(segRoute(i).pts,28);
  const segMid=(i:number):{x:number;y:number;ang:number}=>{
    const route=segRoute(i), a=trailPts[i]!, b=trailPts[i+1]!;
    const ma=nested.meta.get(trail[i]!.id)!;
    if(route.kind==="row") return {x:(a.x+b.x)/2,y:a.y,ang:ma.dir>0?0:180};
    if(route.kind==="turn") return {x:route.pts[1]!.x,y:(a.y+b.y)/2,ang:90};
    return {x:(a.x+b.x)/2,y:route.gapY!,ang:b.x>=a.x?0:180}; };
  /* Stage code pill on the gate where the Stage begins — once per
   * Stage, never a repeated band. T0 has no incoming segment, so
   * its pill sits on the line just inside The Dark Room outline. */
  const stageGatePills=()=>{
    if(!journeyOn) return null;
    const font=clamp(12.5*u,16,36);
    return <g aria-label="Stage gates">
      {trail.map((r,i)=>{
        if(i>0&&trail[i-1]!.stage===r.stage) return null;
        const rec=stages.find(s=>s.stage===r.stage&&s.extra?.optional!==true);
        const code=stageCodeOfName(r.stage), color=stageColor(r.stage);
        const at=i===0?{x:trailPts[0]!.x-58,y:trailPts[0]!.y}:segMid(i-1);
        const pillW=font*(code.length*0.62+1.15), pillH=font*1.55;
        const active=!highlightStage||highlightStage===r.stage;
        return <g key={`gate-${r.stage}`} transform={`translate(${at.x},${at.y})`}
          opacity={active?1:0.25} role={rec?"button":undefined} tabIndex={rec?0:undefined}
          aria-label={rec?`Stage ${code}: ${rec.title}. Tap for its card.`:undefined}
          onPointerDown={rec?(e=>e.stopPropagation()):undefined}
          onClick={rec?(()=>p.onSelect(rec.id)):undefined}
          onKeyDown={rec?(e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(rec.id);}}):undefined}
          style={{cursor:rec?"pointer":"default"}}>
          <rect x={-pillW/2} y={-pillH/2} width={pillW} height={pillH} rx={pillH/2}
            fill={color} stroke="var(--bg)" strokeWidth={clamp(2*u,1,6)}/>
          <text textAnchor="middle" dy={font*0.36} fontSize={font} fontWeight={800}
            fill="#fff" pointerEvents="none" className="mono">{code}</text>
        </g>; })}
    </g>; };
  /* Every map control lives in the drawer (portal); the fullscreen
   * surface carries only the Journey itself. */
  const controls=<div aria-label="Map controls" className="border-t border-[var(--border)] pb-1 pt-2">
    <h3 className="font-atlas px-3 font-bold">Map</h3>
    <p className="px-3 pb-1 text-xs text-[var(--dim)]">{hint}</p>
    <div className="px-3 py-1 flex flex-wrap gap-1 items-center">
      <button aria-label="Toggle map layers" aria-pressed={showLayers}
        className={"btn "+(showLayers?"btn-on":"")} onClick={()=>setShowLayers(!showLayers)}>Layers</button>
      <button aria-label="Go to START" className="btn"
        onClick={()=>trail.length&&focusPt(pos(trail[0]!))}>START</button>
      <button aria-label="Fit whole Journey" className="btn" onClick={fitAll}>Fit whole Journey</button>
      <button aria-label="Go to END" className="btn"
        onClick={()=>trail.length&&focusPt(pos(trail[trail.length-1]!))}>END</button>
      <button aria-label="Zoom in" className="btn" onClick={()=>zoomBy(1.4)}>＋</button>
      <button aria-label="Zoom out" className="btn" onClick={()=>zoomBy(1/1.4)}>－</button>
    </div>
    {/* Journey checkbox in the same line as the Stage selection;
        Stages are codes only. Tapping a code also pans the line to
        that Stage, so the selection is visible, not just highlighted. */}
    <div className="px-3 pb-2 flex flex-wrap items-center" style={{gap:2}} aria-label="Journey and Stage selection">
      <label className="btn inline-flex items-center cursor-pointer select-none" style={{gap:3,paddingInline:6,fontSize:12.5,minWidth:0}}
        title="The Journey is an overlay, not a layer or tier: the turning line, in Stages">
        <input type="checkbox" aria-label="Show Journey overlay" className="accent-[var(--accent)]"
          style={{width:14,height:14,minHeight:14,flex:"none",margin:0}}
          checked={journeyOn}
          onChange={e=>{p.setLayers({...p.layers,Journey:e.target.checked});
            if(!e.target.checked) setHighlightStage("");}}/>
        Journey
      </label>
      <button aria-label="Highlight whole Journey" title="Whole Journey" aria-pressed={!highlightStage}
        disabled={!journeyOn} style={{paddingInline:4,fontSize:12.5,minWidth:0}}
        className={`btn ${!highlightStage&&journeyOn?"btn-on":""} ${!journeyOn?"opacity-40":""}`}
        onClick={()=>setHighlightStage("")}>✦</button>
      {journeyStages.map(s=>{const code=stageCode(s), on=highlightStage===s.stage;
        return <button key={s.id} aria-label={`Highlight Stage ${code}: ${s.title}`} title={`Stage ${code} · ${s.title}`}
        aria-pressed={on} disabled={!journeyOn}
        className={`btn mono ${on?"btn-on":""} ${!journeyOn?"opacity-40":""}`}
        style={{paddingInline:4,fontSize:12.5,minWidth:0,...(on?{background:stageColor(s.stage),borderColor:stageColor(s.stage),color:"#fff"}
          :{boxShadow:`inset 0 -3px 0 ${stageColor(s.stage)}`})}}
        onClick={()=>{ setHighlightStage(on?"":s.stage);
          const gate=trail.find(r=>r.stage===s.stage);
          if(gate&&!on) focusPt(pos(gate)); }}>{code}</button>;})}
    </div>
    {showLayers&&<div className="px-3 pb-2 space-y-1">
      {LAYER_GROUPS.map(([group,ls])=><div key={group} className="flex flex-wrap gap-1 items-center">
        <span className="text-xs font-bold w-16">{group}</span>
        {ls.map(([n,types])=><button key={n} aria-label={`Layer ${n}`} aria-pressed={!!p.layers[n]}
          title={types.map(t=>TYPE_DEFS[t]).join(" ")}
          className={`btn ${p.layers[n]?"btn-on":""}`} onClick={()=>p.setLayers({...p.layers,[n]:!p.layers[n]})}>{n}</button>)}
      </div>)}
      <div className="flex flex-wrap gap-1 items-center"><span className="text-xs font-bold w-16">Status</span>
        {STATUS_GROUPS.map(([n])=>{ const m=STATUS_FILTER_META[n]!;
          return <button key={n} aria-label={m.aria} title={m.aria} aria-pressed={!!p.statusGroups[n]}
          className={`btn inline-flex items-center gap-1 ${p.statusGroups[n]?"btn-on":"opacity-50"}`}
          onClick={()=>p.setStatusGroups({...p.statusGroups,[n]:!p.statusGroups[n]})}>
          <StatusFilterGlyph k={n}/>{m.label}</button>; })}
      </div>
    </div>}
    {/* minimap: the nested outlines + turning line, tap to fit */}
    <svg aria-label="Map overview, tap to fit whole Journey"
      className="mx-3 mb-2 block w-[calc(100%-1.5rem)] rounded-lg border border-[var(--border)]"
      style={{height:120,background:"var(--surface)",cursor:"pointer"}}
      viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`} preserveAspectRatio="xMidYMid meet" onClick={fitAll}>
      {nested.worlds.map(w=><rect key={w.name} x={w.x} y={w.y} width={w.w} height={w.h} rx={40}
        fill="none" stroke={worldColor(w.name)} strokeWidth={14}/>)}
      {nested.regions.map(g=><rect key={g.name} x={g.x} y={g.y} width={g.w} height={g.h} rx={30}
        fill="none" stroke={worldColor(g.world)} strokeWidth={8} strokeDasharray="34 24" opacity={0.7}/>)}
      {journeyOn&&trail.slice(0,-1).map((r,i)=><path key={r.id} d={segPath(i)} fill="none"
        stroke={stageColor(r.stage)} strokeWidth={42} strokeLinecap="round" strokeLinejoin="round"/>)}
      {p.all.filter(r=>r.type==="Destination").map(r=>{const q=pos(r);
        return <circle key={r.id} cx={q.x} cy={q.y} r={30}
          fill={statusMeta(r.status).color}/>;})}
    </svg>
    <p className="px-3 pb-3 text-xs text-[var(--dim)]">
      <b>Nested outlines, START → END, in Journey order</b> — each <b>World</b> drawn once around
      its contents (Dark World, The Astral Interior, Inside the Heart — all inside the one Dimension),
      each <b>Region</b> once as a dashed outline inside its World (The Dark Room sits inside Dark
      World). Every outline spans the full width and every row is justified edge to edge with tight
      padding, so short Regions stretch instead of leaving dead space. Inside a Region, <b>one line that turns</b>:
      straight rows of {cols} steps (reflowing to the screen and to the drawer), U-turn in the
      Region padding, back the other way (› chevrons show the direction). Between containers the
      line exits through the outlines at a gate; a <b>Stage</b> is a coloured stretch of line with
      its code pill on its gate ({journeyStages.map(s=>stageCode(s)).join(" → ")}; tap a code to
      jump there). Fitted, the outermost outline sits one path-thickness ({PATH_PX}px) from the
      screen edge; opening or resizing this drawer repositions the map live into the space left.
      ★ = <b>Place</b> (super-Step she arrives at, status colour) · dot on the line = <b>Step</b> (one playable
      screen) · gold ◆ = Transit 1 fork, 1A rose above its row rejoining, 1B pearl below exiting to optional
      Stage 2B · dotted spur in the Organ Zones padding = deferred Spine · ⚑ = checkpoint · hollow dashed = planned.
      Tap anything for its card; systems, menu, retention, state and optional stages are on the
      <b> Concept map</b> — they are not places on this line.
      Layout checks {layoutValidation(p.all,p.edges).filter(c=>c.ok).length}/{layoutValidation(p.all,p.edges).length} pass
      (details in “How to read”). {nodeRecords.length} gameplay nodes drawn.</p>
  </div>;
  return <>
    {p.controlsSlot&&createPortal(controls,p.controlsSlot)}
    <section ref={wrapRef} aria-label="Gameplay map"
      className="relative h-full w-full overflow-hidden" style={{background:"var(--chart)"}}>
      <svg ref={svgRef} role="application" aria-label="ILY gameplay map, fullscreen: nested World and Region outlines drawn once around their contents, one Journey line turning inside them"
        className="absolute inset-0 block h-full w-full touch-none select-none"
        style={{cursor:"grab"}}
        onWheel={e=>{ goManual(); const w=toWorld(e.clientX,e.clientY); const kk=clamp(view.k*(e.deltaY<0?1.12:0.89),0.03,2.5);
          const rect=svgRef.current!.getBoundingClientRect();
          setView({k:kk,tx:e.clientX-rect.left-w.x*kk,ty:e.clientY-rect.top-w.y*kk}); }}
        onPointerDown={e=>{ (e.target as Element).setPointerCapture?.(e.pointerId);
          pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
          if(pointers.current.size===2){ const [a,b]=[...pointers.current.values()];
            goManual(); gesture.current={mode:"pinch",sx:0,sy:0,ox:view.k,oy:0,moved:true,pinch:Math.hypot(a!.x-b!.x,a!.y-b!.y)}; return; }
          if(gesture.current.mode!=="node") gesture.current={mode:"pan",sx:e.clientX,sy:e.clientY,ox:view.tx,oy:view.ty,moved:false}; }}
        onPointerMove={e=>{ if(!pointers.current.has(e.pointerId))return;
          pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
          const g=gesture.current;
          if(g.mode==="pinch"&&pointers.current.size===2){ const [a,b]=[...pointers.current.values()];
            const d=Math.hypot(a!.x-b!.x,a!.y-b!.y); if(g.pinch) setView(v=>({...v,k:clamp(g.ox*d/g.pinch!,0.03,2.5)})); return; }
          if(Math.hypot(e.clientX-g.sx,e.clientY-g.sy)>5){ if(!g.moved) goManual(); g.moved=true; }
          if(g.moved) setView(v=>({...v,tx:g.ox+(e.clientX-g.sx),ty:g.oy+(e.clientY-g.sy)})); }}
        onPointerUp={e=>{ pointers.current.delete(e.pointerId); const g=gesture.current;
          if(g.mode==="node"&&g.id&&!g.moved){ const r=p.all.find(x=>x.id===g.id);
            if(r) p.onSelect(r.id); }
          gesture.current={mode:"",sx:0,sy:0,ox:0,oy:0,moved:false}; }}
        onPointerCancel={e=>{pointers.current.delete(e.pointerId);gesture.current={mode:"",sx:0,sy:0,ox:0,oy:0,moved:false};}}>
        <defs>
          <pattern id="grid" width="118" height="118" patternUnits="userSpaceOnUse">
            <path d="M118 0H0V118" fill="none" stroke="var(--border)" strokeWidth="0.6" opacity="0.22"/></pattern>
        </defs>
        <g transform={`translate(${view.tx},${view.ty}) scale(${view.k})`}>
          <rect x={-800} y={-400} width={bounds.w+1600} height={bounds.h+800} fill="url(#grid)"/>
          {/* Nested outlines first: World around Regions, Region
              around its Places and Steps — each drawn once. */}
          {nested.worlds.map(c=>containerOutline(c))}
          {nested.regions.map(c=>containerOutline(c))}
          {/* THE LINE — straight rows inside each Region, U-turn in
              its padding, gate connectors through the outlines */}
          {journeyOn&&trail.length>1&&<g aria-label="The Journey">
            {trail.slice(0,-1).map((r,i)=><path key={`casing-${r.id}`} d={segPath(i)}
              fill="none" stroke="var(--bg)" strokeWidth={clamp(11*u,8,30)}
              strokeLinecap="round" strokeLinejoin="round" opacity={0.9} pointerEvents="none"/>)}
            {trail.slice(0,-1).map((r,i)=>{
              const active=!highlightStage||highlightStage===r.stage;
              return <path key={`journey-${r.id}`} d={segPath(i)} fill="none"
                stroke={stageColor(r.stage)} strokeLinecap="round" strokeLinejoin="round"
                pointerEvents="none"
                strokeWidth={clamp((highlightStage===r.stage?PATH_PX+1.5:PATH_PX)*u,3.5,17)}
                opacity={active?(highlightStage?0.98:0.82):0.13}/>; })}
            {/* direction chevrons: → on forward rows, ← on the way
             * back, ↓ through each U-turn, across each gate (unless
             * a Stage pill sits there) */}
            {trail.slice(0,-1).map((r,i)=>{
              const route=segRoute(i);
              const meta=nested.meta.get(r.id)!;
              const within= i-nested.regions[meta.region]!.from;
              if(route.kind==="row"&&within%meta.colsR!==Math.floor(meta.colsR/2)) return null;
              if(trail[i+1]!.stage!==r.stage) return null;
              const m=segMid(i), active=!highlightStage||highlightStage===r.stage;
              return <text key={`chev-${r.id}`} x={m.x} y={m.y}
                transform={`rotate(${m.ang} ${m.x} ${m.y})`}
                textAnchor="middle" dominantBaseline="central"
                fontSize={clamp(17*u,13,44)} fill={stageColor(r.stage)} fontWeight={900}
                opacity={active?0.95:0.15} pointerEvents="none"
                style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(4*u,2.4,10)}}>›</text>; })}
            {/* fork legs: 1A rose above its row rejoins; 1B pearl below exits */}
            {p.edges.filter(e=>e.kind==="branch-of").map(e=>{
              const fork=p.all.find(r=>r.id===e.fromId), br=p.all.find(r=>r.id===e.toId);
              if(!fork||!br) return null;
              const mergeEdge=p.edges.find(x=>(x.kind==="merges-into"||x.kind==="route-to")&&x.fromId===e.toId);
              const merge=mergeEdge?p.all.find(r=>r.id===mergeEdge.toId):undefined;
              const active=!highlightStage||highlightStage===br.stage;
              const pts=merge?[pos(fork),pos(br),pos(merge)]:[pos(fork),pos(br)];
              const leftSide=pos(br).x<bounds.w/2;
              return <g key={`branch-${e.id}`} opacity={active?1:0.15} pointerEvents="none">
                <polyline points={pts.map(q=>`${q.x},${q.y}`).join(" ")} fill="none"
                  stroke="var(--gold)" strokeWidth={clamp(4.4*u,3,18)}
                  strokeLinejoin="round" strokeLinecap="round"
                  strokeDasharray={`${clamp(9*u,5,32)} ${clamp(7*u,4,26)}`} opacity={0.95}/>
                <text x={pos(br).x+(leftSide?30:-30)} y={pos(br).y+clamp(4*u,3,14)}
                  textAnchor={leftSide?"start":"end"} fontSize={clamp(11*u,9.5,32)} fill="var(--gold)" fontWeight={700}
                  style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3.5*u,2,11)}}>
                  {e.label||br.title}</text>
              </g>; })}
            {/* deferred spur in its Region's bottom padding */}
            {spur.length>0&&(()=>{ const first=spur[0]!;
              const anchor=[...trail].reverse().find(r=>r.order<first.order&&r.zone===first.zone);
              if(!anchor) return null;
              const pts=[pos(anchor),{x:pos(anchor).x,y:pos(first).y},
                ...spur.map(r=>pos(r))];
              const active=!highlightStage||highlightStage===first.stage;
              return <g opacity={active?0.85:0.15} pointerEvents="none">
                <polyline points={pts.map(q=>`${q.x},${q.y}`).join(" ")} fill="none"
                  stroke="var(--dim)" strokeWidth={clamp(3.6*u,2.6,14)}
                  strokeLinejoin="round" strokeLinecap="round"
                  strokeDasharray={`0.1 ${clamp(9*u,6,34)}`}/>
                <text x={pos(first).x} y={pos(first).y-clamp(26*u,18,44)} textAnchor="middle"
                  fontSize={clamp(11*u,9.5,32)} fill="var(--dim)" fontWeight={700}
                  style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3.5*u,2,11)}}>
                  deferred</text>
              </g>; })()}
            {/* START / END pills under the first / last step */}
            {(()=>{ const a=trailPts[0]!, z=trailPts[trailPts.length-1]!;
              const pill=(q:{x:number;y:number},label:string,fill:string)=>
                <g key={label} pointerEvents="none">
                  <line x1={q.x} y1={q.y+18} x2={q.x} y2={q.y+34}
                    stroke={fill} strokeWidth={clamp(2.4*u,1.6,7)}
                    strokeDasharray="3 5"/>
                  <g transform={`translate(${clamp(q.x,clamp(44*u,36,100),Math.max(clamp(44*u,36,100),bounds.w-clamp(44*u,36,100)))},${q.y+52})`}>
                    <rect x={-clamp(44*u,36,100)} y={-clamp(15*u,12,34)}
                      width={clamp(88*u,72,200)} height={clamp(30*u,24,68)}
                      rx={clamp(15*u,12,34)} fill={fill} stroke="var(--bg)"
                      strokeWidth={clamp(2*u,1,6)}/>
                    <text textAnchor="middle" dy={clamp(4.5*u,3.5,12)} fontSize={clamp(12*u,10,30)}
                      fill="#fff" fontWeight={800} letterSpacing={1}>{label}</text>
                  </g>
                </g>;
              return <>{pill(a,"START",stageColor(trail[0]!.stage))}
                {pill(z,"END ★",stageColor(trail[trail.length-1]!.stage))}</>; })()}
          </g>}
          {/* label pills above the line, so gate connectors crossing
              a border never strike through a container name */}
          {nested.worlds.map(c=>containerOutline(c,true))}
          {nested.regions.map(c=>containerOutline(c,true))}
          {stageGatePills()}
          {/* dashed legs to off-Journey Steps */}
          {journeyOn&&p.edges.filter(e=>e.kind==="route-to"
            &&[e.fromId,e.toId].some(id=>p.all.find(x=>x.id===id)?.extra?.offTrail===true)
            &&visibleIds.has(e.fromId)&&visibleIds.has(e.toId))
            .map(e=>{ const a=p.all.find(r=>r.id===e.fromId),b=p.all.find(r=>r.id===e.toId);
              if(!a||!b)return null; const pa=pos(a),pb=pos(b);
              return <line key={e.id} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} pointerEvents="none"
                stroke="var(--dim)" strokeWidth={clamp(1.6*u,1,7)}
                strokeDasharray={`${clamp(7*u,3,24)} ${clamp(6*u,3,20)}`} opacity={0.65}/>; })}
          {/* Nodes: Places and Steps on the line, branches off it */}
          {[...nodeRecords].sort((a,b)=>(a.type==="Destination"?1:0)-(b.type==="Destination"?1:0))
            .map(r=>{ const m=statusMeta(r.status),pt=pos(r),sel=p.selectedId===r.id;
              const planned=isPlanned(r.status)||r.status==="deferred";
              const di=dests.findIndex(d=>d.id===r.id);
              const ti=trail.findIndex(t=>t.id===r.id);
              /* Place labels alternate, except at a Stage gate or
               * Region entry, where the pill/connector comes from
               * above/behind — those labels go below the line. */
              const gateStart=ti>0&&(trail[ti-1]!.stage!==r.stage
                ||nested.meta.get(trail[ti-1]!.id)!.region
                  !==nested.meta.get(r.id)!.region);
              const labelAbove=r.status!=="deferred"&&!gateStart
                &&(di%2===0||ti===0||ti>=trail.length-2);
              return <g key={r.id} transform={`translate(${pt.x},${pt.y})`} role="button" tabIndex={0}
                opacity={dimmed(r)?0.22:1}
                aria-label={`${displayType(r.type)} ${r.title}, ${r.status}${r.stage?`, Stage ${stageCodeOfName(r.stage)}`:""}. Tap for its card. ${TYPE_DEFS[r.type]??""}`}
                onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(r.id);}}}
                onPointerDown={nodeDown(r)} style={{cursor:"pointer"}}>
                <circle r={Math.max(destR,clamp(17*u,13,52))} fill="transparent"/>
                {sel&&<circle r={Math.max(destR,sceneR)*1.7} fill="none" stroke="var(--accent)"
                  strokeWidth={clamp(2.6*u,1.8,10)} strokeDasharray="6 5" pointerEvents="none"/>}
                {r.type==="Destination"&&<>
                  <circle r={destR} fill={m.color} fillOpacity={0.95}
                    stroke={sel?"var(--text)":"var(--bg)"} strokeWidth={clamp((sel?3.4:1.8)*u,1.2,11)}/>
                  <text textAnchor="middle" dy={destR*0.42} fontSize={destR*1.25} fill="var(--bg)"
                    fontWeight={800} pointerEvents="none">★</text>
                  {planned&&<circle r={destR*1.35} fill="none" stroke={m.color}
                    strokeWidth={clamp(2*u,1,7)} strokeDasharray="5 4" pointerEvents="none"/>}
                  <text textAnchor={pt.x<200?"start":pt.x>bounds.w-200?"end":"middle"}
                    x={pt.x<200?-destR*0.7:pt.x>bounds.w-200?destR*0.7:0}
                    y={labelAbove?-(destR+clamp(9*u,6,24)):destR+clamp(19*u,13,48)}
                    fontSize={clamp(11.5*u,9.5,30)} fill="var(--text)" fontWeight={700} pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(4*u,2.4,10)}}>
                    {k<0.45?short(r.title,10):k<0.6?short(r.title,14):short(r.title,19)}</text>
                  {INSET_AREAS[r.area]&&k>=0.3&&<text textAnchor={pt.x<200?"start":pt.x>bounds.w-200?"end":"middle"}
                    x={pt.x<200?-destR*0.7:pt.x>bounds.w-200?destR*0.7:0}
                    y={labelAbove?destR+clamp(19*u,13,48):-(destR+clamp(9*u,6,24))}
                    fontSize={clamp(9.5*u,8.5,26)} fill="var(--accent)" fontStyle="italic"
                    fontWeight={700} pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>
                    {r.area.replace(/^Inside the /,"").replace(/^End of the /,"End · ")}</text>}
                </>}
                {(r.type==="Scene"||r.type==="Connector Scene")&&<>
                  <circle r={sceneR} fill={planned||r.extra?.offTrail===true?"none":m.color} fillOpacity={0.95}
                    stroke={sel?"var(--text)":"var(--bg)"} strokeWidth={clamp((sel?3:1.8)*u,1,10)}
                    strokeDasharray={planned||r.extra?.offTrail===true?"4 3":"none"}/>
                  {(k>=0.5||r.extra?.offTrail===true)&&<text
                    textAnchor={pt.x<200?"start":pt.x>bounds.w-200?"end":"middle"}
                    x={pt.x<200?-sceneR:pt.x>bounds.w-200?sceneR:0}
                    y={(ti>=0&&ti%2===0)||r.extra?.offTrail===true
                      ?sceneR+clamp(16*u,11,42):-(sceneR+clamp(8*u,5,22))}
                    fontSize={clamp(10.5*u,9,28)} fill="var(--text)" pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3.5*u,2,11)}}>
                    {r.id==="scene-pearl-arrival-resolve"?"1B exit → Stage 2B (optional)"
                      :r.id==="scene-wonderland-expansion"?"Wonderland (optional)"
                      :short(r.title,24)}</text>}
                </>}
                {r.type==="Crossroad"&&<>
                  <path d={`M0 ${-crossR} L${crossR} 0 L0 ${crossR} L${-crossR} 0 Z`} fill="var(--gold)"
                    stroke={sel?"var(--text)":"var(--bg)"} strokeWidth={clamp(2*u,1,7)}/>
                  <text textAnchor="middle" y={crossR+clamp(17*u,12,44)} fontSize={clamp(11*u,9.5,30)}
                    fill="var(--gold)" fontWeight={700} pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3.5*u,2,11)}}>fork</text>
                </>}
                {r.type==="Checkpoint"&&<>
                  <line x1={0} y1={badgeR}
                    x2={-(nested.meta.get(r.parentId)?.dir??1)*52} y2={48-destR*0.5}
                    stroke="var(--gold)" strokeWidth={clamp(1.6*u,1,6)}
                    strokeDasharray="3 4" pointerEvents="none"/>
                  <circle r={badgeR} fill="var(--gold)" stroke={sel?"var(--text)":"var(--bg)"}
                    strokeWidth={clamp(1.8*u,1,7)}/>
                  <text textAnchor="middle" dy={badgeR*0.45} fontSize={badgeR*1.3} fill="#3a2a00"
                    fontWeight={800} pointerEvents="none">⚑</text></>}
              </g>; })}
        </g>
      </svg>
    </section>
  </>;
}

/* ---------------- Concept map ----------------
 * How it works, not where she goes: systems, the diegetic menu and its
 * unlocks, optional stages reached through the menu, retention contents,
 * state/mechanics, photos and notes. Gameplay anchors (fork, Lab,
 * checkpoint, Transit 1) appear only as labelled reference chips at the
 * bottom — the menu shortcut TO the fork is a concept edge drawn here,
 * while the fork itself stays on the Gameplay map. */
function ConceptView(p:{records:Rec[];all:Rec[];edges:Edge[];selectedId:string;onSelect:(id:string)=>void}){
  const byId=new Map(p.all.map(r=>[r.id,r]));
  const short=(t:string,n:number)=>t.length>n?t.slice(0,n-1)+"…":t;
  /* Diagram nodes by record id (aggregate optional-paths node included);
   * edges are drawn from the real unlock/shortcut/revisit records
   * wherever both ends are positioned, plus menu → optional paths. */
  const NODES: Record<string,{x:number;y:number;label:string;sub:string;anchor?:boolean}> = {
    "system-retention-loop":{x:250,y:170,label:"♥ Retention loop",sub:"quiz · coupons · log"},
    "item-collection-book":{x:580,y:170,label:"📖 Collection Book",sub:"menu icon"},
    "system-diegetic-menu":{x:910,y:170,label:"☰ Diegetic menu",sub:"★ Star Map · 📖 Book · slots"},
    "item-window-star":{x:1260,y:170,label:"★ Window star",sub:"Tier 1 Star Map, view-only"},
    "optional-paths":{x:910,y:420,label:"Optional stages",sub:"2B + proposed extras, via menu"},
    "item-starmap-shortcut":{x:250,y:420,label:"★ Shortcut star",sub:"Tier 2 fast travel"},
    "note-cut-lines":{x:580,y:420,label:"Cut Lines A / B",sub:"ship-early completion points"},
    "checkpoint-surgery":{x:250,y:670,label:"⚑ Checkpoint 1",sub:"gameplay anchor",anchor:true},
    "scene-astral-plane-astral-fork":{x:580,y:670,label:"◆ Transit 1 fork",sub:"gameplay anchor · 1A/1B",anchor:true},
    "dest-lab":{x:910,y:670,label:"★ The Lab",sub:"gameplay anchor · basement",anchor:true},
    "stage-4-astral-navigation":{x:1260,y:670,label:"Stage T1 (Journey)",sub:"gameplay anchor",anchor:true},
  };
  const optional=p.all.filter(r=>conceptGroupOf(r)==="Optional stages").sort((a,b)=>a.order-b.order);
  const diagramEdges=p.edges.filter(e=>["unlocks","shortcut-to","revisit-from"].includes(e.kind)
    &&NODES[e.fromId]&&NODES[e.toId]);
  const extraEdges:{from:string;to:string;label:string}[]=[
    {from:"system-diegetic-menu",to:"optional-paths",label:"fast travel once unlocked"},
    {from:"item-starmap-shortcut",to:"scene-astral-plane-astral-fork",label:"revisit anchor"},
    {from:"scene-astral-plane-astral-fork",to:"optional-paths",label:"1B pearl → Stage 2B"},
  ].filter(e=>NODES[e.from]&&NODES[e.to]
    &&!diagramEdges.some(d=>d.fromId===e.from&&d.toId===e.to));
  const nodeFor=(id:string)=>id==="optional-paths"?optional[0]:byId.get(id);
  const groups=CONCEPT_GROUPS.map(g=>[g,p.records.filter(r=>conceptGroupOf(r)===g)
    .sort((a,b)=>a.order-b.order||a.title.localeCompare(b.title))] as const)
    .filter(([,rs])=>rs.length);
  const conceptEdges=p.edges.filter(e=>["unlocks","shortcut-to","revisit-from","awards"].includes(e.kind));
  const chip=(r:Rec)=><button key={r.id} aria-label={`Open ${displayType(r.type)} ${r.title}`}
    aria-pressed={p.selectedId===r.id} onClick={()=>p.onSelect(r.id)}
    className={`btn !whitespace-normal text-left !rounded-xl max-w-full break-words ${p.selectedId===r.id?"btn-on":""}`}
    title={`${displayType(r.type)} · ${r.status}${byId.get(r.parentId)?` · under ${byId.get(r.parentId)!.title}`:""}`}>
    <span aria-hidden>{typeGlyph(r.type)}</span> <span style={{color:statusMeta(r.status).color}} aria-hidden>{statusMeta(r.status).shape}</span>{" "}
    {short(r.title,64)}
    {byId.get(r.parentId)&&<span className="block text-[11px] opacity-70">under {short(byId.get(r.parentId)!.title,44)}</span>}
  </button>;
  return <section aria-label="Concept map" className="px-3 pb-6">
    <p className="text-xs text-[var(--dim)] pt-2 pb-2">
      <b>Concept map — how it works.</b> Systems, menu unlocks, optional stages, retention, state and notes.
      Nothing here is a place she walks to; the sequence itself is on the <b>Gameplay map</b>.
      Bottom row = gameplay anchors, shown only so unlock/shortcut edges have somewhere honest to land.
      Tap any node or chip to open it.</p>
    <div className="rounded-2xl overflow-hidden border border-[var(--border)]" style={{background:"var(--chart)"}}>
      <svg role="application" aria-label="ILY concept diagram" className="w-full block" viewBox="0 0 1620 800">
        <defs><marker id="concept-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="var(--dim)"/></marker></defs>
        <text x={40} y={52} fontSize={30} fill="var(--dim)" fontWeight={800}>CONCEPTS</text>
        <text x={40} y={592} fontSize={30} fill="var(--dim)" fontWeight={800}>GAMEPLAY ANCHORS (on the Gameplay map)</text>
        <line x1={30} y1={565} x2={1590} y2={565} stroke="var(--border)" strokeWidth={3} strokeDasharray="10 8"/>
        {[...diagramEdges.map(e=>({from:e.fromId,to:e.toId,label:e.label||e.kind})),
          ...extraEdges].map((e,i)=>{ const a=NODES[e.from]!, b=NODES[e.to]!;
            const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy)||1;
            const x1=a.x+dx/len*150, y1=a.y+dy/len*52, x2=b.x-dx/len*158, y2=b.y-dy/len*56;
            return <g key={i} pointerEvents="none">
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--dim)" strokeWidth={3.5}
                strokeDasharray="9 7" markerEnd="url(#concept-arrow)" opacity={0.8}/>
              <text x={(x1+x2)/2} y={(y1+y2)/2-10} textAnchor="middle" fontSize={21} fill="var(--dim)"
                style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:6}}>{short(e.label,42)}</text>
            </g>; })}
        {Object.entries(NODES).map(([id,n])=>{ const r=nodeFor(id); if(!r) return null;
          const sel=p.selectedId===r.id;
          return <g key={id} transform={`translate(${n.x},${n.y})`} role="button" tabIndex={0}
            aria-label={`${n.label}. ${n.sub}. ${r.title}, ${r.status}.`}
            onClick={()=>p.onSelect(r.id)}
            onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(r.id);}}}
            style={{cursor:"pointer"}}>
            <rect x={-148} y={-50} width={296} height={100} rx={26}
              fill={n.anchor?"var(--surface)":id==="system-diegetic-menu"?"var(--accent)":"var(--surface2)"}
              stroke={sel?"var(--text)":n.anchor?"var(--dim)":"var(--accent)"}
              strokeWidth={sel?6:3.5} strokeDasharray={n.anchor?"9 7":"none"}/>
            <text textAnchor="middle" y={-6} fontSize={29} fontWeight={800}
              fill={id==="system-diegetic-menu"?"var(--on-accent)":"var(--text)"} pointerEvents="none">
              {id==="optional-paths"?`Optional stages ×${optional.length}`:n.label}</text>
            <text textAnchor="middle" y={30} fontSize={21}
              fill={id==="system-diegetic-menu"?"var(--on-accent)":"var(--dim)"} pointerEvents="none">{n.sub}</text>
          </g>; })}
      </svg>
    </div>
    <div className="grid gap-3 md:grid-cols-2 mt-3">
      {groups.map(([g,rs])=><div key={g} className="card">
        <h3 className="font-atlas font-bold">{g} ({rs.length})</h3>
        <p className="text-xs text-[var(--dim)] mb-2">{CONCEPT_GROUP_DEFS[g]}</p>
        <div className="flex flex-wrap gap-1.5 max-h-80 overflow-auto">{rs.map(chip)}</div>
      </div>)}
      <div className="card md:col-span-2">
        <h3 className="font-atlas font-bold">Concept edges ({conceptEdges.length})</h3>
        <p className="text-xs text-[var(--dim)] mb-2">Unlocks, shortcuts, revisits and awards — relationships between concepts
          and gameplay anchors, drawn as a list here instead of spaghetti over the Journey.</p>
        <ul className="text-sm space-y-1 max-h-80 overflow-auto">
          {conceptEdges.map(e=>{ const a=byId.get(e.fromId), b=byId.get(e.toId); if(!a||!b) return null;
            return <li key={e.id}>
              <button aria-label={`Open ${a.title}`} className="underline decoration-dotted text-left"
                onClick={()=>p.onSelect(a.id)}>{short(a.title,52)}</button>
              <span className="text-[var(--dim)]"> —{e.kind}→ </span>
              <button aria-label={`Open ${b.title}`} className="underline decoration-dotted text-left"
                onClick={()=>p.onSelect(b.id)}>{short(b.title,52)}</button>
              {e.label&&<span className="text-xs text-[var(--dim)]"> ({e.label})</span>}
            </li>; })}
        </ul>
      </div>
    </div>
  </section>;
}

/* ---------------- Table ---------------- */
function TableView(p:{records:Rec[];byId:Map<string,Rec>;selectedId:string;onSelect:(id:string)=>void;
  checked:Set<string>;setChecked:any;onBulk:(s:string)=>void;say:(m:string)=>void}){
  const [sort,setSort]=useState<{k:string;dir:1|-1}>({k:"order",dir:1});
  const [bulkStatus,setBulkStatus]=useState("planned-approved");
  const rows=[...p.records].sort((a,b)=>{ const av=(a as any)[sort.k],bv=(b as any)[sort.k];
    return (av==null?-1:bv==null?1:typeof av==="number"?av-bv:String(av).localeCompare(String(bv)))*sort.dir; });
  const head=(label:string,k:string)=><th key={k} className="text-left p-2">
    <button aria-label={`Sort by ${label}`} className="font-bold" onClick={()=>setSort({k,dir:sort.k===k?(sort.dir===1?-1:1):1})}>
      {label}{sort.k===k?(sort.dir===1?" ↑":" ↓"):""}</button></th>;
  return <section aria-label="Database table" className="px-3 pb-6">
    <div className="flex flex-wrap gap-2 items-center py-2">
      <span className="text-sm">{p.checked.size} selected</span>
      <select aria-label="Bulk status" className="inp" value={bulkStatus} onChange={e=>setBulkStatus(e.target.value)}>
        {STATUSES.map(s=><option key={s}>{s}</option>)}</select>
      <button aria-label="Apply bulk status" className="btn btn-on" disabled={!p.checked.size}
        onClick={()=>p.onBulk(bulkStatus)}>Set status</button>
      <button aria-label="Select all shown" className="btn" onClick={()=>p.setChecked(new Set(p.records.map(r=>r.id)))}>Select shown</button>
      <button aria-label="Clear selection" className="btn" onClick={()=>p.setChecked(new Set())}>Clear</button>
      <button aria-label="Copy selected as instructions" className="btn" disabled={!p.checked.size}
        onClick={async()=>{const sel=p.records.filter(r=>p.checked.has(r.id));
          p.say(await copyText(recordsToMarkdown(sel,[],"ILY instructions — selected records"))?"Copied instructions to clipboard.":"Copy blocked — use Export download.");}}>Copy instructions</button>
    </div>
    <div className="overflow-x-auto card !p-0"><table className="w-full text-sm min-w-[760px]">
      <thead><tr className="border-b border-[var(--border)]"><th className="p-2"><span className="sr-only">Select</span></th>
        {head("Title","title")}{head("Type","type")}{head("Role","role")}{head("Stage","stage")}{head("Status","status")}
        {head("Taps","minTaps")}{head("Actions","minActions")}{head("Verification","verification")}{head("Updated","updatedAt")}</tr></thead>
      <tbody>{rows.slice(0,600).map(r=><tr key={r.id} onClick={()=>p.onSelect(r.id)}
        className={`border-b border-[var(--border)]/50 cursor-pointer ${p.selectedId===r.id?"bg-[var(--surface2)]":""}`}>
        <td className="p-2"><input type="checkbox" aria-label={`Select ${r.title}`} checked={p.checked.has(r.id)}
          onClick={e=>e.stopPropagation()} onChange={e=>{const n=new Set(p.checked);
            e.target.checked?n.add(r.id):n.delete(r.id); p.setChecked(n);}}/></td>
        <td className="p-2"><b className="font-atlas">{r.title}</b><div className="mono text-[11px] text-[var(--dim)]">{r.id}</div></td>
        <td className="p-2" title={TYPE_DEFS[r.type]}><span aria-hidden>{typeGlyph(r.type)}</span> {displayType(r.type)}</td><td className="p-2 text-xs">{r.role||"—"}</td><td className="p-2 text-xs">{pathOf(r,p.byId)}</td>
        <td className="p-2"><StatusChip status={r.status}/></td>
        <td className="p-2 mono">{r.minTaps??"—"}</td><td className="p-2 mono">{r.minActions??"—"}</td>
        <td className="p-2 text-xs max-w-44">{r.verification.slice(0,80)}</td>
        <td className="p-2 text-xs">{r.updatedAt?new Date(r.updatedAt).toLocaleDateString():"—"}</td></tr>)}</tbody>
    </table></div>
    {rows.length>600&&<p className="text-xs mt-2">Showing first 600 of {rows.length} — narrow the filters.</p>}
  </section>;
}

/* ---------------- Tree ----------------
 * Nested directory tree, and the ONLY reparent/reorder surface:
 * long-press a row (or grab its ⠿ handle) to lift it, drag, and drop
 * before / inside / after another record — place it wherever you
 * want. No parent selection list anywhere. Drops are depth-checked
 * (a Step can land in a Place, never inside tap detail; a World
 * never inside a Step) and cycle-checked. Dropping also renumbers
 * Order, so the turning Journey line follows the tree. */
const ALLOWED_PARENTS: Record<string,string[]> = {
  "Area":["","Zone"], "Zone":["Area"], "Stage":["","Zone","System"],
  "Destination":["Zone","Stage"], "Scene":["Destination"],
  "Connector Scene":["Destination","Zone"], "Beat":["Scene","Connector Scene"],
  "Checkpoint":["Destination"], "Crossroad":["Destination"],
  "System":[""], "Question":["System"], "Coupon":["System"],
};
function TreeView(p:{records:Rec[];all:Rec[];selectedId:string;onSelect:(id:string)=>void;
  say:(m:string)=>void;onMoveMany:(recs:Rec[])=>void}){
  const [open,setOpen]=useState<Set<string>>(new Set(p.all.filter(r=>["Area","Zone","Stage"].includes(r.type)).map(r=>r.id)));
  const [drag,setDrag]=useState<{id:string;x:number;y:number;
    targetId:string;zone:"before"|"inside"|"after"|"";valid:boolean}|null>(null);
  const dragRef=useRef<typeof drag>(null); dragRef.current=drag;
  const pressTimer=useRef<any>(null); const suppressClick=useRef(false);
  const shown=new Set(p.records.map(r=>r.id));
  const byId=new Map(p.all.map(r=>[r.id,r]));
  const byTitle=(t:string,type:string)=>p.all.find(r=>r.title===t&&r.type===type)?.id??"";
  /* Canonical where-hierarchy: World > Region > Place > Step > tap
   * detail. Stage records are order, shown as roots; optional stages
   * nest under the menu system; inset worlds sit in the Heart-Seed
   * region. Stored parents preserved until the user drags. */
  const effParent=(r:Rec):string=>{
    if(r.type==="Destination"&&byId.get(r.parentId)?.type!=="Zone")
      return byTitle(r.zone,"Zone")||r.parentId;
    if(r.type==="Stage") return r.extra?.optional===true?r.parentId:"";
    if(r.type==="Area"&&INSET_AREAS[r.title]&&byId.get(r.parentId)?.type!=="Zone")
      return byTitle("Heart-Seed & Tiny House","Zone");
    if(r.type==="Zone") return p.all.find(a=>a.type==="Area"
      &&displayWorldName(a.title)===broadAreaOf(r))?.id||r.parentId;
    return r.parentId; };
  const children=(id:string)=>p.all.filter(r=>effParent(r)===id&&shown.has(r.id)).sort((a,b)=>a.order-b.order);
  const roots=p.all.filter(r=>!effParent(r)&&shown.has(r.id)).sort((a,b)=>a.order-b.order);
  const rollup=(r:Rec):string=>{ const kids=p.all.filter(x=>effParent(x)===r.id);
    if(!kids.length) return ""; const impl=kids.filter(k=>isImplemented(k.status)).length;
    return `${impl}/${kids.length} impl`; };
  const isDescendant=(id:string,ofId:string):boolean=>{
    let cur=byId.get(id); const seen=new Set<string>();
    while(cur&&!seen.has(cur.id)){ if(cur.id===ofId) return true;
      seen.add(cur.id); cur=byId.get(effParent(cur))||byId.get(cur.parentId); }
    return false; };
  const dropCheck=(dragId:string,targetId:string,zone:"before"|"inside"|"after"):
    {ok:boolean;newParentId:string;why:string}=>{
    const rec=byId.get(dragId); if(!rec) return {ok:false,newParentId:"",why:""};
    if(targetId==="__root__"){
      const allowed=ALLOWED_PARENTS[rec.type];
      return {ok:!allowed||allowed.includes(""),newParentId:"",
        why:`${displayType(rec.type)} can't sit at the root`}; }
    const target=byId.get(targetId); if(!target) return {ok:false,newParentId:"",why:""};
    if(targetId===dragId||isDescendant(targetId,dragId))
      return {ok:false,newParentId:"",why:"Can't drop a record inside itself"};
    const newParentId=zone==="inside"?targetId:effParent(target);
    const parentRec=newParentId?byId.get(newParentId):undefined;
    const allowed=ALLOWED_PARENTS[rec.type];
    if(allowed&&!allowed.includes(parentRec?.type??""))
      return {ok:false,newParentId,
        why:`${displayType(rec.type)} belongs under ${allowed.map(t=>t?displayType(t):"the root").join(" / ")}, not ${parentRec?displayType(parentRec.type):"the root"}`};
    return {ok:true,newParentId,why:""}; };
  const applyDrop=(dragId:string,targetId:string,zone:"before"|"inside"|"after")=>{
    const rec=byId.get(dragId); if(!rec) return;
    const check=dropCheck(dragId,targetId,zone);
    if(!check.ok){ p.say(`Not moved: ${check.why}.`); return; }
    const parentRec=check.newParentId?byId.get(check.newParentId):undefined;
    const moved:Rec={...rec};
    /* Translate the tree drop into stored fields. Stage roots keep
     * their stored parent (a Stage's parent is bookkeeping; its
     * position is Order). Everything else takes the dropped parent,
     * and Where/Order labels follow the new home. */
    if(!(rec.type==="Stage"&&!check.newParentId)) moved.parentId=check.newParentId;
    if(parentRec?.type==="Zone"){ moved.zone=parentRec.title; moved.area=broadAreaOf(parentRec); }
    if(parentRec?.type==="Area"){ moved.area=parentRec.title; }
    if(parentRec?.type==="Destination"){ moved.destination=parentRec.title;
      moved.zone=parentRec.zone; moved.area=parentRec.area; moved.stage=parentRec.stage; }
    if(parentRec?.type==="Scene"){ moved.scene=parentRec.title;
      moved.destination=parentRec.destination; moved.stage=parentRec.stage; }
    if(parentRec?.type==="Stage"){ moved.stage=parentRec.stage; }
    /* Order: slot between the new neighbours; shift later siblings
     * only when there's no integer gap. */
    const updates:Rec[]=[];
    const sibs=p.all.filter(r=>r.id!==dragId&&effParent(r)===check.newParentId)
      .sort((a,b)=>a.order-b.order);
    let insertAt=sibs.length;
    if(zone!=="inside"&&targetId!=="__root__"){
      const ti=sibs.findIndex(r=>r.id===targetId);
      insertAt=ti<0?sibs.length:zone==="before"?ti:ti+1; }
    const prev=sibs[insertAt-1], next=sibs[insertAt];
    if(prev&&next&&next.order-prev.order<2){
      sibs.slice(insertAt).forEach((s,i)=>updates.push({...s,order:prev.order+2+i*2}));
      moved.order=prev.order+1;
    } else if(prev&&next) moved.order=Math.floor((prev.order+next.order)/2);
    else if(prev) moved.order=prev.order+1;
    else if(next) moved.order=next.order-1;
    else if(parentRec) moved.order=parentRec.order+1;
    updates.push(moved);
    p.onMoveMany(updates);
    if(check.newParentId) setOpen(prevOpen=>new Set(prevOpen).add(check.newParentId));
    p.say(`Moved ${displayType(rec.type)} “${rec.title}” ${zone==="inside"&&parentRec?`inside ${parentRec.title}`
      :targetId==="__root__"?"to the root":`${zone} ${byId.get(targetId)?.title??""}`} — Order ${moved.order}.`);
  };
  const startDrag=(r:Rec,x:number,y:number)=>{
    suppressClick.current=true;
    try{ navigator.vibrate?.(15); }catch{ /* no haptics */ }
    setDrag({id:r.id,x,y,targetId:"",zone:"",valid:false}); };
  useEffect(()=>{ if(!drag) return;
    const move=(e:PointerEvent)=>{
      const el=document.elementFromPoint(e.clientX,e.clientY)
        ?.closest?.("[data-tree-row]") as HTMLElement|null;
      const targetId=el?.dataset.treeRow??"";
      let zone:"before"|"inside"|"after"|""="";
      if(el&&targetId){ const rect=el.getBoundingClientRect();
        const f=(e.clientY-rect.top)/Math.max(1,rect.height);
        zone=targetId==="__root__"?"inside":f<0.3?"before":f>0.7?"after":"inside"; }
      const valid=!!(targetId&&zone&&dropCheck(drag.id,targetId,zone).ok);
      setDrag(d=>d?{...d,x:e.clientX,y:e.clientY,targetId,zone,valid}:d);
      if(valid&&zone==="inside"&&targetId!=="__root__")
        setOpen(prevOpen=>prevOpen.has(targetId)?prevOpen:new Set(prevOpen).add(targetId));
    };
    const up=()=>{ const d=dragRef.current; setDrag(null);
      if(d&&d.targetId&&d.zone) applyDrop(d.id,d.targetId,d.zone);
      setTimeout(()=>{ suppressClick.current=false; },80); };
    window.addEventListener("pointermove",move);
    window.addEventListener("pointerup",up);
    window.addEventListener("pointercancel",up);
    return ()=>{ window.removeEventListener("pointermove",move);
      window.removeEventListener("pointerup",up);
      window.removeEventListener("pointercancel",up); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[drag?.id]);
  const render=(r:Rec,depth:number):React.ReactNode=>{ const kids=children(r.id); const isOpen=open.has(r.id);
    const isTarget=drag?.targetId===r.id, isDragged=drag?.id===r.id;
    return <div key={r.id} style={{marginLeft:depth*16}}>
      <div data-tree-row={r.id}
        className={`flex items-center gap-1 py-1 rounded relative ${p.selectedId===r.id?"bg-[var(--surface2)]":""}
          ${isDragged?"opacity-40":""}`}
        style={isTarget?{boxShadow:drag!.zone==="inside"
          ?`inset 0 0 0 2px ${drag!.valid?"var(--accent)":"var(--red)"}`
          :drag!.zone==="before"?`inset 0 3px 0 ${drag!.valid?"var(--accent)":"var(--red)"}`
          :`inset 0 -3px 0 ${drag!.valid?"var(--accent)":"var(--red)"}`}:undefined}>
        {kids.length?<button aria-label={`${isOpen?"Collapse":"Expand"} ${r.title}`} className="w-8 flex-none"
          onClick={()=>{const n=new Set(open); isOpen?n.delete(r.id):n.add(r.id); setOpen(n);}}>{isOpen?"▾":"▸"}</button>
          :<span className="w-8 flex-none text-center text-[var(--dim)]">·</span>}
        <button aria-label={`Drag ${r.title} to move it`} title="Drag to move / reparent / reorder"
          className="flex-none w-8 text-[var(--dim)] cursor-grab touch-none select-none"
          onPointerDown={e=>{ e.preventDefault(); startDrag(r,e.clientX,e.clientY); }}>⠿</button>
        <button aria-label={`Open ${r.title}`} className="text-left flex-1 min-w-0 select-none"
          onPointerDown={e=>{ const x=e.clientX,y=e.clientY;
            pressTimer.current=setTimeout(()=>startDrag(r,x,y),450); }}
          onPointerUp={()=>clearTimeout(pressTimer.current)}
          onPointerMove={e=>{ if(Math.hypot(e.movementX,e.movementY)>14)
            clearTimeout(pressTimer.current); }}
          onClick={()=>{ if(!suppressClick.current) p.onSelect(r.id); }}>
          <span aria-hidden>{typeGlyph(r.type)}</span>{" "}
          <span style={{color:statusMeta(r.status).color}}>{statusMeta(r.status).shape}</span>{" "}
          <b className={depth<3?"font-atlas":""}>{r.title}</b>{" "}
          <span className="text-xs text-[var(--dim)]" title={TYPE_DEFS[r.type]}>{displayType(r.type)} · {r.status}{rollup(r)?` · ${rollup(r)}`:""}
          {r.minTaps!=null?` · ${r.minTaps} taps`:""}</span></button>
      </div>
      {isOpen&&kids.map(k=>render(k,depth+1))}
    </div>; };
  const dragRec=drag?byId.get(drag.id):undefined;
  return <section aria-label="Hierarchy tree" className="px-3 pb-6">
    <p className="text-xs text-[var(--dim)] pt-2"><b>Where:</b> Dimension (all of ILY) › World (outline around its contents, e.g. Dark World) › Region (dashed outline inside it, e.g. The Dark Room) ›
      Place ★ (super-Step) › Step (one playable screen) › tap detail. <b>Order:</b> Stage records root separately — a Stage is a section of the Journey she walks, not a container;
      calm Transits (T0, T1) alternate with active Stages (1, 2A, 3A). Systems (diegetic menu, retention loop) root separately with quiz/coupons and optional stages nested under them.</p>
    <p className="text-sm mt-1"><b>Move anything by dragging it:</b> long-press a row (or grab ⠿), drag, and drop
      <b> before</b> (top edge), <b>inside</b> (middle), or <b>after</b> (bottom edge) another record.
      That reparents and reorders in one gesture — the turning Journey line follows Order.
      Drops that break the hierarchy (Step inside tap detail, World inside a Step, anything inside itself) are refused.</p>
    <div className="flex gap-2 py-2">
      <button aria-label="Expand all" className="btn" onClick={()=>setOpen(new Set(p.all.map(r=>r.id)))}>Expand all</button>
      <button aria-label="Collapse to worlds" className="btn"
        onClick={()=>setOpen(new Set(p.all.filter(r=>["Area","Zone"].includes(r.type)).map(r=>r.id)))}>Collapse</button>
    </div>
    <div data-tree-row="__root__" className="py-1 rounded"
      style={drag?.targetId==="__root__"?{boxShadow:`inset 0 0 0 2px ${drag.valid?"var(--accent)":"var(--red)"}`}:undefined}>
      <b className="font-atlas text-[var(--accent)]">✦ Dimension — ILY</b>
      <span className="text-xs text-[var(--dim)]"> everything below lives inside it · drop here for root</span></div>
    {roots.map(r=>render(r,1))}
    {!roots.length&&<p className="text-sm text-[var(--dim)]">No root records match the filters.</p>}
    {drag&&dragRec&&<div aria-hidden className="fixed z-50 card shadow-2xl pointer-events-none"
      style={{left:Math.min(drag.x+14,innerWidth-240),top:drag.y-18,maxWidth:230}}>
      <b>{typeGlyph(dragRec.type)} {dragRec.title}</b>
      <p className="text-xs text-[var(--dim)]">{drag.targetId&&drag.zone
        ?drag.valid?`Drop ${drag.zone} ${drag.targetId==="__root__"?"Dimension root":byId.get(drag.targetId)?.title??""}`
          :dropCheck(drag.id,drag.targetId,drag.zone).why||"Can't drop there"
        :"Drag over a record…"}</p>
    </div>}
  </section>;
}

/* ---------------- Dashboard / Audit ---------------- */
function Dashboard(p:{records:Rec[];edges:Edge[];changes:any[];onSelect:(id:string)=>void;onDedupe:()=>void}){
  const [confirmDedupe,setConfirmDedupe]=useState(false);
  const by=(fn:(r:Rec)=>string)=>{const m=new Map<string,number>();
    p.records.forEach(r=>m.set(fn(r),(m.get(fn(r))||0)+1)); return [...m.entries()].sort((a,b)=>b[1]-a[1]);};
  const stages=p.records.filter(r=>r.type==="Stage").sort((a,b)=>a.order-b.order);
  const list=(title:string,rs:Rec[])=><div className="card"><h3 className="font-atlas font-bold mb-2">{title} ({rs.length})</h3>
    <ul className="text-sm space-y-1 max-h-64 overflow-auto">{rs.slice(0,60).map(r=>
      <li key={r.id}><button aria-label={`Open ${r.title}`} className="text-left underline decoration-dotted"
        onClick={()=>p.onSelect(r.id)}>{r.title}</button> <span className="text-xs text-[var(--dim)]">{displayType(r.type)} · {r.stage}</span></li>)}</ul></div>;
  const impl=p.records.filter(r=>isImplemented(r.status)).length, planned=p.records.filter(r=>isPlanned(r.status)).length;
  return <section aria-label="Dashboard" className="px-3 pb-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
    <div className="card md:col-span-2 xl:col-span-3">
      <h3 className="font-atlas text-xl font-bold">Implemented vs planned</h3>
      <div className="flex h-6 rounded-full overflow-hidden mt-2" role="img" aria-label={`${impl} implemented, ${planned} planned of ${p.records.length}`}>
        <div style={{width:`${impl/Math.max(1,p.records.length)*100}%`,background:"#2ee6a8"}}/>
        <div style={{width:`${planned/Math.max(1,p.records.length)*100}%`,background:"#a78bfa"}}/>
        <div className="flex-1" style={{background:"var(--surface2)"}}/></div>
      <p className="text-sm mt-2">{impl} implemented · {planned} planned · {p.records.length-impl-planned} other
        (building/blocked/deferred/audit) · {p.edges.length} edges</p>
      <div className="grid sm:grid-cols-2 gap-x-6 mt-3 text-sm">
        <div><h4 className="font-bold">By type</h4>{by(r=>displayType(r.type)).map(([k,v])=><div key={k} className="flex justify-between"><span>{k}</span><b className="mono">{v}</b></div>)}</div>
        <div><h4 className="font-bold">By status</h4>{by(r=>r.status).map(([k,v])=><div key={k} className="flex justify-between"><StatusChip status={k}/><b className="mono">{v}</b></div>)}
          <h4 className="font-bold mt-2">By role</h4>{by(r=>r.role||"—").map(([k,v])=><div key={k} className="flex justify-between"><span>{k}</span><b className="mono">{v}</b></div>)}
          <h4 className="font-bold mt-2">By world</h4>{by(r=>r.area||"—").map(([k,v])=><div key={k} className="flex justify-between"><span>{k}</span><b className="mono">{v}</b></div>)}</div>
      </div>
    </div>
    <div className="card md:col-span-2"><h3 className="font-atlas font-bold mb-2">Stage tap totals (audited minima)</h3>
      <table className="w-full text-sm"><tbody>{stages.map(s=><tr key={s.id} className="border-b border-[var(--border)]/50">
        <td className="py-1"><button aria-label={`Open ${s.title}`} className="underline decoration-dotted text-left" onClick={()=>p.onSelect(s.id)}><b className="mono">{stageCode(s)}</b> {s.title}</button></td>
        <td className="text-xs">{s.role||"—"}</td><td className="mono">{s.minTaps??"needs-audit"} taps</td><td className="mono">{s.minActions??"—"} actions</td>
        <td><StatusChip status={s.status}/></td></tr>)}</tbody></table>
      <p className="text-xs text-[var(--dim)] mt-2">Branch check: 1A rose = 160 taps to Stage 2A (18+36+30+1 fork+50 branch+24 arrival resolve+1 house);
      1B pearl now diverges to Stage 2B via its own arrival resolve — no forced merge. Cut Line A: T0 → 1 → 1A → 2A → 3A + ★/📖 + Endless Garden hub;
      Cut Line B adds 1B → 2B. Optional stages attach to the Tier 2 Star Map and never block either cut line.</p></div>
    {list("Blocked",p.records.filter(r=>r.status==="blocked"))}
    {list("Needs audit",p.records.filter(r=>r.status==="unknown/needs-audit"||/needs-audit/i.test(r.verification)))}
    {list("Unverified (device check owed)",p.records.filter(r=>r.status==="implemented-unverified"))}
    <div className="card md:col-span-2"><h3 className="font-atlas font-bold mb-2">Duplicates check</h3>
      {(()=>{const dups=duplicateReport(p.records,p.edges);
        return dups.length?<ul className="text-sm space-y-2 max-h-72 overflow-auto">{dups.map((g,i)=>
          <li key={i}><b>{g.label}</b><div className="text-xs text-[var(--dim)]">{g.detail}</div>
            {!!g.ids.length&&<div className="flex flex-wrap gap-1 mt-1">{[...new Set(g.ids)].slice(0,8).map(id=>{
              const r=p.records.find(x=>x.id===id); if(!r) return null;
              return <button key={id} aria-label={`Open ${r.title}`} className="btn !text-xs"
                onClick={()=>p.onSelect(id)}>{displayType(r.type)}: {r.title}</button>;})}</div>}</li>)}</ul>
        :<p className="text-sm">No duplicate ids, no shadow Route/Puzzle/Message records, no stacked map nodes.</p>;})()}
      {p.records.some(r=>["Puzzle","Message","Route"].includes(r.type))&&<div className="mt-3 border-t border-[var(--border)] pt-3">
        {!confirmDedupe?<button aria-label="Remove shadow duplicates" className="btn" onClick={()=>setConfirmDedupe(true)}>
          Remove shadow duplicates…</button>
        :<span className="text-sm">Delete Puzzle/Message records that restate their Step, legacy Route records that restate
          the Journey, and contains edges that restate parents? Puzzle gates/tone merge into the Step first.{" "}
          <button aria-label="Confirm remove shadow duplicates" className="btn btn-on"
            onClick={()=>{p.onDedupe();setConfirmDedupe(false);}}>Yes, remove</button>{" "}
          <button aria-label="Cancel remove shadow duplicates" className="btn" onClick={()=>setConfirmDedupe(false)}>Cancel</button></span>}
      </div>}
    </div>
    <div className="card"><h3 className="font-atlas font-bold mb-2">Recent Atlas changes</h3>
      <ul className="text-sm space-y-1">{p.changes.slice(0,15).map(c=><li key={c.id}>
        {c.undone?"↩ ":""}{c.summary} <span className="text-xs text-[var(--dim)]">{new Date(c.createdAt).toLocaleString()}</span></li>)}</ul></div>
  </section>;
}
function AuditView(p:{records:Rec[];onSelect:(id:string)=>void}){
  const stages=p.records.filter(r=>r.type==="Stage").sort((a,b)=>a.order-b.order);
  return <section aria-label="Journey audit" className="px-3 pb-6 space-y-4">
    <p className="text-xs text-[var(--dim)]">Each Stage is one section of the Journey (order through Places, not a place itself), shown by its code:
      its Steps are the playable screens along that Stage, and tap detail is the individual taps inside each Step.</p>
    {stages.map(s=>{ const inChapter=(r:Rec)=>r.extra?.chapterId?r.extra.chapterId===s.id:r.stage===s.stage;
      const scenes=p.records.filter(r=>inChapter(r)&&["Scene","Crossroad","Connector Scene"].includes(r.type))
        .sort((a,b)=>a.order-b.order);
      const beats=p.records.filter(r=>inChapter(r)&&r.type==="Beat");
      return <div key={s.id} className="card">
        <h3 className="font-atlas text-lg font-bold"><span className="mono text-[var(--accent)]">{stageCode(s)}</span>{" "}
          <button aria-label={`Open ${s.title}`} className="underline decoration-dotted"
          onClick={()=>p.onSelect(s.id)}>{s.title}</button>
          <span className="text-sm font-normal text-[var(--dim)]"> · role {s.role||"—"} · {s.status} · {scenes.length} steps · {beats.length} tap-detail records ·
          min {s.minTaps??"needs-audit"} taps / {s.minActions??"—"} actions</span></h3>
        <p className="text-sm mt-1">{s.summary}</p>
        {s.entryGate&&<p className="text-xs mt-1"><b>Entry:</b> {s.entryGate}</p>}
        {s.completionGate&&<p className="text-xs"><b>Completion:</b> {s.completionGate}</p>}
        {s.failure&&<p className="text-xs"><b>Failure/retry:</b> {s.failure}</p>}
        {s.persistence&&<p className="text-xs"><b>Persistence:</b> {s.persistence}</p>}
        {s.notes&&<p className="text-xs text-[var(--gold)]"><b>Authored vs implemented:</b> {s.notes}</p>}
        <div className="overflow-x-auto mt-2"><table className="w-full text-sm min-w-[620px]"><thead><tr className="text-left">
          <th className="p-1">Step</th><th className="p-1">Tap detail (min taps)</th><th className="p-1">Status</th><th className="p-1">Verification</th></tr></thead>
          <tbody>{scenes.map(sc=>{const bs=p.records.filter(r=>r.parentId===sc.id&&r.type==="Beat").sort((a,b)=>a.order-b.order);
            return <tr key={sc.id} className="border-t border-[var(--border)]/50 align-top">
              <td className="p-1"><button aria-label={`Open ${sc.title}`} className="underline decoration-dotted text-left"
                onClick={()=>p.onSelect(sc.id)}>{sc.title}</button>
                <div className="text-xs text-[var(--dim)]">{sc.destination}</div></td>
              <td className="p-1 text-xs">{bs.map(b=><div key={b.id}>{b.title}{b.minTaps!=null?` — ${b.minTaps}`:""}</div>)||"—"}</td>
              <td className="p-1"><StatusChip status={sc.status}/></td>
              <td className="p-1 text-xs">{sc.verification}</td></tr>;})}</tbody></table></div>
      </div>; })}
  </section>;
}

/* ---------------- Changes / Export ---------------- */
function ChangesView(p:{staged:Staged[];setStaged:any;changes:any[];applyStaged:()=>Promise<void>;say:(m:string)=>void;edges:Edge[]}){
  const md=diffMarkdown(p.staged);
  return <section aria-label="Changes" className="px-3 pb-6 space-y-3">
    <div className="card"><h3 className="font-atlas text-lg font-bold">Proposed change-set ({p.staged.length})</h3>
      <p className="text-sm text-[var(--dim)]">Proposed changes with before/after diff. Export as builder instructions without applying,
        or apply to Atlas only — applying never changes ILY itself.</p>
      {p.staged.map((s,i)=>{const r=(s.after??s.before)!;
        return <div key={i} className="border-t border-[var(--border)] py-2 text-sm">
          <b>{!s.before?"ADD":!s.after?"REMOVE":"CHANGE"} [{displayType(r.type)}] {r.title}</b> <span className="mono text-xs">{r.id}</span>
          {s.before&&s.after&&<ul className="text-xs mt-1">{(["title","status","role","stage","summary","minTaps","minActions","parentId","x","y"] as (keyof Rec)[])
            .filter(k=>String(s.before![k]??"")!==String(s.after![k]??""))
            .map(k=><li key={k}>{k}: {JSON.stringify(s.before![k])} → {JSON.stringify(s.after![k])}</li>)}</ul>}
          <button aria-label={`Drop staged change ${r.title}`} className="btn mt-1"
            onClick={()=>p.setStaged(p.staged.filter((_:Staged,j:number)=>j!==i))}>Drop</button></div>;})}
      {!!p.staged.length&&<div className="flex flex-wrap gap-2 mt-3">
        <button aria-label="Copy staged instructions" className="btn btn-on"
          onClick={async()=>p.say(await copyText(md)?"Proposed instructions copied.":"Copy blocked — download instead.")}>Copy instructions</button>
        <button aria-label="Download staged Markdown" className="btn" onClick={()=>download("ily-staged-changes.md",md,"text/markdown")}>Download MD</button>
        <button aria-label="Download staged JSON" className="btn"
          onClick={()=>download("ily-staged-changes.json",JSON.stringify({changes:p.staged},null,2),"application/json")}>Download JSON</button>
        <button aria-label="Apply staged to Atlas" className="btn" onClick={()=>void p.applyStaged()}>Apply to Atlas only</button>
        <button aria-label="Discard staged changes" className="btn" onClick={()=>p.setStaged([])}>Discard all</button>
      </div>}
    </div>
    <div className="card"><h3 className="font-atlas font-bold">Change history (undo/redo in header)</h3>
      <ul className="text-sm space-y-1 mt-2">{p.changes.map(c=><li key={c.id}>{c.undone?"↩ undone · ":""}{c.summary}
        <span className="text-xs text-[var(--dim)]"> {new Date(c.createdAt).toLocaleString()}</span></li>)}</ul></div>
  </section>;
}
function ExportView(p:{records:Rec[];filtered:Rec[];edges:Edge[];selected?:Rec;checked:Set<string>;staged:Staged[];
  issues:string[];say:(m:string)=>void;onImport:(r:Rec[],e:Edge[],m:"merge"|"replace")=>void;onSeed:(f:boolean)=>void;
  onApplySpec:()=>void;onApplySemantic:()=>void;onApplyDarkRoom:()=>void;views:any[];saveView:(n:string)=>void;loadView:(c:string)=>void;deleteView:(id:string)=>void}){
  const [scope,setScope]=useState("filtered"); const [importText,setImportText]=useState("");
  const [mode,setMode]=useState<"merge"|"replace">("merge"); const [viewName,setViewName]=useState("");
  const [confirmReseed,setConfirmReseed]=useState(false);
  const chosen=scope==="all"?p.records:scope==="selected"?(p.selected?[p.selected]:[])
    :scope==="checked"?p.records.filter(r=>p.checked.has(r.id)):p.filtered;
  const md=scope==="staged"?diffMarkdown(p.staged)
    :recordsToMarkdown(chosen,p.edges,`ILY implementation instructions — ${scope} (${chosen.length} records)`);
  const json=JSON.stringify(scope==="staged"?{changes:p.staged}:{records:chosen,edges:p.edges.filter(e=>
    chosen.some(r=>r.id===e.fromId)||chosen.some(r=>r.id===e.toId))},null,2);
  const doImport=(text:string)=>{ try{
      if(text.trim().startsWith("{")){ const d=JSON.parse(text);
        const recs=(d.records??[]).map((r:any)=>({...blankRecord(r.type||"Scene"),...r}));
        p.onImport(recs,d.edges??[],mode); }
      else { const d=parseMarkdown(text); if(!d.records.length){p.say("No Atlas records found in that Markdown.");return;}
        p.onImport(d.records,d.edges,mode); }
    }catch(e){ p.say(`Import failed: ${(e as Error).message}`); } };
  return <section aria-label="Export and import" className="px-3 pb-6 grid gap-3 lg:grid-cols-2">
    <div className="card"><h3 className="font-atlas text-lg font-bold">Instruction output</h3>
      <label className="lbl" htmlFor="scope">Scope</label>
      <select id="scope" aria-label="Export scope" className="inp w-full" value={scope} onChange={e=>setScope(e.target.value)}>
        <option value="filtered">Filtered set ({p.filtered.length})</option>
        <option value="selected">Selected record{p.selected?`: ${p.selected.title}`:" (none)"}</option>
        <option value="checked">Checked in table ({p.checked.size})</option>
        <option value="staged">Proposed changes ({p.staged.length})</option>
        <option value="all">Whole database ({p.records.length})</option></select>
      <div className="flex flex-wrap gap-2 mt-3">
        <button aria-label="Copy instructions to clipboard" className="btn btn-on"
          onClick={async()=>p.say(await copyText(md)?"Instructions copied to clipboard.":"Clipboard blocked — copy from the preview below or download.")}>Copy MD instructions</button>
        <button aria-label="Download Markdown" className="btn" onClick={()=>download(scope==="all"?"ily-atlas-all.md":`ily-atlas-${scope}.md`,md,"text/markdown")}>Download MD{scope==="all"?" (ily-atlas-all.md)":""}</button>
        <button aria-label="Download JSON" className="btn" onClick={()=>download(`ily-atlas-${scope}.json`,json,"application/json")}>Download JSON</button>
      </div>
      <label className="lbl mt-3" htmlFor="preview">Preview / clipboard fallback</label>
      <textarea id="preview" aria-label="Export preview" readOnly value={md.slice(0,20000)} rows={14} className="inp w-full mono text-xs"/>
    </div>
    <div className="space-y-3">
      <div className="card"><h3 className="font-atlas font-bold">Import JSON / Markdown</h3>
        <div className="flex gap-2 flex-wrap items-center">
          <select aria-label="Import mode" className="inp" value={mode} onChange={e=>setMode(e.target.value as "merge"|"replace")}>
            <option value="merge">Merge by id</option><option value="replace">Replace everything</option></select>
          <label className="btn" aria-label="Import from file">From file
            <input type="file" accept=".json,.md,text/plain" className="sr-only" aria-label="Choose import file"
              onChange={async e=>{const f=e.target.files?.[0]; if(f) doImport(await f.text());}}/></label>
        </div>
        <textarea aria-label="Paste import text" value={importText} onChange={e=>setImportText(e.target.value)}
          rows={6} className="inp w-full mono text-xs mt-2" placeholder="Paste Atlas JSON or exported Markdown…"/>
        <button aria-label="Import pasted text" className="btn btn-on mt-2" disabled={!importText.trim()}
          onClick={()=>doImport(importText)}>Import</button>
        <div className="mt-4 border-t border-[var(--border)] pt-3">
          <button aria-label="Apply 2026-12-29 change spec" className="btn btn-on" onClick={p.onApplySpec}>Apply change spec</button>{" "}
          <button aria-label="Apply semantic rework Dark World" className="btn" onClick={p.onApplySemantic}>Apply semantic rework (Dark World)</button>{" "}
          <button aria-label="Apply Dark Room build report 2026-12-29" className="btn" onClick={p.onApplyDarkRoom}>Apply Dark Room report (2026-12-29)</button>{" "}
          <button aria-label="Load ILY seed if empty" className="btn" onClick={()=>p.onSeed(false)}>Load ILY seed (if empty)</button>{" "}
          {!confirmReseed?<button aria-label="Re-seed from ILY source" className="btn" onClick={()=>setConfirmReseed(true)}>Re-seed from ILY source…</button>
          :<span className="text-sm">Replace all Atlas records with fresh ILY seed?{" "}
            <button aria-label="Confirm re-seed" className="btn btn-on" onClick={()=>{p.onSeed(true);setConfirmReseed(false);}}>Yes, replace</button>{" "}
            <button aria-label="Cancel re-seed" className="btn" onClick={()=>setConfirmReseed(false)}>Cancel</button></span>}
        </div>
      </div>
      <div className="card"><h3 className="font-atlas font-bold">Saved views</h3>
        <div className="flex gap-2"><input aria-label="Saved view name" className="inp flex-1" value={viewName}
          onChange={e=>setViewName(e.target.value)} placeholder="View name (current filters/layers)"/>
          <button aria-label="Save current view" className="btn btn-on" disabled={!viewName.trim()}
            onClick={()=>{p.saveView(viewName.trim());setViewName("");}}>Save</button></div>
        <ul className="mt-2 space-y-1 text-sm">{p.views.map(v=><li key={v.id} className="flex gap-2 items-center">
          <button aria-label={`Load view ${v.name}`} className="underline decoration-dotted" onClick={()=>p.loadView(v.config)}>{v.name}</button>
          <button aria-label={`Delete view ${v.name}`} className="btn" onClick={()=>p.deleteView(v.id)}>Delete</button></li>)}</ul>
      </div>
      <div className="card"><h3 className="font-atlas font-bold">Validation ({p.issues.length})</h3>
        {p.issues.length?<ul className="text-sm space-y-1 max-h-56 overflow-auto">{p.issues.map((i,n)=><li key={n}>⚠ {i}</li>)}</ul>
        :<p className="text-sm">No orphans, cycles, duplicate ids or broken edges.</p>}</div>
    </div>
  </section>;
}

/* ---------------- Inspector ---------------- */
function Inspector(p:{record:Rec;records:Rec[];edges:Edge[];byId:Map<string,Rec>;onClose:()=>void;
  onSelect:(id:string)=>void;onSave:(r:Rec)=>void;onDelete:()=>void;onEdge:(e:Edge)=>void;
  onDeleteEdge:(id:string)=>void;stageMode:boolean;say:(m:string)=>void;onMoveInTree:()=>void}){
  const [draft,setDraft]=useState<Rec>(p.record);
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [edgeKind,setEdgeKind]=useState("route-to"); const [edgeTarget,setEdgeTarget]=useState("");
  const set=(k:keyof Rec,v:any)=>setDraft(d=>({...d,[k]:v}));
  const children=p.records.filter(r=>r.parentId===p.record.id).sort((a,b)=>a.order-b.order);
  const parent=p.byId.get(p.record.parentId);
  const isParentDup=(e:Edge)=>e.kind==="contains"&&p.byId.get(e.toId)?.parentId===e.fromId;
  const out=p.edges.filter(e=>e.fromId===p.record.id&&!isParentDup(e)),
        inc=p.edges.filter(e=>e.toId===p.record.id&&!isParentDup(e));
  const field=(label:string,k:keyof Rec,rows=2)=><div key={k}><label className="lbl" htmlFor={`f-${k}`}>{label}</label>
    <textarea id={`f-${k}`} aria-label={label} className="inp w-full" rows={rows} value={String(draft[k]??"")}
      onChange={e=>set(k,e.target.value)}/></div>;
  const addRelated=(type:string,asChild:boolean)=>{ const base=asChild?draft:(parent??draft);
    const r=blankRecord(type,base); if(!asChild) r.parentId=draft.parentId;
    r.order=(children.length?Math.max(...children.map(c=>c.order)):draft.order)+1;
    p.onSave(r); p.say(`${displayType(type)} created${p.stageMode?" (staged)":""} — select it in map/tree to edit.`); };
  return <aside aria-label={`Inspector ${p.record.title}`}
    className="fixed inset-x-0 bottom-0 z-40 max-h-[82dvh] overflow-auto bg-[var(--surface)] border-t-2 border-[var(--accent)] p-4 pb-safe
      lg:inset-x-auto lg:right-0 lg:top-0 lg:bottom-0 lg:w-[430px] lg:max-h-none lg:border-l-2 lg:border-t-0">
    <div className="flex items-start gap-2">
      <span aria-hidden className="flex-none grid place-items-center rounded-full text-xl"
        style={{width:44,height:44,background:"var(--surface2)",
          color:statusMeta(draft.status).color,border:`2px solid ${statusMeta(draft.status).color}`}}>
        {typeGlyph(draft.type)}</span>
      <div className="flex-1 min-w-0"><h2 className="font-atlas text-xl font-bold leading-tight">{draft.title}</h2>
        <p className="text-xs text-[var(--dim)]"><b>{displayType(draft.type)}</b> — {TYPE_DEFS[draft.type]??""}</p>
        <p className="text-xs text-[var(--dim)] mono">{draft.id}</p>
        {(()=>{ const chain:Rec[]=[]; let cur=p.byId.get(draft.parentId); const seen=new Set<string>();
            while(cur&&!seen.has(cur.id)){ seen.add(cur.id); chain.unshift(cur); cur=p.byId.get(cur.parentId); }
            return chain.length?<nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 mt-1">
              {chain.map(a=><span key={a.id} className="flex items-center gap-1">
                <button aria-label={`${displayType(a.type)} ${a.title}`} title={`${displayType(a.type)} — ${TYPE_DEFS[a.type]??""}`}
                  className="btn !py-0.5 !px-2 !text-xs" onClick={()=>p.onSelect(a.id)}>
                  <span className="text-[var(--dim)]">{displayType(a.type)}</span> {a.title}</button>
                <span aria-hidden className="text-[var(--dim)]">›</span></span>)}
              <span className="text-xs font-bold" title={`${displayType(draft.type)} — ${TYPE_DEFS[draft.type]??""}`}>{displayType(draft.type)}: {draft.title}</span>
            </nav>:null; })()}
        <StatusChip status={draft.status}/>
        {(()=>{const pct=completionPctOf(draft); const ev=auditEvidenceOf(draft); if(pct===null&&!ev) return null;
          const col=pct!==null?completionColor(pct):"var(--dim)";
          return <div className="mt-2 rounded-lg border border-[var(--border)] p-2 text-xs" style={{background:"var(--surface2)"}}>
            {pct!==null&&<>
              <div className="flex items-center justify-between font-bold mb-1">
                <span>Audit completion</span>
                <span style={{color:col}}>{pct}% · {pct>=100?"Built":pct>0?"In Progress":"0% Planned"}</span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden mb-1.5" style={{background:"var(--border)"}}>
                <div className="h-full rounded-full" style={{width:`${pct}%`,background:col}}/>
              </div>
            </>}
            {ev&&<p className="text-[11px] leading-snug text-[var(--dim)]"><b>Evidence:</b> {ev}</p>}
          </div>;})()}</div>
      <button aria-label="Close inspector" className="btn" onClick={p.onClose}>✕</button>
    </div>
    <details open className="mt-3"><summary className="font-atlas font-bold cursor-pointer">Basics</summary>
    <div className="grid grid-cols-2 gap-2 mt-2">
      <div className="col-span-2"><label className="lbl" htmlFor="f-title">Title</label>
        <input {...FIELDS.upsertRecord.record.title} id="f-title" aria-label="Title" className="inp w-full" value={draft.title} onChange={e=>set("title",e.target.value)}/></div>
      <div><label className="lbl" htmlFor="f-type">Type</label>
        <select id="f-type" aria-label="Type" className="inp w-full" value={draft.type} onChange={e=>set("type",e.target.value)}>
          {!(TYPES as readonly string[]).includes(draft.type)&&<option value={draft.type}>{draft.type} (legacy)</option>}
          {TYPES.map(t=><option key={t} value={t}>{displayType(t)}</option>)}</select></div>
      <div><label className="lbl" htmlFor="f-status">Status</label>
        <select id="f-status" aria-label="Status" className="inp w-full" value={draft.status} onChange={e=>set("status",e.target.value)}>
          {STATUSES.map(s=><option key={s}>{s}</option>)}</select></div>
      <div><label className="lbl" htmlFor="f-role">Role (≠ world, ≠ order)</label>
        <select id="f-role" aria-label="Role" className="inp w-full" value={draft.role} onChange={e=>set("role",e.target.value)}>
          <option value="">— none —</option>{ROLES.map(r=><option key={r}>{r}</option>)}</select></div>
      <div className="col-span-2"><span className="lbl">Parent</span>
        <div className="flex flex-wrap items-center gap-2">
          {parent
            ?<button aria-label={`Open parent ${parent.title}`} className="btn !rounded-xl"
              onClick={()=>p.onSelect(parent.id)}>{typeGlyph(parent.type)} {parent.title}
              <span className="text-[11px] opacity-70"> {displayType(parent.type)}</span></button>
            :<span className="text-sm text-[var(--dim)]">— root (Dimension) —</span>}
          <button aria-label="Move in tree by dragging" className="btn btn-on" onClick={p.onMoveInTree}>
            ⠿ Move in tree…</button>
        </div>
        <p className="text-xs text-[var(--dim)] mt-1">No giant parent list: drag it in the nested tree —
          long-press (or grab ⠿), then drop before, inside, or after another record.</p></div>
      {([["area","World"],["zone","Region"],["stage","Stage"],["destination","Place"],["scene","Step"]] as [keyof Rec,string][]).map(([k,label])=>
        <div key={k}><label className="lbl" htmlFor={`f-${k}`}>{label}</label>
          <input id={`f-${k}`} aria-label={label} className="inp w-full" value={String(draft[k])} onChange={e=>set(k,e.target.value)}/></div>)}
      <div><label className="lbl" htmlFor="f-order">Order</label>
        <input {...FIELDS.upsertRecord.record.order} id="f-order" aria-label="Order" type="number" className="inp w-full" value={draft.order}
          onChange={e=>set("order",Number(e.target.value))}/></div>
      <div><label className="lbl" htmlFor="f-taps">Min taps</label>
        <input {...FIELDS.upsertRecord.record.minTaps} id="f-taps" aria-label="Minimum taps" type="number" className="inp w-full" value={draft.minTaps??""}
          onChange={e=>set("minTaps",e.target.value===""?null:Number(e.target.value))}/></div>
      <div><label className="lbl" htmlFor="f-actions">Min actions</label>
        <input {...FIELDS.upsertRecord.record.minActions} id="f-actions" aria-label="Minimum actions" type="number" className="inp w-full" value={draft.minActions??""}
          onChange={e=>set("minActions",e.target.value===""?null:Number(e.target.value))}/></div>
      <div className="col-span-2 text-xs text-[var(--dim)]">
        Position on the turning Journey line is derived from <b>Order</b> — change Order to move it.
        World/Region/Stage above decide which outlines it sits inside and where on the Journey.</div>
      <div className="col-span-2"><label className="lbl" htmlFor="f-tags">Tags (comma separated)</label>
        <input id="f-tags" aria-label="Tags" className="inp w-full" value={draft.tags.join(", ")}
          onChange={e=>set("tags",e.target.value.split(",").map(s=>s.trim()).filter(Boolean))}/></div>
    </div></details>
    <div className="space-y-2 mt-2">{field("Summary / purpose","summary",3)}</div>
    <details className="mt-3"><summary className="font-atlas font-bold cursor-pointer">Gates, taps &amp; behaviour</summary>
      <div className="space-y-2 mt-2">
        {field("Entry gate","entryGate")}{field("Completion gate","completionGate")}
        {field("Variable taps/actions","variable")}{field("Duration estimate","duration",1)}
        {field("Failure / retry","failure")}{field("Persistence / resume","persistence")}
        {field("Rewards / items / states written","rewards")}{field("Dependencies","dependencies")}
      </div></details>
    <details className="mt-3"><summary className="font-atlas font-bold cursor-pointer">Notes &amp; evidence</summary>
      <div className="space-y-2 mt-2">
        {field("Source / evidence","source")}{field("Verification status","verification")}
        {field("Notes","notes",3)}
      </div></details>
    <div className="flex flex-wrap gap-2 mt-3">
      <button aria-label="Save record" className="btn btn-on" onClick={()=>p.onSave(draft)}>
        {p.stageMode?"Propose change":"Save to Atlas"}</button>
      <button aria-label="Duplicate record" className="btn" onClick={()=>{
        const r={...draft,id:`${draft.id}-copy-${Date.now().toString(36)}`,title:`${draft.title} (copy)`,x:draft.x+50,y:draft.y+50};
        p.onSave(r);}}>Duplicate</button>
      <button aria-label="Copy this record as instructions" className="btn" onClick={async()=>
        p.say(await copyText(recordsToMarkdown([draft],p.edges,`ILY instructions — ${draft.title}`))
          ?"Copied to clipboard.":"Copy blocked — use Export.")}>Copy instructions</button>
      {!confirmDelete?<button aria-label="Delete record" className="btn" onClick={()=>setConfirmDelete(true)}>Delete…</button>
      :<span className="text-sm">Delete {draft.title}? <button aria-label="Confirm delete" className="btn btn-on" onClick={p.onDelete}>Yes</button>{" "}
        <button aria-label="Cancel delete" className="btn" onClick={()=>setConfirmDelete(false)}>Cancel</button></span>}
    </div>
    <details className="mt-4"><summary className="font-atlas font-bold cursor-pointer">Add related</summary>
    <div className="flex flex-wrap gap-1 mt-1">
      {TEMPLATES.map(t=><button key={t.name} aria-label={`Add child ${t.name}`} className="btn"
        onClick={()=>{const r=t.make(draft); p.onSave(r);}}>+ {t.name.replace("New ","")} child</button>)}
      <button aria-label="Add sibling" className="btn" onClick={()=>addRelated(draft.type,false)}>+ Sibling</button>
      <button aria-label="Add state here" className="btn" onClick={()=>addRelated("State",true)}>+ State</button>
      <button aria-label="Add item here" className="btn" onClick={()=>addRelated("Item",true)}>+ Item</button>
    </div></details>
    {parent&&<p className="text-sm mt-3">Parent: <button aria-label={`Open parent ${parent.title}`}
      className="underline decoration-dotted" onClick={()=>p.onSelect(parent.id)}>{parent.title}</button></p>}
    {!!children.length&&<><h3 className="font-atlas font-bold mt-3">Children ({children.length})</h3>
      <ul className="text-sm space-y-1">{children.map(c=><li key={c.id}>
        <button aria-label={`Open child ${c.title}`} className="underline decoration-dotted text-left"
          onClick={()=>p.onSelect(c.id)}>{c.title}</button>
        <span className="text-xs text-[var(--dim)]"> {displayType(c.type)} · {c.status}{c.minTaps!=null?` · ${c.minTaps} taps`:""}</span></li>)}</ul></>}
    <details className="mt-4"><summary className="font-atlas font-bold cursor-pointer">Relationships ({out.length+inc.length})</summary>
    <ul className="text-sm space-y-1">
      {out.map(e=><li key={e.id}>—{e.kind}→ <button aria-label={`Open ${e.toId}`} className="underline decoration-dotted"
        onClick={()=>p.onSelect(e.toId)}>{p.byId.get(e.toId)?.title??e.toId}</button>
        <button aria-label={`Delete edge to ${e.toId}`} className="btn ml-2" onClick={()=>p.onDeleteEdge(e.id)}>✕</button></li>)}
      {inc.map(e=><li key={e.id}><button aria-label={`Open ${e.fromId}`} className="underline decoration-dotted"
        onClick={()=>p.onSelect(e.fromId)}>{p.byId.get(e.fromId)?.title??e.fromId}</button> —{e.kind}→
        <button aria-label={`Delete edge from ${e.fromId}`} className="btn ml-2" onClick={()=>p.onDeleteEdge(e.id)}>✕</button></li>)}
    </ul>
    <div className="flex flex-wrap gap-2 mt-2">
      <select aria-label="New edge kind" className="inp" value={edgeKind} onChange={e=>setEdgeKind(e.target.value)}>
        {EDGE_KINDS.map(k=><option key={k}>{k}</option>)}</select>
      <select aria-label="New edge target" className="inp flex-1 min-w-40" value={edgeTarget} onChange={e=>setEdgeTarget(e.target.value)}>
        <option value="">Target record…</option>
        {p.records.filter(r=>r.id!==draft.id).sort((a,b)=>a.order-b.order).map(r=>
          <option key={r.id} value={r.id}>{displayType(r.type)}: {r.title}</option>)}</select>
      <button aria-label="Add edge" className="btn btn-on" disabled={!edgeTarget} onClick={()=>
        p.onEdge({id:`e-${edgeKind}-${draft.id}-${edgeTarget}-${Date.now().toString(36)}`.slice(0,220),
          fromId:draft.id,toId:edgeTarget,kind:edgeKind,label:"",status:"planned-proposed"})}>Add edge</button>
    </div></details>
    <p className="text-xs text-[var(--dim)] mt-3">Created {draft.createdAt?new Date(draft.createdAt).toLocaleString():"—"} ·
      Updated {draft.updatedAt?new Date(draft.updatedAt).toLocaleString():"—"}</p>
  </aside>;
}
