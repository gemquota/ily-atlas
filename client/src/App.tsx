import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { api } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
const FIELDS = actionFields<typeof Actions>();
import { TYPES, STATUSES, ROLES, EDGE_KINDS, statusMeta, isImplemented, isPlanned, blankRecord, TEMPLATES,
  pathOf, recordsToMarkdown, diffMarkdown, parseMarkdown, download, copyText,
  TYPE_DEFS, displayType, HIERARCHY, STAGE_COLORS, AREA_COLORS, computeLayout, taxonomyIssues, layoutValidation, duplicateReport,
  trailSequence, spurSequence, LAYOUT_VERSION,
  WORLD, AREA_RECTS, ZONE_RECTS, ZONE_AREA, INSET_AREAS, TRAY, broadAreaOf, type Rec, type Edge } from "./atlas";

type Tab = "map"|"table"|"tree"|"dashboard"|"audit"|"changes"|"export";
interface Staged { before: Rec|null; after: Rec|null }
/* Places contain; Journey happens over time; Systems attach as badges. */
const LAYER_GROUPS: [string,[string,string[]][]][] = [
  ["Places",[["Worlds",["Area"]],["Regions",["Zone"]],["Places",["Destination"]]]],
  ["Journey",[["Chapters",["Stage"]],["Moments",["Scene","Connector Scene"]],["Interactions",["Beat"]],
    ["Routes",["Route"]],["Forks",["Crossroad"]]]],
  ["Systems",[["Systems",["System"]],["States",["State"]],["Items",["Item"]],["Checkpoints",["Checkpoint"]]]],
  ["Content",[["Puzzles",["Puzzle"]],["Coupons",["Coupon"]],["Questions",["Question"]],
    ["Photos",["Photo/Fragment"]],["Other",["Message","Reward","Hint","Mechanic","Note/Instruction"]]]]];
const LAYERS: [string,string[]][] = LAYER_GROUPS.flatMap(([,ls])=>ls);
const STATUS_GROUPS: [string,(s:string)=>boolean][] = [["implemented",isImplemented],["planned",isPlanned],
  ["in-progress",s=>s==="in-progress/building"],["blocked",s=>s==="blocked"],
  ["unverified",s=>s==="implemented-unverified"||s==="unknown/needs-audit"]];

export function App(){
  const qc=useQueryClient();
  const q=useQuery({queryKey:["atlas"],queryFn:()=>api.getAll({})});
  const data=q.data; const records=useMemo(()=>data?.records??[],[data]); const edges=useMemo(()=>data?.edges??[],[data]);
  const byId=useMemo(()=>new Map(records.map(r=>[r.id,r])),[records]);
  const [tab,setTab]=useState<Tab>("map");
  const [search,setSearch]=useState(""); const [statusFilter,setStatusFilter]=useState("");
  const [areaFilter,setAreaFilter]=useState(""); const [stageFilter,setStageFilter]=useState("");
  const [typeFilter,setTypeFilter]=useState(""); const [tagFilter,setTagFilter]=useState(""); const [roleFilter,setRoleFilter]=useState("");
  const [layers,setLayers]=useState<Record<string,boolean>>(()=>Object.fromEntries(LAYERS.map(([n])=>[n,["Worlds","Regions","Chapters","Places","Moments","Interactions","Forks","Systems","States","Items","Checkpoints"].includes(n)])));
  const [statusGroups,setStatusGroups]=useState<Record<string,boolean>>(()=>Object.fromEntries(STATUS_GROUPS.map(([n])=>[n,true])));
  const [selectedId,setSelectedId]=useState<string>("");
  const [checked,setChecked]=useState<Set<string>>(new Set());
  const [notice,setNotice]=useState("");
  const [stageMode,setStageMode]=useState(false);
  const [staged,setStaged]=useState<Staged[]>(()=>{ try{return JSON.parse(localStorage.getItem("atlas-staged")||"[]");}catch{return[];} });
  const [showLegend,setShowLegend]=useState(false);
  const [confirmDedupeTop,setConfirmDedupeTop]=useState(false);
  const [showFilters,setShowFilters]=useState(false);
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
  const undo=useMutation(mut(()=>api.undo({}),"Undone.")); const redo=useMutation(mut(()=>api.redo({}),"Redone."));
  const importMut=useMutation(mut((a:any)=>api.importData(a),"Import complete."));
  const saveView=useMutation(mut((a:any)=>api.saveView(a),"View saved."));
  const deleteView=useMutation(mut((id:string)=>api.deleteView({id}),"View deleted."));

  const filtered=useMemo(()=>records.filter(r=>{
    if(statusFilter&&r.status!==statusFilter) return false;
    if(areaFilter&&r.area!==areaFilter) return false;
    if(stageFilter&&r.stage!==stageFilter) return false;
    if(typeFilter&&r.type!==typeFilter) return false;
    if(roleFilter&&r.role!==roleFilter) return false;
    if(tagFilter&&!r.tags.join(" ").toLowerCase().includes(tagFilter.toLowerCase())) return false;
    if(search){ const hay=`${r.id} ${r.title} ${r.type} ${displayType(r.type)} ${r.status} ${r.role} ${r.stage} ${r.summary} ${r.notes} ${r.tags.join(" ")} ${pathOf(r,byId)}`.toLowerCase();
      if(!search.toLowerCase().split(/\s+/).every(w=>hay.includes(w))) return false; }
    return true;
  }),[records,search,statusFilter,areaFilter,stageFilter,typeFilter,tagFilter,roleFilter,byId]);
  const mapRecords=useMemo(()=>filtered.filter(r=>{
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
    // Moving a node (drag or x/y edit) pins it: auto-layout stops placing it.
    const rec=before&&(before.x!==r.x||before.y!==r.y)?{...r,extra:{...r.extra,manual:true,manualLayout:LAYOUT_VERSION}}:r;
    if(stageMode) stageChange(rec,before??null); else upsert.mutate(rec); };
  const deleteRecord=(r:Rec)=>{ if(stageMode) stageChange(null,r); else del.mutate(r.id); setSelectedId(""); };

  if(q.isPending) return <Shell><p className="p-6">Opening the atlas…</p></Shell>;
  if(q.error) return <Shell><p className="p-6">Couldn’t load the atlas: {String(q.error)}</p></Shell>;

  return <Shell>
    <header className="sticky top-0 z-30 bg-[var(--bg)]/95 backdrop-blur pt-safe border-b border-[var(--border)]">
      <div className="px-3 py-2 flex flex-wrap items-center gap-2">
        <span className="font-atlas text-lg font-bold text-[var(--accent)]">✦ ILY Atlas</span>
        <span className="text-xs text-[var(--dim)]">{records.length} records · {edges.length} edges · {records.filter(r=>isImplemented(r.status)).length} implemented · {records.filter(r=>r.status==="in-progress/building").length} building · {records.filter(r=>isPlanned(r.status)).length} planned{staged.length?` · ${staged.length} staged`:""}</span>
        <div className="flex gap-1 ml-auto flex-wrap">
          <button aria-label="Undo" className="btn" onClick={()=>undo.mutate(undefined as never)}>↩ Undo</button>
          <button aria-label="Redo" className="btn" onClick={()=>redo.mutate(undefined as never)}>↪ Redo</button>
          <button aria-label="Toggle proposed change-set mode" aria-pressed={stageMode}
            className={`btn ${stageMode?"btn-on":""}`} onClick={()=>setStageMode(!stageMode)}>{stageMode?"Proposing: ON":"Propose changes"}</button>
          <button aria-label="Add new record" className="btn" onClick={()=>{const r=blankRecord("Scene",selected); saveRecord(r); setSelectedId(r.id);}}>＋ Record</button>
          <button aria-label="How to read the atlas" aria-pressed={showLegend} className={`btn ${showLegend?"btn-on":""}`} onClick={()=>setShowLegend(!showLegend)}>How to read</button>
        </div>
      </div>
      <p className="px-3 pb-1 text-xs text-[var(--dim)]" aria-label="Hierarchy: Dimension, World, Region, Chapter, Place, Moment, Interaction">
        {HIERARCHY.map((h,i)=><span key={h}>{i>0&&<span aria-hidden> › </span>}
          <b className={h==="Dimension"?"text-[var(--accent)]":""}>{h}</b>
          {h!=="Dimension"&&<span> ({records.filter(r=>displayType(r.type)===h).length})</span>}</span>)}
        <span> — Dimension is all of ILY; each level sits inside the one above.</span></p>
      <nav aria-label="Atlas views" className="px-3 pb-2 flex gap-1 flex-wrap">
        {(["map","table","tree","dashboard","audit","changes","export"] as Tab[]).map(t=>
          <button key={t} aria-label={`View ${t}`} aria-pressed={tab===t} onClick={()=>setTab(t)}
            className={`btn capitalize ${tab===t?"btn-on":""}`}>{t}{t==="changes"&&staged.length?` (${staged.length})`:""}</button>)}
      </nav>
      <div className="px-3 pb-2 flex flex-wrap gap-2">
        <button aria-label="Toggle filters" aria-pressed={showFilters} className={"btn "+(showFilters?"btn-on":"")} onClick={()=>setShowFilters(!showFilters)}>Filters</button>
        <input aria-label="Search records" placeholder="Search title, id, notes, tags…" value={search}
          onChange={e=>setSearch(e.target.value)} className="inp flex-1 min-w-40"/>
        <select aria-label="Filter by type" className={"inp "+(showFilters?"":"hidden")} value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}>
          <option value="">All types</option>{TYPES.map(t=><option key={t} value={t}>{displayType(t)}</option>)}</select>
        <select aria-label="Filter by status" className={"inp "+(showFilters?"":"hidden")} value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>{STATUSES.map(s=><option key={s}>{s}</option>)}</select>
        <select aria-label="Filter by world" className={"inp "+(showFilters?"":"hidden")} value={areaFilter} onChange={e=>setAreaFilter(e.target.value)}>
          <option value="">All worlds</option>{[...new Set(records.map(r=>r.area).filter(Boolean))].map(a=><option key={a}>{a}</option>)}</select>
        <select aria-label="Filter by chapter" className={"inp "+(showFilters?"":"hidden")} value={stageFilter} onChange={e=>setStageFilter(e.target.value)}>
          <option value="">All chapters</option>{[...new Set(records.map(r=>r.stage).filter(Boolean))].map(a=><option key={a}>{a}</option>)}</select>
        <select aria-label="Filter by role" className={"inp "+(showFilters?"":"hidden")} value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}>
          <option value="">All roles</option>{ROLES.map(r=><option key={r}>{r}</option>)}</select>
        <input aria-label="Filter by tag" placeholder="tag" value={tagFilter} onChange={e=>setTagFilter(e.target.value)} className={"inp w-24 "+(showFilters?"":"hidden")}/>
        <span className="text-xs self-center text-[var(--dim)]">{filtered.length} shown</span>
      </div>
      {showLegend&&<div className="px-3 pb-3 text-sm" aria-label="How to read the atlas">
        <p className="font-atlas font-bold">Dimension › World › Region › Chapter › Place › Moment › Interaction — one trail, START to END: chapters are coloured stretches of it, joined end to end, winding through the worlds and regions.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-1 mt-1">
          {["Dimension","Area","Zone","Stage","Destination","Scene","Beat","Route","Crossroad","Checkpoint","State","Item"].map(t=>
            <p key={t} className="text-xs"><b>{displayType(t)}</b> — {TYPE_DEFS[t]}</p>)}
        </div>
        <p className="text-xs mt-2"><b>Example:</b> Dimension <i>ILY</i> › World <i>The Astral Interior</i> › Region <i>Astral Plane &amp; Tiny Planet</i> ›
          Chapter <i>Transit 1 — Astral Plane Prefix + Fork</i> (calm A-side stretch of the trail, entered at gate T1) › Place <i>Tiny Planet House</i> ★ ›
          Moment <i>Transit 1 fork</i> (gold diamond; 1A rose diverges to Stage 2A, 1B pearl to Stage 2B — no forced merge) › Interaction <i>Choose rose or pearl</i> (tiny tick, zoom in).</p>
        <p className="text-xs mt-1"><b>Role</b> is separate from world (where it sits) and order (when it happens):
          <b> transit</b> = calm A-side (Transit 0, Transit 1) · <b>stage</b> = active B-side (Stage 1 Surgery, 2A house, 2B wasteland, 3A terrarium) ·
          <b> retention-loop</b> = quiz/coupons/Collection Log · <b>unlock</b> = ★ Star / 📖 Book tiers · <b>system</b> = diegetic menu ·
          <b> placeholder</b> = deferred old Stages 6–8 groupings. Cut Line A = Transit 0 → Stage 1 → 1A → 2A → 3A + ★/📖 + Endless Garden hub;
          Cut Line B adds 1B → 2B (see “Cut Lines” record in the systems tray).</p>
        <p className="text-xs mt-1">Zoom is semantic: whole map = the one trail through its worlds and regions, chapter gates, place stars and moment dots;
          zoom in for moment names, then interactions, states and items as badges.</p>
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
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs mt-2" aria-label="Status legend">
          {STATUSES.map(s=>{const m=statusMeta(s);return <span key={s}><span style={{color:m.color}}>{m.shape}</span> {s}</span>;})}
        </div>
      </div>}
      {notice&&<p role="status" className="px-3 pb-2 text-sm text-[var(--accent)]">{notice}
        <button aria-label="Dismiss notice" className="ml-2 underline" onClick={()=>setNotice("")}>dismiss</button></p>}
      {!data?.isOwner&&<p className="px-3 pb-2 text-xs text-[var(--dim)]">Read-only: owner-only editing.</p>}
      {(()=>{const shadows=records.filter(r=>["Puzzle","Message","Route"].includes(r.type)).length;
        if(!shadows) return null;
        return <div className="px-3 pb-2 text-sm" role="status">
          <b>{shadows} shadow duplicate records</b> (Puzzle/Message restating their Moment, Route restating route lines)
          are still in this Atlas — the map/tree no longer draw them twice.{" "}
          {data?.isOwner&&(!confirmDedupeTop
            ?<button aria-label="Remove shadow duplicates" className="btn btn-on" onClick={()=>setConfirmDedupeTop(true)}>Remove them…</button>
            :<span>Merge puzzle gates/tone into each Moment, then delete the shadows?{" "}
              <button aria-label="Confirm remove shadow duplicates" className="btn btn-on"
                onClick={()=>{dedupe.mutate(undefined as never);setConfirmDedupeTop(false);}}>Yes, remove</button>{" "}
              <button aria-label="Cancel remove shadow duplicates" className="btn" onClick={()=>setConfirmDedupeTop(false)}>Cancel</button></span>)}
          <span className="text-xs text-[var(--dim)]"> Details: Dashboard → Duplicates check.</span>
        </div>;})()}
    </header>

    {records.length===0&&<section className="p-6 text-center">
      <h2 className="font-atlas text-2xl mb-2">An empty chart</h2>
      <p className="text-sm text-[var(--dim)] mb-4">Load the ILY seed — worlds, regions, chapters, places, moments, interactions, routes, states, items, coupons, questions and fragments from ILY source — or import Atlas JSON/Markdown in Export.</p>
      <button aria-label="Load ILY seed" className="btn btn-on px-5 py-2" onClick={()=>seed.mutate(false)}>Load ILY seed</button>
    </section>}

    <main className="lg:flex lg:items-start">
      <div className="flex-1 min-w-0">
        {tab==="map"&&<MapView records={mapRecords} all={records} edges={edges} layers={layers} setLayers={setLayers}
          statusGroups={statusGroups} setStatusGroups={setStatusGroups} selectedId={selectedId}
          onSelect={setSelectedId} onMove={(r)=>saveRecord(r)} say={say}
          onRoute={(a,b)=>upsertEdge.mutate({id:`e-route-${a}-${b}-${Date.now().toString(36)}`,fromId:a,toId:b,kind:"route-to",label:"",status:"planned-proposed"})}/>}
        {tab==="table"&&<TableView records={filtered} byId={byId} selectedId={selectedId} onSelect={setSelectedId}
          checked={checked} setChecked={setChecked} onBulk={(status)=>{
            if(stageMode){ checked.forEach(id=>{const r=byId.get(id); if(r) stageChange({...r,status},r);}); }
            else bulk.mutate({ids:[...checked],status}); }} say={say}/>}
        {tab==="tree"&&<TreeView records={filtered} all={records} selectedId={selectedId} onSelect={setSelectedId}/>}
        {tab==="dashboard"&&<Dashboard records={records} edges={edges} changes={data?.changes??[]}
          onSelect={(id)=>{setSelectedId(id);}} onDedupe={()=>dedupe.mutate(undefined as never)}/>}
        {tab==="audit"&&<AuditView records={records} onSelect={setSelectedId}/>}
        {tab==="changes"&&<ChangesView staged={staged} setStaged={setStaged} changes={data?.changes??[]}
          applyStaged={async()=>{ for(const s of staged){ if(s.after) await api.upsertRecord({record:s.after});
            else if(s.before) await api.deleteRecord({id:s.before.id}); } setStaged([]); invalidate();
            say("Proposed changes applied to Atlas only — ILY itself is unchanged until a builder implements the exported instructions."); }}
          say={say} edges={edges}/>}
        {tab==="export"&&<ExportView records={records} filtered={filtered} edges={edges} selected={selected}
          checked={checked} staged={staged} issues={[...(data?.issues??[]),...taxonomyIssues(records)]} say={say}
          onImport={(recs,eds,mode)=>importMut.mutate({records:recs,edges:eds,mode})}
          onSeed={(force)=>seed.mutate(force)} onApplySpec={()=>applySpec.mutate(undefined as never)} views={data?.views??[]}
          saveView={(name)=>saveView.mutate({id:`view-${Date.now().toString(36)}`,name,
            config:JSON.stringify({search,statusFilter,areaFilter,stageFilter,typeFilter,tagFilter,roleFilter,layers,statusGroups,tab})})}
          loadView={(config)=>{ try{const c=JSON.parse(config); setSearch(c.search??"");setStatusFilter(c.statusFilter??"");
            setAreaFilter(c.areaFilter??"");setStageFilter(c.stageFilter??"");setTypeFilter(c.typeFilter??"");
            setTagFilter(c.tagFilter??""); setRoleFilter(c.roleFilter??""); if(c.layers)setLayers(prev=>({...prev,...Object.fromEntries((Object.entries(c.layers) as [string,boolean][]).map(([k,v])=>[({Areas:"Worlds",Zones:"Regions",Stages:"Chapters",Destinations:"Places",Scenes:"Moments",Beats:"Interactions"} as Record<string,string>)[k]??k,v]))})); if(c.statusGroups)setStatusGroups(c.statusGroups);
            if(c.tab)setTab(c.tab);}catch{say("Saved view is unreadable.");} }}
          deleteView={(id)=>deleteView.mutate(id)}/>}
      </div>
      {selected&&<Inspector key={selected.id+selected.updatedAt} record={selected} records={records} edges={edges} byId={byId}
        onClose={()=>setSelectedId("")} onSelect={setSelectedId} onSave={saveRecord} onDelete={()=>deleteRecord(selected)}
        onEdge={(e)=>upsertEdge.mutate(e)} onDeleteEdge={(id)=>delEdge.mutate(id)} stageMode={stageMode} say={say}/>}
    </main>
    <style>{`.btn{flex:none;border:1px solid var(--border);border-radius:999px;padding:.3rem .7rem;font-size:.82rem;background:var(--surface);color:var(--text);white-space:nowrap}
      .btn-on{background:var(--accent);color:var(--on-accent);border-color:var(--accent);font-weight:700}
      .inp{border:1px solid var(--border);border-radius:10px;padding:.35rem .6rem;font-size:.85rem;background:var(--surface);color:var(--text)}
      .card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:.8rem}
      .lbl{font-size:.72rem;color:var(--dim);display:block;margin-bottom:.15rem}`}</style>
  </Shell>;
}
function Shell({children}:{children:React.ReactNode}){
  return <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]"><SafeAreaTopScrim backgroundColor="var(--bg)"/>{children}</div>;
}
function StatusChip({status}:{status:string}){ const m=statusMeta(status);
  return <span className="text-xs whitespace-nowrap"><span style={{color:m.color}} aria-hidden>{m.shape}</span> {status}</span>; }

/* ---------------- Map ----------------
 * Visual grammar: Area = large territory, Zone = dashed sub-region,
 * Stage = coloured numbered path (time, not a place), Destination = large
 * landmark star, Scene = small dot between destinations along the path,
 * Beat = tiny tick at high zoom, State/Item/Checkpoint = badges. */
function MapView(p:{records:Rec[];all:Rec[];edges:Edge[];layers:Record<string,boolean>;setLayers:any;
  statusGroups:Record<string,boolean>;setStatusGroups:any;selectedId:string;onSelect:(id:string)=>void;
  onMove:(r:Rec)=>void;say:(m:string)=>void;onRoute:(a:string,b:string)=>void}){
  const svgRef=useRef<SVGSVGElement>(null);
  const [view,setView]=useState({k:0.3,tx:10,ty:10});
  const [dragPos,setDragPos]=useState<Record<string,{x:number;y:number}>>({});
  const [tooltip,setTooltip]=useState<{r:Rec;x:number;y:number}|null>(null);
  const [routeFrom,setRouteFrom]=useState("");
  const [showLayers,setShowLayers]=useState(false);
  const [highlightStage,setHighlightStage]=useState("");
  const pointers=useRef(new Map<number,{x:number;y:number}>());
  const gesture=useRef<{mode:string;id?:string;sx:number;sy:number;ox:number;oy:number;moved:boolean;pinch?:number;long?:any}>({mode:"",sx:0,sy:0,ox:0,oy:0,moved:false});
  const layout=useMemo(()=>computeLayout(p.all,p.edges),[p.all,p.edges]);
  const visibleIds=new Set(p.records.map(r=>r.id));
  const pos=(r:Rec)=>dragPos[r.id]??layout.get(r.id)??{x:r.x,y:r.y};
  const dests=useMemo(()=>p.all.filter(r=>r.type==="Destination").sort((a,b)=>a.order-b.order),[p.all]);
  const stages=useMemo(()=>p.all.filter(r=>r.type==="Stage").sort((a,b)=>a.order-b.order),[p.all]);
  const areas=useMemo(()=>p.all.filter(r=>r.type==="Area").sort((a,b)=>a.order-b.order),[p.all]);
  const zones=useMemo(()=>p.all.filter(r=>r.type==="Zone").sort((a,b)=>a.order-b.order),[p.all]);
  const k=view.k, u=1/k;
  const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
  const destR=clamp(11*u,7,46), sceneR=clamp(4.2*u,3.5,17), beatR=clamp(2.2*u,2,9),
    badgeR=clamp(6*u,5,24), crossR=clamp(8*u,7,32);
  const fit=()=>{ if(!svgRef.current) return;
    const w=svgRef.current.clientWidth,h=svgRef.current.clientHeight,pad=26;
    const kk=Math.min(w/(WORLD.w+pad*2),h/(WORLD.h+pad*2));
    setView({k:kk,tx:(w-WORLD.w*kk)/2-WORLD.x*kk,ty:(h-WORLD.h*kk)/2-WORLD.y*kk}); };
  useEffect(()=>{ fit(); /* first fit */ // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const toWorld=(cx:number,cy:number)=>{ const rect=svgRef.current!.getBoundingClientRect();
    return {x:(cx-rect.left-view.tx)/view.k,y:(cy-rect.top-view.ty)/view.k}; };
  const zoomBy=(f:number)=>{ if(!svgRef.current)return;
    const rect=svgRef.current.getBoundingClientRect();
    const cx=rect.width/2,cy=rect.height/2, kk=clamp(view.k*f,0.08,3);
    setView({k:kk,tx:cx-(cx-view.tx)*(kk/view.k),ty:cy-(cy-view.ty)*(kk/view.k)}); };
  /* Semantic zoom gates (selected record always shows). */
  const zoomVisible=(r:Rec)=> r.id===p.selectedId || r.type==="System" ||
    r.parentId==="system-retention-loop" || r.extra?.optional===true || r.extra?.offTrail===true ||
    (!r.parentId&&r.type!=="Destination" ? true :
    (r.type==="Beat" ? k>=0.75 :
     ["State","Item"].includes(r.type) ? k>=0.6 :
     ["Puzzle","Coupon","Question","Photo/Fragment","Message","Reward","Hint","Mechanic","Note/Instruction"].includes(r.type) ? k>=0.75 :
     r.type==="Route" ? k>=0.5 : true));
  const selectedRec=p.all.find(r=>r.id===p.selectedId);
  const nodeRecords=[...p.records.filter(r=>(!["Area","Zone","Stage"].includes(r.type)||r.extra?.optional===true)&&zoomVisible(r)),
    ...(selectedRec&&!visibleIds.has(selectedRec.id)&&!["Area","Zone","Stage"].includes(selectedRec.type)?[selectedRec]:[])];
  const dimmed=(r:Rec)=>!!highlightStage&&r.stage!==highlightStage&&r.type!=="Area"&&r.type!=="Zone";
  /* The one trail, START to END. Stages are consecutive coloured
   * stretches of it — stage N's last step is the segment into stage
   * N+1's first star, so the stages physically join. Branch scenes
   * loop off the fork and merge back; deferred content is a spur. */
  const trail=useMemo(()=>trailSequence(p.all,p.edges),[p.all,p.edges]);
  const trailPts=trail.map(r=>pos(r));
  const spur=useMemo(()=>spurSequence(p.all),[p.all]);
  const stageIndex=(stage:string)=>Math.max(0,stages.findIndex(s=>s.stage===stage));
  const stageColor=(stage:string)=>STAGE_COLORS[stageIndex(stage)%STAGE_COLORS.length]!;
  /* Smooth trail curve (Catmull-Rom): segment i runs trailPts[i] →
   * trailPts[i+1], passing through every star and scene dot. */
  const segPath=(i:number)=>{ const p0=trailPts[i-1]??trailPts[i]!, p1=trailPts[i]!,
      p2=trailPts[i+1]!, p3=trailPts[i+2]??p2;
    const c1={x:p1.x+(p2.x-p0.x)/6,y:p1.y+(p2.y-p0.y)/6};
    const c2={x:p2.x-(p3.x-p1.x)/6,y:p2.y-(p3.y-p1.y)/6};
    return `M${p1.x},${p1.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${p2.x},${p2.y}`; };
  const curveThrough=(pts:{x:number;y:number}[])=>pts.map((q,i)=>{
    if(i===0) return `M${q.x},${q.y}`;
    const p0=pts[i-2]??pts[i-1]!, p1=pts[i-1]!, p3=pts[i+1]??q;
    const c1={x:p1.x+(q.x-p0.x)/6,y:p1.y+(q.y-p0.y)/6};
    const c2={x:q.x-(p3.x-p1.x)/6,y:q.y-(p3.y-p1.y)/6};
    return `C${c1.x},${c1.y} ${c2.x},${c2.y} ${q.x},${q.y}`; }).join(" ");
  const short=(t:string,n:number)=>{ const s=t.replace(/^The /,""); return s.length>n?s.slice(0,n-1)+"…":s; };
  const zoomLabel=k<0.45?"one trail, START to END — follow the chevrons; colour changes at each numbered chapter gate"
    :k<0.75?"places & moments on the trail — zoom more for interactions":"interactions, states & items visible";
  const nodeDown=(r:Rec)=>(e:React.PointerEvent)=>{ e.stopPropagation();
    pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    gesture.current={mode:"node",id:r.id,sx:e.clientX,sy:e.clientY,ox:pos(r).x,oy:pos(r).y,moved:false,
      long:setTimeout(()=>setTooltip({r,x:e.clientX,y:e.clientY}),560)}; };
  return <section aria-label="World map">
    <div className="px-3 py-2 flex flex-wrap gap-1 items-center">
      <button aria-label="Toggle map layers" aria-pressed={showLayers} className={"btn "+(showLayers?"btn-on":"")} onClick={()=>setShowLayers(!showLayers)}>Layers</button>
      <button aria-label="Fit map" className="btn" onClick={fit}>Fit</button>
      <button aria-label="Zoom in" className="btn" onClick={()=>zoomBy(1.4)}>＋</button>
      <button aria-label="Zoom out" className="btn" onClick={()=>zoomBy(1/1.4)}>－</button>
      <button aria-label="Add route between two nodes" aria-pressed={!!routeFrom} className={`btn ${routeFrom?"btn-on":""}`}
        onClick={()=>{setRouteFrom(routeFrom?"":"__pick__");p.say(routeFrom?"Route mode off.":"Route mode: tap the first node, then the second.");}}>
        {routeFrom&&routeFrom!=="__pick__"?"Route: pick place":"＋ Route"}</button>
      <span className="text-xs text-[var(--dim)]">{zoomLabel} · drag a dot/star to pin it · long-press = summary</span>
    </div>
    {showLayers&&<div className="px-3 pb-2 space-y-1">
      {LAYER_GROUPS.map(([group,ls])=><div key={group} className="flex flex-wrap gap-1 items-center">
        <span className="text-xs font-bold w-16">{group}</span>
        {ls.map(([n,types])=><button key={n} aria-label={`Layer ${n}`} aria-pressed={!!p.layers[n]}
          title={types.map(t=>TYPE_DEFS[t]).join(" ")}
          className={`btn ${p.layers[n]?"btn-on":""}`} onClick={()=>p.setLayers({...p.layers,[n]:!p.layers[n]})}>{n}</button>)}
      </div>)}
      <div className="flex flex-wrap gap-1 items-center"><span className="text-xs font-bold w-16">Status</span>
        {STATUS_GROUPS.map(([n])=><button key={n} aria-label={`Show ${n}`} aria-pressed={!!p.statusGroups[n]}
          className={`btn ${p.statusGroups[n]?"btn-on":""}`} onClick={()=>p.setStatusGroups({...p.statusGroups,[n]:!p.statusGroups[n]})}>{n}</button>)}
      </div>
    </div>}
    <div className="px-3 pb-2 flex flex-wrap gap-1 items-center" aria-label="Highlight a chapter stretch of the trail">
      <span className="text-xs font-bold">Trail chapter:</span>
      <button aria-label="Highlight all chapters" aria-pressed={!highlightStage}
        className={`btn ${!highlightStage?"btn-on":""}`} onClick={()=>setHighlightStage("")}>All</button>
      {stages.filter((s,i)=>trail.some(r=>r.stage===s.stage)&&stages.findIndex(x=>x.stage===s.stage)===i)
        .map(s=>{const i=stages.indexOf(s);
        return <button key={s.id} aria-label={`Highlight ${s.title}`} aria-pressed={highlightStage===s.stage}
        className={`btn ${highlightStage===s.stage?"btn-on":""}`}
        style={highlightStage===s.stage?{background:STAGE_COLORS[i%STAGE_COLORS.length],borderColor:STAGE_COLORS[i%STAGE_COLORS.length]}:undefined}
        onClick={()=>setHighlightStage(highlightStage===s.stage?"":s.stage)}>{String(s.extra?.gateLabel??i+1)} {short(s.stage,22)}</button>;})}
    </div>
    <div className="relative mx-3 mb-3 rounded-2xl overflow-hidden border border-[var(--border)]" style={{background:"var(--chart)"}}>
      <svg ref={svgRef} role="application" aria-label="ILY world map" className="w-full block touch-none select-none"
        style={{height:"min(72vh,760px,max(350px,88vw))",minHeight:350,cursor:"grab"}}
        onWheel={e=>{ const w=toWorld(e.clientX,e.clientY); const kk=clamp(view.k*(e.deltaY<0?1.12:0.89),0.08,3);
          const rect=svgRef.current!.getBoundingClientRect();
          setView({k:kk,tx:e.clientX-rect.left-w.x*kk,ty:e.clientY-rect.top-w.y*kk}); }}
        onPointerDown={e=>{ (e.target as Element).setPointerCapture?.(e.pointerId);
          pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
          if(pointers.current.size===2){ const [a,b]=[...pointers.current.values()];
            gesture.current={mode:"pinch",sx:0,sy:0,ox:view.k,oy:0,moved:true,pinch:Math.hypot(a!.x-b!.x,a!.y-b!.y)}; return; }
          if(gesture.current.mode!=="node") gesture.current={mode:"pan",sx:e.clientX,sy:e.clientY,ox:view.tx,oy:view.ty,moved:false}; }}
        onPointerMove={e=>{ if(!pointers.current.has(e.pointerId))return;
          pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
          const g=gesture.current;
          if(g.mode==="pinch"&&pointers.current.size===2){ const [a,b]=[...pointers.current.values()];
            const d=Math.hypot(a!.x-b!.x,a!.y-b!.y); if(g.pinch) setView(v=>({...v,k:clamp(g.ox*d/g.pinch!,0.08,3)})); return; }
          if(Math.hypot(e.clientX-g.sx,e.clientY-g.sy)>5){ g.moved=true; clearTimeout(g.long); }
          if(g.mode==="pan"&&g.moved) setView(v=>({...v,tx:g.ox+(e.clientX-g.sx),ty:g.oy+(e.clientY-g.sy)}));
          if(g.mode==="node"&&g.id&&g.moved){ const w=toWorld(e.clientX,e.clientY);
            setDragPos(prev=>({...prev,[g.id!]:{x:Math.round(w.x),y:Math.round(w.y)}})); } }}
        onPointerUp={e=>{ pointers.current.delete(e.pointerId); const g=gesture.current; clearTimeout(g.long);
          if(g.mode==="node"&&g.id){ const r=p.all.find(x=>x.id===g.id);
            if(g.moved&&r&&dragPos[g.id]){ p.onMove({...r,x:dragPos[g.id]!.x,y:dragPos[g.id]!.y});
              setDragPos(prev=>{const n={...prev};delete n[g.id!];return n;}); }
            else if(r){ if(routeFrom==="__pick__"){setRouteFrom(r.id);p.say(`Route from ${r.title} — tap the destination place.`);}
              else if(routeFrom&&routeFrom!==r.id){p.onRoute(routeFrom,r.id);setRouteFrom("");}
              else p.onSelect(r.id); } }
          gesture.current={mode:"",sx:0,sy:0,ox:0,oy:0,moved:false}; }}
        onPointerCancel={e=>{pointers.current.delete(e.pointerId);gesture.current={mode:"",sx:0,sy:0,ox:0,oy:0,moved:false};}}>
        <defs><pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
          <path d="M60 0H0V60" fill="none" stroke="var(--border)" strokeWidth="0.6" opacity="0.4"/></pattern></defs>
        <g transform={`translate(${view.tx},${view.ty}) scale(${view.k})`}>
          <rect x={-600} y={-500} width={3400} height={3400} fill="url(#grid)"/>
          {/* Areas: disjoint territories, label in reserved top gutter */}
          {p.layers["Worlds"]&&Object.entries(AREA_RECTS).map(([name,rect],ai)=>{
            const rec=areas.find(a=>a.title===name); if(!rec||!visibleIds.has(rec.id)) return null;
            const color=AREA_COLORS[ai%AREA_COLORS.length]!;
            const dup=name==="The Dark Room";
            return <g key={name} opacity={highlightStage?0.6:1}>
              <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={34} fill={color} fillOpacity={0.10}
                stroke={color} strokeOpacity={0.75} strokeWidth={clamp(2.2*u,1.4,8)} pointerEvents="none"/>
              <text x={rect.x+26} y={rect.y+52} fontSize={clamp(13*u,11,40)} fill={color}
                className="font-atlas" fontStyle="italic" fontWeight={800} role="button" tabIndex={0}
                aria-label={`World ${name}. ${TYPE_DEFS["Area"]}${dup?" World and region are the same place in the data, drawn once.":""}`}
                onClick={()=>p.onSelect(rec.id)} onKeyDown={e=>{if(e.key==="Enter")p.onSelect(rec.id);}}
                style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10),cursor:"pointer"}}>
                {name}{dup?"  (= region)":""}</text>
            </g>; })}
          {/* Zones: one dashed boundary each, nested in exactly one Area;
              labels deferred until zoom (boundaries always visible) */}
          {p.layers["Regions"]&&Object.entries(ZONE_RECTS).map(([name,rect])=>{
            const rec=zones.find(z=>z.title===name); if(!rec||!visibleIds.has(rec.id)) return null;
            if(name==="The Dark Room") return null;
            return <g key={name} opacity={highlightStage?0.6:1}>
              <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={26} fill="var(--text)" fillOpacity={0.03}
                stroke="var(--dim)" strokeOpacity={0.8} strokeWidth={clamp(1.5*u,1,6)}
                strokeDasharray={`${clamp(9*u,4,30)} ${clamp(7*u,3,24)}`} pointerEvents="none"/>
              {k>=0.55&&<text x={rect.x+20} y={rect.y+clamp(28*u,18,80)} fontSize={clamp(11.5*u,10,44)}
                fill="var(--dim)" fontWeight={700} role="button" tabIndex={0}
                aria-label={`Region ${name}, inside ${ZONE_AREA[name]}. ${TYPE_DEFS["Zone"]}`}
                onClick={()=>p.onSelect(rec.id)} onKeyDown={e=>{if(e.key==="Enter")p.onSelect(rec.id);}}
                style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10),cursor:"pointer"}}>
                region: {name}</text>}
            </g>; })}
          {/* Single-destination areas as labelled insets inside the Heart */}
          {p.layers["Worlds"]&&Object.keys(INSET_AREAS).map(name=>{
            const rec=areas.find(a=>a.title===name); const d=dests.find(d=>d.area===name);
            if(!rec||!d||!visibleIds.has(rec.id)) return null; const q=pos(d);
            return <g key={name} opacity={highlightStage?0.6:1}>
              {k>=0.8&&<text x={q.x-58} y={q.y-58} textAnchor="end" fontSize={clamp(10.5*u,9,40)} fill="var(--accent)"
                fontStyle="italic" fontWeight={700} role="button" tabIndex={0}
                aria-label={`Inset world ${name}, inside Inside the Heart. ${TYPE_DEFS["Area"]}`}
                onClick={()=>p.onSelect(rec.id)} onKeyDown={e=>{if(e.key==="Enter")p.onSelect(rec.id);}}
                style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10),cursor:"pointer"}}>
                {name} (inset)</text>}
            </g>; })}
          {/* Unplaced tray: orphans outside every territory */}
          <g>
            <rect x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx={26} fill="var(--surface)"
              fillOpacity={0.55} stroke="var(--dim)" strokeOpacity={0.7}
              strokeWidth={clamp(1.5*u,1,6)} strokeDasharray={`${clamp(8*u,4,28)} ${clamp(6*u,3,22)}`} pointerEvents="none"/>
            <text x={TRAY.x+26} y={TRAY.y+48} fontSize={clamp(12*u,10,36)}
              fill="var(--dim)" fontWeight={800} pointerEvents="none"
              style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>
              Systems &amp; retention tray — menu ★/📖 · quiz/coupons · optional chapters · unplaced</text>
            {[["optional proposed chapters (Tier 2 hub — never block Cut Line A/B)",TRAY.y+192],
              ["quiz questions (retention loop)",1745],["coupon pile (retention loop)",1945]].map(([label,y])=>
              <text key={label as string} x={TRAY.x+26} y={y as number} fontSize={clamp(11*u,9,34)}
                fill="var(--dim)" fontWeight={700} pointerEvents="none"
                style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>{label}</text>)}
          </g>
          {/* THE TRAIL: one continuous path START → END. Each segment is
              coloured by the stage you are in while walking it, so the
              colour changes exactly at the next stage's gate star and
              consecutive stages join with no gap. Chevrons show the
              direction of travel. */}
          {p.layers["Chapters"]&&trail.length>1&&<g aria-label="Journey trail">
            {/* casing under the whole trail */}
            <path d={trailPts.slice(0,-1).map((_,i)=>segPath(i)).join(" ")} fill="none"
              stroke="var(--bg)" strokeWidth={clamp(15*u,10,58)} strokeLinecap="round"
              opacity={0.85} pointerEvents="none"/>
            {trail.slice(0,-1).map((r,i)=>{ const active=!highlightStage||highlightStage===r.stage;
              return <path key={`trail-${r.id}-${trail[i+1]!.id}`} d={segPath(i)} fill="none"
                stroke={stageColor(r.stage)} strokeLinecap="round" pointerEvents="none"
                strokeWidth={clamp((highlightStage===r.stage?12:8.5)*u,6,44)}
                opacity={active?(highlightStage?0.95:0.62):0.13}/>; })}
            {/* dashed centreline, like a footpath */}
            <path d={trailPts.slice(0,-1).map((_,i)=>segPath(i)).join(" ")} fill="none"
              stroke="#fff" strokeWidth={clamp(1.6*u,1,6)} strokeLinecap="round"
              strokeDasharray={`${clamp(7*u,4,26)} ${clamp(9*u,5,32)}`}
              opacity={highlightStage?0.35:0.75} pointerEvents="none"/>
            {/* direction chevrons on longer steps */}
            {trail.slice(0,-1).map((r,i)=>{ const a=trailPts[i]!, b=trailPts[i+1]!;
              const len=Math.hypot(b.x-a.x,b.y-a.y); if(len<105) return null;
              const ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
              const s=clamp(7*u,5,26), active=!highlightStage||highlightStage===r.stage;
              return <path key={`chev-${r.id}`} pointerEvents="none" opacity={active?0.95:0.15}
                transform={`translate(${(a.x+b.x)/2},${(a.y+b.y)/2}) rotate(${ang})`}
                d={`M${-s*0.7},${-s} L${s*0.8},0 L${-s*0.7},${s} L${-s*0.1},0 Z`}
                fill="#fff" stroke={stageColor(r.stage)} strokeWidth={clamp(1.2*u,0.8,4)}/>; })}
            {/* fork loop: branch scenes leave at the crossroad and merge back */}
            {p.edges.filter(e=>e.kind==="branch-of").map(e=>{
              const fork=p.all.find(r=>r.id===e.fromId), br=p.all.find(r=>r.id===e.toId);
              const mergeEdge=p.edges.find(x=>(x.kind==="merges-into"||x.kind==="route-to")&&x.fromId===e.toId);
              const merge=mergeEdge?p.all.find(r=>r.id===mergeEdge.toId):undefined;
              if(!fork||!br||!merge) return null;
              const active=!highlightStage||highlightStage===br.stage;
              return <g key={`branch-${e.id}`} opacity={active?1:0.15} pointerEvents="none">
                <path d={curveThrough([pos(fork),pos(br),pos(merge)])} fill="none"
                  stroke="var(--gold)" strokeWidth={clamp(5*u,4,20)} strokeLinecap="round"
                  strokeDasharray={`${clamp(9*u,5,32)} ${clamp(7*u,4,26)}`} opacity={0.9}/>
                {k>=0.3&&<text x={pos(br).x} y={pos(br).y+(pos(br).y<pos(fork).y?-clamp(16*u,11,56):clamp(24*u,16,84))}
                  textAnchor="middle" fontSize={clamp(11*u,9,40)} fill="var(--gold)" fontWeight={700}
                  style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>
                  {e.label||br.title}</text>}
              </g>; })}
            {/* deferred spur: dashed, off the main trail */}
            {spur.length>0&&(()=>{ const first=spur[0]!;
              const anchor=[...trail].reverse().find(r=>r.order<first.order&&r.type==="Destination");
              if(!anchor) return null;
              const pts=[pos(anchor),...spur.map(r=>pos(r))];
              const active=!highlightStage||highlightStage===first.stage;
              return <g opacity={active?0.85:0.15} pointerEvents="none">
                <path d={curveThrough(pts)} fill="none" stroke="var(--dim)"
                  strokeWidth={clamp(5*u,4,20)} strokeLinecap="round"
                  strokeDasharray={`${clamp(10*u,6,36)} ${clamp(8*u,5,30)}`}/>
                {k>=0.4&&<text x={pos(first).x} y={pos(first).y-clamp(30*u,20,104)} textAnchor="middle"
                  fontSize={clamp(11*u,9,40)} fill="var(--dim)" fontWeight={700}
                  style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>
                  deferred spur</text>}
              </g>; })()}
            {/* START / END */}
            {(()=>{ const a=trailPts[0]!, b=trailPts[1]!;
              const dx=a.x-b.x, dy=a.y-b.y, len=Math.hypot(dx,dy)||1;
              const sx=a.x+dx/len*98, sy=a.y+dy/len*98;
              const z=trailPts[trailPts.length-1]!, y=trailPts[trailPts.length-2]!;
              const ex=z.x+(z.x-y.x)/(Math.hypot(z.x-y.x,z.y-y.y)||1)*98;
              const ey=z.y+(z.y-y.y)/(Math.hypot(z.x-y.x,z.y-y.y)||1)*98;
              const pill=(x:number,yy:number,label:string,fill:string)=>
                <g key={label} transform={`translate(${x},${yy})`} pointerEvents="none">
                  <rect x={-clamp(30*u,22,110)} y={-clamp(13*u,10,48)}
                    width={clamp(60*u,44,220)} height={clamp(26*u,20,96)}
                    rx={clamp(13*u,10,48)} fill={fill} stroke="var(--bg)"
                    strokeWidth={clamp(2*u,1,7)}/>
                  <text textAnchor="middle" dy={clamp(4.5*u,3.5,17)} fontSize={clamp(12*u,10,44)}
                    fill="#fff" fontWeight={800} letterSpacing={1}>{label}</text>
                </g>;
              return <>{pill(sx,sy,"START",stageColor(trail[0]!.stage))}
                {pill(ex,ey,"END ★",stageColor(trail[trail.length-1]!.stage))}</>; })()}
            {/* stage gates: numbered badge beside the first star of each
                stage, where the trail colour changes */}
            {stages.filter((s,i)=>visibleIds.has(s.id)&&stages.findIndex(x=>x.stage===s.stage)===i).map(s=>{ const i=stages.indexOf(s);
              const gate=trail.find(r=>r.stage===s.stage); if(!gate) return null;
              const q=pos(gate), color=STAGE_COLORS[i%STAGE_COLORS.length]!;
              const active=!highlightStage||highlightStage===s.stage;
              /* badge sits south of the gate star (labels are north),
               * except stage 5 whose gate is on the right edge */
              const off=q.x>1300?{x:94,y:0}:{x:0,y:94};
              const gateLabel=String(s.extra?.gateLabel??i+1);
              return <g key={s.id} opacity={active?1:0.18}>
                <line x1={q.x} y1={q.y} x2={q.x+off.x} y2={q.y+off.y} stroke={color}
                  strokeWidth={clamp(2.4*u,1.4,9)} strokeDasharray="3 4" pointerEvents="none"/>
                <g transform={`translate(${q.x+off.x},${q.y+off.y})`} role="button" tabIndex={0}
                  aria-label={`Chapter gate ${gateLabel}: ${s.stage} (${s.role||"chapter"}), begins at ${gate.title}. ${TYPE_DEFS["Stage"]}`}
                  onClick={()=>{p.onSelect(s.id);setHighlightStage(highlightStage===s.stage?"":s.stage);}}
                  onKeyDown={e=>{if(e.key==="Enter"){p.onSelect(s.id);setHighlightStage(s.stage);}}}
                  style={{cursor:"pointer"}}>
                  <circle r={clamp(13*u,9,46)} fill={color} stroke="var(--bg)" strokeWidth={clamp(2*u,1,7)}
                    strokeDasharray={s.status==="deferred"?"4 3":"none"}/>
                  <text textAnchor="middle" dy={clamp(3.6*u,3,14)} fontSize={clamp(10.5*u,8.5,38)}
                    fill="#fff" fontWeight={800} pointerEvents="none">{gateLabel}</text>
                  {k>=0.55&&<text textAnchor="middle" y={clamp(24*u,17,88)} fontSize={clamp(11.5*u,10,42)}
                    fill={color} fontWeight={700} pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>
                    {gateLabel} · {s.stage}</text>}
                </g>
              </g>; })}
          </g>}
          {/* Shortcut/other relationships; branch loop drawn with the trail */}
          {p.edges.filter(e=>!["contains","precedes","beat-sequence","branch-of","merges-into"].includes(e.kind)
            &&(e.kind!=="route-to"||[e.fromId,e.toId].some(id=>{const r=p.all.find(x=>x.id===id);
              return r&&(r.extra?.offTrail===true||r.extra?.optional===true||r.type==="System");}))
            &&visibleIds.has(e.fromId)&&visibleIds.has(e.toId)&&
            (e.kind==="shortcut-to"||e.kind==="route-to"||k>=0.75||e.fromId===p.selectedId||e.toId===p.selectedId))
            .map(e=>{ const a=p.all.find(r=>r.id===e.fromId),b=p.all.find(r=>r.id===e.toId);
              if(!a||!b)return null; const pa=pos(a),pb=pos(b);
              return <line key={e.id} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} pointerEvents="none"
                stroke="var(--dim)" strokeWidth={clamp(1*u,0.8,7)}
                strokeDasharray={e.kind==="shortcut-to"||e.kind==="route-to"?`${clamp(7*u,3,24)} ${clamp(6*u,3,20)}`:"none"}
                opacity={0.45}/>; })}
          {/* Nodes, smallest last so destinations stay on top */}
          {[...nodeRecords].sort((a,b)=>(a.type==="Destination"?1:0)-(b.type==="Destination"?1:0))
            .map(r=>{ const m=statusMeta(r.status),pt=pos(r),sel=p.selectedId===r.id;
              const planned=isPlanned(r.status)||r.status==="deferred";
              const di=dests.findIndex(d=>d.id===r.id);
              return <g key={r.id} transform={`translate(${pt.x},${pt.y})`} role="button" tabIndex={0}
                opacity={dimmed(r)?0.22:1}
                aria-label={`${displayType(r.type)} ${r.title}, ${r.status}. ${TYPE_DEFS[r.type]??""}`}
                onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(r.id);}}}
                onContextMenu={e=>{e.preventDefault();setTooltip({r,x:e.clientX,y:e.clientY});}}
                onPointerDown={nodeDown(r)} style={{cursor:"pointer"}}>
                {/* generous invisible tap target */}
                <circle r={Math.max(destR,clamp(16*u,12,58))} fill="transparent"/>
                {r.type==="Destination"&&<>
                  <circle r={destR} fill={m.color} fillOpacity={0.95}
                    stroke={sel?"var(--text)":"var(--bg)"} strokeWidth={clamp((sel?3.4:1.8)*u,1.2,11)}/>
                  <text textAnchor="middle" dy={destR*0.42} fontSize={destR*1.25} fill="var(--bg)"
                    fontWeight={800} pointerEvents="none">★</text>
                  {planned&&<circle r={destR*1.35} fill="none" stroke={m.color}
                    strokeWidth={clamp(2*u,1,7)} strokeDasharray="5 4" pointerEvents="none"/>}
                  {<text textAnchor="middle"
                    y={k<0.28&&di%2===1?destR+clamp(15*u,10,52):-(destR+clamp(7*u,5,24))}
                    fontSize={clamp((k<0.28?7.6:k<0.55?9.5:11.5)*u,7.5,42)} fill="var(--text)" fontWeight={700} pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3.4*u,2,12)}}>
                    {k<0.28?short(r.title,9):k<0.55?short(r.title,13):r.title}</text>}
                </>}
                {(r.type==="Scene"||r.type==="Connector Scene")&&<>
                  <circle r={sceneR} fill={planned?"none":m.color} fillOpacity={0.95}
                    stroke={sel?"var(--text)":m.color} strokeWidth={clamp((sel?3:1.8)*u,1,10)}
                    strokeDasharray={planned?"4 3":"none"}/>
                  {k>=0.8&&<text textAnchor="middle" y={sceneR+clamp(13*u,9,46)} fontSize={clamp(10.5*u,9,38)}
                    fill="var(--text)" pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>{short(r.title,26)}</text>}
                </>}
                {r.type==="Crossroad"&&<>
                  <path d={`M0 ${-crossR} L${crossR} 0 L0 ${crossR} L${-crossR} 0 Z`} fill="var(--gold)"
                    stroke={sel?"var(--text)":"var(--bg)"} strokeWidth={clamp(2*u,1,7)}/>
                  {k>=0.3&&<text textAnchor="middle" y={crossR+clamp(15*u,10,54)} fontSize={clamp(11*u,9,40)}
                    fill="var(--gold)" fontWeight={700} pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>fork</text>}
                </>}
                {r.type==="Beat"&&<circle r={beatR} fill={m.color} fillOpacity={0.9}
                  stroke={sel?"var(--text)":"none"} strokeWidth={clamp(2*u,1,7)}/>}
                {r.type==="Checkpoint"&&<>
                  <circle r={badgeR} fill="var(--gold)" stroke={sel?"var(--text)":"var(--bg)"}
                    strokeWidth={clamp(1.8*u,1,7)}/>
                  <text textAnchor="middle" dy={badgeR*0.45} fontSize={badgeR*1.3} fill="#3a2a00"
                    fontWeight={800} pointerEvents="none">⚑</text></>}
                {(r.type==="System"||(r.type==="Stage"&&r.extra?.optional===true))&&<>
                  <rect x={-72} y={-19} width={144}
                    height={38} rx={19}
                    fill={r.type==="System"?"var(--accent)":"var(--surface)"}
                    fillOpacity={r.type==="System"?0.92:1}
                    stroke={sel?"var(--text)":m.color} strokeWidth={clamp(2*u,1,7)}
                    strokeDasharray={planned?"5 4":"none"}/>
                  <text textAnchor="middle" dy={4.5} fontSize={13}
                    fill={r.type==="System"?"var(--on-accent)":"var(--text)"} fontWeight={800} pointerEvents="none">
                    {r.id==="system-diegetic-menu"?"☰ ★ 📖 menu":r.id==="system-retention-loop"?"♥ quiz · coupons · log"
                      :short(r.title.replace(/^(Stage|Transit) [0-9][A-Z]? — /,""),19)}</text>
                  {k>=0.55&&<text textAnchor="middle" y={34} fontSize={12}
                    fill="var(--dim)" pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>
                    {r.type==="System"?"system":`${r.role} · ${r.status}`}</text>}
                </>}
                {!["Destination","Scene","Connector Scene","Crossroad","Beat","Checkpoint","System","Stage"].includes(r.type)&&<>
                  <rect x={-badgeR*0.85} y={-badgeR*0.85} width={badgeR*1.7} height={badgeR*1.7} rx={badgeR*0.45}
                    fill="var(--surface)" stroke={sel?"var(--text)":m.color} strokeWidth={clamp(1.8*u,1,7)}/>
                  <text textAnchor="middle" dy={badgeR*0.42} fontSize={badgeR*1.15} fill={m.color}
                    fontWeight={800} pointerEvents="none">
                    {r.type==="State"?"◈":r.type==="Item"?"◆":r.type==="Route"?"→":m.shape}</text>
                  {k>=1.1&&<text textAnchor="middle" y={badgeR+clamp(13*u,9,46)} fontSize={clamp(10*u,9,36)}
                    fill="var(--text)" pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>{short(r.title,24)}</text>}
                </>}
              </g>; })}
        </g>
      </svg>
      {/* minimap: the trail + stars, tap to refit */}
      <svg aria-label="Map overview, tap to fit" className="absolute bottom-2 right-2 rounded-lg border border-[var(--border)]"
        style={{width:150,height:110,background:"var(--surface)",opacity:0.94,cursor:"pointer"}}
        viewBox="0 0 1620 2180" onClick={fit}>
        <polyline points={trailPts.map(q=>`${q.x},${q.y}`).join(" ")} fill="none"
          stroke="var(--accent)" strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" opacity={0.55}/>
        {p.all.filter(r=>["Destination","Scene","Crossroad"].includes(r.type)).map(r=>{const q=pos(r);
          return <circle key={r.id} cx={q.x} cy={q.y} r={r.type==="Destination"?30:12}
            fill={r.type==="Crossroad"?"var(--gold)":statusMeta(r.status).color}/>;})}
      </svg>
      {tooltip&&<div role="tooltip" className="fixed z-50 card max-w-72 shadow-xl" style={{left:Math.min(tooltip.x,innerWidth-300),top:Math.max(70,tooltip.y-90)}}>
        <b className="font-atlas">{tooltip.r.title}</b> <span className="text-xs text-[var(--dim)]">{displayType(tooltip.r.type)}</span>
        <p className="text-xs text-[var(--dim)]">{TYPE_DEFS[tooltip.r.type]}</p>
        <div><StatusChip status={tooltip.r.status}/></div>
        <p className="text-xs mt-1">{tooltip.r.summary.slice(0,240)}</p>
        <div className="flex gap-2 mt-2"><button aria-label="Open record from tooltip" className="btn btn-on"
          onClick={()=>{p.onSelect(tooltip.r.id);setTooltip(null);}}>Open</button>
        <button aria-label="Close tooltip" className="btn" onClick={()=>setTooltip(null)}>Close</button></div>
      </div>}
    </div>
    <p className="px-3 pb-4 text-xs text-[var(--dim)]">
      Follow the trail from <b>START</b> to <b>END</b> — chevrons show direction, and the colour changes at each
      <b>chapter gate</b> (T0 Transit 0 → S1 Stage 1 Surgery → T1 Transit 1 → 2A house → 3A terrarium, then dashed
      placeholder gates 6–8) where one chapter joins the next. Calm <b>Transits</b> (A-side) alternate with active
      <b>Stages</b> (B-side). ★ = <b>Place</b> · small dot on the trail between stars = <b>Moment</b> · gold diamond =
      Transit 1 fork (1A rose → Stage 2A, 1B pearl → Stage 2B, no forced merge) · dashed grey spur =
      deferred Spine Zone, off the main trail · ⚑ = checkpoint · tiny ticks around a moment dot (zoom in) =
      <b>Interactions</b> · ◈/◆ badges = states/items. Below the territories, the <b>systems tray</b> holds the
      diegetic menu (★/📖), the retention loop (quiz grid + coupon pile) and optional proposed chapters.
      Big tinted territory = <b>World</b>, dashed sub-region = <b>Region</b>,
      all inside the one <b>Dimension</b> — the trail crosses their borders as the journey moves between places.
      Hollow dashed = planned. Layout checks {layoutValidation(p.all,p.edges).filter(c=>c.ok).length}/{layoutValidation(p.all,p.edges).length} pass (details in “How to read”). {nodeRecords.length} nodes drawn at this zoom.</p>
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
        {head("Title","title")}{head("Type","type")}{head("Role","role")}{head("Path","stage")}{head("Status","status")}
        {head("Taps","minTaps")}{head("Actions","minActions")}{head("Verification","verification")}{head("Updated","updatedAt")}</tr></thead>
      <tbody>{rows.slice(0,600).map(r=><tr key={r.id} onClick={()=>p.onSelect(r.id)}
        className={`border-b border-[var(--border)]/50 cursor-pointer ${p.selectedId===r.id?"bg-[var(--surface2)]":""}`}>
        <td className="p-2"><input type="checkbox" aria-label={`Select ${r.title}`} checked={p.checked.has(r.id)}
          onClick={e=>e.stopPropagation()} onChange={e=>{const n=new Set(p.checked);
            e.target.checked?n.add(r.id):n.delete(r.id); p.setChecked(n);}}/></td>
        <td className="p-2"><b className="font-atlas">{r.title}</b><div className="mono text-[11px] text-[var(--dim)]">{r.id}</div></td>
        <td className="p-2" title={TYPE_DEFS[r.type]}>{displayType(r.type)}</td><td className="p-2 text-xs">{r.role||"—"}</td><td className="p-2 text-xs">{pathOf(r,p.byId)}</td>
        <td className="p-2"><StatusChip status={r.status}/></td>
        <td className="p-2 mono">{r.minTaps??"—"}</td><td className="p-2 mono">{r.minActions??"—"}</td>
        <td className="p-2 text-xs max-w-44">{r.verification.slice(0,80)}</td>
        <td className="p-2 text-xs">{r.updatedAt?new Date(r.updatedAt).toLocaleDateString():"—"}</td></tr>)}</tbody>
    </table></div>
    {rows.length>600&&<p className="text-xs mt-2">Showing first 600 of {rows.length} — narrow the filters.</p>}
  </section>;
}

/* ---------------- Tree ---------------- */
function TreeView(p:{records:Rec[];all:Rec[];selectedId:string;onSelect:(id:string)=>void}){
  const [open,setOpen]=useState<Set<string>>(new Set(p.all.filter(r=>["Area","Zone","Stage"].includes(r.type)).map(r=>r.id)));
  const shown=new Set(p.records.map(r=>r.id));
  const byTitle=(t:string,type:string)=>p.all.find(r=>r.title===t&&r.type===type)?.id??"";
  /* Canonical place hierarchy: Area > Zone > Destination > Scene > Beat.
   * Stages are chapter paths (roots), inset areas sit in the Heart-Seed
   * zone, orphans root in the Unplaced tray. Stored parents preserved. */
  const dupZoneIds=new Set(p.all.filter(r=>r.type==="Zone"&&
    p.all.some(a=>a.type==="Area"&&a.title===r.title)).map(r=>r.id));
  const effParent=(r:Rec):string=>{
    if(r.type==="Destination"){ const zid=byTitle(r.zone,"Zone");
      return (zid&&dupZoneIds.has(zid)?byTitle(r.zone,"Area"):zid)||r.parentId; }
    if(r.type==="Stage") return r.extra?.optional===true?r.parentId:"";
    if(r.type==="Area"&&INSET_AREAS[r.title]) return byTitle("Heart-Seed & Tiny House","Zone");
    if(r.type==="Zone") return byTitle(broadAreaOf(r),"Area")||r.parentId;
    return r.parentId; };
  const children=(id:string)=>p.all.filter(r=>effParent(r)===id&&shown.has(r.id)&&!dupZoneIds.has(r.id)).sort((a,b)=>a.order-b.order);
  const roots=p.all.filter(r=>!effParent(r)&&shown.has(r.id)&&!dupZoneIds.has(r.id)).sort((a,b)=>a.order-b.order);
  const rollup=(r:Rec):string=>{ const kids=p.all.filter(x=>effParent(x)===r.id);
    if(!kids.length) return ""; const impl=kids.filter(k=>isImplemented(k.status)).length;
    return `${impl}/${kids.length} impl`; };
  const render=(r:Rec,depth:number):React.ReactNode=>{ const kids=children(r.id); const isOpen=open.has(r.id);
    return <div key={r.id} style={{marginLeft:depth*16}}>
      <div className={`flex items-center gap-1 py-1 rounded ${p.selectedId===r.id?"bg-[var(--surface2)]":""}`}>
        {kids.length?<button aria-label={`${isOpen?"Collapse":"Expand"} ${r.title}`} className="w-8"
          onClick={()=>{const n=new Set(open); isOpen?n.delete(r.id):n.add(r.id); setOpen(n);}}>{isOpen?"▾":"▸"}</button>
          :<span className="w-8 text-center text-[var(--dim)]">·</span>}
        <button aria-label={`Open ${r.title}`} className="text-left flex-1 min-w-0" onClick={()=>p.onSelect(r.id)}>
          <span style={{color:statusMeta(r.status).color}}>{statusMeta(r.status).shape}</span>{" "}
          <b className={depth<3?"font-atlas":""}>{r.title}</b>{" "}
          <span className="text-xs text-[var(--dim)]" title={TYPE_DEFS[r.type]}>{displayType(r.type)} · {r.status}{rollup(r)?` · ${rollup(r)}`:""}
          {r.minTaps!=null?` · ${r.minTaps} taps`:""}</span></button>
      </div>
      {isOpen&&kids.map(k=>render(k,depth+1))}
    </div>; };
  return <section aria-label="Hierarchy tree" className="px-3 pb-6">
    <p className="text-xs text-[var(--dim)] pt-2">Dimension (all of ILY) › World (territory) › Region (sub-place) › Chapter (trail stretch, not a place) ›
      Place ★ › Moment (small dot between places) › Interaction (one tap/step). Chapters alternate calm Transit (A-side) and active Stage (B-side);
      systems (diegetic menu, retention loop) root separately with quiz/coupons and optional chapters nested under them.</p>
    <div className="flex gap-2 py-2">
      <button aria-label="Expand all" className="btn" onClick={()=>setOpen(new Set(p.all.map(r=>r.id)))}>Expand all</button>
      <button aria-label="Collapse to worlds" className="btn"
        onClick={()=>setOpen(new Set(p.all.filter(r=>["Area","Zone"].includes(r.type)).map(r=>r.id)))}>Collapse</button>
    </div>
    <div className="py-1"><b className="font-atlas text-[var(--accent)]">✦ Dimension — ILY</b>
      <span className="text-xs text-[var(--dim)]"> everything below lives inside it</span></div>
    {roots.map(r=>render(r,1))}
    {!roots.length&&<p className="text-sm text-[var(--dim)]">No root records match the filters.</p>}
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
    <div className="card md:col-span-2"><h3 className="font-atlas font-bold mb-2">Chapter tap totals (audited minima)</h3>
      <table className="w-full text-sm"><tbody>{stages.map(s=><tr key={s.id} className="border-b border-[var(--border)]/50">
        <td className="py-1"><button aria-label={`Open ${s.title}`} className="underline decoration-dotted text-left" onClick={()=>p.onSelect(s.id)}>{s.title}</button></td>
        <td className="text-xs">{s.role||"—"}</td><td className="mono">{s.minTaps??"needs-audit"} taps</td><td className="mono">{s.minActions??"—"} actions</td>
        <td><StatusChip status={s.status}/></td></tr>)}</tbody></table>
      <p className="text-xs text-[var(--dim)] mt-2">Branch check: Transit 1A rose = 160 taps to Stage 2A (18+36+30+1 fork+50 branch+24 arrival resolve+1 house);
      Transit 1B pearl now diverges to Stage 2B via its own arrival resolve — no forced merge. Cut Line A: Transit 0 → Stage 1 → 1A → 2A → 3A + ★/📖 + Endless Garden hub;
      Cut Line B adds 1B → 2B. Optional chapters attach to the Tier 2 Star Map and never block either cut line.</p></div>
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
        :<span className="text-sm">Delete Puzzle/Message records that restate their Moment, Route records that restate
          route lines, and contains edges that restate parents? Puzzle gates/tone merge into the Moment first.{" "}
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
  return <section aria-label="Chapter audit" className="px-3 pb-6 space-y-4">
    <p className="text-xs text-[var(--dim)]">Each chapter is a stretch of the journey (a path through places, not a place itself):
      its moments are the playable screens along that stretch, its interactions the individual taps inside them.</p>
    {stages.map(s=>{ const inChapter=(r:Rec)=>r.extra?.chapterId?r.extra.chapterId===s.id:r.stage===s.stage;
      const scenes=p.records.filter(r=>inChapter(r)&&["Scene","Crossroad","Connector Scene"].includes(r.type))
        .sort((a,b)=>a.order-b.order);
      const beats=p.records.filter(r=>inChapter(r)&&r.type==="Beat");
      return <div key={s.id} className="card">
        <h3 className="font-atlas text-lg font-bold"><button aria-label={`Open ${s.title}`} className="underline decoration-dotted"
          onClick={()=>p.onSelect(s.id)}>{s.title}</button>
          <span className="text-sm font-normal text-[var(--dim)]"> · role {s.role||"—"} · {s.status} · {scenes.length} moments · {beats.length} interactions ·
          min {s.minTaps??"needs-audit"} taps / {s.minActions??"—"} actions</span></h3>
        <p className="text-sm mt-1">{s.summary}</p>
        {s.entryGate&&<p className="text-xs mt-1"><b>Entry:</b> {s.entryGate}</p>}
        {s.completionGate&&<p className="text-xs"><b>Completion:</b> {s.completionGate}</p>}
        {s.failure&&<p className="text-xs"><b>Failure/retry:</b> {s.failure}</p>}
        {s.persistence&&<p className="text-xs"><b>Persistence:</b> {s.persistence}</p>}
        {s.notes&&<p className="text-xs text-[var(--gold)]"><b>Authored vs implemented:</b> {s.notes}</p>}
        <div className="overflow-x-auto mt-2"><table className="w-full text-sm min-w-[620px]"><thead><tr className="text-left">
          <th className="p-1">Moment</th><th className="p-1">Interactions (min taps)</th><th className="p-1">Status</th><th className="p-1">Verification</th></tr></thead>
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
  onApplySpec:()=>void;views:any[];saveView:(n:string)=>void;loadView:(c:string)=>void;deleteView:(id:string)=>void}){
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
  onDeleteEdge:(id:string)=>void;stageMode:boolean;say:(m:string)=>void}){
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
    className="fixed inset-x-0 bottom-0 z-40 max-h-[82vh] overflow-auto bg-[var(--surface)] border-t-2 border-[var(--accent)] p-4 pb-safe
      lg:sticky lg:top-36 lg:inset-x-auto lg:bottom-auto lg:w-[430px] lg:max-h-[calc(100vh-160px)] lg:border lg:rounded-2xl lg:m-3 lg:shrink-0">
    <div className="flex items-start gap-2">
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
        <StatusChip status={draft.status}/></div>
      <button aria-label="Close inspector" className="btn" onClick={p.onClose}>✕</button>
    </div>
    <div className="grid grid-cols-2 gap-2 mt-3">
      <div className="col-span-2"><label className="lbl" htmlFor="f-title">Title</label>
        <input {...FIELDS.upsertRecord.record.title} id="f-title" aria-label="Title" className="inp w-full" value={draft.title} onChange={e=>set("title",e.target.value)}/></div>
      <div><label className="lbl" htmlFor="f-type">Type</label>
        <select id="f-type" aria-label="Type" className="inp w-full" value={draft.type} onChange={e=>set("type",e.target.value)}>
          {TYPES.map(t=><option key={t} value={t}>{displayType(t)}</option>)}</select></div>
      <div><label className="lbl" htmlFor="f-status">Status</label>
        <select id="f-status" aria-label="Status" className="inp w-full" value={draft.status} onChange={e=>set("status",e.target.value)}>
          {STATUSES.map(s=><option key={s}>{s}</option>)}</select></div>
      <div><label className="lbl" htmlFor="f-role">Role (≠ world, ≠ order)</label>
        <select id="f-role" aria-label="Role" className="inp w-full" value={draft.role} onChange={e=>set("role",e.target.value)}>
          <option value="">— none —</option>{ROLES.map(r=><option key={r}>{r}</option>)}</select></div>
      <div className="col-span-2"><label className="lbl" htmlFor="f-parent">Parent (reparent)</label>
        <select id="f-parent" aria-label="Parent record" className="inp w-full" value={draft.parentId} onChange={e=>set("parentId",e.target.value)}>
          <option value="">— none —</option>
          {p.records.filter(r=>r.id!==draft.id).sort((a,b)=>a.order-b.order).map(r=>
            <option key={r.id} value={r.id}>{displayType(r.type)}: {r.title}</option>)}</select></div>
      {([["area","World"],["zone","Region"],["stage","Chapter"],["destination","Place"],["scene","Moment"]] as [keyof Rec,string][]).map(([k,label])=>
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
      <div><label className="lbl" htmlFor="f-x">Map x</label>
        <input id="f-x" aria-label="Map x" type="number" className="inp w-full" value={Math.round(draft.x)}
          onChange={e=>set("x",Number(e.target.value))}/></div>
      <div><label className="lbl" htmlFor="f-y">Map y</label>
        <input id="f-y" aria-label="Map y" type="number" className="inp w-full" value={Math.round(draft.y)}
          onChange={e=>set("y",Number(e.target.value))}/></div>
      <div className="col-span-2 text-xs text-[var(--dim)]">
        {draft.extra?.manual===true&&draft.extra?.manualLayout===LAYOUT_VERSION
          ?<>Pinned where you dragged it. <button aria-label="Reset to auto-layout position" className="underline"
              onClick={()=>set("extra",{...draft.extra,manual:false})}>Reset to auto-layout</button> (then Save)</>
          :<>Positioned by auto-layout on the trail. Drag it on the map to pin it (pins from the old pre-trail layout no longer apply).</>}
      </div>
      <div className="col-span-2"><label className="lbl" htmlFor="f-tags">Tags (comma separated)</label>
        <input id="f-tags" aria-label="Tags" className="inp w-full" value={draft.tags.join(", ")}
          onChange={e=>set("tags",e.target.value.split(",").map(s=>s.trim()).filter(Boolean))}/></div>
    </div>
    <div className="space-y-2 mt-2">
      {field("Summary / purpose","summary",3)}{field("Entry gate","entryGate")}{field("Completion gate","completionGate")}
      {field("Variable taps/actions","variable")}{field("Duration estimate","duration",1)}
      {field("Failure / retry","failure")}{field("Persistence / resume","persistence")}
      {field("Rewards / items / states written","rewards")}{field("Dependencies","dependencies")}
      {field("Source / evidence","source")}{field("Verification status","verification")}
      {field("Notes","notes",3)}
    </div>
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
    <h3 className="font-atlas font-bold mt-4">Add related</h3>
    <div className="flex flex-wrap gap-1 mt-1">
      {TEMPLATES.map(t=><button key={t.name} aria-label={`Add child ${t.name}`} className="btn"
        onClick={()=>{const r=t.make(draft); p.onSave(r);}}>+ {t.name.replace("New ","")} child</button>)}
      <button aria-label="Add sibling" className="btn" onClick={()=>addRelated(draft.type,false)}>+ Sibling</button>
      <button aria-label="Add state here" className="btn" onClick={()=>addRelated("State",true)}>+ State</button>
      <button aria-label="Add item here" className="btn" onClick={()=>addRelated("Item",true)}>+ Item</button>
    </div>
    {parent&&<p className="text-sm mt-3">Parent: <button aria-label={`Open parent ${parent.title}`}
      className="underline decoration-dotted" onClick={()=>p.onSelect(parent.id)}>{parent.title}</button></p>}
    {!!children.length&&<><h3 className="font-atlas font-bold mt-3">Children ({children.length})</h3>
      <ul className="text-sm space-y-1">{children.map(c=><li key={c.id}>
        <button aria-label={`Open child ${c.title}`} className="underline decoration-dotted text-left"
          onClick={()=>p.onSelect(c.id)}>{c.title}</button>
        <span className="text-xs text-[var(--dim)]"> {displayType(c.type)} · {c.status}{c.minTaps!=null?` · ${c.minTaps} taps`:""}</span></li>)}</ul></>}
    <h3 className="font-atlas font-bold mt-4">Relationships</h3>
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
    </div>
    <p className="text-xs text-[var(--dim)] mt-3">Created {draft.createdAt?new Date(draft.createdAt).toLocaleString():"—"} ·
      Updated {draft.updatedAt?new Date(draft.updatedAt).toLocaleString():"—"}</p>
  </aside>;
}
