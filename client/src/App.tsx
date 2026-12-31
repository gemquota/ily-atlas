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
  trailSequence, plannedSequence, mapSequence, spurSequence, isGameplayRecord, conceptGroupOf, CONCEPT_GROUPS, CONCEPT_GROUP_DEFS,
  journeyBounds, chooseFitCols, nestedLayout, blendLayouts, worldShortName, PATH_PX, REGION_PAD,
  effectiveHexRes, effectiveHexResFloat, HEX_RES_LABELS,
  TILE_SHAPES, TILE_SHAPE_LABELS, type TileShape,
  containerSpanAt, allocateBand, sharedBoundaryBetween,
  WORLD_SCHEMES, setActiveWorldScheme, type WorldSchemeId,
  type PlaceGrouping,
  worldSpecs, storyTree, storyMetaOf, storyStateOf, storyTriggerLabel,
  blankNarration, storyExportJson, storyExportMarkdown,
  metaphorOf, WORLD_THEMES, metaphorExportMarkdown,
  WORLD_PILL_FONT_MAX, REGION_PILL_FONT_MAX, STAGE_PILL_FONT_MAX, LINE_DX,
  type ContainerRect, type NestedLayout,
  INSET_AREAS, broadAreaOf, displayWorldName,
  stageCode, stageCodeOfName, worldPalette, worldNumOf, worldPrimaryColor,
  worldInternalColor,
  type Rec, type Edge } from "./atlas";

type Tab = "map"|"concepts"|"upgrades"|"story"|"table"|"tree"|"dashboard"|"audit"|"changes"|"export";
/* Drawer split (2026-12-31, Dayne's confirmed reorganisation):
 * top drawer = small menu only (view tabs, World toggles, search);
 * left drawer = everything narrow (filters, status, layers,
 * nest/hex/shape controls, palettes, selection detail, inspector),
 * 1/3–1/2 width and resizable, map refitting beside it;
 * bottom drawer = only what needs full width (tree with
 * drag-reparent, Story narration + metaphors, Item Map chain,
 * table, dashboard, audit, changes, export text), height-limited;
 * edge expandables on the map's right edge = Journey Stages strip,
 * minimap, legend. All start minimised; one drawer open at a time
 * on phones, left + bottom may coexist on larger screens. */
const BOTTOM_TABS: Tab[] = ["upgrades","story","table","tree","dashboard","audit","changes","export"];
/* Every page is visible to every viewer (2027-01-01, Dayne:
 * "Atlas is missing several pages?"). Hiding table/tree/dashboard/
 * audit/changes/export from non-owners read as missing pages, so
 * they are back for everyone; only writes stay owner-only —
 * enforced on the server and by gating the write controls in
 * those pages (bulk status, tree drag, dedupe, apply/import). */
const ALL_TABS: Tab[] = ["map","concepts","upgrades","story","table","tree","dashboard","audit","changes","export"];
const TAB_LABELS: Record<Tab,string> = { map:"Gameplay map", concepts:"Concept map",
  upgrades:"Atlas Upgrades", story:"Story", table:"Table", tree:"Tree",
  dashboard:"Dashboard", audit:"Audit", changes:"Changes", export:"Export" };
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
  /* Startup split: the map reveals on records+edges alone. Saved
   * views / changes / issues load second and never hold the
   * loading state — if that request hangs, the map is already up
   * and those panels simply stay empty until it lands. */
  const q=useQuery({queryKey:["atlas-core"],queryFn:()=>api.getAtlasCore({})});
  const extrasQ=useQuery({queryKey:["atlas-extras"],queryFn:()=>api.getAtlasExtras({}),
    enabled:!!q.data});
  const data=useMemo(()=>q.data?{...q.data,
    views:extrasQ.data?.views??[],changes:extrasQ.data?.changes??[],
    issues:extrasQ.data?.issues??[]}:undefined,[q.data,extrasQ.data]);
  const records=useMemo(()=>data?.records??[],[data]); const edges=useMemo(()=>data?.edges??[],[data]);
  const isOwner=!!data?.isOwner;
  const visibleTabs=ALL_TABS;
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
  const [checked,setChecked]=useState<Set<string>>(new Set());
  const [notice,setNotice]=useState("");
  const [stageMode,setStageMode]=useState(false);
  const [staged,setStaged]=useState<Staged[]>(()=>{ try{return JSON.parse(localStorage.getItem("atlas-staged")||"[]");}catch{return[];} });
  const [showLegend,setShowLegend]=useState(false);
  /* Boot watchdog: if the core request is still pending after 6s,
   * the skeleton says so and offers Retry instead of spinning
   * silently forever. */
  const [bootSlow,setBootSlow]=useState(false);
  useEffect(()=>{ if(!q.isPending){ setBootSlow(false); return; }
    const t=setTimeout(()=>setBootSlow(true),6000);
    return ()=>clearTimeout(t); },[q.isPending]);
  const [confirmDedupeTop,setConfirmDedupeTop]=useState(false);
  const [showFilters,setShowFilters]=useState(false);
  const [zeroOnly,setZeroOnly]=useState(false);
  /* Three drawers + edge expandables (see BOTTOM_TABS): all start
   * minimised. Every drawer is in-flow, so opening/closing/resizing
   * one genuinely shrinks the map rectangle and MapView refits /
   * reflows live through the animation and through handle drags.
   * Phones: one drawer open at a time. Larger screens: left and
   * bottom may coexist; the top menu minimises itself on choosing
   * a view. Left width defaults to ~40% of the viewport and resizes
   * between a third and half the viewport (phones included);
   * bottom height defaults to ~52% of
   * the viewport, capped at 78%. */
  const [narrow,setNarrow]=useState(()=>typeof matchMedia!=="undefined"
    &&matchMedia("(max-width:639px)").matches);
  useEffect(()=>{ const mq=matchMedia("(max-width:639px)");
    const fn=()=>setNarrow(mq.matches); mq.addEventListener("change",fn);
    return ()=>mq.removeEventListener("change",fn); },[]);
  const [topOpen,setTopOpen]=useState(false);
  const [leftOpen,setLeftOpen]=useState(false);
  const [bottomOpen,setBottomOpen]=useState(false);
  /* Bottom content mounts on first open (Tree/Story are heavy) and
   * then stays mounted minimised, keeping its scroll/sub-tab state. */
  const [bottomMounted,setBottomMounted]=useState(false);
  const [bottomTab,setBottomTab]=useState<Tab>("tree");
  const [leftSize,setLeftSize]=useState(()=>{ try{
    const n=Number(localStorage.getItem("atlas-left-size"));
    if(n>0) return n; }catch{ /* private mode */ }
    return typeof innerWidth!=="undefined"
      ?Math.round(innerWidth*0.4):400; });
  const [bottomSize,setBottomSize]=useState(()=>{ try{
    const n=Number(localStorage.getItem("atlas-bottom-size"));
    if(n>=200&&n<=900) return n; }catch{ /* private mode */ }
    return typeof innerHeight!=="undefined"
      ?Math.round(Math.min(520,Math.max(280,innerHeight*0.52))):420; });
  const [resizing,setResizing]=useState<""|"left"|"bottom">("");
  const [mapSlot,setMapSlot]=useState<HTMLDivElement|null>(null);
  const [topSlot,setTopSlot]=useState<HTMLDivElement|null>(null);
  useEffect(()=>{ try{ localStorage.setItem("atlas-left-size",String(leftSize)); }catch{ /* private mode */ } },[leftSize]);
  useEffect(()=>{ try{ localStorage.setItem("atlas-bottom-size",String(bottomSize)); }catch{ /* private mode */ } },[bottomSize]);
  const clampLeft=(n:number)=>{ const w=typeof innerWidth!=="undefined"?innerWidth:1024;
    /* Strictly 1/3–1/2 of the viewport on every screen, phones
     * and wide desktops included: the map always keeps at least
     * half the width beside it, and the drawer never shrinks
     * below a third. */
    return Math.max(Math.round(w/3),Math.min(n,Math.round(w*0.5))); };
  const clampBottom=(n:number)=>{ const h=typeof innerHeight!=="undefined"?innerHeight:800;
    return Math.max(200,Math.min(n,Math.round(h*0.78))); };
  useEffect(()=>{ const clampAll=()=>{ setLeftSize(v=>clampLeft(v));
      setBottomSize(v=>clampBottom(v)); };
    clampAll(); addEventListener("resize",clampAll);
    return ()=>removeEventListener("resize",clampAll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[narrow]);
  const openTop=()=>{ setTopOpen(true);
    if(narrow){ setLeftOpen(false); setBottomOpen(false); } };
  const openLeft=()=>{ setLeftOpen(true);
    if(narrow){ setTopOpen(false); setBottomOpen(false); } };
  const openBottom=(t?:Tab)=>{ const target=t??bottomTab;
    setBottomTab(target); setTab(target); setBottomMounted(true);
    setBottomOpen(true);
    if(narrow){ setTopOpen(false); setLeftOpen(false); } };
  /* Choosing a view from the top menu: wide views open in the
   * bottom drawer (map stays visible above), map/concept views
   * take the main view and minimise the bottom drawer. */
  const chooseTab=(t:Tab)=>{
    setTab(t); setTopOpen(false);
    if(BOTTOM_TABS.includes(t)){ setBottomTab(t); setBottomMounted(true);
      setBottomOpen(true); if(narrow) setLeftOpen(false); }
    else setBottomOpen(false); };
  const dragDrawer=(which:"left"|"bottom")=>(e:React.PointerEvent)=>{
    e.preventDefault(); setResizing(which);
    const move=(ev:PointerEvent)=>{ if(which==="left")
        setLeftSize(clampLeft(ev.clientX));
      else setBottomSize(clampBottom(innerHeight-ev.clientY)); };
    const up=()=>{ setResizing("");
      removeEventListener("pointermove",move); removeEventListener("pointerup",up); };
    addEventListener("pointermove",move); addEventListener("pointerup",up); };
  /* Tap = friendly inline selection card first (visual chips, related
   * records tappable), in the left drawer; the full inspector is one
   * explicit tap away, so clicking something never dumps the whole
   * form on her. */
  const select=(id:string)=>{ setSelectedId(id); setInspectorOpen(false);
    setCardOpen(true); openLeft(); };
  const openInspector=(id:string)=>{ setSelectedId(id);
    setInspectorOpen(true); openLeft(); };
  useEffect(()=>{ localStorage.setItem("atlas-staged",JSON.stringify(staged)); },[staged]);
  const say=(m:string)=>{ setNotice(m); };
  const invalidate=()=>{ qc.invalidateQueries({queryKey:["atlas-core"]});
    qc.invalidateQueries({queryKey:["atlas-extras"]}); };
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
  const apply0193=useMutation(mut(()=>api.applyIlyUpdate0193({}),"ILY vD:0.19.3 update applied to Atlas."));
  const apply0194=useMutation(mut(()=>api.applyIlyUpdate0194({}),"ILY vD:0.19.4 update applied to Atlas."));
  const apply0195=useMutation(mut(()=>api.applyIlyUpdate0195({}),"ILY vD:0.19.5 update applied to Atlas."));
  const apply0196=useMutation(mut(()=>api.applyIlyUpdate0196({}),"ILY vD:0.19.6 update applied to Atlas."));
  const applyPlanned=useMutation(mut(()=>api.applyPlannedExpansion({}),"Planned content expanded in Atlas."));
  const applyTinyPlanet=useMutation(mut(()=>api.applyTinyPlanetUpdate({}),"Tiny Planet update applied to Atlas."));
  const applyTerrarium0197=useMutation(mut(()=>api.applyTerrarium0197Update({}),"Terrarium correction + ILY vD:0.19.7 update applied to Atlas."));
  const apply0198=useMutation(mut(()=>api.applyIlyUpdate0198({}),"ILY vD:0.19.8 update applied to Atlas."));
  const applyPlannedWorlds=useMutation(mut(()=>api.applyPlannedWorlds({}),"Planned worlds + ILY vD:0.19.9 update applied to Atlas."));
  const apply01910=useMutation(mut(()=>api.applyIlyUpdate01910({}),"ILY vD:0.19.10 update applied to Atlas."));
  const apply01911=useMutation(mut(()=>api.applyIlyUpdate01911({}),"ILY vD:0.19.11 update applied to Atlas."));
  const apply01912=useMutation(mut(()=>api.applyIlyUpdate01912({}),"ILY vD:0.19.12 update applied to Atlas."));
  const apply01913=useMutation(mut(()=>api.applyIlyUpdate01913({}),"ILY vD:0.19.13 update applied to Atlas."));
  const apply01914=useMutation(mut(()=>api.applyIlyUpdate01914({}),"ILY vD:0.19.14 update applied to Atlas."));
  const apply01915=useMutation(mut(()=>api.applyIlyUpdate01915({}),"ILY vD:0.19.15 update applied to Atlas."));
  const apply01916=useMutation(mut(()=>api.applyIlyUpdate01916({}),"ILY vD:0.19.16 update applied to Atlas."));
  const apply01917=useMutation(mut(()=>api.applyIlyUpdate01917({}),"ILY vD:0.19.17 update applied to Atlas."));
  const applyWorldBalance=useMutation(mut(()=>api.applyWorldBalance({}),"World balance applied to Atlas."));
  const applyStorySync=useMutation(mut(()=>api.applyStorySync({}),"Narration synced from ILY snapshot."));
  const syncStoryLines=useMutation(mut((a:any)=>api.syncStoryLines(a),"Narration synced."));
  const applyKafkaPlan=useMutation(mut(()=>api.applyKafkaHousePlan({}),"Kafka House plan applied to Atlas."));
  const applyMetaphorPlan=useMutation(mut(()=>api.applyMetaphorPlan({}),"Metaphor exploration applied to Atlas."));
  const applyStoryBundle=useMutation(mut(()=>api.applyStoryBundle({}),"Story bundle applied to Atlas."));
  const applyChainCorrection=useMutation(mut(()=>api.applyChainCorrection({}),"Chain correction applied to Atlas."));
  const applyAliceWorld=useMutation(mut(()=>api.applyAliceWorld({}),"Alice in Wonderland world applied to Atlas."));
  const apply01918=useMutation(mut(()=>api.applyIlyUpdate01918({}),"ILY vD:0.19.18 update applied to Atlas."));
  const apply01920=useMutation(mut(()=>api.applyIlyUpdate01920({}),"ILY vD:0.19.20 update applied to Atlas."));
  const apply01921=useMutation(mut(()=>api.applyIlyUpdate01921({}),"ILY vD:0.19.21 update applied to Atlas."));
  const apply01922=useMutation(mut(()=>api.applyIlyUpdate01922({}),"ILY vD:0.19.22 update applied to Atlas."));
  const apply01923=useMutation(mut(()=>api.applyIlyUpdate01923({}),"ILY vD:0.19.23 update applied to Atlas."));
  const apply01924=useMutation(mut(()=>api.applyIlyUpdate01924({}),"ILY vD:0.19.24 update applied to Atlas."));
  const applyStageTwo=useMutation(mut(()=>api.applyStageTwoReorg({}),"Stage-2 reorganisation applied to Atlas."));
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
  /* Memoised once per data load — layout validation / duplicates /
   * taxonomy each walk every record; running them inline per render
   * (several times over) was measurable lag on the phone. They are
   * also deferred until something actually shows them (the legend
   * or Export), so first paint of the map never waits on them. */
  const checks=useMemo(()=>showLegend?layoutValidation(records,edges):[],
    [showLegend,records,edges]);
  const dupGroups=useMemo(()=>showLegend?duplicateReport(records,edges):[],
    [showLegend,records,edges]);
  const taxIssues=useMemo(()=>(showLegend||(bottomMounted&&bottomTab==="export"))
    ?taxonomyIssues(records):[],[showLegend,bottomMounted,bottomTab,records]);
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

  useEffect(()=>{ if(data&&!isOwner){
      setInspectorOpen(false); setStageMode(false);
    } },[data,isOwner]);
  const detailOpen=!!selected&&(cardOpen||(isOwner&&inspectorOpen));
  const controlsVisible=leftOpen&&!detailOpen;
  const openHowToRead=()=>{ setShowLegend(true); setCardOpen(false);
    setInspectorOpen(false); setTopOpen(false); openLeft(); };
  if(q.isPending) return <Shell><BootSkeleton slow={bootSlow}
    onRetry={()=>void q.refetch()}/></Shell>;
  if(q.error) return <Shell><div className="flex h-full flex-col items-center
    justify-center gap-3 p-6 text-center" role="alert">
    <h1 className="font-atlas text-2xl font-bold text-[var(--accent)]">✦ ILY Atlas</h1>
    <p className="max-w-sm text-sm">Couldn’t load the atlas: {String(q.error)}</p>
    <button aria-label="Retry loading the atlas" className="btn btn-on px-5"
      onClick={()=>void q.refetch()}>Retry</button></div></Shell>;

  return <div className="relative flex h-dvh-safe flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)]">
    <SafeAreaTopScrim backgroundColor="var(--bg)"/>
    {/* TOP DRAWER — small menu only: view tabs, World toggles,
     * search. Minimised it is just this bar (title, current view,
     * How to read, Menu); opening it pushes the map down and the
     * map refits into what remains. */}
    <header aria-label="Top menu drawer"
      className="relative z-40 flex-none border-b border-[var(--border)] bg-[var(--bg)]">
      <div className="flex items-center gap-2 px-2 pt-safe" style={{minHeight:48}}>
        <span className="font-atlas whitespace-nowrap text-lg font-bold text-[var(--accent)]">✦ ILY Atlas</span>
        <span className="min-w-0 flex-1 truncate text-xs text-[var(--dim)]">
          {TAB_LABELS[tab]}{staged.length?` · ${staged.length} staged`:""} · {records.length} records
          <span className="hidden md:inline"> — Worlds, Regions &amp; Journey; tap anything for its card</span></span>
        <button aria-label="How to read the atlas" aria-pressed={showLegend}
          className={`btn px-2.5 text-xs ${showLegend?"btn-on":""}`}
          onClick={openHowToRead}>How to read</button>
        <button aria-label={topOpen?"Minimise top menu drawer"
            :"Open top menu drawer: views, World toggles and search"}
          aria-expanded={topOpen} className={`btn px-3 ${topOpen?"btn-on":""}`}
          onClick={()=>topOpen?setTopOpen(false):openTop()}>
          Menu <span aria-hidden>{topOpen?"⌃":"⌄"}</span></button>
      </div>
      <div inert={!topOpen} aria-hidden={!topOpen}
        className="grid transition-[grid-template-rows,visibility] duration-300 ease-out"
        style={{gridTemplateRows:topOpen?"1fr":"0fr",
          visibility:topOpen?"visible":"hidden",
          transitionDelay:topOpen?"0s":"0s,0.3s"}}>
        <div className="min-h-0 overflow-y-auto overscroll-contain"
          style={{maxHeight:"min(54vh,440px)"}}>
          <nav aria-label="Atlas views" className="flex flex-wrap gap-1 px-3 pb-2">
            {visibleTabs.map(t=>
              <button key={t} aria-label={`View ${t==="map"?"gameplay map":t==="concepts"?"concept map":t==="upgrades"?"atlas upgrades":t}`} aria-pressed={tab===t} onClick={()=>chooseTab(t)}
                className={`btn capitalize ${tab===t?"btn-on":""}`}>{TAB_LABELS[t]}{t==="changes"&&staged.length?` (${staged.length})`:""}</button>)}
          </nav>
          <div className="flex flex-wrap items-center gap-2 px-3 pb-2">
            <input aria-label="Search records" placeholder="Search title, id, notes, tags…" value={search}
              onChange={e=>setSearch(e.target.value)} className="inp min-w-40 flex-1"/>
            <span className="text-xs text-[var(--dim)]">{filtered.length} shown</span>
            {tab!=="concepts"&&records.length>0&&<span className="text-xs font-bold">Worlds</span>}
            <div ref={(el)=>setTopSlot(el)} className="min-w-0"/>
          </div>
        </div>
      </div>
    </header>

    <div className="relative flex min-h-0 flex-1">
      {/* LEFT DRAWER — everything narrow: filters, status, layers,
       * nest/hex/shape controls, palettes, selection detail and
       * inspector fields. 1/3–1/2 width, resizable by its right
       * edge; the map stays visible and refits beside it.
       * Minimised: a vertical tab (strip on larger screens, edge
       * tab over the map's left edge on phones). */}
      <aside aria-label={detailOpen
          ?"Left drawer: selection detail and inspector"
          :"Left drawer: filters and map controls"}
        className={`relative flex-none overflow-hidden border-r border-[var(--border)] bg-[var(--bg)] ${resizing==="left"?"":"transition-[width] duration-300 ease-out"}`}
        style={{width:leftOpen?leftSize:(narrow?0:36)}}>
        {!leftOpen&&!narrow&&<button
          aria-label={`Open left drawer: ${detailOpen?"selection detail":"filters, layers and palettes"}`}
          aria-expanded={false} onClick={openLeft}
          className="absolute inset-0 z-10 flex items-center justify-center gap-1 bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)] [writing-mode:vertical-rl]">
          <span aria-hidden>›</span> {detailOpen?"Detail":"Controls"}</button>}
        <div inert={!leftOpen} aria-hidden={!leftOpen}
          className="absolute bottom-0 left-0 top-0 overflow-y-auto overscroll-contain pb-safe transition-[visibility]"
          style={{width:leftSize,visibility:leftOpen?"visible":"hidden",
            transitionDelay:leftOpen?"0s":"0.3s"}}>
          <div className="sticky top-0 z-10 flex items-center gap-1 border-b border-[var(--border)] bg-[var(--bg)] px-2 py-1.5">
            <button aria-label="Show filters and map controls in left drawer"
              aria-pressed={!detailOpen} className={`btn ${!detailOpen?"btn-on":""}`}
              onClick={()=>{setCardOpen(false);setInspectorOpen(false);}}>Controls</button>
            <button aria-label="Show selection detail in left drawer"
              aria-pressed={detailOpen} disabled={!selected}
              className={`btn ${detailOpen?"btn-on":""} ${!selected?"opacity-40":""}`}
              onClick={()=>{if(selected&&!detailOpen)setCardOpen(true);}}>Detail</button>
            <span className="min-w-0 flex-1 truncate text-xs text-[var(--dim)]">
              {detailOpen&&selected?selected.title:"Filters · layers · palettes"}</span>
            <button aria-label="Minimise left drawer" className="btn px-2.5"
              onClick={()=>setLeftOpen(false)}>‹</button>
          </div>
          {detailOpen&&selected
            ?<div aria-label="Record detail">
              {isOwner&&inspectorOpen
                ?<Inspector key={selected.id+selected.updatedAt} record={selected} records={records} edges={edges} byId={byId}
                  onClose={()=>setInspectorOpen(false)} onSelect={openInspector} onSave={saveRecord} onDelete={()=>deleteRecord(selected)}
                  onEdge={(e)=>upsertEdge.mutate(e)} onDeleteEdge={(id)=>delEdge.mutate(id)} stageMode={stageMode} say={say}
                  onMoveInTree={()=>{ setInspectorOpen(false); setCardOpen(false); chooseTab("tree"); }}/>
                :<SelectionCard record={selected} records={records} edges={edges} byId={byId} isOwner={isOwner}
                  onSelect={select} onEdit={()=>setInspectorOpen(true)} onClose={()=>setCardOpen(false)}/>}
            </div>
            :<div>
              {isOwner&&<div className="flex flex-wrap items-center gap-2 px-3 pb-1 pt-1">
                <span className="text-xs text-[var(--dim)]">{records.length} records · {edges.length} edges · {records.filter(r=>isImplemented(r.status)).length} implemented · {records.filter(r=>r.status==="in-progress/building").length} building · {records.filter(r=>isPlanned(r.status)).length} planned{staged.length?` · ${staged.length} staged`:""}</span>
                <span className="rounded-full border border-[var(--border)] bg-[var(--surface2)] px-2 py-0.5 text-[11px] font-semibold">Audit {AUDIT_SUMMARY.ilyDevRef}: Core {AUDIT_SUMMARY.corePct}% · Pearl {AUDIT_SUMMARY.pearlPct}% · Sys {AUDIT_SUMMARY.systemsPct}% · Opt {AUDIT_SUMMARY.optionalPct}% · Total {AUDIT_SUMMARY.totalPct}% ({AUDIT_SUMMARY.plannedZeroCount}/{AUDIT_SUMMARY.trackedTotal} at 0%)</span>
                <div className="ml-auto flex flex-wrap gap-1">
                  <button aria-label="Undo" className="btn" onClick={()=>undo.mutate(undefined as never)}>↩ Undo</button>
                  <button aria-label="Redo" className="btn" onClick={()=>redo.mutate(undefined as never)}>↪ Redo</button>
                  <button aria-label="Toggle proposed change-set mode" aria-pressed={stageMode}
                    className={`btn ${stageMode?"btn-on":""}`} onClick={()=>setStageMode(!stageMode)}>{stageMode?"Proposing: ON":"Propose changes"}</button>
                  <button aria-label="Add new record" className="btn"
                    onClick={()=>{const r=blankRecord("Scene",selected); saveRecord(r);
                      openInspector(r.id);}}>＋ Record</button>
                </div>
              </div>}
      {showLegend&&<div className="px-3 pb-3 text-sm" aria-label="How to read the atlas">
        <p className="font-atlas font-bold">Two maps, two questions. <b>Gameplay map:</b> where does she go, in what order? <b>Concept map:</b> how does it work, what unlocks what?
          Tapping anything opens a small inline card first — what it is, where it sits, what is related — and the full editor only if you ask for it.</p>
        <p className="text-xs mt-1"><b>Where</b> — Dimension (all of ILY) › World › Region (sub-place inside one World) › Place ★.
          <b> Dark World</b> is the World; <b>The Dark Room</b> is the Region inside it — the room is in the world, not the other way round.
          World 3 is the <b>Tiny Planet</b>; its Region is the <b>Kafka House</b> (Heart-Seed arrival room, illusion rooms, Lab basement, terrarium under glass).
          Entering the terrarium shrunk crosses into the <b>Terrarium</b> Region — not “Organ Zones”: initially a <b>virtually penetrable rainforest</b> when entered,
          with the organ-themed Places (brain-flower garden, breathing ocean, kaleidoscope eyes, butterfly cave, spine) inside it, and the revisitable garden as its later, tended state.</p>
        <p className="text-xs mt-1"><b>Order</b> — <b>Places</b> ★ (super-Steps she arrives at) › <b>Steps</b> • (one playable screen between Places).
          The <b>Journey</b> is not a tier or a layer: it is a checkbox overlay in the same line as the <b>Stage</b> selection —
          Stages are shown by decimal code only (<b>T0.1 → T0.2 → 1.1 → 1.2 → T1.1 … → 8.2</b> playable, then the planned Worlds),
          START to END, coloured from each World's complementary palette.
          <b> World balance:</b> every Region holds <b>2–5 Stages</b> and every World <b>2–4 Regions</b>;
          Worlds whose Regions carry more Stages have fewer Regions, so totals stay roughly equal —
          World 1 has 4 Stages (~40% of the 10.25-Stage average of Worlds 3–10), World 2 has 4 in two Regions like World 1 (Astral Plane + Kafka House, Lab stage end → World 3),
          Worlds 3–10 have 8–13 (70–130%). World pills show Regions/Stages/% (e.g. <b>6 ◇ Tiny Limit · 3R 13S 127%</b>),
          Region pills their Stage count. <b>Colours</b> go through the rainbow for Worlds 1–5
          <b> darkened</b> (red → orange → green → blue → violet), then back through it in reverse
          for Worlds 6–10 <b>brighter</b> (violet → blue → green → orange → red);
          only the borders go through the rainbow — each World's contents (Regions, Stages, Place/Step rings)
          keep the same complementary relation to its base hue (complement + split-complementary pair, deep
          then light), identical in every World. Two other global schemes (Triadic contrast, Analogous + warm
          accent) are in Map controls.
          Untick Journey and only Places and Steps remain, without the line or Stage colours.
          The map is <b>fullscreen</b> and <b>nested</b>: the <b>Regions (zones) of the selected Worlds
          form one perfect hexagon tessellation</b> — each Region one flat-top hexagon cell sharing exact
          edges with its neighbours, no gaps, no overlaps, no enclosed holes — and the <b>World border is
          drawn around its hexagons</b>, traced around their union exactly, so neighbouring Worlds share
          the border segment between them. <b>Dark World</b> and <b>The Dark Room</b> appear
          exactly once each, the room's hexagon inside the world's border. Hexagons are one uniform
          size across the display; a World with fewer Regions has a shorter border around fewer
          hexagons. Controls are split across three drawers — the <b>top menu</b> (views, World toggles, search), this <b>left drawer</b> (filters, status, layers, nest/hex/shape controls, palettes, selection detail and inspector fields) and the <b>bottom drawer</b> (only what needs full width: the tree with drag-reparent, Story narration and metaphors, the Item Map chain, table and export text) — plus <b>edge tabs</b> on the map's right edge for the Journey Stages strip, minimap and legend. All drawers start minimised; on phones one drawer is open at a time, on larger screens the left and bottom drawers can stay open together, and the
          map <b>dynamically fits to fill</b> whatever rectangle remains — the arrangement is re-solved
          for that rectangle's shape and the hexagons stretch vertically as one grid, so the outermost
          border stays one path-thickness from every edge with no letterbox, live as any drawer opens,
          closes or is resized. Tapping a record opens
          its <b>detail in this left drawer</b>: the map shrinks and refills
          beside it, detail never covers the map.
          Inside a Region hexagon the Journey is <b>one line that turns</b>: straight rows in Journey
          order, justified to the hexagon's width at that height, a U-turn inside its slanted side
          at the end of each row, then back the other way — forward, back, forward (chevrons show
          the direction) — not one endless straight row and not a windy trail. Between Regions and
          between Worlds alike the line crosses the shared hex edge at its midpoint; a
          <b> Stage</b> is a coloured stretch of that line with its code pill on the gate where it
          begins (Stages are order, not containers — the Lab gate crosses from World 2 to World 3). Only genuine branches
          leave the line. (The cutesy release star map was
          deferred out of the Atlas to a drawer over the ILY app.)
          The gold ◆ is the fork at the end of the Astral Plane:
          2A rose to the Kafka House (the other half of World 2, Lab stage end → World 3),
          2B pearl to the Barren Wasteland, no forced merge. World 2 is organised like World 1 —
          Astral Plane half (about as long as The Dark Room + Revelation) + Kafka House half,
          two Stages each; one Kafka House Region, drawn once. ⚑ = checkpoint.</p>
        <p className="text-xs mt-1"><b>Retired, on purpose:</b> “Chapter” and “Path” were just names for a Stage of the Journey, so the overlay is the
          <b> Journey</b> and its sections are <b>Stages</b> (codes only). “Route” records duplicated the Journey itself
          (deduped to zero — that layer toggle changed nothing), so Routes are gone; edit order via a record's Order field.
          “Interactions” were tap counts zoom-gated invisible at fit view (that toggle also changed nothing), so they are now
          <b> tap detail</b> under each Step — inspector children and the Journey audit, not a map layer. A Step is the smallest thing on either map.</p>
        <p className="text-xs mt-1"><b>Concept map</b> holds everything that is not a place she can get to: the diegetic menu (★/📖/🌱/📔) and its unlocks —
          including the <b>Terrarium Garden</b>, another unlock that becomes a garden she revisits, growing a plant for every Stage and for Collection Log things —
          the retention loop (<b>Quiz Step</b> + <b>Coupon Step</b> between Stages, drawing on the questions/coupons), optional stages reached through the menu (2B + proposed extras), state, mechanics, photos and notes.
          Every Step hides a <b>torn fragment of a picture</b> (a piece of a random photo) for the <b>Photo Album</b> object she gets eventually.
          The <b>Atlas Upgrades</b> tab holds the <b>Item Map</b> sub-tab: the place-by-place unlock chain
          (Dark Room Prism → Astral → Kafka → Terrarium → Alice in Wonderland Cheshire Grin → Caldera Lil' Lava Lamp → Tiny Temple → later Nothing → Photo Album),
          each link checked against the live records, uncertain links flagged with their closest matches.
          The fork itself is gameplay; the menu shortcut <i>to</i> the fork is a concept edge, drawn there — not as geography here.</p>
        <p className="text-xs mt-1"><b>World multi-select, always tessellated:</b> the selector in the top menu
          (<b>All ‹ 1 2 3 4 5 6 7 8 9 10 ›</b>) is a set of toggles — each number switches its World
          off or back on, and the hexagon grid <b>re-solves for exactly that selection</b>, folding the
          selected Regions into a perfect tessellation that fills the whole map rectangle (one World
          alone fills it full screen). <b>All</b> selects every World; the <b>‹ ›</b> arrows cycle one
          World on its own (they wrap 10 → 1; on a focused map, ←/→ cycle too). Connectors to
          unselected Worlds (wormhole, sealed unlock arcs, gate legs) are hidden, since their other
          end is off-screen.</p>
        <p className="text-xs mt-1"><b>How the arrangement is found:</b> the selected Regions, in Journey
          order, are folded onto the hex lattice — consecutive Regions always share an edge, so each
          World stays one connected cluster and chain Worlds always touch at their gate. A deterministic
          search over foldings favours compact shapes that fill the screen, contact between
          shortcut-connected Worlds (🌀 wormhole 2↔7, 🔒 sealed 8→6, 8→7, 5→4, 10→9, Bleak return 9→3,
          1B → 9, ↩ garden hub) and a path that keeps running straight instead of folding sharply
          back across cells it just crossed — and each cell's rows are oriented so the line enters
          and leaves beside the shared edge it crosses, with short orthogonal elbows through gates
          instead of diagonal streaks; a plain snake folding is the guaranteed fallback, so <b>every</b>
          selection of Worlds has a perfect arrangement — exact shared edges, no gaps, no overlaps, no
          holes. Shortcut bridges tick across shared borders where Worlds touch, and arc over the
          tessellation where they don't. The seven planned example Worlds are drawn dashed in the
          tessellation, each with <b>3–4 Regions × 5 Places</b> and
          <b> at least 2 Steps between every pair of consecutive Places</b>: the <b>Terrarium leads to Caldera Minima</b>
          (microscopic volcano world) → <b>The Tiny Temple</b> → <b>wormhole back into space</b> (<b>Astral Plane 2: Electric Boogaloo</b>
          pocket universe) → <b>Galactic World</b> (huge-scale puzzles, the change from tiny); <b>Moon Pool Caves</b> is a post-Finale branch and
          <b> Tiny Limit</b> (abstract limit of physics) branches from the Temple, plus the <b>Bleak Wasteland World → Robot World</b>
          on the pearl branch. Some Regions are <b>sealed and inaccessible</b> — the Deep Cave, Beyond the Limit, the Boogaloo Deep and the
          Far Bleak — until she reaches a <b>different World</b> and unlocks the path back (🔒 arcs). Example contents only, planned-proposed,
          never Cut Line gates; the playable Journey line through Worlds 1–3 is unchanged.</p>
        <p className="text-xs mt-1"><b>Nest lowest tiers as segments (Map controls in the left drawer):</b>
          <b> 0</b> = Places ★ and Steps • as nodes; <b>1</b> = Steps nest as tappable segments on a band
          attached to their Place (the level above), inside its cell and in travel direction; <b>2</b> = Places
          nest as segments on a band attached to their Region, each Place segment subdivided into its Step
          segments, reading in the direction the Journey enters the Region — the band replaces the line
          inside the Region (gate connectors between Regions still draw). At World resolution the Regions
          partition their World cell into stacked bands, so outlines and segment bands never overlap or
          stack. Fork/expansion Steps stay as nodes. Tap any segment for its card.</p>
        <p className="text-xs mt-1"><b>Tile shape + resolution slider (Map controls):</b> cells can be
          <b> hexagons, squares or triangles</b> — the same perfect tessellation in any shape.
          <b> 1</b> = World cells (Regions outlined inside), <b>2</b> = Region cells (World borders
          traced around them), <b>3</b> = Place-section cells: Places visited in the same Stage share
          one cell, so each cell holds <b>one path section</b> (World 1 alone is 3 cells — Transit 0.1's
          Places, the Rainbow Bloom, the Operating Theatre — at most two rows each, never three rows
          crammed into one cell while its neighbours carry one). <b>Nesting bumps the effective resolution
          down one per nest tier, so changing nest tier always redraws the cells:</b> nest 1 turns 2→1 and
          3→2 and gains a <b>4 Step</b> stop; nest 2 turns 3→1 and 4→2 and gains a <b>5 Sub-step</b> stop,
          so 3 Place is always reachable. Slider 1 with nesting on stays 1. Adjusting any of these controls
          resizes the map dynamically and smoothly: dragging the slider blends between resolutions live and
          snaps on release, and nest/shape changes animate the redraw.</p>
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
          <p className="text-xs font-bold">Layout checks: {checks.filter(c=>c.ok).length}/{checks.length} pass</p>
          <ul className="text-xs list-disc pl-5">{checks.map(c=>
            <li key={c.label}>{c.ok?"✓":"✕"} {c.label} — {c.detail}</li>)}</ul></div>
        <div className="mt-2" aria-label="Duplicates check">
          <p className="text-xs font-bold">Duplicates check: {dupGroups.length
            ?`${dupGroups.length} group(s) — details in Dashboard`
            :"no duplicate ids, shadow records or stacked nodes"}</p></div>
        {!!taxIssues.length&&<div className="mt-2">
          <p className="text-xs font-bold">Taxonomy flags in the current data (reported, not rewritten):</p>
          <ul className="text-xs list-disc pl-5">{taxIssues.map((i,n)=><li key={n}>{i}</li>)}</ul></div>}
        <p className="text-xs mt-2"><b>Status filters</b> (in the left drawer, under Map → Layers) are completeness
          squares: ✅ 100% done (implemented-live) · 🟨 75 (building) · 🟧 50 (planned-approved / ready) ·
          🟥 25 (planned-proposed / requested / draft) · <b>X in a black square</b> = blocked (or retired) ·
          <b>? in a white square</b> = unverified (implemented-unverified / needs-audit / deferred).
          Every status is in exactly one square; record chips still show the specific status:</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs mt-1" aria-label="Status legend">
          {STATUSES.map(s=>{const m=statusMeta(s);return <span key={s}><span style={{color:m.color}}>{m.shape}</span> {s}</span>;})}
        </div>
      </div>}
              <details className="px-3 pb-1">
                <summary aria-label="Where and Order axes summary"
                  className="cursor-pointer py-1 text-xs font-bold">Where &amp; Order axes</summary>
      <p className="pb-1 pt-1 text-xs text-[var(--dim)]" aria-label="Where: Dimension, World, Region, Place. Order: Place, Step, in Stages along the Journey overlay.">
        <b>Where:</b> {WHERE_AXIS.map((h,i)=><span key={h}>{i>0&&<span aria-hidden> › </span>}
          <b className={h==="Dimension"?"text-[var(--accent)]":""}>{h}</b>
          {h!=="Dimension"&&<span> ({records.filter(r=>displayType(r.type)===h).length})</span>}</span>)}
        <span aria-hidden> · </span><b>Order:</b> {ORDER_AXIS.map((h,i)=><span key={h}>{i>0&&<span aria-hidden> › </span>}
          <b>{h}</b>{h==="Step"&&<span> ({records.filter(r=>r.type==="Scene").length})</span>}</span>)}
        <span> — a Place is a super-Step she arrives at. The <b>Journey</b> is not a tier: it is the overlay behind its checkbox, in the same line as the Stage codes — 92 Stages in decimal codes (T0.1 → 8.2 playable, then 9.1–13.12, 2B.1–2B.10, RW.1–RW.9 dashed), 2–5 Stages per Region and 2–4 Regions per World, sized so Worlds 1–2 are ~40% each of the average (Stage 2 organised like Stage 1: Astral Plane half + Kafka House half) and the rest 70–130%, in a perfect hexagon tessellation solved for the current selection and screen shape (every Region hexagon sharing exact edges — no gaps, overlaps or holes — so chain Worlds touch at their gates and shortcut Worlds sit in contact where the folding allows), each World's border traced around its Region hexagons — the numbered selector in the top menu is multi-select — each number toggles its World in/out and the tessellation re-solves, All shows every World, and its ‹ › arrows cycle one World full screen.</span></p>
              </details>
              <div className="flex flex-wrap gap-2 px-3 pb-2 pt-1" aria-label="Record filters">
                <button aria-label="Toggle filters" aria-pressed={showFilters} className={"btn "+(showFilters?"btn-on":"")} onClick={()=>setShowFilters(!showFilters)}>Filters</button>
                <button aria-label="Filter 0% Planned items" aria-pressed={zeroOnly} className={"btn "+(zeroOnly?"btn-on":"")} onClick={()=>setZeroOnly(!zeroOnly)}>0% Planned</button>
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
                <span className="self-center text-xs text-[var(--dim)]">{filtered.length} shown</span>
              </div>
              <div ref={(el)=>setMapSlot(el)}/>
              {tab==="concepts"&&<p className="px-3 pb-2 text-xs text-[var(--dim)]">
                Map layers, nest/hex/shape controls and palettes apply to the Gameplay map;
                the filters above also filter the Concept map.</p>}
              {notice&&<p role="status" className="px-3 pb-2 text-sm text-[var(--accent)]">{notice}
                <button aria-label="Dismiss notice" className="ml-2 underline" onClick={()=>setNotice("")}>dismiss</button></p>}

      {isOwner&&(()=>{const shadows=records.filter(r=>["Puzzle","Message","Route"].includes(r.type)).length;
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
            </div>}
        </div>
        {leftOpen&&<div role="separator" aria-label="Resize left drawer"
          aria-orientation="vertical" aria-valuenow={Math.round(leftSize)}
          aria-valuemin={120} aria-valuemax={1600} tabIndex={0}
          title="Drag to resize the left drawer (1/3–1/2 width) — the map refits as you drag. Double-click to reset."
          className="absolute bottom-0 right-0 top-0 z-20 w-3 cursor-ew-resize touch-none"
          onPointerDown={dragDrawer("left")}
          onDoubleClick={()=>setLeftSize(clampLeft(Math.round(innerWidth*0.4)))}
          onKeyDown={e=>{ const d=e.key==="ArrowRight"?16:e.key==="ArrowLeft"?-16:0;
            if(d){ e.preventDefault(); setLeftSize(v=>clampLeft(v+d)); } }}>
          <span aria-hidden className="absolute right-[3px] top-1/2 h-14 w-[5px] -translate-y-1/2 rounded-full bg-[var(--accent)]/60"/>
        </div>}
      </aside>
      {narrow&&!leftOpen&&<button
        aria-label={`Open left drawer: ${detailOpen?"selection detail":"filters, layers and palettes"}`}
        aria-expanded={false} onClick={openLeft}
        className="absolute left-0 top-1/2 z-30 flex h-28 w-9 -translate-y-1/2 items-center justify-center gap-1 rounded-r-xl bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)] shadow-lg [writing-mode:vertical-rl]">
        <span aria-hidden>›</span> {detailOpen?"Detail":"Controls"}</button>}

      {/* MAIN VIEW — the gameplay map (or concept map). Wide views
       * live in the bottom drawer, so the map stays visible above
       * them and refits as any drawer opens, closes or resizes. */}
      <main className="relative min-h-0 min-w-0 flex-1">
        {records.length===0
          ?<div className="h-full overflow-y-auto">
            <section className="p-6 text-center">
              <h2 className="font-atlas mb-2 text-2xl">An empty chart</h2>
              {isOwner?<>
              <p className="mb-4 text-sm text-[var(--dim)]">Load the ILY seed — worlds, regions, the Journey and its Stages, places, steps, systems, states, items, coupons, questions and fragments from ILY source — or import Atlas JSON/Markdown in Export (bottom drawer).</p>
              <button aria-label="Load ILY seed" className="btn btn-on px-5 py-2" onClick={()=>seed.mutate(false)}>Load ILY seed</button>{" "}
              <button aria-label="Open Export in bottom drawer" className="btn px-5 py-2" onClick={()=>chooseTab("export")}>Export / import</button>
              </>:<p className="mb-4 text-sm text-[var(--dim)]">Nothing here yet.</p>}
            </section>
          </div>
          :tab==="concepts"
          ?<div className="h-full overflow-y-auto">
            <ConceptView records={filtered} all={records} edges={edges}
              selectedId={selectedId} onSelect={select}/>
          </div>
          :<MapView records={mapRecords} all={records} edges={edges} layers={layers} setLayers={setLayers}
            statusGroups={statusGroups} setStatusGroups={setStatusGroups} selectedId={selectedId}
            onSelect={select} controlsSlot={mapSlot} topSlot={topSlot} isOwner={isOwner}
            onHowToRead={openHowToRead} controlsVisible={controlsVisible}/>}
      </main>
    </div>

    {/* BOTTOM DRAWER — only what needs full width: tree with
     * drag-reparent, Story narration + metaphors, Item Map chain,
     * table, dashboard, audit, changes, export text. Height-limited
     * and resizable by its top edge; minimised it is this strip. */}
    <section aria-label={`Bottom drawer: ${TAB_LABELS[bottomTab]}`}
      className="relative flex-none border-t border-[var(--border)] bg-[var(--bg)] pb-safe">
      <div className="flex h-10 items-center gap-2 px-2">
        <span className="whitespace-nowrap text-xs font-bold">Bottom drawer</span>
        <span className="min-w-0 flex-1 truncate text-xs text-[var(--dim)]">
          {TAB_LABELS[bottomTab]}<span className="hidden sm:inline"> — wide views: tree, Story, Item Map, table, dashboard, audit, changes, export</span></span>
        <button aria-label={bottomOpen
            ?`Minimise bottom drawer (${TAB_LABELS[bottomTab]})`
            :`Open bottom drawer: ${TAB_LABELS[bottomTab]}`}
          aria-expanded={bottomOpen}
          className={`btn px-3 text-xs ${bottomOpen?"btn-on":""}`}
          onClick={()=>bottomOpen?setBottomOpen(false):openBottom()}>
          {bottomOpen?"Minimise ⌄":"Open ⌃"}</button>
      </div>
      <div inert={!bottomOpen} aria-hidden={!bottomOpen}
        className={`overflow-hidden transition-[max-height,visibility] duration-300 ease-out ${resizing==="bottom"?"!transition-none":""}`}
        style={{maxHeight:bottomOpen?Math.max(0,bottomSize-40):0,
          visibility:bottomOpen?"visible":"hidden",
          transitionDelay:bottomOpen?"0s":"0s,0.3s"}}>
        <div className="overflow-y-auto overscroll-contain"
          style={{height:Math.max(0,bottomSize-40)}}>
        {bottomTab==="upgrades"&&<UpgradesView records={records} edges={edges}
          selectedId={selectedId} onSelect={select}/>}
        {bottomTab==="story"&&<StoryView records={records} isOwner={!!data?.isOwner} say={say}
          onSave={(r)=>upsert.mutate(r)} onDelete={(id)=>del.mutate(id)}
          onSync={()=>applyStorySync.mutate(undefined as never)}
          onPasteSync={(lines,origin)=>syncStoryLines.mutate({lines,origin})}
          onApplyMetaphors={()=>applyMetaphorPlan.mutate(undefined as never)}
          onApplyBundle={()=>applyStoryBundle.mutate(undefined as never)}/>}
        {bottomTab==="table"&&<TableView records={filtered} byId={byId} selectedId={selectedId} onSelect={select} isOwner={isOwner}
          checked={checked} setChecked={setChecked} onBulk={(status)=>{
            if(stageMode){ checked.forEach(id=>{const r=byId.get(id); if(r) stageChange({...r,status},r);}); }
            else bulk.mutate({ids:[...checked],status}); }} say={say}/>}
        {bottomTab==="tree"&&<TreeView records={filtered} all={records} selectedId={selectedId} onSelect={select} isOwner={isOwner}
          say={say} onMoveMany={(recs)=>recs.forEach(r=>saveRecord(r))}/>}
        {bottomTab==="dashboard"&&<Dashboard records={records} edges={edges} changes={data?.changes??[]} isOwner={isOwner}
          onSelect={select} onDedupe={()=>dedupe.mutate(undefined as never)}/>}
        {bottomTab==="audit"&&<AuditView records={records} onSelect={select}/>}
        {bottomTab==="changes"&&<ChangesView staged={staged} setStaged={setStaged} changes={data?.changes??[]} isOwner={isOwner}
          applyStaged={async()=>{ for(const s of staged){ if(s.after) await api.upsertRecord({record:s.after});
            else if(s.before) await api.deleteRecord({id:s.before.id}); } setStaged([]); invalidate();
            say("Proposed changes applied to Atlas only — ILY itself is unchanged until a builder implements the exported instructions."); }}
          say={say} edges={edges}/>}
        {bottomTab==="export"&&<ExportView records={records} filtered={filtered} edges={edges} selected={selected} isOwner={isOwner}
          checked={checked} staged={staged} issues={[...(data?.issues??[]),...taxIssues]} say={say}
          onImport={(recs,eds,mode)=>importMut.mutate({records:recs,edges:eds,mode})}
          onSeed={(force)=>seed.mutate(force)} onApplySpec={()=>applySpec.mutate(undefined as never)}
          onApplySemantic={()=>applySemantic.mutate(undefined as never)}
          onApplyDarkRoom={()=>applyDarkRoom.mutate(undefined as never)}
          onApply0193={()=>apply0193.mutate(undefined as never)}
          onApply0194={()=>apply0194.mutate(undefined as never)}
          onApply0195={()=>apply0195.mutate(undefined as never)}
          onApply0196={()=>apply0196.mutate(undefined as never)}
          onApplyPlanned={()=>applyPlanned.mutate(undefined as never)}
          onApplyTinyPlanet={()=>applyTinyPlanet.mutate(undefined as never)}
          onApplyTerrarium0197={()=>applyTerrarium0197.mutate(undefined as never)}
          onApply0198={()=>apply0198.mutate(undefined as never)}
          onApplyPlannedWorlds={()=>applyPlannedWorlds.mutate(undefined as never)}
          onApply01910={()=>apply01910.mutate(undefined as never)}
          onApply01911={()=>apply01911.mutate(undefined as never)}
          onApply01912={()=>apply01912.mutate(undefined as never)}
          onApply01913={()=>apply01913.mutate(undefined as never)}
          onApply01914={()=>apply01914.mutate(undefined as never)}
          onApply01915={()=>apply01915.mutate(undefined as never)}
          onApply01916={()=>apply01916.mutate(undefined as never)}
          onApply01917={()=>apply01917.mutate(undefined as never)}
          onApplyWorldBalance={()=>applyWorldBalance.mutate(undefined as never)}
          onApplyStorySync={()=>applyStorySync.mutate(undefined as never)}
          onApplyKafkaPlan={()=>applyKafkaPlan.mutate(undefined as never)}
          onApplyMetaphorPlan={()=>applyMetaphorPlan.mutate(undefined as never)}
          onApplyChainCorrection={()=>applyChainCorrection.mutate(undefined as never)} onApplyAliceWorld={()=>applyAliceWorld.mutate(undefined as never)} onApply01918={()=>apply01918.mutate(undefined as never)} onApply01920={()=>apply01920.mutate(undefined as never)} onApply01921={()=>apply01921.mutate(undefined as never)} onApply01922={()=>apply01922.mutate(undefined as never)} onApply01923={()=>apply01923.mutate(undefined as never)} onApply01924={()=>apply01924.mutate(undefined as never)} onApplyStageTwo={()=>applyStageTwo.mutate(undefined as never)} views={data?.views??[]}
          saveView={(name)=>saveView.mutate({id:`view-${Date.now().toString(36)}`,name,
            config:JSON.stringify({search,statusFilter,areaFilter,stageFilter,typeFilter,tagFilter,roleFilter,layers,statusGroups,tab})})}
          loadView={(config)=>{ try{const c=JSON.parse(config); setSearch(c.search??"");setStatusFilter(c.statusFilter??"");
            setAreaFilter(c.areaFilter??"");setStageFilter(c.stageFilter??"");setTypeFilter(c.typeFilter??"");
            setTagFilter(c.tagFilter??""); setRoleFilter(c.roleFilter??""); if(c.layers)setLayers(prev=>({...prev,...Object.fromEntries((Object.entries(c.layers) as [string,boolean][]).map(([k,v])=>[({Areas:"Worlds",Zones:"Regions",Stages:"Journey",Chapters:"Journey",Path:"Journey",Destinations:"Places",Scenes:"Steps",Moments:"Steps",Forks:"Fork"} as Record<string,string>)[k]??k,v]))})); if(c.statusGroups)setStatusGroups(prev=>{ const g=c.statusGroups as Record<string,boolean>;
            if("100" in g) return {...prev,...g};
            return {...prev,"100":g.implemented??true,"75":g["in-progress"]??true,
              "50":g.planned??true,"25":g.planned??true,
              blocked:g.blocked??true,unverified:g.unverified??true}; });
            if(c.tab)chooseTab(c.tab);}catch{say("Saved view is unreadable.");} }}
          deleteView={(id)=>deleteView.mutate(id)}/>}
        </div>
      </div>
      {bottomOpen&&<div role="separator" aria-label="Resize bottom drawer"
        aria-orientation="horizontal" aria-valuenow={Math.round(bottomSize)}
        aria-valuemin={200} aria-valuemax={900} tabIndex={0}
        title="Drag to resize the bottom drawer — the map refits as you drag. Double-click to reset."
        className="absolute left-1/2 top-0 z-20 h-3 w-32 -translate-x-1/2 cursor-ns-resize touch-none"
        onPointerDown={dragDrawer("bottom")}
        onDoubleClick={()=>setBottomSize(clampBottom(Math.round(innerHeight*0.52)))}
        onKeyDown={e=>{ const d=e.key==="ArrowUp"?16:e.key==="ArrowDown"?-16:0;
          if(d){ e.preventDefault(); setBottomSize(v=>clampBottom(v+d)); } }}>
        <span aria-hidden className="absolute left-1/2 top-[3px] h-[5px] w-14 -translate-x-1/2 rounded-full bg-[var(--accent)]/60"/>
      </div>}
    </section>
    {notice&&!controlsVisible&&<p role="status"
      className="card absolute left-1/2 z-50 max-w-[92vw] -translate-x-1/2 shadow-2xl"
      style={{top:56}}>
      {notice} <button aria-label="Dismiss notice" className="ml-2 underline" onClick={()=>setNotice("")}>dismiss</button></p>}
  </div>;
}
function Shell({children}:{children:React.ReactNode}){
  return <div className="h-dvh-safe bg-[var(--bg)] text-[var(--text)]"><SafeAreaTopScrim backgroundColor="var(--bg)"/>{children}</div>;
}
/* Startup skeleton: title, purpose and progress from the first
 * frame — never a blank page or a bare "loading" line. */
function BootSkeleton({slow,onRetry}:{slow:boolean;onRetry:()=>void}){
  return <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center"
    role="status" aria-label="Loading ILY Atlas">
    <h1 className="font-atlas text-3xl font-bold text-[var(--accent)]">✦ ILY Atlas</h1>
    <div aria-hidden className="flex gap-1.5">
      {[0,1,2,3].map(i=><span key={i} className="atlas-boot-hex block"
        style={{width:38,height:33,background:"var(--surface2)",
          clipPath:"polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)",
          animationDelay:`${i*0.15}s`}}/>)}
    </div>
    <div aria-hidden className="h-2 w-[min(280px,80vw)] overflow-hidden rounded-full"
      style={{background:"var(--surface2)"}}>
      <span className="atlas-boot-bar block h-full w-2/5 rounded-full"
        style={{background:"var(--accent)"}}/>
    </div>
    <p className="max-w-xs text-sm text-[var(--dim)]">
      {slow?"Still loading — the atlas is large, or the connection is slow."
        :"Loading Worlds, Regions and the Journey…"}</p>
    {slow&&<button aria-label="Retry loading the atlas" className="btn btn-on px-5"
      onClick={onRetry}>Retry</button>}
  </div>;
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
  "Hint":"💡","Mechanic":"⚙","Note/Instruction":"✎","Narration":"❝",
};
export const typeGlyph=(t:string)=>TYPE_GLYPH[t]??"•";

/* ---------------- Inline selection card ----------------
 * Tap anything, anywhere: this small card first. What it is (glyph +
 * plain-language type), where it sits (World › Region › Stage code),
 * how far along the Journey, status, taps, summary, and its
 * related records as tappable chips. The full inspector (every field)
 * opens only from "Edit full record". */
function SelectionCard(p:{record:Rec;records:Rec[];edges:Edge[];byId:Map<string,Rec>;isOwner?:boolean;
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
  const stageRec=stages.find(x=>x.stage===r.stage);
  const stageIdxInWorld=Number((stageRec?.extra?.worldBalance as
    {stageIndexInWorld?:number}|undefined)?.stageIndexInWorld??1);
  const stageColor=stageRec?.area
    ?worldInternalColor(stageRec.area,stageIdxInWorld-1)
    :STAGE_COLORS[Math.max(0,stages.findIndex(x=>x.stage===r.stage))%STAGE_COLORS.length]!;
  const stageTextColor=worldNumOf(stageRec?.area??r.area)>5?"#201018":"#fff";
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
    className="min-h-full bg-[var(--surface)] p-3">
    <div className="flex flex-wrap items-start gap-2">
      <span aria-hidden className="flex-none grid place-items-center rounded-full text-xl"
        style={{width:44,height:44,background:"var(--surface2)",color:m.color,
          border:`2px solid ${m.color}`}}>{typeGlyph(r.type)}</span>
      <div className="min-w-[7rem] flex-1">
        <h2 className="font-atlas text-lg font-bold leading-tight">{r.title}</h2>
        <p className="text-xs text-[var(--dim)]"><b>{displayType(r.type)}</b> — {TYPE_DEFS[r.type]??""}</p>
      </div>
      {p.isOwner&&<button aria-label="Edit full record" className="btn btn-on flex-none" onClick={p.onEdit}>✎ Edit</button>}
      <button aria-label="Close selection card" className="btn flex-none" onClick={p.onClose}>✕</button>
    </div>
    {/* where + when, as a visual breadcrumb */}
    <div className="flex flex-wrap items-center gap-1 mt-2" aria-label="Where and when">
      {r.area&&fact("◎", "World", displayWorldName(r.area))}
      {r.area&&r.zone&&<span aria-hidden className="text-[var(--dim)]">›</span>}
      {r.zone&&fact("◌","Region",r.zone)}
      {r.stage&&<span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold"
        style={{background:stageColor,color:stageTextColor}} title={`Stage ${stageCodeOfName(r.stage)} — ${r.stage}`}>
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
 * FULLSCREEN and NESTED. The Regions (zones) of the selected
 * Worlds form a PERFECT HEXAGON TESSELLATION (2026-12-30): each
 * Region ONCE, as one flat-top hexagon cell sharing exact edges
 * with its neighbours (no gaps, overlaps or holes) around its
 * Places and Steps, and each World ONCE, as the border traced
 * around the union of its Region hexagons exactly — Dark World and The Dark Room
 * appear exactly once each, the room's hexagon inside the world's
 * border, instead of band strips repeated above every row of a
 * timeline or Regions stacked as rectangles. Hexagons are one
 * uniform size across the display. Inside a Region hexagon the
 * Journey is one line that turns: straight rows justified to the
 * hexagon's width at that height, U-turn inside its slanted side,
 * back the other way — forward, back, forward, chevrons showing
 * direction. Between Regions and between Worlds alike the line
 * crosses the shared hex edge at its midpoint; a
 * Stage is a coloured stretch of line with its code pill on the
 * gate where it begins (order, not a container — Stage 2A crosses
 * Worlds). Fitted, the outermost World border sits one path
 * thickness (PATH_PX) from the screen edge. The hex-cell aspect
 * reflows to whatever rectangle the map owns,
 * live, as any drawer opens, closes and is resized (the drawers
 * push the map; they never cover it). Map controls render through
 * a portal into the left drawer, World toggles into the top menu
 * drawer, and the Journey Stages strip, minimap and legend are
 * collapsible edge tabs on the map's right edge.
 * Pan/zoom/focus leaves fit mode: columns freeze and drawer resizes
 * then preserve the centred point and scale fraction instead of
 * refitting. The arrangement is SOLVED per selection and screen
 * shape (2026-12-30): the selected Regions fold onto the hex
 * lattice in Journey order (consecutive Regions share an edge),
 * a deterministic beam search favouring compact screen-filling
 * shapes and contact between shortcut pairs (wormhole 2↔7,
 * sealed 8→6, 8→7, 5→4, 10→9, return 9→3), with a snake folding
 * as the guaranteed fallback for any selection. The map opens
 * fitted to the whole tessellation; the seven planned Worlds
 * are dashed borders in it.
 * Places are stars on the line, Steps dots on the line.
 * Only genuine branches leave it: Transit 1 fork (1A rose above its
 * row rejoining, 1B pearl below exiting to optional 2B), deferred
 * Spine spur in its hexagon's bottom padding, off-Journey
 * expansions, checkpoint flags. No release/star map here — deferred
 * to a drawer over the ILY app. Tap = inline selection card; the
 * Journey is a checkbox overlay beside the Stage codes, in the
 * Stages edge panel. The numbered selector in the top menu (All ‹ 1…10 ›)
 * is multi-select: each number toggles its World in/out of the
 * displayed set, the tessellation re-solved for exactly those
 * Worlds (nestedLayout onlyWorlds), not a zoom into the full
 * arrangement; All returns to every World and the arrows cycle
 * one World on its own, wrapping at both ends. */
function MapView(p:{records:Rec[];all:Rec[];edges:Edge[];layers:Record<string,boolean>;setLayers:any;
  statusGroups:Record<string,boolean>;setStatusGroups:any;selectedId:string;onSelect:(id:string)=>void;
  controlsSlot:HTMLElement|null;topSlot:HTMLElement|null;isOwner?:boolean;
  onHowToRead:()=>void;controlsVisible:boolean}){
  const wrapRef=useRef<HTMLDivElement>(null);
  const svgRef=useRef<SVGSVGElement>(null);
  const [view,setView]=useState({k:0.35,tx:0,ty:0});
  const [size,setSize]=useState({w:0,h:0});
  const [fitMode,setFitMode]=useState(true);
  /* The fit is always the current display — the whole
   * tessellation on open, or the toggled selection. Zooming to the playable
   * Journey (Worlds 1–3) is a manual focus, below. */
  const [cols,setCols]=useState(4);
  /* Aspect the layout geometry is justified to (fit mode only).
   * Frozen in manual mode along with cols, so pan/zoom geometry
   * never reflows under the user's fingers; drawer resizes then
   * preserve the centred point instead. */
  const [layoutAspect,setLayoutAspect]=useState<number|undefined>(undefined);
  const [showLayers,setShowLayers]=useState(true);
  const [highlightStage,setHighlightStage]=useState("");
  /* Edge expandables on the map's right edge (2026-12-31 drawer
   * split): Journey Stages strip, minimap, legend — collapsible
   * edge tabs, one panel at a time, all starting collapsed. */
  const [edgePanel,setEdgePanel]=useState<"stages"|"minimap"|"legend"|null>(null);
  /* World multi-select (2026-12-30): each numbered button in the
   * top bar toggles its World in/out of the displayed set.
   * null = every World (the opening fit); a list = just those
   * Worlds, re-solved into a tessellation filling the rectangle.
   * Persisted, so reopening the Atlas keeps the chosen display;
   * the old one-World choice migrates to a one-World set. */
  const [selectedWorlds,setSelectedWorlds]=useState<number[]|null>(()=>{ try{
    const raw=localStorage.getItem("atlas-selected-worlds");
    if(raw){ const arr=JSON.parse(raw) as unknown;
      if(Array.isArray(arr)){
        const nums=[...new Set(arr.map(Number)
          .filter(n=>Number.isInteger(n)&&n>=1&&n<=10))].sort((a,b)=>a-b);
        return nums.length&&nums.length<10?nums:null; } }
    const n=Number(localStorage.getItem("atlas-solo-world"));
    return n>=1&&n<=10?[n]:null; }catch{ return null; } });
  const selectedRef=useRef(selectedWorlds); selectedRef.current=selectedWorlds;
  const [pendingFocus,setPendingFocus]=useState("");
  /* Nest 0–2 lowest tiers as segments on a band attached to the
   * level above: 0 = Places/Steps as nodes, 1 = Steps as segments
   * on their Place's band, 2 = Places (subdivided into Steps) as
   * segments on their Region's band. Persisted. */
  const [nestTiers,setNestTiers]=useState<0|1|2>(()=>{ try{
    const n=Number(localStorage.getItem("atlas-nest-tiers"));
    return n===1||n===2?n:0; }catch{ return 0; } });
  const setNest=(n:0|1|2)=>{ setNestTiers(n);
    try{ localStorage.setItem("atlas-nest-tiers",String(n)); }catch{ /* private mode */ } };
  /* Hexagon resolution slider (2026-12-30): 1 World · 2 Region ·
   * 3 Place hexagons. Nesting bumps the effective resolution
   * down one (nest 1: 2→1, 3→2; nest 2: 3→2, 4→3), so at nest
   * tier 2 the slider gains a 4 Step stop. Persisted.
   * Default (2027-01-01, Dayne): 1 — one hexagon per World.
   * The storage key is versioned so a previously persisted
   * Region/Place choice does not silently override the new
   * default; choices made from now on persist under the new key. */
  const [hexResSlider,setHexResSlider]=useState<number>(()=>{ try{
    const n=Number(localStorage.getItem("atlas-hex-res-v2"));
    return n>=1&&n<=5?n:1; }catch{ return 1; } });
  /* Nesting bumps down one per nest tier (2026-12-30 fix), so the
   * slider gains one stop per tier and changing nest tier always
   * redraws the cells at a new effective resolution. */
  const hexSliderMax=3+nestTiers;
  /* Tile shape (2026-12-30): hexagon / square / triangle cells,
   * same perfect tessellation. Persisted. */
  const [tileShape,setTileShape]=useState<TileShape>(()=>{ try{
    const v=localStorage.getItem("atlas-tile-shape");
    return v==="square"||v==="triangle"?v:"hexagon";
  }catch{ return "hexagon"; } });
  const shapeRef=useRef(tileShape); shapeRef.current=tileShape;
  /* Global colour scheme (2026-12-31): three schemes, borders
   * carry the hue sequence, contents keep the same relation to
   * each base hue. Persisted; setActiveWorldScheme recolours
   * every surface together. */
  const [colourScheme,setColourScheme]=useState<WorldSchemeId>(()=>{ try{
    const v=localStorage.getItem("atlas-colour-scheme");
    const id=WORLD_SCHEMES.some(x=>x.id===v)
      ?v as WorldSchemeId:"rainbow-complement";
    setActiveWorldScheme(id); return id;
  }catch{ return "rainbow-complement"; } });
  const applyScheme=(id:WorldSchemeId)=>{
    setActiveWorldScheme(id); setColourScheme(id);
    try{ localStorage.setItem("atlas-colour-scheme",id); }
    catch{ /* private mode */ } };
  /* Res-3 grouping mode, explicit (2026-12-31): Stage-section
   * (Dayne's spec, default — World 1 solo res 3 = 3 cells) or
   * per-Place (one cell per Place). Persisted. */
  const [placeGrouping,setPlaceGrouping]=useState<PlaceGrouping>(()=>{ try{
    return localStorage.getItem("atlas-place-grouping")==="per-place"
      ?"per-place":"stage-section";
  }catch{ return "stage-section"; } });
  const groupingRef=useRef(placeGrouping);
  groupingRef.current=placeGrouping;
  const shapeNoun=tileShape==="hexagon"?"hexagon"
    :tileShape==="square"?"square":"triangle";
  const hexSlider=Math.min(hexResSlider,hexSliderMax);
  /* Dynamic smooth resize (2026-12-30): the slider is continuous
   * and nesting animates the effective resolution, so adjusting
   * either blends the integer layouts either side and refits the
   * view every frame — the map resizes smoothly under the finger
   * / through the nest change instead of jumping between stops.
   * effOverride carries the animated value during a nest change. */
  const [effOverride,setEffOverride]=useState<number|null>(null);
  const hexAnimRaf=useRef(0);
  const effectiveHexFloat=effOverride
    ??effectiveHexResFloat(hexSlider,nestTiers);
  const effectiveHex=Math.max(1,Math.min(3,
    Math.round(effectiveHexFloat))) as 1|2|3;
  const hexRef=useRef(effectiveHex); hexRef.current=effectiveHex;
  const colsRef=useRef(cols); colsRef.current=cols;
  const pointers=useRef(new Map<number,{x:number;y:number}>());
  const lastTapRef=useRef({t:0,x:0,y:0});
  const gesture=useRef<{mode:string;id?:string;sx:number;sy:number;ox:number;oy:number;moved:boolean;pinch?:number}>({mode:"",sx:0,sy:0,ox:0,oy:0,moved:false});
  const trail=useMemo(()=>trailSequence(p.all,p.edges),[p.all,p.edges]);
  const plannedSeq=useMemo(()=>plannedSequence(p.all,p.edges),[p.all,p.edges]);
  const seq=useMemo(()=>mapSequence(p.all,p.edges),[p.all,p.edges]);
  const spur=useMemo(()=>spurSequence(p.all),[p.all]);
  const specs=useMemo(()=>worldSpecs(p.all,p.edges),[p.all,p.edges]);
  const selectedSpecs=selectedWorlds
    ?specs.filter(w=>selectedWorlds.includes(w.num)):specs;
  const selectedNames=useMemo(()=>new Set(selectedSpecs.map(w=>w.name)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedWorlds,specs]);
  const soloSpec=selectedWorlds?.length===1?selectedSpecs[0]:undefined;
  const nestedTarget=useMemo(()=>{
    const lo=Math.max(1,Math.floor(effectiveHexFloat)) as 1|2|3;
    const hi=Math.min(3,Math.ceil(effectiveHexFloat)) as 1|2|3;
    const from=nestedLayout(p.all,p.edges,cols,layoutAspect,
      selectedWorlds??undefined,lo,tileShape,placeGrouping);
    if(lo===hi) return from;
    const to=nestedLayout(p.all,p.edges,cols,layoutAspect,
      selectedWorlds??undefined,hi,tileShape,placeGrouping);
    return blendLayouts(from,to,effectiveHexFloat-lo);
  },[p.all,p.edges,cols,layoutAspect,selectedWorlds,effectiveHexFloat,tileShape,placeGrouping]);
  /* Smooth movement between configurations (2026-12-30): toggling
   * Worlds / All / ‹ › captures the currently displayed layout and
   * view, then glides geometry + view to the newly solved
   * tessellation over ~650ms (blendLayouts interpolates node
   * positions, hexagon vertices, World borders, pills, bounds).
   * Entering Worlds grow out of their centre, leaving Worlds
   * collapse into theirs. A new toggle mid-glide retargets from
   * the current blend; pan/zoom/resize cancels to the target;
   * prefers-reduced-motion snaps instantly. */
  const [anim,setAnim]=useState<{from:NestedLayout;
    fromView:{k:number;tx:number;ty:number};
    toView:{k:number;tx:number;ty:number};start:number}|null>(null);
  const [animT,setAnimT]=useState(1);
  const animRaf=useRef(0);
  const animTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const animRef=useRef(anim); animRef.current=anim;
  const easeInOut=(t:number)=>t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const nested=anim?blendLayouts(anim.from,nestedTarget,easeInOut(animT))
    :nestedTarget;
  const displayedRef=useRef(nested); displayedRef.current=nested;
  const cancelAnim=()=>{ if(animRaf.current) cancelAnimationFrame(animRaf.current);
    animRaf.current=0;
    if(animTimer.current) clearTimeout(animTimer.current);
    animTimer.current=null;
    if(animRef.current) setAnim(null); setAnimT(1); };
  const startAnim=(from:NestedLayout,
      fromView:{k:number;tx:number;ty:number},
      toView:{k:number;tx:number;ty:number})=>{
    if(typeof matchMedia!=="undefined"
      &&matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    if(![fromView.k,fromView.tx,fromView.ty,toView.k,toView.tx,toView.ty]
      .every(Number.isFinite)||fromView.k<=0||toView.k<=0) return false;
    if(animRaf.current) cancelAnimationFrame(animRaf.current);
    if(animTimer.current) clearTimeout(animTimer.current);
    /* Start from the first frame's own timestamp: rAF timestamps
     * and performance.now() do not share an epoch everywhere, and
     * mixing them overshoots the easing to scale(Infinity). */
    const state={from,fromView,toView,start:0};
    setAnim(state); setAnimT(0);
    const tick=(now:number)=>{
      if(!state.start) state.start=now;
      const t=Math.max(0,Math.min(1,(now-state.start)/650));
      const e=easeInOut(t);
      setAnimT(t);
      setView({k:Math.max(0.03,Math.min(2.5,Math.exp(Math.log(fromView.k)
          +(Math.log(toView.k)-Math.log(fromView.k))*e))),
        tx:fromView.tx+(toView.tx-fromView.tx)*e,
        ty:fromView.ty+(toView.ty-fromView.ty)*e});
      if(t<1) animRaf.current=requestAnimationFrame(tick);
      else{ animRaf.current=0;
        if(animTimer.current) clearTimeout(animTimer.current);
        animTimer.current=null; setAnim(null); setAnimT(1); } };
    animRaf.current=requestAnimationFrame(tick);
    /* Landing guarantee: if rAF stalls (background tab, occluded
     * webview), the glide still lands exactly on the target. */
    animTimer.current=setTimeout(()=>{
      if(animRaf.current) cancelAnimationFrame(animRaf.current);
      animRaf.current=0; animTimer.current=null;
      setView(toView); setAnim(null); setAnimT(1); },800);
    return true; };
  const layout=nested.pos; const bounds=nested.bounds;
  const visibleIds=useMemo(()=>new Set(p.records.map(r=>r.id)),[p.records]);
  const pos=(r:Rec)=>layout.get(r.id)??{x:r.x,y:120};
  const dests=useMemo(()=>p.all.filter(r=>r.type==="Destination").sort((a,b)=>a.order-b.order),[p.all]);
  const stages=useMemo(()=>p.all.filter(r=>r.type==="Stage").sort((a,b)=>a.order-b.order),[p.all]);
  const areas=useMemo(()=>p.all.filter(r=>r.type==="Area").sort((a,b)=>a.order-b.order),[p.all]);
  const zones=useMemo(()=>p.all.filter(r=>r.type==="Zone").sort((a,b)=>a.order-b.order),[p.all]);
  /* Memoised lookups (lag fix): per-node/per-segment findIndex and
   * find scans over every record, on every pan frame, added up. */
  const byId=useMemo(()=>new Map(p.all.map(r=>[r.id,r])),[p.all]);
  const seqIndex=useMemo(()=>new Map(seq.map((r,i)=>[r.id,i])),[seq]);
  const destIndex=useMemo(()=>new Map(dests.map((r,i)=>[r.id,i])),[dests]);
  /* World colours (2026-12-30): rainbow downwards darkened
   * (Worlds 1–5), back in reverse upwards brighter (6–10);
   * Stage/Region colours cycle each World's
   * complementary content family (complement + split-
   * complementary of its primary border hue). */
  const stageColorMap=useMemo(()=>{ const m=new Map<string,string>();
    stages.forEach((st,i)=>{ if(m.has(st.stage)) return;
      const idx=Number((st.extra?.worldBalance as
        {stageIndexInWorld?:number}|undefined)?.stageIndexInWorld??0);
      m.set(st.stage,st.area&&idx
        ?worldInternalColor(st.area,idx-1)
        :STAGE_COLORS[i%STAGE_COLORS.length]!); }); return m; },[stages,colourScheme]);
  const worldColorMap=useMemo(()=>{ const m=new Map<string,string>();
    areas.forEach((a,i)=>{ const n=displayWorldName(a.title);
      if(!m.has(n)) m.set(n,worldNumOf(n)?worldPrimaryColor(n)
        :AREA_COLORS[i%AREA_COLORS.length]!); }); return m; },[areas,colourScheme]);
  const regionColorMap=useMemo(()=>{ const m=new Map<string,string>();
    const perWorld=new Map<string,number>();
    for(const g of nested.regions){ const i=perWorld.get(g.world)??0;
      perWorld.set(g.world,i+1);
      m.set(`${g.world}|${g.name}`,worldInternalColor(g.world,i)); }
    return m; },[nested,colourScheme]);
  /* Container → record for the label pills. Playable Region
   * containers are named from node zone fields, which carry older
   * spellings ("Heart-Seed & Tiny House" for the Kafka House
   * Region, split Kafka House runs) that don't literally match a
   * Zone record title — those pills rendered as dead text. Match
   * normalised names + known aliases so every pill is a button. */
  const containerRec=useMemo(()=>{ const m=new Map<string,Rec>();
    const norm=(s:string)=>s.toLowerCase().replace(/^the /,"")
      .replace(/[^a-z0-9]+/g," ").trim();
    for(const a of areas) if(!m.has(`world:${displayWorldName(a.title)}`))
      m.set(`world:${displayWorldName(a.title)}`,a);
    for(const z of zones){ if(!m.has(`region:${z.title}`)) m.set(`region:${z.title}`,z);
      if(!m.has(`region-norm:${norm(z.title)}`)) m.set(`region-norm:${norm(z.title)}`,z); }
    const kafka=m.get("region-norm:kafka house");
    if(kafka&&!m.has("region:Heart-Seed & Tiny House"))
      m.set("region:Heart-Seed & Tiny House",kafka);
    return m; },[areas,zones]);
  /* Deferred until the left drawer or legend edge panel opens —
   * layout validation walks every record and must not delay the
   * map's first paint. */
  const checks=useMemo(()=>(p.controlsVisible||edgePanel==="legend")
    ?layoutValidation(p.all,p.edges):[],
    [p.controlsVisible,edgePanel,p.all,p.edges]);
  const seqPts=seq.map(r=>pos(r));
  const trailPts=seqPts.slice(0,trail.length);
  const journeyOn=!!p.layers["Journey"];
  /* Quantised zoom (2026-12-30, "make it better"): every drawn size
   * derives from u=1/k, so a pan/pinch re-rendered ~2,600 SVG
   * elements per frame. Sizes now derive from a bucketed u (thirds
   * of an octave) and visibility from a bucketed viewport, and the
   * map layers + drawer controls are memoised on those buckets —
   * panning is a transform change only, pinch re-renders only when
   * it crosses a bucket. k/u below are the bucketed values; the
   * real view.k is used only for the transform and hit math. */
  const u=Math.pow(2,Math.round(Math.log2(1/view.k)*3)/3), k=1/u;
  const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
  const destR=clamp(11*u,15,34), sceneR=clamp(4.6*u,7,16),
    badgeR=clamp(7*u,9,20), crossR=clamp(9*u,11,26);
  const fitModeRef=useRef(true); fitModeRef.current=fitMode;
  /* Coalesce pan/wheel/resize view updates to one render per frame
   * (lag fix): pointermove and the drawer animation fire faster
   * than the SVG can re-render. */
  const viewRaf=useRef(0); const pendingView=useRef<null|((v:{k:number;tx:number;ty:number})=>{k:number;tx:number;ty:number})>(null);
  const scheduleView=(fn:(v:{k:number;tx:number;ty:number})=>{k:number;tx:number;ty:number})=>{
    pendingView.current=fn;
    if(viewRaf.current) return;
    viewRaf.current=requestAnimationFrame(()=>{ viewRaf.current=0;
      const f=pendingView.current; pendingView.current=null;
      if(f) setView(v=>f(v)); }); };
  const viewRef=useRef(view); viewRef.current=view;
  const sizeRef=useRef(size);
  const dataRef=useRef({all:p.all,edges:p.edges,trailLen:trail.length,spurLen:spur.length});
  dataRef.current={all:p.all,edges:p.edges,trailLen:trail.length,spurLen:spur.length};
  /* Dynamic fit-to-fill: the layout justifies vertically to the
   * exact aspect of the padded map rectangle (journeyFit solves the
   * row-pitch scale), so a uniform fit fills BOTH axes — outermost
   * outline one path thickness from every edge, no letterbox strip
   * on phones, no dead margin when the drawer/detail takes space.
   * Column count is the one whose required pitch scale sits closest
   * to natural, so filling spreads/tightens rows least. (Discrete
   * cols alone regressed this: nearest-aspect cols still left both
   * axes short on a phone.) */
  const fitAspect=(w:number,h:number)=>(w-PATH_PX*2)/Math.max(1,h-PATH_PX*2);
  const colsFor=(w:number,h:number,all=p.all,edges=p.edges,
      sel:number[]|null=selectedRef.current,hex:1|2|3=hexRef.current,
      shape:TileShape=shapeRef.current)=>
    chooseFitCols(all,edges,fitAspect(w,h),sel??undefined,hex,shape,groupingRef.current);
  const fitView=(w:number,h:number,c:number,all=p.all,edges=p.edges,
      sel:number[]|null=selectedRef.current,hex:1|2|3=hexRef.current,
      shape:TileShape=shapeRef.current)=>{
    const b=journeyBounds(all,edges,c,fitAspect(w,h),sel??undefined,hex,shape,groupingRef.current);
    const kk=Math.min((w-PATH_PX*2)/b.w,(h-PATH_PX*2)/b.h);
    return {k:kk,tx:(w-b.w*kk)/2-b.x*kk,ty:(h-b.h*kk)/2-b.y*kk}; };
  /* Fit the current display: the whole tessellation (the opening
   * fit), or the toggled selection full screen. Handlers read size/view
   * through refs so memoised controls/layers never act on a stale
   * closure. */
  const fitAll=(sel:number[]|null=selectedRef.current,animate=false,
      hex:1|2|3=hexRef.current,shape:TileShape=shapeRef.current)=>{
    const {w,h}=sizeRef.current;
    fitModeRef.current=true; setFitMode(true);
    if(!w) return;
    const c=colsFor(w,h,p.all,p.edges,sel,hex,shape); setCols(c);
    setLayoutAspect(fitAspect(w,h));
    const target=fitView(w,h,c,p.all,p.edges,sel,hex,shape);
    /* Selection changes glide; Fit/resize/data refits snap. */
    if(!(animate&&startAnim(displayedRef.current,viewRef.current,target))){
      cancelAnim(); setView(target); } };
  const fitWholeMap=()=>fitAll();
  /* Dynamic smooth resize: fit the view to the blended bounds at
   * a fractional effective resolution, this frame, keeping the
   * current cols knob so nothing jumps mid-drag/mid-animation.
   * Landing on an integer (slider release, nest animation end)
   * glides to the optimal cols via fitAll. */
  const fitDynamic=(effFloat:number)=>{
    const {w,h}=sizeRef.current;
    fitModeRef.current=true; setFitMode(true);
    if(!w) return;
    cancelAnim();
    setLayoutAspect(fitAspect(w,h));
    const lo=Math.max(1,Math.floor(effFloat)) as 1|2|3;
    const hi=Math.min(3,Math.ceil(effFloat)) as 1|2|3;
    const bLo=journeyBounds(p.all,p.edges,colsRef.current,
      fitAspect(w,h),selectedRef.current??undefined,lo,shapeRef.current,
      groupingRef.current);
    const b=lo===hi?bLo:(()=>{ const bHi=journeyBounds(p.all,p.edges,
        colsRef.current,fitAspect(w,h),
        selectedRef.current??undefined,hi,shapeRef.current,
        groupingRef.current);
      const t=effFloat-lo;
      return {x:bLo.x+(bHi.x-bLo.x)*t,y:bLo.y+(bHi.y-bLo.y)*t,
        w:bLo.w+(bHi.w-bLo.w)*t,h:bLo.h+(bHi.h-bLo.h)*t}; })();
    const kk=Math.min((w-PATH_PX*2)/b.w,(h-PATH_PX*2)/b.h);
    setView({k:kk,tx:(w-b.w*kk)/2-b.x*kk,ty:(h-b.h*kk)/2-b.y*kk}); };
  const stopHexAnim=()=>{ if(hexAnimRaf.current)
    cancelAnimationFrame(hexAnimRaf.current); hexAnimRaf.current=0; };
  /* Slider drag: continuous — the map blends/resizes live.
   * Release (snap=true) settles on the nearest stop and glides
   * to its optimal fit. */
  const applyHexRes=(n:number,snap=false)=>{
    stopHexAnim(); setEffOverride(null);
    const clamped=Math.max(1,Math.min(hexSliderMax,n));
    const settled=snap?Math.round(clamped):clamped;
    setHexResSlider(settled);
    try{ localStorage.setItem("atlas-hex-res-v2",String(settled)); }catch{ /* private mode */ }
    const effFloat=effectiveHexResFloat(settled,nestTiers);
    hexRef.current=effectiveHexRes(settled,nestTiers);
    if(snap) fitAll(selectedRef.current,true,hexRef.current);
    else fitDynamic(effFloat); };
  /* Nest change: animate the effective resolution from its
   * current value to the bumped target over ~650ms, refitting
   * every frame, then glide to the optimal integer fit. */
  const applyNest=(n:0|1|2)=>{
    const fromEff=effectiveHexFloat;
    setNest(n);
    const slider=Math.round(Math.min(hexResSlider,3+n));
    if(slider!==hexResSlider){ setHexResSlider(slider);
      try{ localStorage.setItem("atlas-hex-res-v2",String(slider)); }catch{ /* private mode */ } }
    const toEff=effectiveHexResFloat(slider,n);
    hexRef.current=effectiveHexRes(slider,n);
    stopHexAnim();
    if(typeof matchMedia!=="undefined"
      &&matchMedia("(prefers-reduced-motion: reduce)").matches){
      setEffOverride(null);
      fitAll(selectedRef.current,true,hexRef.current); return; }
    let start=0;
    const tick=(now:number)=>{
      if(!start) start=now;
      const t=Math.max(0,Math.min(1,(now-start)/650));
      const e=easeInOut(t);
      const eff=fromEff+(toEff-fromEff)*e;
      setEffOverride(eff);
      fitDynamic(eff);
      if(t<1) hexAnimRaf.current=requestAnimationFrame(tick);
      else{ hexAnimRaf.current=0; setEffOverride(null);
        fitAll(selectedRef.current,true,hexRef.current); } };
    hexAnimRaf.current=requestAnimationFrame(tick); };
  /* Tile shape change: redraw the cells as hexagons, squares or
   * triangles, gliding from the current tessellation to the new
   * one (blendLayouts morphs the cell polygons). */
  const applyShape=(shape:TileShape)=>{
    if(shape===tileShape) return;
    shapeRef.current=shape; setTileShape(shape);
    try{ localStorage.setItem("atlas-tile-shape",shape); }
    catch{ /* private mode */ }
    fitAll(selectedRef.current,true,hexRef.current,shape); };
  /* Grouping change: redraw res-3 cells Stage-section ↔ per-Place,
   * gliding/crossfading from the current tessellation. */
  const applyGrouping=(g:PlaceGrouping)=>{
    if(g===placeGrouping) return;
    groupingRef.current=g; setPlaceGrouping(g);
    try{ localStorage.setItem("atlas-place-grouping",g); }
    catch{ /* private mode */ }
    fitAll(selectedRef.current,true,hexRef.current); };
  /* Show a toggled selection (null = All), fitted
   * immediately; toggling always refits, even after manual
   * pan/zoom. A highlighted Stage that does not pass through any
   * newly shown World is cleared rather than dimming it all. */
  const showWorlds=(sel:number[]|null)=>{
    selectedRef.current=sel; setSelectedWorlds(sel);
    try{ if(sel) localStorage.setItem("atlas-selected-worlds",
        JSON.stringify(sel));
      else localStorage.removeItem("atlas-selected-worlds");
      localStorage.removeItem("atlas-solo-world");
    }catch{ /* private mode */ }
    if(sel&&highlightStage){
      const names=new Set(specs.filter(w=>sel.includes(w.num))
        .map(w=>w.name));
      if(!seq.some(r=>r.stage===highlightStage&&names.has(broadAreaOf(r))))
        setHighlightStage(""); }
    fitAll(sel,true); };
  /* Each number is a toggle: from All, tapping a number switches
   * that World off; tapping it again switches it back on, and
   * switching the last one back on (or the last remaining one
   * off) returns to All — the map is never empty. */
  const toggleWorld=(n:number)=>{
    const all=specs.map(w=>w.num);
    const base=selectedRef.current??all;
    const next=base.includes(n)?base.filter(x=>x!==n)
      :[...base,n].sort((a,b)=>a-b);
    showWorlds(next.length&&next.length<all.length?next:null); };
  /* The ‹ › arrows cycle one World on its own full screen,
   * wrapping at both ends (from All, › enters World 1 and ‹
   * World 10; from a selection, the next/previous World alone). */
  const cycleWorld=(dir:1|-1)=>{
    if(!specs.length) return;
    const count=specs.length;
    const cur=selectedRef.current;
    const anchor=cur==null?(dir>0?0:count+1)
      :dir>0?Math.max(...cur):Math.min(...cur);
    const next=((anchor-1+dir+count)%count)+1;
    showWorlds([next]); };
  useEffect(()=>{ if(selectedWorlds&&specs.length
      &&selectedWorlds.some(n=>!specs.some(w=>w.num===n))){
      const kept=selectedWorlds.filter(n=>specs.some(w=>w.num===n));
      showWorlds(kept.length&&kept.length<specs.length?kept:null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[selectedWorlds,specs]);
  const focusRect=(r:{x:number;y:number;w:number;h:number})=>{
    const {w,h}=sizeRef.current; if(!w) return;
    goManual();
    const kk=clamp(Math.min(w/Math.max(1,r.w),h/Math.max(1,r.h)),0.03,1.2);
    setView({k:kk,tx:w/2-(r.x+r.w/2)*kk,ty:h/2-(r.y+r.h/2)*kk}); };
  /* Zoom to the playable Journey Worlds (1–3); Fit tessellation
   * returns to the whole arrangement. */
  const focusJourney=()=>{ const ws=nested.worlds.filter(w=>!w.planned);
    if(!ws.length) return;
    const x=Math.min(...ws.map(w=>w.x)), y=Math.min(...ws.map(w=>w.y));
    focusRect({x,y,w:Math.max(...ws.map(w=>w.x+w.w))-x,
      h:Math.max(...ws.map(w=>w.y+w.h))-y}); };
  /* START / END / Journey 1–3 are whole-map destinations: from a
   * toggled selection they return to all Worlds first, then focus
   * once the full layout is back (pendingFocus effect). */
  const goWholeMap=(what:string)=>{
    if(selectedRef.current==null){
      if(what==="journey") focusJourney();
      else if(trail.length) focusPt(pos(what==="start"?trail[0]!:trail[trail.length-1]!));
    } else { setPendingFocus(what); showWorlds(null); } };
  useEffect(()=>{ if(selectedWorlds!==null||!pendingFocus) return;
    const what=pendingFocus; setPendingFocus("");
    if(what==="journey") focusJourney();
    else if(trail.length) focusPt(pos(what==="start"?trail[0]!:trail[trail.length-1]!));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[selectedWorlds,pendingFocus,nested]);
  const goManual=()=>{ cancelAnim(); fitModeRef.current=false; setFitMode(false); };
  const focusPt=(q:{x:number;y:number})=>{ const {w,h}=sizeRef.current;
    if(!w) return; goManual();
    const kk=clamp(Math.min(w/760,h/980),0.3,0.85);
    setView({k:kk,tx:w/2-q.x*kk,ty:h/2-q.y*kk}); };
  const zoomBy=(f:number)=>{ const {w,h}=sizeRef.current; if(!w)return;
    goManual(); const v=viewRef.current;
    const cx=w/2,cy=h/2, kk=clamp(v.k*f,0.03,2.5);
    setView({k:kk,tx:cx-(cx-v.tx)*(kk/v.k),ty:cy-(cy-v.ty)*(kk/v.k)}); };
  /* Zoom centred on a screen point (double-tap / double-click). */
  const zoomAt=(clientX:number,clientY:number,f:number)=>{
    const rect=svgRef.current?.getBoundingClientRect(); if(!rect) return;
    goManual(); const v=viewRef.current;
    const px=clientX-rect.left, py=clientY-rect.top;
    const wx=(px-v.tx)/v.k, wy=(py-v.ty)/v.k;
    const kk=clamp(v.k*f,0.03,2.5);
    setView({k:kk,tx:px-wx*kk,ty:py-wy*kk}); };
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
      cancelAnim();
      const d=dataRef.current;
      /* Coalesce to one refit/render per animation frame while the
       * drawer animates or is dragged (lag fix). */
      scheduleView(()=>{
        if(fitModeRef.current){
          const best=colsFor(w,h,d.all,d.edges,selectedRef.current);
          setCols(best);
          setLayoutAspect(fitAspect(w,h));
          return fitView(w,h,best,d.all,d.edges,selectedRef.current);
        }
        if(prev.w&&prev.h){
          const v=viewRef.current;
          const f=Math.min(w/prev.w,h/prev.h), kk=clamp(v.k*f,0.03,2.5);
          const cx=(prev.w/2-v.tx)/v.k, cy=(prev.h/2-v.ty)/v.k;
          return {k:kk,tx:w/2-cx*kk,ty:h/2-cy*kk};
        }
        return viewRef.current;
      }); });
    ro.observe(el); return ()=>ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  /* Data changes (records added/removed/renamed, edges rewired)
   * refit in fit mode — fit must never go stale behind new data. */
  useEffect(()=>{ if(fitMode&&size.w&&trail.length) fitAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[p.all,p.edges]);
  const toWorld=(cx:number,cy:number)=>{ const rect=svgRef.current!.getBoundingClientRect();
    return {x:(cx-rect.left-view.tx)/view.k,y:(cy-rect.top-view.ty)/view.k}; };
  /* Only nodes near the screen are rendered/focusable — off-screen
   * tab stops are unreachable clutter. The viewport is bucketed
   * (384 world units, expanded) so panning within a bucket reuses
   * the memoised layers instead of re-rendering every node; nodes
   * just outside the edge may stay drawn/focusable until the next
   * bucket, which is the price of transform-only panning. */
  const visRaw={x0:-view.tx/view.k,x1:(size.w-view.tx)/view.k,
    y0:-view.ty/view.k,y1:(size.h-view.ty)/view.k};
  const VQ=384;
  const vis=anim
    ?{x0:Math.min(anim.from.bounds.x,bounds.x)-480,
      x1:Math.max(anim.from.bounds.x+anim.from.bounds.w,bounds.x+bounds.w)+480,
      y0:Math.min(anim.from.bounds.y,bounds.y)-480,
      y1:Math.max(anim.from.bounds.y+anim.from.bounds.h,bounds.y+bounds.h)+480}
    :{x0:Math.floor((visRaw.x0-192)/VQ)*VQ,
      x1:Math.ceil((visRaw.x1+192)/VQ)*VQ,
      y0:Math.floor((visRaw.y0-192)/VQ)*VQ,
      y1:Math.ceil((visRaw.y1+192)/VQ)*VQ};
  const selectedRec=byId.get(p.selectedId);
  const nodeRecords=useMemo(()=>[...p.records.filter(r=>!["Area","Zone","Stage"].includes(r.type)
      /* Nested tiers collapse into segment bands (below), not nodes.
       * Fork/expansion Steps stay nodes — they have no Place band. */
      &&!(nestTiers>=1&&(r.type==="Scene"||r.type==="Connector Scene")
        &&r.extra?.offTrail!==true&&nested.meta.has(r.id))
      &&!(nestTiers>=2&&r.type==="Destination"&&nested.meta.has(r.id))),
    ...(selectedRec&&!visibleIds.has(selectedRec.id)&&isGameplayRecord(selectedRec)
      &&!["Area","Zone","Stage"].includes(selectedRec.type)?[selectedRec]:[])]
    .filter(r=>{ if(selectedWorlds&&!selectedNames.has(broadAreaOf(r))
        &&!(anim&&anim.from.worlds.some(w=>w.name===broadAreaOf(r))))
        return false;
      const q=layout.get(r.id)??{x:r.x,y:120};
      /* Bounds clamp: audit-placeholder nodes orbit below the map;
       * the bucketed viewport must not resurrect them as off-screen
       * tab stops at fit. Every real map node sits inside bounds. */
      return q.x>=vis.x0&&q.x<=vis.x1&&q.y>=vis.y0&&q.y<=vis.y1
        &&(!!anim||(q.x>=bounds.x-80&&q.x<=bounds.x+bounds.w+80
        &&q.y>=bounds.y-80&&q.y<=bounds.y+bounds.h+80)); }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p.records,selectedRec,visibleIds,layout,bounds,vis.x0,vis.x1,vis.y0,vis.y1,selectedWorlds,selectedNames,nestTiers,nested]);
  /* Selecting a record from elsewhere (related chip, table, tree)
   * pans it into view when the user has taken manual control of
   * the map. In fit mode everything is already visible; selecting
   * a node on the map itself never moves the map under the finger. */
  const lastSelRef=useRef("");
  useEffect(()=>{ if(!p.selectedId||p.selectedId===lastSelRef.current) return;
    lastSelRef.current=p.selectedId;
    if(fitModeRef.current||!sizeRef.current.w) return;
    const r=byId.get(p.selectedId);
    if(!r||!isGameplayRecord(r)||["Area","Zone","Stage"].includes(r.type)) return;
    if(selectedWorlds&&!selectedNames.has(broadAreaOf(r))) return;
    const q=layout.get(r.id); if(!q) return;
    const v=viewRef.current, {w,h}=sizeRef.current;
    const sx=q.x*v.k+v.tx, sy=q.y*v.k+v.ty;
    if(sx<48||sx>w-48||sy<48||sy>h-48)
      setView({k:v.k,tx:w/2-q.x*v.k,ty:h/2-q.y*v.k});
  },[p.selectedId,byId,layout,selectedWorlds,selectedNames]);
  const dimmed=(r:Rec)=>journeyOn&&!!highlightStage&&r.stage!==highlightStage;
  /* Stage codes: playable Journey stages, then the planned Worlds'
   * stages (9–13, 2B, RW) — tapping one pans to it, planned or not. */
  const journeyStages=useMemo(()=>{ const seen=new Set<string>();
    return stages.filter(st=>{ if(seen.has(st.stage)) return false;
      const onMap=seq.some(r=>r.stage===st.stage
          &&(!selectedWorlds||selectedNames.has(broadAreaOf(r))))
        &&(st.extra?.optional!==true||st.extra?.plannedWorld===true);
      if(onMap) seen.add(st.stage); return onMap; }); },[stages,seq,selectedWorlds,selectedNames]);
  const stageColor=(stage:string)=>stageColorMap.get(stage)??STAGE_COLORS[0]!;
  const short=(t:string,n:number)=>{ const s=t.replace(/^The /,""); return s.length>n?s.slice(0,n-1)+"…":s; };
  const highlighted=journeyStages.find(s=>s.stage===highlightStage);
  const hint=highlighted?`Stage ${stageCode(highlighted)} · ${highlighted.title}`
    :!journeyOn?"Journey off — Places and Steps only; tick Journey for the line and Stages"
    :soloSpec?`World ${soloSpec.num} of ${specs.length} full screen — ${soloSpec.name}${soloSpec.planned?" (planned, dashed)":""} · tap numbers in the top menu to toggle Worlds in/out (the tessellation re-solves), or use ‹ › to cycle one World at a time · All shows every World · its Regions tessellate inside its border · connectors to unselected Worlds are hidden · tap anything for its card`
    :selectedWorlds?`Worlds ${selectedWorlds.join(" · ")} selected (${selectedWorlds.length} of ${specs.length}) — tap numbers in the top menu to toggle Worlds in/out and the hexagon grid re-solves into a perfect tessellation for exactly those Worlds · All shows every World · connectors to unselected Worlds are hidden · tap anything for its card`
    :"fullscreen perfect hexagon tessellation of Worlds — every Region hexagon shares exact edges with its neighbours, no gaps, overlaps or holes, solved for this screen shape; chain Worlds touch at their gates and shortcut pairs (wormhole 2↔7, sealed 8→6, 8→7, 5→4, 10→9, return 9→3) sit in contact where the folding allows (planned Worlds dashed; Worlds 1–5 rainbow darkened, 6–10 brighter in reverse) · each World border is traced around its Region hexagons · World pills show Regions/Stages/% of average size, Region pills their Stage count · at whole-map fit only Region-entry Stage pills show and most Place/Step names stay hidden; zoom in (pinch, double-tap, ＋) for every Stage pill and name, or tap the numbers in the top menu to toggle Worlds in/out — the grid re-solves to fit perfectly every time (‹ › cycle one World full screen) · tap anything for its card · drag to pan · hexagon resolution is the ⬡ control at the map's bottom-left (1 World = one hexagon per World, the default · 2 Region · 3 Place; the slider, nest tiers, tile shape, filters, layers and palettes are in the left Controls drawer), wide views (Table, Tree, Dashboard, Audit, Changes, Export) are in the Menu and bottom drawer, and the Journey Stages strip, minimap and legend are the edge tabs on the right of the map";
  const nodeDown=(r:Rec)=>(e:React.PointerEvent)=>{ e.stopPropagation();
    pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    gesture.current={mode:"node",id:r.id,sx:e.clientX,sy:e.clientY,
      ox:viewRef.current.tx,oy:viewRef.current.ty,moved:false}; };
  /* Nested outlines, drawn once each: the World border traced
   * around its Region hexagons exactly, each Region one dashed
   * hexagon inside it around its Places and Steps. The label is a
   * pill: a Region pill just inside its hexagon's flat top, a
   * World pill on its border at the clearest sampled point — tap
   * it for the World/Region card. */
  const worldColor=(name:string)=>worldColorMap.get(name)??AREA_COLORS[0]!;
  /* Compact-zoom label collision pass: World pills sit on borders
   * that Region pills also hug, so at whole-map fit they covered
   * Region names. Shift each World pill vertically (screen-space
   * steps) to the first offset that clears every Region pill and
   * every already-shifted World pill; full labels return on zoom. */
  const worldPillShift=useMemo(()=>{ const m=new Map<string,number>();
    if(k>=0.3) return m;
    const rFont=10.5/k, wFont=11/k;
    const regionRects=nested.regions.map(r=>({x:r.pillX,y:r.pillY,
      w:Math.min(r.w,r.name.length*rFont*0.56+rFont*1.3),h:rFont*1.65}));
    const placed:{x:number;y:number;w:number;h:number}[]=[];
    for(const w of nested.worlds){
      const label=`${w.num??""} ${worldShortName(w.name)}`;
      const pw=Math.min(label.length,16)*wFont*0.56+wFont*1.3, ph=wFont*1.65;
      let bestDy=0,bestScore=Infinity;
      for(const step of [0,1,-1,2,-2,3,-3]){
        const dy=step*(ph+6/k), cy=w.pillY+dy;
        let score=Math.abs(step)*10;
        for(const r of [...regionRects,...placed]){
          const ox=Math.min(w.pillX+pw/2,r.x+r.w/2)-Math.max(w.pillX-pw/2,r.x-r.w/2);
          const oy=Math.min(cy+ph/2,r.y+r.h/2)-Math.max(cy-ph/2,r.y-r.h/2);
          if(ox>0&&oy>0) score+=ox*oy;
        }
        if(cy-ph/2<bounds.y||cy+ph/2>bounds.y+bounds.h) score+=1e7;
        if(score<bestScore){ bestScore=score; bestDy=dy; }
        if(score<=Math.abs(step)*10) break;
      }
      m.set(`${w.name}-${w.from}`,bestDy);
      placed.push({x:w.pillX,y:w.pillY+bestDy,w:pw,h:ph});
    }
    return m;
  },[k,nested,bounds]);
  const containerOutline=(c:ContainerRect,pillOnly=false)=>{
    const isWorld=c.kind==="world";
    if(isWorld?!p.layers["Worlds"]:!p.layers["Regions"]) return null;
    /* Cull off-screen containers (lag fix). Outlines may render
     * partially at the edge when zoomed, but label pills are
     * controls: only drawn when their centre is on screen, never
     * clipped half-off the edge. */
    if(c.x+c.w<vis.x0-160||c.x>vis.x1+160||c.y+c.h<vis.y0-160||c.y>vis.y1+160)
      return null;
    if(pillOnly&&(c.pillX<vis.x0+24||c.pillX>vis.x1-24
      ||c.pillY<vis.y0+26||c.pillY>vis.y1-26)) return null;
    const rec=containerRec.get(`${c.kind}:${c.name}`)
      ??containerRec.get(`region-norm:${c.name.toLowerCase()
        .replace(/^the /,"").replace(/[^a-z0-9]+/g," ").trim()}`)
      ??(!isWorld?seq[c.from]:undefined);
    /* World outline = primary border colour (rainbow darkened
     * Worlds 1–5, reverse brighter 6–10);
     * Region outline = its entry
     * in that World's complementary palette. */
    const color=isWorld?worldColor(c.world)
      :(regionColorMap.get(`${c.world}|${c.name}`)??worldColor(c.world));
    const pal=worldPalette(c.num??worldNumOf(c.world));
    const sel=!!rec&&p.selectedId===rec.id;
    /* World pills carry the World number (1–10) so the order
     * reads at whole-map fit, where names alone would be tiny;
     * short names keep the pill compact on its border.
     * Semantic zoom for labels (2026-12-30): at whole-map fit on
     * a phone the capped world-unit font rendered ~6px screen
     * text in ~10px pills — unreadable and untappable. Compact
     * pills therefore use a minimum screen font (11px World /
     * 10.5px Region) with a short label that fits the cell at
     * that size (counts stay in the aria label and the card),
     * plus a transparent 36px-tall hit rect. Zooming in (or one
     * World full screen) restores the full label. */
    const compact=k<0.3;
    const font=compact?(isWorld?11:10.5)/k
      :Math.max(isWorld?clamp(16*u,19,WORLD_PILL_FONT_MAX)
        :clamp(14*u,17,REGION_PILL_FONT_MAX),11/k);
    const regionChars=Math.max(8,Math.min(24,
      Math.floor((c.w*k-12)/(10.5*0.54))));
    const label=compact
      ?isWorld?`${c.num??""} ${c.planned?"◇ ":""}${short(worldShortName(c.name),14)}`
        :`${c.sealed?"🔒 ":""}${short(c.name,regionChars)}`
      :isWorld
      ?`${c.num??""} ${c.planned?"◇":"◎"} ${worldShortName(c.name)} · ${c.regionCount??"?"}R ${c.stageCount??"?"}S ${c.pctOfAverage??"?"}%`
      :`${c.sealed?"🔒":"◌"} ${c.name} · ${c.stageCount??"?"}S`;
    const cx=c.pillX;
    /* Region pills fit inside their hexagon; World pills straddle
     * the border and may extend over neighbouring Worlds — only
     * the fit bounds cap them (placement already chose a point
     * where the label fits). */
    const pillW=Math.max(0,isWorld
      ?Math.min(label.length*font*0.56+font*1.3,
        2*Math.max(120,Math.min(cx-bounds.x,bounds.x+bounds.w-cx))-12)
      :Math.min(c.w-8,label.length*font*0.56+font*1.3));
    const pillH=font*1.65;
    const hitW=Math.max(pillW,44/k), hitH=Math.max(pillH,36/k);
    const dim=journeyOn&&!!highlightStage
      &&!seq.slice(c.from,c.to+1).some(r=>r.stage===highlightStage);
    /* Crossfade dip: lattice-incompatible blends swap geometry
     * at the midpoint under reduced opacity, so the frame is
     * always one valid layout fading into the other. */
    const fade=nested.crossfade
      ?0.3+0.7*Math.abs(2*nested.crossfade.t-1):1;
    return <g key={`${c.kind}-${c.name}-${c.from}${pillOnly?"-pill":""}`} opacity={(dim?0.3:1)*fade}
      aria-label={pillOnly?undefined:isWorld
        ?`World ${c.name} border around its Region hexagons`
        :`Region ${c.name} hexagon in the ${c.world} tessellation`}>
      {!pillOnly&&(()=>{ const shapeProps={
          fill:color,fillOpacity:isWorld?(c.planned?0.03:0.05):0.06,
          stroke:sel?"var(--accent)":color,
          strokeOpacity:isWorld?(c.planned?0.8:0.95):0.75,
          strokeWidth:clamp((sel?4.2:isWorld?2.8:2)*u,1.4,9),
          strokeDasharray:isWorld&&!c.planned?"none"
            :`${clamp(10*u,5,26)} ${clamp(7*u,3,18)}`,
          pointerEvents:"none" as const};
        /* Region = one hexagon cell of the tessellation; World =
         * the border traced around its cells exactly. Both are
         * the layout's polygons, drawn as-is — neighbouring cells
         * share the drawn edge, there is no gutter. */
        return <polygon {...shapeProps} strokeLinejoin="round"
          points={c.poly.map(pt=>`${pt.x},${pt.y}`).join(" ")}/>; })()}
      {pillOnly&&<g transform={`translate(${cx},${c.pillY+(isWorld?worldPillShift.get(`${c.name}-${c.from}`)??0:0)})`} role={rec?"button":undefined}
        tabIndex={rec?0:undefined}
        aria-label={rec?isWorld
          ?`World ${c.num} ${c.name}, ${c.regionCount} Regions, ${c.stageCount} Stages${c.planned?", planned":""}`
          :`Region ${c.name}, in ${c.world}, ${c.stageCount} Stages${c.sealed?", sealed":""}`:undefined}
        onPointerDown={rec?(e=>e.stopPropagation()):undefined}
        onClick={rec?(()=>p.onSelect(rec.id)):undefined}
        onKeyDown={rec?(e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(rec.id);}}):undefined}
        style={{cursor:rec?"pointer":"default"}}>
        <rect x={-hitW/2} y={-hitH/2} width={hitW} height={hitH} fill="transparent"/>
        <rect x={-pillW/2} y={-pillH/2} width={pillW} height={pillH} rx={pillH/2}
          fill={isWorld?color:"var(--surface)"} fillOpacity={c.planned?0.88:1}
          stroke={sel?"var(--accent)":color}
          strokeWidth={clamp((sel?3.4:2)*u,1.2,8)}
          strokeDasharray={isWorld&&!c.planned?"none":`${clamp(8*u,4,20)} ${clamp(6*u,3,16)}`}/>
        <text textAnchor="middle" dy={font*0.36} fontSize={font} fontWeight={800}
          /* Region pill text mixes its palette colour toward the
           * theme text colour: raw palette yellow/green on a pale
           * pill (or dark blue on a dark pill) was unreadable. */
          fill={isWorld?pal.onPrimary:`color-mix(in oklab, ${color} 32%, var(--text))`}
          pointerEvents="none"
          className={isWorld?"font-atlas":""} fontStyle={isWorld?"italic":"normal"}
          textLength={pillW-font>0&&label.length*font*0.56>pillW-font?pillW-font:undefined}
          lengthAdjust="spacingAndGlyphs">{label}</text>
      </g>}
    </g>; };
  /* One Journey segment as a path. Within a Region row it is
   * straight; at a row end it U-turns inside the hexagon's slanted
   * side; between Regions — and between Worlds — it crosses the
   * shared hex edge at its midpoint: there is no gap to elbow
   * across in a perfect tessellation. */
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
    const a=seqPts[i]!, b=seqPts[i+1]!;
    const ma=nested.meta.get(seq[i]!.id)!, mb=nested.meta.get(seq[i+1]!.id)!;
    if(ma.unit===mb.unit&&ma.row===mb.row) return {pts:[a,b],kind:"row"};
    if(ma.unit===mb.unit&&ma.region!==mb.region){
      /* Resolution 1: crossing between Region bands inside one
       * World cell. The bands' orientations already align the
       * exit/entry nodes; route as a short orthogonal elbow
       * between them instead of a U-turn at the cell side. */
      const mx=(a.x+b.x)/2;
      return {pts:[a,{x:mx,y:a.y},{x:mx,y:b.y},b],kind:"gate"}; }
    if(ma.unit===mb.unit){
      const g=nested.units[ma.unit]!;
      /* U-turn just inside the hexagon's slanted side at both
       * rows' heights, never crossing it. At resolution 1 the
       * row runs inside a Region band, so clamp the turn to the
       * band's span, not the whole World cell's. */
      const band=nested.hexRes===1?nested.regions[ma.region]:undefined;
      const sa=containerSpanAt(band??g,a.y), sb=containerSpanAt(band??g,b.y);
      const cx=ma.dir>0?Math.min(sa.x1,sb.x1)-REGION_PAD/2
        :Math.max(sa.x0,sb.x0)+REGION_PAD/2;
      return {pts:[a,{x:cx,y:a.y},{x:cx,y:b.y},b],kind:"turn"}; }
    /* Real adjacency gate (2026-12-31): the shared edge of the
     * two cell polygons, from nested.contacts — not a bbox-centre
     * midpoint. Routed as an orthogonal elbow through the gate
     * midpoint rather than a diagonal streak across both cells;
     * unit orientations place the end nodes near the gate, so the
     * elbow stays short. Consecutive units with NO shared edge
     * are an invalid layout: flagged and drawn as a deliberate
     * dashed arc, never a long straight connector pretending the
     * cells touch. */
    const contact=nested.contacts.find(c=>
      (c.fromUnit===ma.unit&&c.toUnit===mb.unit)
      ||(c.fromUnit===mb.unit&&c.toUnit===ma.unit));
    if(!contact){
      const mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
      const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy)||1;
      const bow=Math.min(180,Math.max(40,len*0.22));
      const ctrl={x:mx-dy/len*bow,y:my+dx/len*bow};
      const mid={x:0.25*a.x+0.5*ctrl.x+0.25*b.x,
        y:0.25*a.y+0.5*ctrl.y+0.25*b.y};
      return {pts:[a,mid,b],kind:"invalid"};
    }
    const gate=contact.midpoint;
    if(Math.abs(a.y-b.y)<2||Math.abs(a.x-b.x)<2)
      return {pts:[a,gate,b],kind:"gate"};
    return {pts:[a,{x:gate.x,y:a.y},{x:gate.x,y:b.y},b],kind:"gate"}; };
  const segPath=(i:number):string=>roundedPath(segRoute(i).pts,28);
  const segMid=(i:number):{x:number;y:number;ang:number}=>{
    const route=segRoute(i), a=seqPts[i]!, b=seqPts[i+1]!;
    const ma=nested.meta.get(seq[i]!.id)!;
    if(route.kind==="row") return {x:(a.x+b.x)/2,y:a.y,ang:ma.dir>0?0:180};
    if(route.kind==="turn") return {x:route.pts[1]!.x,y:(a.y+b.y)/2,
      ang:b.y>=a.y?90:-90};
    if(route.pts.length===3){ const gate=route.pts[1]!;
      return {x:gate.x,y:gate.y,
        ang:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI}; }
    const p1=route.pts[1]!, p2=route.pts[2]!;
    return {x:(p1.x+p2.x)/2,y:(p1.y+p2.y)/2,
      ang:Math.abs(p2.x-p1.x)>=Math.abs(p2.y-p1.y)
        ?(p2.x>=p1.x?0:180):(p2.y>=p1.y?90:270)}; };
  /* Stage code pill on the gate where the Stage begins — once per
   * Stage, never a repeated band. T0 has no incoming segment, so
   * its pill sits on the line just inside The Dark Room outline. */
  const stageGatePills=()=>{
    if(!journeyOn) return null;
    const font=Math.max(clamp(12.5*u,13,STAGE_PILL_FONT_MAX),10.5/k);
    const seenStages=new Set<string>();
    /* First node drawn in each Region (planned visit order
     * interleaves Regions, so "previous node was elsewhere" does
     * not mean Region entry). */
    const regionSeen=new Set<number>();
    const regionEntryAt=new Set<number>();
    seq.forEach((r,i)=>{ const region=nested.meta.get(r.id)?.region;
      if(region!==undefined&&!regionSeen.has(region)){
        regionSeen.add(region); regionEntryAt.add(i); } });
    return <g aria-label="Stage gates">
      {seq.map((r,i)=>{
        if(!nested.meta.has(r.id)) return null;
        if(seenStages.has(r.stage)) return null;
        seenStages.add(r.stage);
        /* Semantic zoom: 92 Stage pills at whole-map fit are
         * unreadable blobs striking through Region pills. Below
         * k≈0.4 only the Stage that enters each Region shows
         * (Region pills carry the Stage count); below k≈0.18 —
         * phone fit — none show. Zooming to the Journey or a
         * Stage code brings every gate pill back. The highlighted
         * Stage's pill always shows. */
        if(highlightStage!==r.stage
          &&(k<0.18||(k<0.4&&!regionEntryAt.has(i))
            /* Nest tier 2: the Region band replaces the line, so
             * only the Stage entering each Region keeps its pill
             * on the gate — the rest struck through the segments. */
            ||(nestTiers===2&&!regionEntryAt.has(i)))) return null;
        const rec=journeyStages.find(s=>s.stage===r.stage);
        const code=stageCodeOfName(r.stage), color=stageColor(r.stage);
        const planned=r.extra?.plannedWorld===true;
        /* Planned stage gates sit above their first Place, inside the
         * Region outline (their incoming connector is an arc, not a
         * gate segment). */
        const at=i===0||!nested.meta.has(seq[i-1]!.id)
          ?{x:seqPts[i]!.x,y:seqPts[i]!.y-clamp(34*u,26,72)}
          :planned?{x:seqPts[i]!.x,y:seqPts[i]!.y-clamp(30*u,22,64)}
          :segMid(i-1);
        if(at.x<vis.x0+24||at.x>vis.x1-24
          ||at.y<vis.y0+font||at.y>vis.y1-font) return null;
        const pillW=font*(code.length*0.62+1.15), pillH=font*1.55;
        const active=!highlightStage||highlightStage===r.stage;
        return <g key={`gate-${r.stage}`} transform={`translate(${at.x},${at.y})`}
          opacity={active?1:0.25} role={rec?"button":undefined} tabIndex={rec?0:undefined}
          aria-label={rec?`Stage ${code}: ${rec.title}`:undefined}
          onPointerDown={rec?(e=>e.stopPropagation()):undefined}
          onClick={rec?(()=>p.onSelect(rec.id)):undefined}
          onKeyDown={rec?(e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(rec.id);}}):undefined}
          style={{cursor:rec?"pointer":"default"}}>
          <rect x={-Math.max(pillW,44/k)/2} y={-Math.max(pillH,36/k)/2}
            width={Math.max(pillW,44/k)} height={Math.max(pillH,36/k)} fill="transparent"/>
          <rect x={-pillW/2} y={-pillH/2} width={pillW} height={pillH} rx={pillH/2}
            fill={color} fillOpacity={planned?0.85:1} stroke="var(--bg)"
            strokeWidth={clamp(2*u,1,6)}
            strokeDasharray={planned?`${clamp(6*u,3,16)} ${clamp(4*u,2,12)}`:"none"}/>
          <text textAnchor="middle" dy={font*0.36} fontSize={font} fontWeight={800}
            fill={worldNumOf(r.area)>5?"#201018":"#fff"} pointerEvents="none" className="mono">{code}</text>
        </g>; })}
    </g>; };
  /* Segment/connector culling (lag fix): nothing off-screen is drawn. */
  const segVisible=(i:number)=>{
    if(!nested.meta.has(seq[i]!.id)||!nested.meta.has(seq[i+1]!.id)) return false;
    const a=seqPts[i]!, b=seqPts[i+1]!;
    return Math.max(a.x,b.x)>=vis.x0-220&&Math.min(a.x,b.x)<=vis.x1+220
      &&Math.max(a.y,b.y)>=vis.y0-220&&Math.min(a.y,b.y)<=vis.y1+220; };
  /* Nest tier 2: the Region segment band replaces the Journey
   * line inside the Region — drawing both left a faint diagonal
   * streaking through the segments. Gate connectors between
   * Regions still draw, so the route between bands reads. */
  const segDrawn=(i:number)=>segVisible(i)
    &&!(nestTiers===2
      &&nested.meta.get(seq[i]!.id)?.region
        ===nested.meta.get(seq[i+1]!.id)?.region);
  /* Unlock/wormhole arcs bow toward the gap between the two World
   * columns (or the nearer map edge), so a return arc in one column
   * does not streak across the other column's Worlds. */
  const arcCtrl=(a:{x:number;y:number},b:{x:number;y:number})=>{
    const mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
    const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy)||1;
    const bow=Math.min(320,Math.max(70,len*0.18));
    /* Perpendicular, signed toward the column gap / map centre. */
    let px=-dy/len, py=dx/len;
    if((bounds.w/2-mx)*px+(bounds.h/2-my)*py<0){ px=-px; py=-py; }
    return {x:clamp(mx+px*bow,24,bounds.w-24),
      y:clamp(my+py*bow,bounds.y+24,bounds.y+bounds.h-24)}; };
  const arcPath=(a:{x:number;y:number},b:{x:number;y:number})=>{
    const c=arcCtrl(a,b);
    return `M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`; };
  /* Planned connectors from the real edges: route-to between Places
   * in different Regions/Worlds (true visit order, incl. sealed
   * returns), unlocks arcs to sealed Regions, and the wormhole
   * linking the two universes. Within-Region legs are the dashed
   * line itself, so they are not redrawn. */
  /* Shortcut/chain connectors derived from edge metadata
   * (2026-12-31): kind + planned flags + World membership decide,
   * never record IDs or title patterns. Wormhole = an edge whose
   * label names it; sealed unlock = unlocks → sealed Zone; return
   * = planned → playable cross-World route; branch entry =
   * playable → planned route that is not the trail's end gate;
   * gate = last playable trail record → planned; chain = one
   * bridge per planned World pair. */
  const plannedConnectors=useMemo(()=>{
    const out:{id:string;kind:string;from:Rec;to:Rec;label:string}[]=[];
    const chainPairs=new Set<string>();
    const trailEnd=trail[trail.length-1];
    for(const e of p.edges){
      const a=byId.get(e.fromId), b=byId.get(e.toId);
      if(!a||!b) continue;
      const crossWorld=broadAreaOf(a)!==broadAreaOf(b);
      if(/wormhole/i.test(e.label)){
        out.push({id:e.id,kind:"wormhole",from:a,to:b,
          label:"🌀 wormhole — links the two universes"}); continue; }
      if(e.kind==="unlocks"&&b.type==="Zone"&&b.extra?.sealed===true){
        const first=seq.find(r=>r.zone===b.title&&r.extra?.plannedWorld===true);
        if(first) out.push({id:e.id,kind:"unlock",from:a,to:first,
          label:`🔒 ${b.title} — ${e.label}`});
        continue; }
      if(e.kind==="shortcut-to"||e.kind==="revisit-from"){
        if(crossWorld) out.push({id:e.id,
          kind:e.kind==="revisit-from"?"return":"branch",
          from:a,to:b,label:e.label||"shortcut"});
        continue; }
      if(e.kind!=="route-to"||!crossWorld) continue;
      const aPlanned=a.extra?.plannedWorld===true;
      const bPlanned=b.extra?.plannedWorld===true;
      if(aPlanned&&!bPlanned){
        out.push({id:e.id,kind:"return",from:a,to:b,
          label:e.label||"↩ return"}); continue; }
      if(!bPlanned||b.type!=="Destination") continue;
      if(aPlanned){
        /* Chain bridges: one short dashed bridge per planned
         * World pair — chain Worlds touch in the tessellation,
         * so the bridge ticks across their shared border. */
        const pair=`${broadAreaOf(a)}→${broadAreaOf(b)}`;
        if(!chainPairs.has(pair)){
          chainPairs.add(pair);
          out.push({id:e.id,kind:"chain",from:a,to:b,label:e.label}); }
        continue; }
      if(trailEnd&&a.id===trailEnd.id){
        out.push({id:e.id,kind:"gate",from:a,to:b,label:e.label});
        continue; }
      out.push({id:e.id,kind:"branch",from:a,to:b,
        label:e.label||"branch entry"});
    }
    return out;
  },[p.edges,byId,seq,trail]);
  /* Connectors hide when either endpoint World is unselected —
   * their other end is off-screen and the arc would streak
   * across the selected Worlds. */
  const shownConnectors=plannedConnectors.filter(c=>
    nested.meta.has(c.from.id)&&nested.meta.has(c.to.id)
    &&(!selectedWorlds
      ||(selectedNames.has(broadAreaOf(c.from))
        &&selectedNames.has(broadAreaOf(c.to)))));
  /* Nest 0–2 lowest tiers as segments on a band attached to the
   * level above (2026-12-30):
   * 1 — Steps nest as tappable segments on a band attached under
   *     their Place star (Place = level above Step).
   * 2 — Places nest as segments on a band attached inside their
   *     Region hexagon, below its pill (Region = level above Place), each
   *     Place segment subdivided into its Step segments.
   * Segment fill = status colour, border = Stage colour; tap a
   * segment for that record's card. Fork/expansion Steps and the
   * deferred spur stay as nodes (no Place/Region band owns them). */
  const stepsByPlace=useMemo(()=>{ const m=new Map<string,Rec[]>();
    for(const r of p.all) if(r.type==="Scene"&&r.parentId){
      const a=m.get(r.parentId)??[]; a.push(r); m.set(r.parentId,a); }
    for(const a of m.values()) a.sort((x,y)=>x.order-y.order);
    return m; },[p.all]);
  const segmentBands=()=>{
    if(!nestTiers) return null;
    const segButton=(r:Rec,x:number,y:number,w:number,h:number,
        fill:string,opacity=1)=>
      <g key={r.id} role="button" tabIndex={0}
        aria-label={`${displayType(r.type)} ${r.title}, ${r.status}${r.stage?`, Stage ${stageCodeOfName(r.stage)}`:""}`}
        onPointerDown={e=>e.stopPropagation()}
        onClick={()=>p.onSelect(r.id)}
        onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(r.id);}}}
        style={{cursor:"pointer"}} opacity={dimmed(r)?0.25:opacity}>
        <rect x={x} y={y+h/2-Math.max(h,36/k)/2} width={Math.max(2,w)}
          height={Math.max(h,36/k)} fill="transparent"/>
        <rect x={x} y={y} width={Math.max(0,w)} height={Math.max(0,h)} rx={Math.min(6,Math.max(0,h)/2)}
          fill={fill} stroke={p.selectedId===r.id?"var(--accent)":stageColor(r.stage)}
          strokeWidth={clamp((p.selectedId===r.id?3:1.6)*u,1,7)}/>
      </g>;
    if(nestTiers===1){
      const places=seq.filter(r=>r.type==="Destination"
        &&nested.meta.has(r.id)&&visibleIds.has(r.id)
        &&(!selectedWorlds||selectedNames.has(broadAreaOf(r))));
      return <g aria-label="Steps nested as segments on Place bands">
        {places.map(place=>{ const steps=(stepsByPlace.get(place.id)??[])
            .filter(r=>visibleIds.has(r.id));
          if(!steps.length) return null;
          const q=pos(place);
          if(q.x<vis.x0-80||q.x>vis.x1+80||q.y<vis.y0-80||q.y>vis.y1+80)
            return null;
          const meta=nested.meta.get(place.id)!;
          const unit=nested.units[meta.unit]!;
          /* Bounded band (2026-12-31): partition the unit's actual
           * usable interior at the band's height. No minimum
           * segment width may undo the fit (the old
           * segW=Math.max(4,segW) pushed narrow bands outside
           * their cell); insufficient room shrinks gaps, then
           * segments, via allocateBand. Attached under the Place
           * unless that would cross into the next cell, then
           * above; segments run in travel direction. */
          const barH=Math.min(
            Math.max(clamp(10*u,8,20),18/k),unit.h*0.3);
          const below=q.y+destR+clamp(9*u,6,22);
          const yRaw=below+barH>unit.y+unit.h-6
            ?q.y-destR-clamp(9*u,6,22)-barH:below;
          const y0=clamp(yRaw,unit.y+2,
            Math.max(unit.y+2,unit.y+unit.h-barH-2));
          const span=containerSpanAt(unit,y0+barH/2);
          const pad=Math.min(8,Math.max(0,(span.x1-span.x0)*0.06));
          const innerX0=span.x0+pad, innerX1=Math.max(innerX0,span.x1-pad);
          const desiredSegW=Math.max(clamp(15*u,11,32),18/k);
          const desiredGap=clamp(2.4*u,1.5,6);
          const desiredW=steps.length*desiredSegW
            +(steps.length-1)*desiredGap;
          const barW=Math.min(desiredW,innerX1-innerX0);
          const x0=clamp(q.x-barW/2,innerX0,
            Math.max(innerX0,innerX1-barW));
          const segs=allocateBand(x0,x0+barW,
            steps.map(()=>1),desiredGap);
          const gap=segs[0]?.gap??0;
          const ordered=meta.dir<0?[...steps].reverse():steps;
          return <g key={`band-${place.id}`}>
            <rect x={x0-gap} y={Math.max(unit.y,y0-gap)}
              width={barW+gap*2}
              height={Math.min(unit.y+unit.h,y0+barH+gap)
                -Math.max(unit.y,y0-gap)}
              rx={barH/2+gap} fill="var(--surface)" fillOpacity={0.82}
              stroke={stageColor(place.stage)} strokeWidth={clamp(1.2*u,0.8,4)}
              pointerEvents="none"/>
            {ordered.map((step,i)=>segButton(step,
              segs[i]!.start,y0,segs[i]!.width,barH,
              statusMeta(step.status).color))}
          </g>; })}
      </g>;
    }
    return <g aria-label="Places nested as segments on Region bands, subdivided into Steps">
      {nested.regions.map((region,ri)=>{
        if(!p.layers["Regions"]) return null;
        if(region.x+region.w<vis.x0||region.x>vis.x1
          ||region.y+region.h<vis.y0||region.y>vis.y1) return null;
        const seqPlaces=seq.filter(r=>r.type==="Destination"
          &&nested.meta.get(r.id)?.region===ri&&visibleIds.has(r.id));
        if(!seqPlaces.length) return null;
        /* Segments run in the direction the Journey enters the
         * Region: a Region entered from the right reads its
         * Places right-to-left, matching the gate connector. */
        const places=region.entryDir<0?[...seqPlaces].reverse():seqPlaces;
        /* The band fills the Region cell (below its pill), not a
         * thin strip at the top: nest tier 2 used to leave the
         * rest of every cell empty — "just empty squares". At
         * resolution 1 the Region is one partition band of its
         * World cell, so bands cannot stack; at resolution 3 the
         * Region is a union of Place cells and the band span is
         * the intersection of the union's spans at the band's
         * top/middle/bottom, so it never crosses a notch into a
         * neighbouring Region. */
        /* Bounded band (2026-12-31): use the solver Region
         * container's actual geometry and partition its usable
         * interior. Pill/bottom insets shrink with the Region;
         * no Math.max(60)/Math.max(30) minimum may exceed the
         * parent — insufficient room shrinks gaps and type. */
        const topInset=Math.min(
          Math.max(clamp(64*u,54,112),46/k),region.h*0.38);
        const bottomInset=Math.min(
          Math.max(clamp(18*u,14,40),16/k),region.h*0.2);
        const bandY=region.y+topInset;
        const bandH=Math.max(0,region.h-topInset-bottomInset);
        if(bandH<6) return null;
        const spans=[bandY+Math.min(4,bandH/4),bandY+bandH/2,
          bandY+bandH-Math.min(4,bandH/4)]
          .map(y=>containerSpanAt(region,y));
        const spanX0=Math.max(...spans.map(s=>s.x0));
        const spanX1=Math.min(...spans.map(s=>s.x1));
        const pad=Math.min(REGION_PAD,
          Math.max(0,(spanX1-spanX0)*0.08));
        const bandX=spanX0+pad;
        const bandW=Math.max(0,(spanX1-spanX0)-2*pad);
        if(bandW<6) return null;
        const weights=places.map(place=>1+(stepsByPlace.get(place.id)?.length??0));
        const placeSegs=allocateBand(bandX,bandX+bandW,weights,
          clamp(3*u,2,8));
        return <g key={`rband-${region.world}|${region.name}`}>
          <rect x={bandX} y={bandY} width={bandW}
            height={bandH} rx={Math.min(12,bandH/2)} fill="var(--surface)"
            fillOpacity={0.85} stroke={regionColorMap.get(`${region.world}|${region.name}`)??"var(--border)"}
            strokeWidth={clamp(1.4*u,0.8,5)} pointerEvents="none"/>
          {places.map((place,i)=>{ const w=placeSegs[i]!.width;
            const segX=placeSegs[i]!.start;
            const rawSteps=(stepsByPlace.get(place.id)??[])
              .filter(r=>visibleIds.has(r.id));
            const steps=region.entryDir<0?[...rawSteps].reverse():rawSteps;
            /* Type shrinks with the band when room is short. */
            const labelFont=Math.min(
              Math.max(clamp(11*u,9,26),10.5/k),bandH*0.34);
            const stepSegs=allocateBand(segX,segX+w,
              steps.map(()=>1),2);
            return <g key={`pseg-${place.id}`}>
              {segButton(place,segX,bandY,w,bandH*0.58,
                stageColor(place.stage),0.92)}
              {/* Always labelled — an unlabelled segment reads as
               * an empty square at whole-map fit. */}
              <text x={segX+w/2} y={bandY+bandH*0.29}
                textAnchor="middle" dominantBaseline="central"
                fontSize={Math.min(labelFont,Math.max(7/k,w*k/6))}
                fontWeight={700} fill="var(--bg)"
                pointerEvents="none"
                style={{paintOrder:"stroke",stroke:"var(--text)",
                  strokeWidth:clamp(2.4*u,1.4,7)}}>
                {short(place.title,Math.max(3,Math.floor(w*k/6)))}</text>
              {steps.map((step,j)=>{ const sw=stepSegs[j]!.width;
                const sx=stepSegs[j]!.start;
                return <g key={`sseg-${step.id}`}>
                  {segButton(step,sx,bandY+bandH*0.64,
                    sw,bandH*0.3,statusMeta(step.status).color)}
                  <text x={sx+sw/2} y={bandY+bandH*0.79}
                    textAnchor="middle" dominantBaseline="central"
                    fontSize={Math.min(labelFont*0.85,Math.max(6.5/k,sw*k/5))}
                    fontWeight={600} fill="var(--bg)" pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--text)",
                      strokeWidth:clamp(2*u,1.2,6)}}>
                    {short(step.title,Math.max(2,Math.floor(sw*k/5.5)))}</text>
                </g>; })}
            </g>; })}
        </g>; })}
    </g>;
  };
  /* Narrow map controls live in the left drawer (portal): layers,
   * status, nest/hex/shape, palettes. The Journey Stages strip,
   * minimap and legend are edge expandables on the map itself.
   * Memoised on the quantised viewport/zoom buckets: panning the
   * map must not re-render 92 Stage buttons + the minimap. */
  const controls=useMemo(()=><div aria-label="Map controls" className="border-t border-[var(--border)] pb-1 pt-2">
    <h3 className="font-atlas px-3 font-bold">Map</h3>
    <p className="px-3 pb-1 text-xs text-[var(--dim)]">{hint}</p>
    <div className="px-3 py-1 flex flex-wrap gap-1 items-center">
      <button aria-label="Toggle map layers" aria-pressed={showLayers}
        className={"btn "+(showLayers?"btn-on":"")} onClick={()=>setShowLayers(!showLayers)}>Layers</button>
      <button aria-label="Go to START" className="btn"
        onClick={()=>goWholeMap("start")}>START</button>
      <button aria-label={soloSpec
          ?`Fit World ${soloSpec.num} ${soloSpec.name} full screen`
          :selectedWorlds
          ?`Fit the selected Worlds ${selectedWorlds.join(", ")} full screen`
          :"Fit all Worlds in their perfect hexagon tessellation"}
        className="btn" onClick={()=>fitAll()}>
        {soloSpec?`Fit World ${soloSpec.num}`
          :selectedWorlds?`Fit Worlds ${selectedWorlds.join("·")}`
          :"Fit tessellation"}</button>
      <button aria-label="Go to END" className="btn"
        onClick={()=>goWholeMap("end")}>END</button>
      <button aria-label="Zoom to the playable Journey, Worlds 1 to 3" className="btn"
        onClick={()=>goWholeMap("journey")}>Journey 1–3</button>
      <button aria-label="Zoom in" className="btn" onClick={()=>zoomBy(1.4)}>＋</button>
      <button aria-label="Zoom out" className="btn" onClick={()=>zoomBy(1/1.4)}>－</button>
    </div>
    <div className="px-3 py-1 flex flex-wrap gap-1 items-center"
      aria-label="Nest lowest tiers as segments">
      <span className="text-xs font-bold">Nest tiers</span>
      {([0,1,2] as const).map(n=><button key={n}
        aria-label={n===0?"Nest 0 tiers: Places and Steps as nodes"
          :n===1?"Nest 1 tier: Steps as segments on a band attached to their Place"
          :"Nest 2 tiers: Places as segments on a band attached to their Region, subdivided into Steps"}
        aria-pressed={nestTiers===n}
        title={n===0?"Places ★ and Steps • as nodes"
          :n===1?"Steps → segments on Place band"
          :"Places → segments on Region band, subdivided into Steps"}
        className={`btn ${nestTiers===n?"btn-on":""}`}
        onClick={()=>applyNest(n)}>{n}{n===1?" Step→Place":n===2?" Place→Region":" off"}</button>)}
      <span className="text-[11px] text-[var(--dim)]">
        {nestTiers===0?"lowest tiers as nodes"
          :nestTiers===1?"Steps are segments on their Place's band — tap a segment"
          :"Places are segments on their Region's band, subdivided into Steps — tap a segment"}</span>
    </div>
    {/* Tile shape (2026-12-30): hexagon / square / triangle
        cells, same perfect tessellation, redrawn on change. */}
    <div className="px-3 py-1 flex flex-wrap gap-1 items-center"
      aria-label="Tile shape">
      <span className="text-xs font-bold">Tile shape</span>
      {TILE_SHAPES.map(shape=><button key={shape}
        aria-label={`Tile shape: ${TILE_SHAPE_LABELS[shape].toLowerCase()} — redraw the tessellation as ${shape}s`}
        aria-pressed={tileShape===shape}
        title={`Cells as ${shape}s, sharing exact edges`}
        className={`btn ${tileShape===shape?"btn-on":""}`}
        onClick={()=>applyShape(shape)}>
        {shape==="hexagon"?"⬡ Hexagons":shape==="square"?"■ Squares":"▲ Triangles"}</button>)}
      <span className="text-[11px] text-[var(--dim)]">
        {shapeNoun} cells, one perfect tessellation</span>
    </div>
    {/* Tile resolution slider (2026-12-30): 1 World · 2 Region ·
        3 Place sections; nesting bumps the effective resolution
        down one per nest tier (changing nest tier always redraws
        the cells), and the slider gains one stop per tier —
        4 Step at nest 1, 5 Sub-step at nest 2 — so Place is
        always reachable. Res 3 groups Places visited in the same
        Stage into one cell: one path section per cell. */}
    <div className="px-3 py-1 flex flex-wrap gap-2 items-center"
      aria-label="Hexagon resolution">
      <label htmlFor="hex-res" className="text-xs font-bold">
        {tileShape==="hexagon"?"Hex":tileShape==="square"?"Square":"Triangle"} resolution</label>
      <input id="hex-res" type="range" min={1} max={hexSliderMax} step={0.01}
        value={hexSlider} aria-label="Hexagon resolution slider"
        aria-valuetext={`${hexSlider.toFixed(2)} ${HEX_RES_LABELS[Math.round(hexSlider)]}${Math.abs(effectiveHexFloat-hexSlider)>0.005?`, effective ${effectiveHexFloat.toFixed(2)} ${HEX_RES_LABELS[effectiveHex]} after nesting bump`:""}`}
        className="w-36 accent-[var(--accent)]"
        onChange={e=>applyHexRes(Number(e.target.value))}
        onPointerUp={e=>applyHexRes(Number((e.target as HTMLInputElement).value),true)}
        onKeyDown={e=>{
          if(e.key==="ArrowRight"||e.key==="ArrowUp"){
            e.preventDefault(); applyHexRes(Math.floor(hexSlider)+1,true); }
          else if(e.key==="ArrowLeft"||e.key==="ArrowDown"){
            e.preventDefault(); applyHexRes(Math.ceil(hexSlider)-1,true); }
          else if(e.key==="Home"){ e.preventDefault(); applyHexRes(1,true); }
          else if(e.key==="End"){ e.preventDefault(); applyHexRes(hexSliderMax,true); } }}/>
      <span className="text-[11px] text-[var(--dim)]">
        <b>{Number.isInteger(hexSlider)?hexSlider:hexSlider.toFixed(2)} {HEX_RES_LABELS[Math.round(hexSlider)]}</b>
        {Math.abs(effectiveHexFloat-hexSlider)>0.005
          ?<> → effective <b>{Number.isInteger(effectiveHexFloat)?effectiveHexFloat:effectiveHexFloat.toFixed(2)} {HEX_RES_LABELS[effectiveHex]}</b> {shapeNoun}s (nesting bumps down one per tier)</>
          :<> {shapeNoun}s</>}
        {" · "}1 World · 2 Region · 3 Place section
        {nestTiers>=1?" · 4 Step":""}{nestTiers>=2?" · 5 Sub-step":""} · drag to resize smoothly</span>
    </div>
    {/* Res-3 grouping, explicit (2026-12-31): Stage-section is
        Dayne's spec (World 1 solo = 3 cells, one path section per
        cell); per-Place is the opt-in alternative (one cell per
        Place). Neither silently overrides the other. */}
    <div className="px-3 py-1 flex flex-wrap gap-1 items-center"
      aria-label="Place cell grouping at resolution 3">
      <span className="text-xs font-bold">Res 3 grouping</span>
      <button aria-label="Group resolution 3 cells by Stage section: Places in the same Stage share a cell, one path section per cell"
        aria-pressed={placeGrouping==="stage-section"}
        title="One path section per cell (World 1 alone = 3 cells)"
        className={`btn ${placeGrouping==="stage-section"?"btn-on":""}`}
        onClick={()=>applyGrouping("stage-section")}>Stage sections</button>
      <button aria-label="Group resolution 3 cells per Place: each Place starts its own cell, its Steps belong to it"
        aria-pressed={placeGrouping==="per-place"}
        title="Exactly one cell per Place; Crossroads and pre-Place nodes explicit"
        className={`btn ${placeGrouping==="per-place"?"btn-on":""}`}
        onClick={()=>applyGrouping("per-place")}>Per Place</button>
      <span className="text-[11px] text-[var(--dim)]">
        {placeGrouping==="stage-section"
          ?"one path section per cell"
          :"one cell per Place, Steps inside it"}</span>
    </div>
    {/* World colour palettes, all together (2026-12-30): every
        World's primary border colour + its six internal palette
        colours in one place, in World order — rainbow darkened
        1–5, back in reverse brighter 6–10, internal hues equally
        spaced from the complement. Tap a row to toggle that World
        in/out of the tessellation, same as its number above the
        map; the map glides to the new configuration. */}
    <div className="px-3 py-1" aria-label="World colour palettes, all together">
      <div className="flex flex-wrap items-center gap-1" aria-label="Global colour scheme">
        <span className="text-xs font-bold">Colour scheme</span>
        {WORLD_SCHEMES.map(scheme=><button key={scheme.id}
          aria-label={`Colour scheme: ${scheme.label}. ${scheme.blurb}`}
          aria-pressed={colourScheme===scheme.id}
          title={scheme.blurb}
          className={`btn ${colourScheme===scheme.id?"btn-on":""}`}
          onClick={()=>applyScheme(scheme.id)}>{scheme.label}</button>)}
      </div>
      <p className="text-[11px] text-[var(--dim)]">
        {WORLD_SCHEMES.find(x=>x.id===colourScheme)?.blurb}.
        Only borders carry the hue sequence; contents keep the same
        relation to each base colour in every World.</p>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-xs font-bold">World palettes — all together</span>
        <span className="text-[11px] text-[var(--dim)]">border + content colours (complement family of the border) · tap a row to toggle that World</span>
      </div>
      <div className="mt-1 grid gap-0.5">
        {specs.map(spec=>{ const pal=worldPalette(spec.num);
          const active=!selectedWorlds||selectedWorlds.includes(spec.num);
          return <button key={spec.num}
            aria-label={`World ${spec.num} ${spec.name} palette: primary ${pal.hue} degrees ${pal.dark?"darkened":"brighter"}, internal hues ${pal.internalHues.join(", ")} degrees. ${active?"Shown — tap to toggle this World off":"Hidden — tap to toggle this World on"}`}
            aria-pressed={active}
            title={`World ${spec.num} ${spec.name} — ${pal.dark?"rainbow, darkened":"rainbow in reverse, brighter"}; tap to toggle`}
            className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-left"
            style={{opacity:active?1:0.45,
              background:active?"var(--surface2)":"transparent",
              border:`1px ${spec.planned?"dashed":"solid"} ${pal.primary}`}}
            onClick={()=>toggleWorld(spec.num)}>
            <span aria-hidden className="inline-grid place-items-center rounded-full text-[11px] font-black flex-none"
              style={{width:24,height:24,background:pal.primary,color:pal.onPrimary}}>{spec.num}</span>
            <span className="text-xs font-bold flex-none" style={{minWidth:86}}>
              {worldShortName(spec.name)}{spec.planned?" ◇":""}</span>
            <span aria-hidden className="inline-flex flex-none overflow-hidden rounded-full"
              style={{border:"1px solid var(--border)"}}>
              <span title={`Primary border: ${pal.hue}° ${pal.dark?"dark":"bright"}`}
                style={{width:22,height:14,background:pal.primary}}/>
              {pal.internal.map((c,i)=><span key={i}
                title={`Internal palette ${i+1}: ${pal.internalHues[i]}°`}
                style={{width:16,height:14,background:c}}/>)}
            </span>
            <span className="mono text-[10px] text-[var(--dim)]">
              {pal.hue}° {pal.dark?"dark":"bright"} · {pal.internalHues.join(" ")}</span>
          </button>; })}
      </div>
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
  </div>,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [hint,showLayers,journeyOn,highlightStage,journeyStages,p.layers,p.statusGroups,p.isOwner,
   bounds,nested,regionColorMap,worldColorMap,checks,nodeRecords.length,cols,
   vis.x0,vis.x1,vis.y0,vis.y1,fitMode,seq,trail,stageColorMap,p.all,p.edges,
   selectedWorlds,specs,nestTiers,hexSlider,effectiveHex,effectiveHexFloat,hexSliderMax,tileShape,colourScheme,placeGrouping]);
  /* Edge expandable panels: Stages strip, minimap, legend. Memoised
   * like the drawer controls so panning does not re-render the
   * 92 Stage buttons or the minimap. */
  const edgePanelContent=useMemo(()=>{
    if(edgePanel==="stages") return <>
    {/* Journey checkbox in the same line as the Stage selection;
        Stages are codes only. Tapping a code also pans the line to
        that Stage, so the selection is visible, not just highlighted. */}
    <div className="px-3 pb-2 flex flex-wrap items-center" style={{gap:2}} aria-label="Journey and Stage selection">
      <label className="btn inline-flex items-center cursor-pointer select-none" style={{gap:3,paddingInline:6,fontSize:12.5,minWidth:0}}
        title="The Journey is an overlay, not a layer or tier: the turning line, in Stages">
        <input type="checkbox" aria-label="Show Journey overlay" className="accent-[var(--accent)]"
          style={{width:20,height:20,minHeight:20,flex:"none",margin:0}}
          checked={journeyOn}
          onChange={e=>{p.setLayers({...p.layers,Journey:e.target.checked});
            if(!e.target.checked) setHighlightStage("");}}/>
        Journey
      </label>
      <button aria-label="Highlight whole Journey" title="Whole Journey" aria-pressed={!highlightStage}
        disabled={!journeyOn} style={{paddingInline:4,fontSize:12.5,minWidth:0}}
        className={`btn ${!highlightStage&&journeyOn?"btn-on":""} ${!journeyOn?"opacity-40":""}`}
        onClick={()=>setHighlightStage("")}>✦</button>
      {journeyStages.map((s,i)=>{const code=stageCode(s), on=highlightStage===s.stage;
        const wn=worldNumOf(s.area);
        const newWorld=i===0||worldNumOf(journeyStages[i-1]!.area)!==wn;
        return <span key={s.id} className="inline-flex items-center" style={{gap:2}}>
        {newWorld&&wn>0&&<span aria-hidden className="text-[11px] font-black px-1 rounded-full"
          title={`World ${wn} ${s.area} — ${wn<=5?"rainbow, darkened":"rainbow in reverse, brighter"}`}
          style={{background:worldPrimaryColor(s.area),
            color:worldPalette(wn).onPrimary}}>W{wn}</span>}
        <button aria-label={`Highlight Stage ${code}: ${s.title}`} title={`Stage ${code} · ${s.title}`}
        aria-pressed={on} disabled={!journeyOn}
        className={`btn mono ${on?"btn-on":""} ${!journeyOn?"opacity-40":""}`}
        style={{paddingInline:4,fontSize:12.5,minWidth:0,...(on?{background:stageColor(s.stage),borderColor:stageColor(s.stage),color:wn>5?"#201018":"#fff"}
          :{boxShadow:`inset 0 -3px 0 ${stageColor(s.stage)}`})}}
        onClick={()=>{ setHighlightStage(on?"":s.stage);
          const gate=seq.find(r=>r.stage===s.stage
            &&nested.meta.has(r.id));
          if(gate&&!on) focusPt(pos(gate)); }}>{code}</button></span>;})}
    </div>
    </>;
    if(edgePanel==="minimap") return <div className="px-3 pt-2">
    {/* minimap: the current display — the tessellation of Worlds
        or the toggled selection; tap to fit it */}
    <svg aria-label={soloSpec
        ?`Map overview, World ${soloSpec.num} ${soloSpec.name} full screen, tap to fit it`
        :selectedWorlds
        ?`Map overview, Worlds ${selectedWorlds.join(", ")} selected, tap to fit them`
        :"Map overview, perfect tessellation of Worlds, tap to fit it"}
      className="mx-auto mb-2 block w-full rounded-lg border border-[var(--border)]"
      style={{height:260,background:"var(--surface)",cursor:"pointer"}}
      viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`} preserveAspectRatio="xMidYMid meet" onClick={fitWholeMap}>
      {nested.worlds.map(w=><polygon key={w.name}
        points={w.poly.map(pt=>`${pt.x},${pt.y}`).join(" ")}
        fill="none" stroke={worldColor(w.name)} strokeWidth={14} strokeLinejoin="round"
        strokeDasharray={w.planned?"46 30":"none"} opacity={w.planned?0.85:1}/>)}
      {nested.places.map(g=><polygon key={`${g.world}|${g.region}|${g.recordId??g.name}`}
        points={g.poly.map(pt=>`${pt.x},${pt.y}`).join(" ")}
        fill="none" stroke={regionColorMap.get(`${g.world}|${g.region}`)??worldColor(g.world)} strokeWidth={5} strokeLinejoin="round" opacity={0.45}/>)}
      {nested.regions.map(g=><polygon key={g.name}
        points={g.poly.map(pt=>`${pt.x},${pt.y}`).join(" ")}
        fill="none" stroke={regionColorMap.get(`${g.world}|${g.name}`)??worldColor(g.world)} strokeWidth={8} strokeLinejoin="round" strokeDasharray="34 24" opacity={0.7}/>)}
      {journeyOn&&seq.slice(0,-1).map((r,i)=>{
        const ma=nested.meta.get(r.id), mb=nested.meta.get(seq[i+1]!.id);
        if(!ma||!mb) return null;
        if(r.extra?.plannedWorld===true&&ma?.region!==mb?.region) return null;
        if(i===trail.length-1) return null;
        return <path key={r.id} d={segPath(i)} fill="none"
          stroke={stageColor(r.stage)} strokeWidth={42} strokeLinecap="round"
          strokeLinejoin="round" opacity={r.extra?.plannedWorld===true?0.55:1}/>; })}
      {seq.filter(r=>r.type==="Destination"&&nested.meta.has(r.id)).map(r=>{const q=pos(r);
        return <circle key={r.id} cx={q.x} cy={q.y} r={30}
          fill={statusMeta(r.status).color}/>;})}
      {/* current viewport (bucketed, like the layers) */}
      {!fitMode&&<rect x={Math.max(bounds.x,vis.x0)} y={Math.max(bounds.y,vis.y0)}
        width={Math.max(0,Math.min(bounds.x+bounds.w,vis.x1)-Math.max(bounds.x,vis.x0))}
        height={Math.max(0,Math.min(bounds.y+bounds.h,vis.y1)-Math.max(bounds.y,vis.y0))}
        fill="var(--accent)" fillOpacity={0.08} stroke="var(--accent)"
        strokeWidth={16} pointerEvents="none"/>}
    </svg>
      <p className="pb-3 text-xs text-[var(--dim)]">Tap the minimap to fit
        {soloSpec?` World ${soloSpec.num} ${soloSpec.name}`
          :selectedWorlds?` Worlds ${selectedWorlds.join(" · ")}`
          :" the whole tessellation"} full screen. World borders in their
        scheme colours (planned dashed), Regions dashed inside, the Journey
        line in Stage colours, ★ Places as dots; the shaded rectangle is the
        current viewport when zoomed in.</p>
    </div>;
    if(edgePanel==="legend") return <div className="space-y-2 px-3 pb-3 pt-2 text-xs">
      <p><b>★ Place</b> — super-Step she arrives at · <b>• Step</b> — one
        playable screen · <b>◆</b> fork at the end of the Astral Plane
        (2A Kafka House / 2B Barren Wasteland) · <b>⚑</b> checkpoint ·
        dashed border = planned World or Region.</p>
      <p>Only World <b>borders</b> carry the colour scheme's hue sequence;
        each World's contents keep the same complementary relation to its
        base colour. Schemes and palettes are in the left drawer.</p>
      <div aria-label="Status legend">
        <p className="font-bold">Status squares</p>
        <ul className="mt-1 space-y-0.5">
          {STATUS_GROUPS.map(([n])=>{ const m=STATUS_FILTER_META[n]!;
            return <li key={n} className="flex items-center gap-1.5">
              <StatusFilterGlyph k={n}/><span>{m.aria.replace(/^Show /,"")}</span></li>; })}
        </ul>
      </div>
      <p>Layout checks {checks.length
        ?`${checks.filter(c=>c.ok).length}/${checks.length} pass`
        :"are listed in How to read"} · {nodeRecords.length} map nodes drawn.</p>
      <button aria-label="Open full How to read in left drawer" className="btn"
        onClick={p.onHowToRead}>Full How to read</button>
    <p className="px-3 pb-3 text-xs text-[var(--dim)]">
      {soloSpec
        ?<><b>World {soloSpec.num} full screen — {soloSpec.name}</b>
          {soloSpec.planned?" (planned example World, dashed)":""}: just this one World, its Regions
          tessellating to fill the whole map rectangle. Tap numbers in the selector in the top menu to
          toggle Worlds in/out, or cycle one World at a time with its <b>‹ ›</b> arrows (wrapping
          10 → 1); <b>All</b> shows every World. Connectors to unselected Worlds are hidden. </>
        :selectedWorlds
        ?<><b>Worlds {selectedWorlds.join(" · ")} selected</b> ({selectedWorlds.length} of {specs.length}):
          the hexagon grid re-solved into a perfect tessellation of exactly those Worlds, filling the
          whole map rectangle. Tap numbers in the selector in the top menu to toggle Worlds in/out;
          <b> All</b> shows every World. Connectors to unselected Worlds are hidden. </>
        :<><b>Perfect tessellation of Worlds at once</b> — the numbers in the selector in the top menu
          (<b>All ‹ 1–10 ›</b>) are multi-select toggles: tap a number to switch that World off or
          back on, and the grid re-solves to fit the remaining Worlds together perfectly; the
          <b> ‹ ›</b> arrows cycle one World full screen at a time. </>}
      <b>Nested outlines, START → END, in Journey order</b> — each <b>World</b> drawn once, its
      Regions folded onto the hex lattice so <b>every hexagon shares exact edges with its neighbours:
      no gaps, no overlaps, no holes</b>, whatever Worlds are selected and whatever shape the screen
      is. The chain touches at every gate; shortcut pairs (wormhole 2↔7, sealed 8→6, 8→7, 5→4,
      10→9, return 9→3) sit in contact where the folding allows, with bridges ticking across shared
      borders or arcing where they don't touch.
      Each Region is one dashed flat-top hexagon (The Dark Room's hexagon sits inside Dark World's
      border; the Astral Plane and Kafka House are World 2's two hexagons, the Terrarium rainforest starts World 3 Tiny Planet), and
      the <b>World border is drawn around them</b>, traced around the union exactly. Hexagons are one
      uniform size; fewer Regions, shorter border. Inside a Region hexagon, <b>one line that
      turns</b>: straight rows justified to the hexagon's width at that height (the hex aspect
      reflows to the screen and to the drawers), U-turn inside the slanted side, back the other way
      (› chevrons show the direction). Between Regions and between Worlds the line crosses the
      shared hex edge; a <b>Stage</b> is a coloured stretch of line with
      its code pill on its gate ({journeyStages.map(s=>stageCode(s)).join(" → ")}; tap a code to
      jump there). <b>Semantic zoom:</b> at whole-map fit only Region-entry Stage pills show and most
      Place/Step names stay hidden — spacing there is narrower than the text; zoom in (pinch,
      double-tap, ＋, or a Stage code) and every gate pill and name appears at a readable size. Fitted, the map dynamically fills the whole rectangle — outermost border one
      path-thickness ({PATH_PX}px) from every edge, no letterbox; opening, closing or resizing any
      drawer (or opening a record's detail in the left drawer) repositions and refills the map live
      into the space left.
      ★ = <b>Place</b> (super-Step she arrives at, status colour) · dot on the line = <b>Step</b> (one playable
      screen) · gold ◆ = the fork at the end of the Astral Plane: 2A rose to the Kafka House (other half of World 2), 2B pearl to the Barren Wasteland · dotted spur in the Terrarium padding = deferred Spine · ⚑ = checkpoint.
      <b> Dashed Worlds are the seven planned example Worlds</b> (Terrarium → 5 Caldera Minima → The Tiny Temple → wormhole back into space; 4 Moon Pool Caves branch, 6 Tiny Limit Temple branch →
      7 Astral Plane 2 pocket universe → 8 Galactic World; 9 Bleak Wasteland → 10 Robot World), each 3–4 Regions × 5 Places, 2–5 Stages per Region
      with ≥2 Steps between Places, 🔒 sealed Regions unlocked from a different World, 🌀 wormhole linking the
      two universes. The map opens fitted to the tessellation at once (or to the last toggled selection); the Fit button returns to the current display after zooming. Systems, menu, retention and state are on the
      <b> Concept map</b> — they are not places.
      {checks.length?<>Layout checks {checks.filter(c=>c.ok).length}/{checks.length} pass
      (details in “How to read”).</>:"Layout checks are listed in “How to read”."} {nodeRecords.length} map nodes drawn.</p>
    </div>;
    return null;
  },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [edgePanel,journeyOn,highlightStage,journeyStages,p.layers,bounds,nested,
   regionColorMap,worldColorMap,checks,nodeRecords.length,vis.x0,vis.x1,
   vis.y0,vis.y1,fitMode,seq,trail,stageColorMap,selectedWorlds,specs,soloSpec]);
  /* Memoised map layers: panning/pinching within a quantised
   * zoom/viewport bucket only changes the <g> transform below —
   * the ~2,600 SVG elements are not re-created per frame. */
  const mapLayers=useMemo(()=> <>
          <rect x={-800} y={-400} width={bounds.w+1600} height={bounds.h+800} fill="url(#grid)"/>
          {/* Nested outlines first: World around Regions, Region
              around its Places and Steps — each drawn once. */}
          {nested.places.length>0&&<g aria-label="Place hexagons">
            {nested.places.filter(c=>!(c.x+c.w<vis.x0-160||c.x>vis.x1+160
              ||c.y+c.h<vis.y0-160||c.y>vis.y1+160)).map(c=>{
              const color=regionColorMap.get(`${c.world}|${c.region}`)
                ??worldColor(c.world);
              return <polygon key={`${c.world}|${c.region}|${c.recordId??c.name}`}
                points={c.poly.map(pt=>`${pt.x},${pt.y}`).join(" ")}
                fill={color} fillOpacity={0.05} stroke={color}
                strokeOpacity={0.55} strokeWidth={clamp(1.6*u,1,7)}
                strokeDasharray={`${clamp(8*u,4,20)} ${clamp(6*u,3,16)}`}
                strokeLinejoin="round" pointerEvents="none"/>; })}
          </g>}
          {nested.worlds.map(c=>containerOutline(c))}
          {nested.regions.map(c=>containerOutline(c))}
          {/* THE LINE — straight rows inside each Region, U-turn in
              its padding, gate connectors through the outlines */}
          {journeyOn&&trail.length>1&&<g aria-label="The Journey">
            {trail.slice(0,-1).map((r,i)=>segDrawn(i)&&<path key={`casing-${r.id}`} d={segPath(i)}
              fill="none" stroke="var(--bg)" strokeWidth={clamp(11*u,8,30)}
              strokeLinecap="round" strokeLinejoin="round" opacity={0.9} pointerEvents="none"/>)}
            {trail.slice(0,-1).map((r,i)=>{
              if(!segDrawn(i)) return null;
              const active=!highlightStage||highlightStage===r.stage;
              const invalid=segRoute(i).kind==="invalid";
              return <path key={`journey-${r.id}`} d={segPath(i)} fill="none"
                stroke={invalid?"var(--red)":stageColor(r.stage)}
                strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={invalid?`${clamp(8*u,4,20)} ${clamp(6*u,3,16)}`:undefined}
                aria-label={invalid?`Invalid layout: consecutive cells for ${r.title} share no edge`:undefined}
                pointerEvents="none"
                strokeWidth={clamp((highlightStage===r.stage?PATH_PX+1.5:PATH_PX)*u,3.5,17)}
                opacity={active?(highlightStage?0.98:0.82):0.13}/>; })}
            {/* direction chevrons: → on forward rows, ← on the way
             * back, ↓ through each U-turn, across each gate (unless
             * a Stage pill sits there) */}
            {k>=0.22&&trail.slice(0,-1).map((r,i)=>{
              if(!segDrawn(i)) return null;
              const route=segRoute(i);
              const meta=nested.meta.get(r.id)!;
              const within= i-nested.units[meta.unit]!.from;
              if(route.kind==="row"&&within%meta.colsR!==Math.floor(meta.colsR/2)) return null;
              if(trail[i+1]!.stage!==r.stage) return null;
              const m=segMid(i), active=!highlightStage||highlightStage===r.stage;
              return <text key={`chev-${r.id}`} x={m.x} y={m.y} aria-hidden
                transform={`rotate(${m.ang} ${m.x} ${m.y})`}
                textAnchor="middle" dominantBaseline="central"
                fontSize={clamp(17*u,13,44)} fill={stageColor(r.stage)} fontWeight={900}
                opacity={active?0.95:0.15} pointerEvents="none"
                style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(4*u,2.4,10)}}>›</text>; })}
            {/* fork legs: 1A rose above its row rejoins; 1B pearl below exits.
                Only from the fork step on the trail — audit branch-of edges
                between placeholder records are concept edges, not map legs. */}
            {p.edges.filter(e=>e.kind==="branch-of"&&nested.meta.has(e.fromId)
              &&trail.some(t=>t.id===e.fromId)).map(e=>{
              const fork=byId.get(e.fromId), br=byId.get(e.toId);
              if(!fork||!br) return null;
              const mergeEdge=p.edges.find(x=>(x.kind==="merges-into"||x.kind==="route-to")&&x.fromId===e.toId);
              const merge=mergeEdge?byId.get(mergeEdge.toId):undefined;
              const active=!highlightStage||highlightStage===br.stage;
              const pts=merge&&layout.has(merge.id)
                ?[pos(fork),pos(br),pos(merge)]:[pos(fork),pos(br)];
              const leftSide=pos(br).x<bounds.w/2;
              return <g key={`branch-${e.id}`} opacity={active?1:0.15} pointerEvents="none">
                <polyline points={pts.map(q=>`${q.x},${q.y}`).join(" ")} fill="none"
                  stroke="var(--gold)" strokeWidth={clamp(4.4*u,3,18)}
                  strokeLinejoin="round" strokeLinecap="round"
                  strokeDasharray={`${clamp(9*u,5,32)} ${clamp(7*u,4,26)}`} opacity={0.95}/>
                {k>=0.3&&<text x={pos(br).x+(leftSide?30:-30)} y={pos(br).y+clamp(4*u,3,14)} aria-hidden
                  textAnchor={leftSide?"start":"end"} fontSize={Math.max(clamp(11*u,9.5,32),10.5/k)} fill="color-mix(in oklab, var(--gold) 62%, var(--text))" fontWeight={700}
                  style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3.5*u,2,11)}}>
                  {e.label||br.title}</text>}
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
                {k>=0.3&&<text x={pos(first).x} y={pos(first).y-clamp(26*u,18,44)} textAnchor="middle" aria-hidden
                  fontSize={Math.max(clamp(11*u,9.5,32),10.5/k)} fill="var(--dim)" fontWeight={700}
                  style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3.5*u,2,11)}}>
                  deferred</text>}
              </g>; })()}
            {/* START / END pills on the interior side of the first /
             * last step (below a first row, above a last row) so they
             * stay inside the outlines instead of crossing the
             * Region/World borders. */}
            {(()=>{ const a=trailPts[0]!, z=trailPts[trailPts.length-1]!;
              const sideOf=(r:Rec)=>{ const m=nested.meta.get(r.id);
                const g=m?nested.regions[m.region]:undefined;
                return m&&g&&g.rows>1&&m.row===g.rows-1?-1:1; };
              const pill=(q:{x:number;y:number},label:string,fill:string,side:number)=>{
                const pf=Math.max(clamp(12*u,10,28),10.5/k);
                const pw=pf*(label.length*0.72+1.6), ph=pf*1.8;
                const off=48+(k<0.3?20/k:0);
                return <g key={label} pointerEvents="none" aria-hidden>
                  <line x1={q.x} y1={q.y+side*18} x2={q.x} y2={q.y+side*(off-ph/2)}
                    stroke={fill} strokeWidth={clamp(2.4*u,1.6,7)}
                    strokeDasharray="3 5"/>
                  <g transform={`translate(${clamp(q.x,bounds.x+pw/2+6/k,Math.max(bounds.x+pw/2+6/k,bounds.x+bounds.w-pw/2-6/k))},${q.y+side*off})`}>
                    <rect x={-pw/2} y={-ph/2} width={pw} height={ph}
                      rx={ph/2} fill={fill} stroke="var(--bg)"
                      strokeWidth={clamp(2*u,1,6)}/>
                    <text textAnchor="middle" dy={pf*0.36} fontSize={pf}
                      fill="#fff" fontWeight={800} letterSpacing={1}>{label}</text>
                  </g>
                </g>; };
              return <>{nested.meta.has(trail[0]!.id)
                  &&pill(a,"START",stageColor(trail[0]!.stage),sideOf(trail[0]!))}
                {nested.meta.has(trail[trail.length-1]!.id)
                  &&pill(z,"END ★",stageColor(trail[trail.length-1]!.stage),sideOf(trail[trail.length-1]!))}</>; })()}
          </g>}
          {/* PLANNED WORLDS — dashed outlines in the tessellation.
              Dashed line inside each Region; shortcut bridges
              between Worlds are the real edges: chain gates,
              sealed unlocks 🔒, wormhole 🌀, 1B → 9, ↩ garden
              hub — ticking across shared borders where Worlds
              touch, arcing where they don't. */}
          {journeyOn&&<g aria-label="Planned worlds">
            {plannedSeq.slice(0,-1).map((r,i)=>{
              const gi=trail.length+i;
              const ma=nested.meta.get(r.id), mb=nested.meta.get(plannedSeq[i+1]!.id);
              if(!ma||!mb||ma.region!==mb.region||!segDrawn(gi)) return null;
              const active=!highlightStage||highlightStage===r.stage;
              return <path key={`planned-${r.id}`} d={segPath(gi)} fill="none"
                stroke={stageColor(r.stage)} strokeLinecap="round"
                pointerEvents="none"
                strokeWidth={clamp(PATH_PX*u,3,15)}
                strokeDasharray={`${clamp(11*u,6,34)} ${clamp(8*u,5,26)}`}
                opacity={active?(nestTiers===2?0.35:0.75):0.12}/>; })}
            {shownConnectors.map(c=>{
              const pa=pos(c.from), pb=pos(c.to);
              /* Shortcut bridges run border to border between
               * Worlds, not place-to-place across both interiors —
               * contact is the point. */
              const wa0=nested.worlds.find(w=>w.name===broadAreaOf(c.from));
              const wb0=nested.worlds.find(w=>w.name===broadAreaOf(c.to));
              /* Nearest point on the traced World border to the
               * other World's centre — the bridge lands on the
               * border itself, not on its bounding box. */
              const edgePoint=(w:ContainerRect,t:{x:number;y:number})=>{
                let best={x:w.pillX,y:w.pillY}, bestD=Infinity;
                for(let i=0;i<w.poly.length;i++){
                  const a=w.poly[i]!, b=w.poly[(i+1)%w.poly.length]!;
                  const dx=b.x-a.x, dy=b.y-a.y;
                  const len2=dx*dx+dy*dy||1;
                  const tt=Math.max(0,Math.min(1,
                    ((t.x-a.x)*dx+(t.y-a.y)*dy)/len2));
                  const q={x:a.x+dx*tt,y:a.y+dy*tt};
                  const d=(q.x-t.x)**2+(q.y-t.y)**2;
                  if(d<bestD){ bestD=d; best=q; } }
                return best; };
              const bridged=c.kind!=="gate"&&wa0&&wb0&&wa0!==wb0;
              /* Shared boundary, if the Worlds actually touch:
               * connect at the common boundary (a short tick
               * across its midpoint). Otherwise a deliberate arc
               * border-to-border. Never a distance-only heuristic
               * (the old cellW*0.55 test called near-but-not-
               * touching Worlds adjacent). */
              const shared=bridged
                ?sharedBoundaryBetween(wa0.poly,wb0.poly):null;
              const touching=!!shared;
              const tick=shared?(()=>{
                const [p0,p1]=shared.segment;
                const dx=p1.x-p0.x, dy=p1.y-p0.y;
                const len=Math.hypot(dx,dy)||1;
                const half=Math.min(46,len*0.32);
                const nx=-dy/len, ny=dx/len;
                return {a:{x:shared.midpoint.x-nx*half,
                    y:shared.midpoint.y-ny*half},
                  b:{x:shared.midpoint.x+nx*half,
                    y:shared.midpoint.y+ny*half}};
              })():null;
              const a=tick?tick.a
                :bridged?edgePoint(wa0,{x:wb0.x+wb0.w/2,y:wb0.y+wb0.h/2}):pa;
              const b=tick?tick.b
                :bridged?edgePoint(wb0,{x:wa0.x+wa0.w/2,y:wa0.y+wa0.h/2}):pb;
              /* Both ends on screen, or not drawn: a connector to an
               * off-screen World must not streak across the map. */
              const inVis=(q:{x:number;y:number})=>q.x>=vis.x0-60&&q.x<=vis.x1+60
                &&q.y>=vis.y0-60&&q.y<=vis.y1+60;
              if(!inVis(a)||!inVis(b)) return null;
              const active=!highlightStage||highlightStage===c.to.stage
                ||highlightStage===c.from.stage;
              const color=c.kind==="wormhole"?"#7d5cff"
                :c.kind==="unlock"||c.kind==="branch"?"var(--gold)"
                :c.kind==="return"?"var(--mint)":"var(--dim)";
              /* The gate crosses the real shared edge between the
               * endpoint cells (CellContact midpoint), like every
               * gate; no contact means a deliberate arc. */
              const gateContact=(()=>{ const ma=nested.meta.get(c.from.id),
                  mb=nested.meta.get(c.to.id);
                if(!ma||!mb) return undefined;
                return nested.contacts.find(ct=>
                  (ct.fromUnit===ma.unit&&ct.toUnit===mb.unit)
                  ||(ct.fromUnit===mb.unit&&ct.toUnit===ma.unit)); })();
              const d=c.kind==="gate"&&gateContact
                ?roundedPath([a,gateContact.midpoint,b],28)
                :c.kind==="gate"?arcPath(a,b)
                :touching?`M${a.x} ${a.y} L${b.x} ${b.y}`
                :arcPath(a,b);
              const ctrl=touching?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:arcCtrl(a,b);
              /* Label at t=0.65 along the arc, nearer the sealed
               * Region / wormhole mouth it names than the midpoint,
               * where it struck through container pills. */
              const mid={x:0.1225*a.x+0.455*ctrl.x+0.4225*b.x,
                y:0.1225*a.y+0.455*ctrl.y+0.4225*b.y};
              return <g key={`pw-conn-${c.id}`} opacity={active?1:0.15}
                pointerEvents="none" aria-label={c.label}>
                <path d={d} fill="none" stroke={color}
                  strokeWidth={clamp((c.kind==="gate"?3.4:4.2)*u,2.2,15)}
                  strokeLinecap="round"
                  strokeDasharray={c.kind==="wormhole"
                    ?`${clamp(4*u,2.5,12)} ${clamp(7*u,4,22)}`
                    :`${clamp(10*u,5,30)} ${clamp(8*u,4,24)}`}
                  opacity={c.kind==="gate"||c.kind==="chain"?0.65:0.95}/>
                <circle cx={b.x} cy={b.y} r={clamp(5*u,4,16)} fill={color}/>
                {k>=0.3&&c.kind!=="gate"&&c.kind!=="chain"&&<text x={mid.x} y={mid.y} aria-hidden
                  textAnchor="middle" fontSize={clamp(12*u,10,34)}
                  fill={`color-mix(in oklab, ${color} 68%, var(--text))`} fontWeight={800}
                  style={{paintOrder:"stroke",stroke:"var(--chart)",
                    strokeWidth:clamp(4*u,2.4,11)}}>
                  {c.kind==="wormhole"?"🌀 wormhole"
                    :c.kind==="return"?"↩ garden hub"
                    :c.kind==="branch"?"1B → 9"
                    :`🔒 ${c.to.zone.replace(/^The /,"")}`}</text>}
              </g>; })}
          </g>}
          {/* label pills above the line, so gate connectors crossing
              a border never strike through a container name */}
          {nested.worlds.map(c=>containerOutline(c,true))}
          {nested.regions.map(c=>containerOutline(c,true))}
          {stageGatePills()}
          {segmentBands()}
          {/* dashed legs to off-Journey Steps */}
          {journeyOn&&p.edges.filter(e=>e.kind==="route-to"
            &&[e.fromId,e.toId].some(id=>byId.get(id)?.extra?.offTrail===true)
            &&[e.fromId,e.toId].every(id=>byId.get(id)?.extra?.plannedWorld!==true)
            &&visibleIds.has(e.fromId)&&visibleIds.has(e.toId)
            &&layout.has(e.fromId)&&layout.has(e.toId)
            &&(!selectedWorlds||(selectedNames.has(broadAreaOf(byId.get(e.fromId)!))
              &&selectedNames.has(broadAreaOf(byId.get(e.toId)!)))))
            .map(e=>{ const a=byId.get(e.fromId),b=byId.get(e.toId);
              if(!a||!b)return null; const pa=pos(a),pb=pos(b);
              return <line key={e.id} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} pointerEvents="none"
                stroke="var(--dim)" strokeWidth={clamp(1.6*u,1,7)}
                strokeDasharray={`${clamp(7*u,3,24)} ${clamp(6*u,3,20)}`} opacity={0.65}/>; })}
          {/* Nodes: Places and Steps on the line, branches off it */}
          {[...nodeRecords].sort((a,b)=>(a.type==="Destination"?1:0)-(b.type==="Destination"?1:0))
            .map(r=>{ const m=statusMeta(r.status),pt=pos(r),sel=p.selectedId===r.id;
              const planned=isPlanned(r.status)||r.status==="deferred";
              const di=destIndex.get(r.id)??0;
              const ti=seqIndex.get(r.id)??-1;
              /* Place labels alternate, except at a Stage gate or
               * Region entry, where the pill/connector comes from
               * above/behind — those labels go below the line.
               * Planned Places label below (their Stage pill sits
               * above the first Place of each World). */
              const gateStart=ti>0&&(seq[ti-1]!.stage!==r.stage
                ||nested.meta.get(seq[ti-1]!.id)?.region
                  !==nested.meta.get(r.id)?.region);
              /* Nest tier 1: the Step segment band sits under the
               * Place (above it only when the Place is at its
               * cell's bottom edge), so the label takes the other
               * side instead of striking through the segments. */
              const nestBandBelow=nestTiers===1&&r.type==="Destination"
                &&(()=>{ const m=nested.meta.get(r.id);
                  const unit=m?nested.units[m.unit]:undefined;
                  return !unit||pt.y+destR+clamp(9*u,6,22)
                    +Math.max(clamp(10*u,8,20),18/k)<=unit.y+unit.h-6; })();
              const labelAbove=nestTiers===1&&r.type==="Destination"
                ?nestBandBelow
                :r.status!=="deferred"&&!gateStart
                &&r.extra?.plannedWorld!==true
                &&(di%2===0||ti===0||ti===trail.length-1||ti===trail.length-2);
              /* Semantic zoom: a Place label shows only when the
               * on-screen spacing to its neighbours can hold it
               * (labels alternate above/below, so same-side spacing
               * is 2·dx). At whole-map fit dx·k≈38px desktop /
               * ≈17px phone and every label was truncated soup
               * over the pills; the World/Region pills carry the
               * reading there. Zooming reveals names at a length
               * the spacing actually fits. */
              const dxScreen=(nested.meta.get(r.id)?.dx??LINE_DX)*k;
              const showPlaceLabel=sel||(k>=0.3&&dxScreen>=64);
              const placeLabelChars=sel?22
                :Math.max(9,Math.min(20,Math.floor(dxScreen*2/6.8)));
              return <g key={r.id} transform={`translate(${pt.x},${pt.y})`} role="button" tabIndex={0}
                opacity={dimmed(r)?0.22:1}
                aria-label={`${displayType(r.type)} ${r.title}, ${r.status}${r.stage?`, Stage ${stageCodeOfName(r.stage)}`:""}`}
                onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(r.id);}}}
                onPointerDown={nodeDown(r)} style={{cursor:"pointer"}}>
                {/* 36px screen hit circle at any zoom */}
                <circle r={Math.max(destR,18/k)} fill="transparent"/>
                {sel&&<circle r={Math.max(destR,sceneR)*1.7} fill="none" stroke="var(--accent)"
                  strokeWidth={clamp(2.6*u,1.8,10)} strokeDasharray="6 5" pointerEvents="none"/>}
                {r.type==="Destination"&&<>
                  <circle r={destR} fill={m.color} fillOpacity={0.95}
                    stroke={sel?"var(--text)":"var(--bg)"} strokeWidth={clamp((sel?3.4:1.8)*u,1.2,11)}/>
                  <text textAnchor="middle" dy={destR*0.42} fontSize={destR*1.25} fill="var(--bg)"
                    fontWeight={800} pointerEvents="none">★</text>
                  <circle r={destR*1.35} fill="none" stroke={stageColor(r.stage)}
                    strokeWidth={clamp(2.2*u,1.2,8)}
                    strokeDasharray={planned?"5 4":"none"} pointerEvents="none"/>
                  {showPlaceLabel&&<text textAnchor={pt.x<200?"start":pt.x>bounds.w-200?"end":"middle"}
                    x={pt.x<200?-destR*0.7:pt.x>bounds.w-200?destR*0.7:0}
                    y={labelAbove?-(destR+clamp(9*u,6,24)):destR+clamp(19*u,13,48)}
                    fontSize={Math.max(clamp(11.5*u,9.5,30),10.5/k)} fill="var(--text)" fontWeight={700} pointerEvents="none" aria-hidden
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(4*u,2.4,10)}}>
                    {short(r.title,placeLabelChars)}</text>}
                  {INSET_AREAS[r.area]&&k>=0.45&&<text textAnchor={pt.x<200?"start":pt.x>bounds.w-200?"end":"middle"}
                    x={pt.x<200?-destR*0.7:pt.x>bounds.w-200?destR*0.7:0}
                    y={labelAbove?destR+clamp(19*u,13,48):-(destR+clamp(9*u,6,24))}
                    fontSize={clamp(9.5*u,8.5,26)} fill="var(--accent)" fontStyle="italic"
                    fontWeight={700} pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3*u,2,10)}}>
                    {r.area.replace(/^Inside the /,"").replace(/^End of the /,"End · ")}</text>}
                </>}
                {(r.type==="Scene"||r.type==="Connector Scene")&&<>
                  <circle r={sceneR} fill={planned||r.extra?.offTrail===true?"none":m.color} fillOpacity={0.95}
                    stroke={sel?"var(--text)":stageColor(r.stage)} strokeWidth={clamp((sel?3:2.2)*u,1.2,10)}
                    strokeDasharray={planned||r.extra?.offTrail===true?"4 3":"none"}/>
                  {(sel||k>=0.5||(r.extra?.offTrail===true&&k>=0.3))&&<text
                    textAnchor={pt.x<200?"start":pt.x>bounds.w-200?"end":"middle"}
                    x={pt.x<200?-sceneR:pt.x>bounds.w-200?sceneR:0}
                    y={(ti>=0&&ti%2===0)||r.extra?.offTrail===true
                      ?sceneR+clamp(16*u,11,42):-(sceneR+clamp(8*u,5,22))}
                    fontSize={Math.max(clamp(10.5*u,9,28),10.5/k)} fill="var(--text)" pointerEvents="none" aria-hidden
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(3.5*u,2,11)}}>
                    {r.id==="scene-pearl-arrival-resolve"?"1B exit → Stage 2B (optional)"
                      :r.id==="scene-wonderland-expansion"?"Wonderland (optional)"
                      :short(r.title,24)}</text>}
                </>}
                {r.type==="Crossroad"&&<>
                  <path d={`M0 ${-crossR} L${crossR} 0 L0 ${crossR} L${-crossR} 0 Z`} fill="var(--gold)"
                    stroke={sel?"var(--text)":"var(--bg)"} strokeWidth={clamp(2*u,1,7)}/>
                  <text textAnchor="middle" y={-(crossR+clamp(10*u,8,30))} fontSize={Math.max(clamp(11*u,9.5,30),11/k)}
                    fill="var(--gold)" fontWeight={800} pointerEvents="none"
                    style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:clamp(4*u,2.5,12)}}>◆ fork 2A Kafka / 2B Wasteland</text>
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
  </>,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [nested,seq,trail,plannedSeq,spur,journeyOn,highlightStage,p.layers,
   p.selectedId,p.edges,visibleIds,byId,nodeRecords,destIndex,seqIndex,
   stageColorMap,regionColorMap,worldColorMap,containerRec,journeyStages,
   u,vis.x0,vis.x1,vis.y0,vis.y1,plannedConnectors,bounds,selectedWorlds,selectedNames,specs,
   nestTiers,stepsByPlace,worldPillShift]);
  /* World selector (top menu drawer, portal): multi-select toggles. All = every World;
   * each number toggles its World in/out of the displayed set
   * (the tessellation re-solves to fit exactly those Worlds);
   * the ‹ › arrows cycle one World on its own full screen. A
   * the top menu drawer, so it never covers the fitted World
   * border or its pill. Numbers carry their World's rainbow border colour
   * (darkened 1–5, brighter 6–10); a selected number is filled
   * with it, an unselected one is hollow. */
  const worldSelector=<nav aria-label="World display in top menu: toggle Worlds in or out, All for every World, arrows cycle one World full screen"
    className="flex flex-wrap items-center gap-[2px]">
    <button aria-label="Show all Worlds"
      aria-pressed={!selectedWorlds} title="All Worlds — perfect tessellation"
      className={`btn text-[11px] ${!selectedWorlds?"btn-on":""}`}
      style={{width:34,minWidth:0,height:44,paddingInline:0,paddingBlock:0}}
      onClick={()=>showWorlds(null)}>All</button>
    <button aria-label="Previous World on its own full screen" title="Previous World alone (‹)"
      className="btn text-base font-black leading-none"
      style={{width:26,minWidth:0,height:44,paddingInline:0,paddingBlock:0}}
      onClick={()=>cycleWorld(-1)}>‹</button>
    {specs.map(spec=>{ const pal=worldPalette(spec.num);
      const active=!selectedWorlds||selectedWorlds.includes(spec.num);
      return <button key={spec.num}
        aria-label={`Toggle World ${spec.num} ${spec.name}${spec.planned?", planned World":""} ${active?"off":"on"}`}
        aria-pressed={active}
        title={`World ${spec.num} · ${spec.name}${spec.planned?" (planned)":""} — tap to toggle ${active?"off":"on"}`}
        className="btn mono text-[13px] font-black"
        style={{width:26,minWidth:0,flex:"none",height:44,paddingInline:0,paddingBlock:0,
          borderColor:pal.primary,
          borderStyle:spec.planned?"dashed":"solid",
          borderWidth:active?2:1.5,
          background:active?pal.primary:"var(--surface)",
          color:active?pal.onPrimary:`color-mix(in oklab, ${pal.primary} 45%, var(--text))`,
          opacity:active?1:0.8}}
        onClick={()=>toggleWorld(spec.num)}>{spec.num}</button>; })}
    <button aria-label="Next World on its own full screen" title="Next World alone (›)"
      className="btn text-base font-black leading-none"
      style={{width:26,minWidth:0,height:44,paddingInline:0,paddingBlock:0}}
      onClick={()=>cycleWorld(1)}>›</button>
    <span aria-live="polite"
      className="ml-1 hidden min-w-0 truncate text-xs font-bold sm:block"
      style={{maxWidth:220}}>
      {soloSpec?`${soloSpec.num} · ${soloSpec.name}${soloSpec.planned?" ◇":""}`
        :selectedWorlds?`${selectedWorlds.length} Worlds · ${selectedWorlds.join(" ")} · tessellated`
        :"All Worlds · tessellated"}</span>
  </nav>;
  return <>
    {p.controlsSlot&&createPortal(controls,p.controlsSlot)}
    {p.topSlot&&createPortal(worldSelector,p.topSlot)}
    <section aria-label="Gameplay map"
      className="flex h-full w-full flex-col overflow-hidden" style={{background:"var(--chart)"}}>
      <div ref={wrapRef} className="relative min-h-0 flex-1">
      <svg ref={svgRef} role="application" tabIndex={0}
        aria-label={soloSpec
          ?`ILY gameplay map, World ${soloSpec.num} of ${specs.length} full screen: ${soloSpec.name}${soloSpec.planned?", a planned World drawn dashed":""}, its Regions tessellating inside its World border, one Journey line turning inside them. Use the numbered toggles in the top menu to add or remove Worlds — the grid re-solves to fit perfectly — or its left and right arrows to cycle one World at a time; All shows every World. Drag to pan, pinch or double-tap to zoom, tap a Place, Step or pill for its card. Keyboard: left and right arrows cycle Worlds, up and down pan, plus and minus zoom, 0 fits this World.`
          :selectedWorlds
          ?`ILY gameplay map, Worlds ${selectedWorlds.join(", ")} selected, their Regions solved into a perfect hexagon tessellation full screen — exact shared edges, no gaps, overlaps or holes — one Journey line turning inside the hexagons, planned Worlds dashed. Use the numbered toggles in the top menu to add or remove Worlds and the arrangement re-solves; All shows every World. Drag to pan, pinch or double-tap to zoom, tap a Place, Step or pill for its card. Keyboard: left and right arrows cycle one World at a time, up and down pan, plus and minus zoom, 0 fits the selection.`
          :"ILY gameplay map, fullscreen perfect hexagon tessellation of Worlds displayed at once: every Region hexagon shares exact edges with its neighbours, no gaps, overlaps or holes, solved for this screen shape, chain Worlds touching at their gates, each World border drawn around its Region hexagons, one Journey line turning inside the hexagons, planned Worlds dashed. Use the numbered toggles in the top menu to switch Worlds off or back on — the grid re-solves to fit perfectly every time — or its arrows to cycle one World full screen. Drag to pan, pinch or double-tap to zoom, tap a Place, Step or pill for its card. Keyboard: arrow keys pan, plus and minus zoom, 0 fits the tessellation."}
        className="absolute inset-0 block h-full w-full touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
        style={{cursor:"grab"}}
        onDoubleClick={e=>zoomAt(e.clientX,e.clientY,e.shiftKey?1/1.7:1.7)}
        onKeyDown={e=>{ const pan=90;
          if(e.key==="+"||e.key==="="){ e.preventDefault(); zoomBy(1.35); }
          else if(e.key==="-"||e.key==="_"){ e.preventDefault(); zoomBy(1/1.35); }
          else if(e.key==="0"){ e.preventDefault(); fitAll(); }
          else if(selectedRef.current!=null&&!e.shiftKey
            &&(e.key==="ArrowLeft"||e.key==="ArrowRight")){
            e.preventDefault();
            cycleWorld(e.key==="ArrowRight"?1:-1); }
          else if(e.key.startsWith("Arrow")){ e.preventDefault(); goManual();
            const dx=e.key==="ArrowLeft"?pan:e.key==="ArrowRight"?-pan:0;
            const dy=e.key==="ArrowUp"?pan:e.key==="ArrowDown"?-pan:0;
            scheduleView(v=>({...v,tx:v.tx+dx,ty:v.ty+dy})); } }}
        onWheel={e=>{ goManual(); const w=toWorld(e.clientX,e.clientY); const kk=clamp(view.k*(e.deltaY<0?1.12:0.89),0.03,2.5);
          const rect=svgRef.current!.getBoundingClientRect();
          const tx=e.clientX-rect.left-w.x*kk, ty=e.clientY-rect.top-w.y*kk;
          scheduleView(()=>({k:kk,tx,ty})); }}
        onPointerDown={e=>{ (e.target as Element).setPointerCapture?.(e.pointerId);
          pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
          if(pointers.current.size===2){ const [a,b]=[...pointers.current.values()];
            goManual(); gesture.current={mode:"pinch",sx:0,sy:0,ox:view.k,oy:0,moved:true,pinch:Math.hypot(a!.x-b!.x,a!.y-b!.y)}; return; }
          if(gesture.current.mode!=="node") gesture.current={mode:"pan",sx:e.clientX,sy:e.clientY,ox:view.tx,oy:view.ty,moved:false}; }}
        onPointerMove={e=>{ if(!pointers.current.has(e.pointerId))return;
          pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
          const g=gesture.current;
          if(g.mode==="pinch"&&pointers.current.size===2){ const [a,b]=[...pointers.current.values()];
            const d=Math.hypot(a!.x-b!.x,a!.y-b!.y);
            if(g.pinch){ const kk=clamp(g.ox*d/g.pinch,0.03,2.5);
              scheduleView(v=>({...v,k:kk})); } return; }
          if(Math.hypot(e.clientX-g.sx,e.clientY-g.sy)>5){ if(!g.moved) goManual(); g.moved=true; }
          if(g.moved){ const tx=g.ox+(e.clientX-g.sx), ty=g.oy+(e.clientY-g.sy);
            scheduleView(v=>({...v,tx,ty})); } }}
        onPointerUp={e=>{ pointers.current.delete(e.pointerId); const g=gesture.current;
          if(g.mode==="node"&&g.id&&!g.moved){ const r=byId.get(g.id);
            if(r) p.onSelect(r.id); }
          /* Double-tap zoom (touch/pen; mouse uses double-click). */
          if(g.mode==="pan"&&!g.moved&&e.pointerType!=="mouse"){
            const now=performance.now(), last=lastTapRef.current;
            if(now-last.t<350&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<44){
              zoomAt(e.clientX,e.clientY,1.8); lastTapRef.current={t:0,x:0,y:0};
            } else lastTapRef.current={t:now,x:e.clientX,y:e.clientY};
          }
          gesture.current={mode:"",sx:0,sy:0,ox:0,oy:0,moved:false}; }}
        onPointerCancel={e=>{pointers.current.delete(e.pointerId);gesture.current={mode:"",sx:0,sy:0,ox:0,oy:0,moved:false};}}>
        <defs>
          <pattern id="grid" width="118" height="118" patternUnits="userSpaceOnUse">
            <path d="M118 0H0V118" fill="none" stroke="var(--border)" strokeWidth="0.6" opacity="0.22"/></pattern>
        </defs>
        <g transform={`translate(${view.tx},${view.ty}) scale(${view.k})`}>
          {mapLayers}
        </g>
      </svg>
      {/* Edge expandables: collapsible tabs on the map's right edge
          (Stages strip, minimap, legend), one panel at a time. */}
      <div className="absolute right-0 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-1"
        aria-label="Map edge expandables">
        {([["stages","Stages"],["minimap","Minimap"],["legend","Legend"]] as const).map(([key,label])=>
          <button key={key}
            aria-label={edgePanel===key?`Collapse ${label} edge panel`:`Expand ${label} edge panel`}
            aria-expanded={edgePanel===key}
            className={`flex h-24 w-9 items-center justify-center gap-1 rounded-l-xl text-xs font-bold shadow-lg [writing-mode:vertical-rl] ${edgePanel===key?"bg-[var(--surface)] text-[var(--accent)]":"bg-[var(--accent)] text-[var(--on-accent)]"}`}
            onClick={()=>setEdgePanel(edgePanel===key?null:key)}>
            <span aria-hidden>{edgePanel===key?"›":"‹"}</span> {label}</button>)}
      </div>
      {/* Hexagon resolution, always on the map (2027-01-01): the
          slider also lives in the left Controls drawer, but a
          control nobody can find might as well not exist.
          1 = one hexagon per World (the default), 2 = per Region,
          3 = per Place section. Nesting bumps the effective
          resolution down, so the buttons set the effective stop. */}
      <div aria-label="Hexagon resolution"
        className="absolute bottom-2 left-2 z-30 flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-1.5 py-1 shadow-lg">
        <span aria-hidden className="pl-1 text-xs font-bold">⬡</span>
        <span className="hidden text-[11px] font-bold sm:inline">Hexagons per</span>
        {([1,2,3] as const).map(n=><button key={n}
          aria-label={`Hexagon resolution ${n}: one hexagon per ${HEX_RES_LABELS[n]}${n===1?", the default":""}`}
          aria-pressed={effectiveHex===n}
          title={`One hexagon per ${HEX_RES_LABELS[n]}`}
          className={`btn !min-h-9 px-2.5 text-xs ${effectiveHex===n?"btn-on":""}`}
          onClick={()=>applyHexRes(n+nestTiers,true)}>{n} {HEX_RES_LABELS[n]}</button>)}
      </div>
      {edgePanel&&<div role="region"
        aria-label={edgePanel==="stages"?"Journey Stages strip":edgePanel==="minimap"?"Minimap":"Map legend"}
        className="absolute right-11 top-2 z-30 overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        style={{width:"min(360px,calc(100% - 52px))",maxHeight:"calc(100% - 16px)"}}>
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
          <span className="font-atlas flex-1 font-bold">
            {edgePanel==="stages"?"Journey Stages":edgePanel==="minimap"?"Minimap":"Legend"}</span>
          <button aria-label="Collapse edge panel" className="btn px-2.5"
            onClick={()=>setEdgePanel(null)}>›</button>
        </div>
        {edgePanelContent}
      </div>}
      </div>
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
    "system-diegetic-menu":{x:910,y:170,label:"☰ Diegetic menu",sub:"★ Star Map · 📖 Book · 🌱 · 📔"},
    "item-window-star":{x:1260,y:170,label:"★ Window star",sub:"Tier 1 Star Map, view-only"},
    "item-terrarium-garden":{x:250,y:420,label:"🌱 Terrarium Garden",sub:"unlock → revisitable garden"},
    "item-photo-album":{x:580,y:420,label:"📔 Photo Album",sub:"torn fragments, eventually"},
    "optional-paths":{x:910,y:420,label:"Optional stages",sub:"2B + proposed extras, via menu"},
    "item-starmap-shortcut":{x:1260,y:420,label:"★ Shortcut star",sub:"Tier 2 fast travel"},
    "scene-quiz-step":{x:250,y:670,label:"? Quiz Step",sub:"between Stages, skippable"},
    "scene-coupon-step":{x:580,y:670,label:"🎟 Coupon Step",sub:"coupon reveal + pile"},
    "note-cut-lines":{x:910,y:670,label:"Cut Lines A / B",sub:"ship-early completion points"},
    "item-menu-frame-photo":{x:1260,y:670,label:"▣ Frame/Photo slot",sub:"Memories gallery, locked"},
    "checkpoint-surgery":{x:250,y:920,label:"⚑ Checkpoint 1",sub:"gameplay anchor",anchor:true},
    "scene-astral-plane-astral-fork":{x:580,y:920,label:"◆ Transit 1 fork",sub:"gameplay anchor · 1A/1B",anchor:true},
    "dest-lab":{x:910,y:920,label:"★ The Lab",sub:"gameplay anchor · basement",anchor:true},
    "stage-4-astral-navigation":{x:1260,y:920,label:"Stage T1 (Journey)",sub:"gameplay anchor",anchor:true},
  };
  const optional=p.all.filter(r=>conceptGroupOf(r,byId)==="Optional stages").sort((a,b)=>a.order-b.order);
  /* Planned worlds chain strip: main chain across, pearl branch
   * below; sealed return-Regions named on their World node. */
  const plannedWorlds=p.all.filter(r=>r.type==="Area"&&r.extra?.plannedWorld===true)
    .sort((a,b)=>a.order-b.order);
  const pwMain=plannedWorlds.filter(r=>r.extra?.chain==="main");
  const pwPearl=plannedWorlds.filter(r=>r.extra?.chain==="pearl");
  const pwSealed=(w:Rec)=>p.all.filter(r=>r.type==="Zone"&&r.parentId===w.id&&r.extra?.sealed===true)
    .map(r=>r.title.replace(/^The /,"")).join(", ");
  const pwNode=(w:Rec,x:number,y:number)=>{
    const sel=p.selectedId===w.id;
    const label=w.title.replace(/^The /,"").replace(": Electric Boogaloo","");
    const bal=w.extra?.worldBalance as {worldNum?:number;regions?:number;
      totalStages?:number;pctOfAverage?:number}|undefined;
    const wn=bal?.worldNum??worldNumOf(w.title);
    const pal=worldPalette(wn||4);
    const regionCount=bal?.regions??p.all.filter(r=>r.type==="Zone"&&r.parentId===w.id).length;
    const placeCount=p.all.filter(r=>r.type==="Destination"&&r.extra?.plannedWorld===true&&r.area===w.title).length;
    return <g key={w.id} transform={`translate(${x},${y})`} role="button" tabIndex={0}
      aria-label={`Planned World ${wn} ${w.title}. ${regionCount} Regions, ${bal?.totalStages??"?"} Stages (${bal?.pctOfAverage??"?"}% of average World size), ${placeCount} Places, at least 2 Steps between Places. ${wn<=5?"Rainbow, darkened":"Rainbow in reverse, brighter"} primary colour with a complementary internal palette.${pwSealed(w)?` Sealed Region ${pwSealed(w)} unlocks from a different World.`:""} ${w.status}.`}
      onClick={()=>p.onSelect(w.id)}
      onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(w.id);}}}
      style={{cursor:"pointer"}}>
      <rect x={-140} y={-50} width={280} height={100} rx={26}
        fill={pal.primary} fillOpacity={0.16}
        stroke={sel?"var(--text)":pal.primary}
        strokeWidth={sel?6:4} strokeDasharray="9 7"/>
      {pal.internal.map((c,i)=><circle key={i} cx={-75+i*30} cy={38} r={9}
        fill={c} pointerEvents="none"/>)}
      <text textAnchor="middle" y={-8} fontSize={26} fontWeight={800}
        fill="var(--text)" pointerEvents="none">{label}</text>
      <text textAnchor="middle" y={24} fontSize={20}
        fill="var(--dim)" pointerEvents="none">
        {`${wn} · ${regionCount}R ${bal?.totalStages??"?"}S ${bal?.pctOfAverage??"?"}%${pwSealed(w)?` · 🔒 ${pwSealed(w)}`:""}`}</text>
    </g>; };
  const pwArrow=(x1:number,x2:number,y:number,label:string)=>(
    <g pointerEvents="none">
      <line x1={x1} y1={y} x2={x2} y2={y} stroke="var(--violet)" strokeWidth={3.5}
        strokeDasharray="9 7" markerEnd="url(#concept-arrow)" opacity={0.85}/>
      <text x={(x1+x2)/2} y={y-12} textAnchor="middle" fontSize={19} fill="var(--dim)"
        style={{paintOrder:"stroke",stroke:"var(--chart)",strokeWidth:6}}>{label}</text>
    </g>);
  const diagramEdges=p.edges.filter(e=>["unlocks","shortcut-to","revisit-from","awards","requires"].includes(e.kind)
    &&NODES[e.fromId]&&NODES[e.toId]);
  const extraEdges:{from:string;to:string;label:string}[]=[
    {from:"system-diegetic-menu",to:"optional-paths",label:"fast travel once unlocked"},
    {from:"item-starmap-shortcut",to:"scene-astral-plane-astral-fork",label:"revisit anchor"},
    {from:"scene-astral-plane-astral-fork",to:"optional-paths",label:"1B pearl → Stage 2B"},
    {from:"system-retention-loop",to:"scene-quiz-step",label:"deals a question between Stages"},
    {from:"system-diegetic-menu",to:"item-terrarium-garden",label:"revisit the garden"},
  ].filter(e=>NODES[e.from]&&NODES[e.to]
    &&!diagramEdges.some(d=>d.fromId===e.from&&d.toId===e.to));
  const nodeFor=(id:string)=>id==="optional-paths"?optional[0]:byId.get(id);
  /* Sort inside a group by root ancestor first, so an expanded
   * optional Stage's Place/Steps/mechanic sit together under their
   * Stage instead of trailing every Stage record. */
  const rootOrder=(r:Rec):number=>{ let cur=r; const seen=new Set<string>();
    while(byId.get(cur.parentId)&&!seen.has(cur.id)){ seen.add(cur.id);
      const parent=byId.get(cur.parentId)!;
      if(parent.id==="system-diegetic-menu") break;
      cur=parent; }
    return cur.order; };
  const groups=CONCEPT_GROUPS.map(g=>[g,p.records.filter(r=>conceptGroupOf(r,byId)===g)
    .sort((a,b)=>rootOrder(a)-rootOrder(b)
      ||a.order-b.order||a.title.localeCompare(b.title))] as const)
    .filter(([,rs])=>rs.length);
  const conceptEdges=p.edges.filter(e=>["unlocks","shortcut-to","revisit-from","awards","requires"].includes(e.kind));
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
      <b>Concept map — how it works.</b> Systems, menu unlocks, optional stages, retention, state and notes,
      plus the planned Worlds' example contents (their geography is drawn dashed in the perfect tessellation on the
      <b> Gameplay map</b>). Nothing here is a place she walks to; the sequence itself is on the Gameplay map.
      Bottom row = gameplay anchors, shown only so unlock/shortcut edges have somewhere honest to land.
      Tap any node or chip to open it.</p>
    <div className="rounded-2xl overflow-hidden border border-[var(--border)]" style={{background:"var(--chart)"}}>
      <svg role="application" aria-label="ILY concept diagram" className="w-full block" viewBox="0 0 1620 1430">
        <defs><marker id="concept-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="var(--dim)"/></marker></defs>
        <text x={40} y={52} fontSize={30} fill="var(--dim)" fontWeight={800}>CONCEPTS</text>
        <text x={40} y={842} fontSize={30} fill="var(--dim)" fontWeight={800}>GAMEPLAY ANCHORS (on the Gameplay map)</text>
        <line x1={30} y1={815} x2={1590} y2={815} stroke="var(--border)" strokeWidth={3} strokeDasharray="10 8"/>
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
        {plannedWorlds.length>0&&<g>
          <line x1={30} y1={1035} x2={1590} y2={1035} stroke="var(--border)" strokeWidth={3} strokeDasharray="10 8"/>
          <text x={40} y={1085} fontSize={30} fill="var(--dim)" fontWeight={800}>PLANNED WORLDS — EXAMPLE CONTENTS (3–4 REGIONS × 5 PLACES, 2–5 STAGES PER REGION, ≥2 STEPS BETWEEN PLACES)</text>
          {pwMain.map((w,i)=>pwNode(w,175+i*320,1175))}
          {pwMain.slice(0,-1).map((_w,i)=>pwArrow(175+i*320+142,175+(i+1)*320-142,1175,
            i===2?"wormhole → pocket universe":i===3?"wormhole stabilised at core":""))}
          {pwPearl.map((w,i)=>pwNode(w,335+i*320,1355))}
          {pwPearl.length>1&&pwArrow(335+142,335+320-142,1355,"wasteland → robot")}
          <text x={1015} y={1348} fontSize={21} fill="var(--dim)">🔒 sealed Regions unlock from a different World — path back</text>
          <text x={1015} y={1382} fontSize={21} fill="var(--dim)">wormhole links the original universe ↔ pocket universe</text>
        </g>}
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
        <p className="text-xs text-[var(--dim)] mb-2">Unlocks, shortcuts, revisits, awards and requirements — relationships between concepts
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

/* ---------------- Atlas Upgrades / Item Map ----------------
 * Dayne's chain (2026-12-30): Dark Room Shimmer Prism → Astral
 * Astral Map → Kafka Teleporter → Terrarium Terrarium → Alice in
 * Wonderland (added same day, between Terrarium and Caldera) →
 * Caldera Lil Lava Lamp → Tiny Temple Log? → later Nothing →
 * Photo Album.
 * Each link is resolved against the live Atlas records at render:
 * "exact" = a record with that name in that place; "uncertain" =
 * no such record (closest matches shown, never silently renamed);
 * "ambiguous" = two records could be the link. Order follows the
 * Journey (T0 → T1 → 2A → 3A → 10.1 → 10.10 → later menu unlocks);
 * the Nothing → Photo Album tail has no record backing its order. */
interface ItemLink { place:string; item:string; verdict:"exact"|"uncertain"|"ambiguous"|"proposed";
  recordIds:string[]; note:string }
const ITEM_CHAIN: ItemLink[] = [
  { place:"Dark Room", item:"Prism", verdict:"exact",
    recordIds:["system-shimmer-prism"],
    note:"Exact record: Prism system in Dark World / The Dark Room, Transit 0.1 — hidden rainbow sparkle unlock into the 6×3 prism talent tree; Lens centre upgrade (5 Shimmer) reveals the full tree + earning values with lens icon/gold border (vD:0.19.23)." },
  { place:"Astral", item:"Astral Map", verdict:"uncertain",
    recordIds:["item-window-star","item-starmap-shortcut"],
    note:"⚠ Uncertain: no record named “Astral Map”. Closest is the ★ Star Map — Tier 1 view-only unlocks post-Transit 1 (Window star record, though it sits in Kafka House / Stage 2A.1), with the shortcut star in The Astral Plane (Transit 1.1). If Astral Map = Star Map Tier 1, this position in the chain is right; the name is not in Atlas." },
  { place:"Kafka", item:"Teleporter", verdict:"uncertain",
    recordIds:["item-shrink-ray"],
    note:"⚠ Uncertain: no Teleporter record anywhere in Atlas. Closest functional match is ★ Star Map Tier 2 fast travel, unlocked by completing the Kafka House Lab basement (dest-lab → diegetic menu) — which would put a “teleporter” exactly here. The Kafka item on record is the Shrink ray (Lab, Stage 2A.3). Needs Dayne to confirm which is meant, or a new record." },
  { place:"Terrarium", item:"Terrarium", verdict:"ambiguous",
    recordIds:["item-terrarium","item-terrarium-garden"],
    note:"⚠ Ambiguous: two records could be this link — “Terrarium rainforest (item)” (Stage 3A.1, building) and the “Terrarium Garden 🌱” menu unlock (planned, revisitable garden). As an upgrade/unlock chain link the Garden fits better; as a found item the rainforest item does." },
  { place:"Alice in Wonderland", item:"Cheshire Grin", verdict:"proposed",
    recordIds:["item-alice-cheshire-grin","scene-wonderland-expansion"],
    note:"World in the chain, implemented in ILY vD:0.19.23 as a 90-progress psychedelic tapper between the Terrarium Rainforest (120) and Caldera Minima (90) — rabbit hole / tea party / queen’s garden, Cheshire grin target (Stage AW.1, implemented-unverified, moto owed). Item name “Cheshire Grin” stays Atlas-proposed — ILY’s stage object is “Wonderland”, no collectible claimed; confirm or rename. If this chip shows the record missing, apply “Alice in Wonderland world” + vD:0.19.23 in Export (or the Story bundle)." },
  { place:"Caldera", item:"Lil Lava Lamp", verdict:"exact",
    recordIds:["item-pw-caldera-minima-lil-lava-lamp"],
    note:"Exact record: Lil' Lava Lamp, Caldera Minima / The Warm Vents, Stage 10.1, planned-proposed — carried from the vents to the Tiny Temple, so it correctly precedes the Temple link." },
  { place:"Tiny Temple", item:"Log?", verdict:"uncertain",
    recordIds:["item-pw-caldera-minima-temple-bell","item-collection-book"],
    note:"⚠ Uncertain (Dayne's own “?”): no Temple Log record. The Tiny Temple is Stage 10.10 inside Caldera Minima and its item on record is the Temple Bell (rung to open the wormhole). The only Log in Atlas is the Collection Log (📖 Collection Book), which is not Temple-linked. Temple Bell shown as closest Temple item; Collection Book as the only Log." },
  { place:"Later", item:"Nothing", verdict:"uncertain",
    recordIds:[],
    note:"⚠ Uncertain: no record named Nothing, and nothing in Atlas backs an item (or deliberate non-item) at this point in the chain. Kept as Dayne listed it, after the Temple and before the Photo Album, until confirmed." },
  { place:"Later", item:"Photo Album", verdict:"exact",
    recordIds:["item-photo-album"],
    note:"Exact record: Photo Album 📔, planned-proposed menu unlock “eventually” — torn fragments hide in every Step from the start, but the album object itself is late; its exact placement is undecided in Atlas (proposed Kafka House or Terrarium Garden), so last-in-chain is plausible, not verified." },
];
function UpgradesView(p:{records:Rec[];edges:Edge[];selectedId:string;onSelect:(id:string)=>void}){
  const [subTab,setSubTab]=useState<"item-map"|"all">("item-map");
  const byId=new Map(p.records.map(r=>[r.id,r]));
  const exact=ITEM_CHAIN.filter(l=>l.verdict==="exact"
    &&l.recordIds.some(id=>byId.has(id))).length;
  const flagged=ITEM_CHAIN.length-exact;
  const verdictBadge=(l:ItemLink)=>{
    const present=l.recordIds.some(id=>byId.has(id));
    if(l.verdict==="exact"&&present)
      return <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-[var(--mint)] text-[var(--mint)]">✓ exact record</span>;
    if(l.verdict==="exact")
      return <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-[var(--red)] text-[var(--red)]">✕ record missing in Atlas now</span>;
    if(l.verdict==="proposed")
      return <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-[var(--gold)] text-[var(--gold)]">◐ world exact · item name proposed</span>;
    if(l.verdict==="ambiguous")
      return <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-[var(--gold)] text-[var(--gold)]">⚠ ambiguous — 2 candidates</span>;
    return <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-[var(--gold)] text-[var(--gold)]">? uncertain — no exact record</span>; };
  const recordChip=(id:string)=>{ const r=byId.get(id); if(!r) return null;
    return <button key={id} aria-label={`Open ${displayType(r.type)} ${r.title}`}
      aria-pressed={p.selectedId===r.id} onClick={()=>p.onSelect(r.id)}
      className={`btn !whitespace-normal text-left !rounded-xl max-w-full break-words ${p.selectedId===r.id?"btn-on":""}`}>
      <span style={{color:statusMeta(r.status).color}} aria-hidden>{statusMeta(r.status).shape}</span>{" "}
      {r.title}
      <span className="block text-[11px] opacity-70">
        {[displayType(r.type),r.area,r.zone,r.stage,r.status].filter(Boolean).join(" · ")}
      </span>
    </button>; };
  const allUpgrades=p.records.filter(r=>r.type==="Item"||r.type==="System")
    .sort((a,b)=>a.order-b.order||a.title.localeCompare(b.title));
  return <section aria-label="Atlas Upgrades" className="px-3 pb-8">
    <nav aria-label="Atlas Upgrades sub-tabs" className="flex gap-1 pt-2 mb-3 flex-wrap">
      <button aria-label="Atlas Upgrades sub-tab item map" aria-pressed={subTab==="item-map"}
        className={`btn ${subTab==="item-map"?"btn-on":""}`}
        onClick={()=>setSubTab("item-map")}>Item Map</button>
      <button aria-label="Atlas Upgrades sub-tab all upgrades and unlocks" aria-pressed={subTab==="all"}
        className={`btn ${subTab==="all"?"btn-on":""}`}
        onClick={()=>setSubTab("all")}>All upgrades &amp; unlocks ({allUpgrades.length})</button>
    </nav>
    {subTab==="all"
      ?<div className="card">
        <h3 className="font-atlas text-lg font-bold">All upgrades &amp; unlocks</h3>
        <p className="text-sm text-[var(--dim)] mb-3">Every Item and System record in Atlas, in record order —
          the Item Map chain picks its links from these. Tap any record to open it.</p>
        <div className="flex flex-wrap gap-1.5">{allUpgrades.map(r=>recordChip(r.id))}</div>
      </div>
      :<>
      <div className="card mb-3">
        <h3 className="font-atlas text-lg font-bold">Item Map — the unlock chain, place by place</h3>
        <p className="text-sm text-[var(--dim)]">
          Dark Room → Astral → Kafka → Terrarium → Alice in Wonderland → Caldera → Tiny Temple → later, checked against the
          Atlas records as they stand now: <b>{exact} of {ITEM_CHAIN.length} links are exact records</b>,{" "}
          <b>{flagged} flagged</b> (uncertain or ambiguous — closest matches shown, nothing renamed to fit).
          Tap a record chip to open it.</p>
      </div>
      <ol aria-label="Item Map chain" className="relative ml-4 border-l-2 border-dashed border-[var(--accent)]/60 pl-5 space-y-3">
        {ITEM_CHAIN.map((l,i)=><li key={`${l.place}-${l.item}`} className="relative">
          <span aria-hidden className="absolute -left-[33px] top-3 grid place-items-center rounded-full border border-[var(--accent)] bg-[var(--surface)] font-atlas font-bold text-[var(--accent)]"
            style={{width:26,height:26,fontSize:13}}>{i+1}</span>
          <div className={`card ${l.verdict!=="exact"?"!border-[var(--gold)]":""}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[var(--dim)]">{l.place}</span>
              <span aria-hidden className="text-[var(--dim)]">→</span>
              <span className="font-atlas text-lg font-bold">{l.item}</span>
              {verdictBadge(l)}
            </div>
            <p className="text-sm mt-1">{l.note}</p>
            {l.recordIds.length>0&&<div className="flex flex-wrap gap-1.5 mt-2">
              {l.recordIds.map(recordChip)}
              {!l.recordIds.some(id=>byId.has(id))&&
                <span className="text-xs text-[var(--red)]">Candidate record(s) not in Atlas right now: {l.recordIds.join(", ")}</span>}
            </div>}
          </div>
          {i<ITEM_CHAIN.length-1&&<div aria-hidden className="text-[var(--accent)] font-bold pl-1 pt-1">↓</div>}
        </li>)}
      </ol>
      <p className="text-xs text-[var(--dim)] mt-3">
        Order check: the verified links follow Journey order — Prism (Transit 0.1) → Terrarium
        (Stage 3A.1 / Garden unlock) → Alice in Wonderland (Stage AW.1) → Lil' Lava Lamp (Stage 10.1, carried to the Temple) → Tiny Temple
        (Stage 10.10) → Photo Album (late menu unlock). The Astral and Kafka links only fit this order if
        they are ★ Star Map Tier 1 (post-Transit 1) and Tier 2 fast travel (post-Lab) respectively — that
        reading is flagged, not asserted. “Nothing” has no record and no verified position.</p>
      </>}
  </section>;
}

/* ---------------- Table ---------------- */
function TableView(p:{records:Rec[];byId:Map<string,Rec>;selectedId:string;onSelect:(id:string)=>void;
  checked:Set<string>;setChecked:any;onBulk:(s:string)=>void;say:(m:string)=>void;isOwner?:boolean}){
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
      {p.isOwner&&<><select aria-label="Bulk status" className="inp" value={bulkStatus} onChange={e=>setBulkStatus(e.target.value)}>
        {STATUSES.map(s=><option key={s}>{s}</option>)}</select>
      <button aria-label="Apply bulk status" className="btn btn-on" disabled={!p.checked.size}
        onClick={()=>p.onBulk(bulkStatus)}>Set status</button></>}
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
      <tbody>{rows.slice(0,2000).map(r=><tr key={r.id} onClick={()=>p.onSelect(r.id)}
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
    {rows.length>2000&&<p className="text-xs mt-2">Showing first 2000 of {rows.length} — narrow the filters.</p>}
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
  "Destination":["Zone","Stage"], "Scene":["Destination","System","Item"],
  "Connector Scene":["Destination","Zone"], "Beat":["Scene","Connector Scene"],
  "Checkpoint":["Destination"], "Crossroad":["Destination"],
  "System":[""], "Question":["System"], "Coupon":["System"],
};
function TreeView(p:{records:Rec[];all:Rec[];selectedId:string;onSelect:(id:string)=>void;
  say:(m:string)=>void;onMoveMany:(recs:Rec[])=>void;isOwner?:boolean}){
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
   * nest under the menu system; superseded inset worlds sit in the
   * Kafka House region. Stored parents preserved until the user drags. */
  const effParent=(r:Rec):string=>{
    if(r.type==="Destination"&&byId.get(r.parentId)?.type!=="Zone")
      return byTitle(r.zone,"Zone")||r.parentId;
    if(r.type==="Stage") return (r.extra?.optional===true||r.extra?.plannedWorld===true)?r.parentId:"";
    if(r.type==="Area"&&INSET_AREAS[r.title]&&byId.get(r.parentId)?.type!=="Zone")
      return byTitle("Kafka House","Zone")||byTitle("Heart-Seed & Tiny House","Zone");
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
    if(!p.isOwner) return;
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
        {p.isOwner?<button aria-label={`Drag ${r.title} to move it`} title="Drag to move / reparent / reorder"
          className="flex-none w-8 text-[var(--dim)] cursor-grab touch-none select-none"
          onPointerDown={e=>{ e.preventDefault(); startDrag(r,e.clientX,e.clientY); }}>⠿</button>
          :<span aria-hidden className="flex-none w-8 text-center text-[var(--dim)]">·</span>}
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
    <p className="text-xs text-[var(--dim)] pt-2"><b>Where:</b> Dimension (all of ILY) › World (border drawn around its Region hexagon grid, e.g. Dark World) › Region (one hexagon cell in that grid, e.g. The Dark Room) ›
      Place ★ (super-Step) › Step (one playable screen) › tap detail. <b>Order:</b> Stage records root separately — a Stage is a section of the Journey she walks, not a container;
      calm Transits (T0, T1) alternate with active Stages (1, 2A, 3A). Systems (diegetic menu, retention loop) root separately with quiz/coupons and optional stages nested under them.</p>
    {p.isOwner?<p className="text-sm mt-1"><b>Move anything by dragging it:</b> long-press a row (or grab ⠿), drag, and drop
      <b> before</b> (top edge), <b>inside</b> (middle), or <b>after</b> (bottom edge) another record.
      That reparents and reorders in one gesture — the turning Journey line follows Order.
      Drops that break the hierarchy (Step inside tap detail, World inside a Step, anything inside itself) are refused.</p>
    :<p className="text-sm mt-1">Tap a row for its card; ▸ expands a branch.</p>}
    <div className="flex gap-2 py-2">
      <button aria-label="Expand all" className="btn" onClick={()=>setOpen(new Set(p.all.map(r=>r.id)))}>Expand all</button>
      <button aria-label="Collapse to worlds" className="btn"
        onClick={()=>setOpen(new Set(p.all.filter(r=>["Area","Zone"].includes(r.type)).map(r=>r.id)))}>Collapse</button>
    </div>
    <div data-tree-row="__root__" className="py-1 rounded"
      style={drag?.targetId==="__root__"?{boxShadow:`inset 0 0 0 2px ${drag.valid?"var(--accent)":"var(--red)"}`}:undefined}>
      <b className="font-atlas text-[var(--accent)]">✦ Dimension — ILY</b>
      <span className="text-xs text-[var(--dim)]"> everything below lives inside it{p.isOwner?" · drop here for root":""}</span></div>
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
function Dashboard(p:{records:Rec[];edges:Edge[];changes:any[];onSelect:(id:string)=>void;onDedupe:()=>void;isOwner?:boolean}){
  const [confirmDedupe,setConfirmDedupe]=useState(false);
  const dupGroups=useMemo(()=>duplicateReport(p.records,p.edges),[p.records,p.edges]);
  const byId=useMemo(()=>new Map(p.records.map(r=>[r.id,r])),[p.records]);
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
    <div className="card md:col-span-2 xl:col-span-3">
      <h3 className="font-atlas text-xl font-bold">World balance + colours</h3>
      <p className="text-xs text-[var(--dim)] mt-1">2–5 Stages per Region, 2–4 Regions per World;
        Worlds whose Regions carry more Stages have fewer Regions, so totals stay roughly equal.
        Average of Worlds 3–10 = 10.25 Stages; Worlds 1–2 ≈40% each (Stage 2 like Stage 1), the rest 70–130%.
        Colours go through the rainbow (Worlds 1–5, darkened: red → violet), then back through it in reverse (Worlds 6–10, brighter: violet → red); the selected Worlds' Regions are solved into a perfect hexagon tessellation (exact shared edges, no gaps) so shortcut-connected Worlds sit in contact where the folding allows;
        only World borders carry the hue sequence; contents keep the same complementary relation to each base colour in every World (three global schemes in Map controls).</p>
      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1 mt-2">
      {p.records.filter(r=>r.type==="Area"&&(r.extra?.worldBalance as {applied?:boolean}|undefined)?.applied)
        .sort((a,b)=>Number((a.extra.worldBalance as {worldNum:number}).worldNum)
          -Number((b.extra.worldBalance as {worldNum:number}).worldNum))
        .map(w=>{ const bal=w.extra.worldBalance as {worldNum:number;regions:number;
            stagesPerRegion:number[];totalStages:number;pctOfAverage:number};
          const pal=worldPalette(bal.worldNum);
          return <div key={w.id} className="flex items-center gap-2 text-sm">
            <span aria-hidden className="inline-grid place-items-center rounded-full text-[11px] font-black flex-none"
              style={{width:26,height:26,background:pal.primary,color:pal.onPrimary}}>{bal.worldNum}</span>
            <button aria-label={`Open ${w.title}`} className="underline decoration-dotted text-left"
              onClick={()=>p.onSelect(w.id)}>{worldShortName(w.title)}</button>
            <span className="mono text-xs">{bal.regions}R [{bal.stagesPerRegion.join(",")}] {bal.totalStages}S {bal.pctOfAverage}%</span>
            <span aria-hidden className="inline-flex gap-0.5 ml-auto">
              {pal.internal.map((c,i)=><span key={i} title={`Internal palette ${i+1}: ${pal.internalHues[i]}°`}
                className="inline-block rounded-full" style={{width:11,height:11,background:c}}/>)}</span>
            <span className="text-[11px] text-[var(--dim)]">{pal.hue}° {pal.dark?"dark":"bright"}</span>
          </div>; })}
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
      {(()=>{const dups=dupGroups;
        return dups.length?<ul className="text-sm space-y-2 max-h-72 overflow-auto">{dups.map((g,i)=>
          <li key={i}><b>{g.label}</b><div className="text-xs text-[var(--dim)]">{g.detail}</div>
            {!!g.ids.length&&<div className="flex flex-wrap gap-1 mt-1">{[...new Set(g.ids)].slice(0,8).map(id=>{
              const r=byId.get(id); if(!r) return null;
              return <button key={id} aria-label={`Open ${r.title}`} className="btn !text-xs"
                onClick={()=>p.onSelect(id)}>{displayType(r.type)}: {r.title}</button>;})}</div>}</li>)}</ul>
        :<p className="text-sm">No duplicate ids, no shadow Route/Puzzle/Message records, no stacked map nodes.</p>;})()}
      {p.isOwner&&p.records.some(r=>["Puzzle","Message","Route"].includes(r.type))&&<div className="mt-3 border-t border-[var(--border)] pt-3">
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
        <h3 className="font-atlas text-lg font-bold"><span className="mono"
          style={{color:s.area?worldInternalColor(s.area,
            Number((s.extra?.worldBalance as {stageIndexInWorld?:number}|undefined)?.stageIndexInWorld??1)-1)
            :"var(--accent)"}}>{stageCode(s)}</span>{" "}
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

/* ---------------- Story: narration in every Stage ----------------
 * World → Stage → set → lines. Every Stage is listed, empty ones
 * included. Lines edit/order/enable in place; export produces ILY
 * runtime instructions (MD + JSON); sync merges ILY narration back
 * (bundled snapshot, or a pasted line list in the export shape)
 * without overwriting Atlas edits. */
function StoryView(p:{records:Rec[];isOwner:boolean;say:(m:string)=>void;
  onSave:(r:Rec)=>void;onDelete:(id:string)=>void;onSync:()=>void;
  onPasteSync:(lines:any[],origin:string)=>void;onApplyMetaphors:()=>void;
  onApplyBundle:()=>void}){
  const [subTab,setSubTab]=useState<"narration"|"metaphors">("narration");
  const worlds=useMemo(()=>storyTree(p.records),[p.records]);
  const [query,setQuery]=useState("");
  const [worldFilter,setWorldFilter]=useState("");
  const [changedOnly,setChangedOnly]=useState(false);
  const [openStages,setOpenStages]=useState<Set<string>>(()=>new Set());
  const [openSets,setOpenSets]=useState<Set<string>>(()=>new Set());
  const [editingId,setEditingId]=useState("");
  const [draftText,setDraftText]=useState("");
  const [draftTrigger,setDraftTrigger]=useState("0");
  const [confirmDeleteId,setConfirmDeleteId]=useState("");
  const [pasteText,setPasteText]=useState("");
  const allLines=worlds.flatMap(w=>w.stages.flatMap(s=>s.lines));
  const counts={ total:allLines.length,
    enabled:allLines.filter(r=>storyMetaOf(r).enabled).length,
    edited:allLines.filter(r=>storyStateOf(r)==="edited").length,
    fresh:allLines.filter(r=>storyStateOf(r)==="new").length,
    missing:allLines.filter(r=>storyStateOf(r)==="missing").length,
    stages:worlds.reduce((n,w)=>n+w.stages.length,0),
    covered:worlds.reduce((n,w)=>n+w.stages.filter(s=>s.lines.length).length,0) };
  const q=query.trim().toLowerCase();
  const lineMatches=(r:Rec)=>!q||r.summary.toLowerCase().includes(q)
    ||r.id.includes(q)||storyMetaOf(r).set.toLowerCase().includes(q);
  const stageVisible=(s:{stage:Rec;lines:Rec[]})=>{
    if(changedOnly&&!s.lines.some(r=>storyStateOf(r)!=="in-sync")) return false;
    if(!q) return true;
    return s.stage.title.toLowerCase().includes(q)
      ||stageCode(s.stage).toLowerCase()===q||s.lines.some(lineMatches); };
  const toggle=(set:Set<string>,key:string,fn:(s:Set<string>)=>void)=>{
    const next=new Set(set); if(next.has(key)) next.delete(key); else next.add(key); fn(next); };
  const saveLine=(r:Rec,patch:Partial<Rec>,metaPatch:Record<string,unknown>={})=>{
    const meta={...storyMetaOf(r),...metaPatch};
    p.onSave({...r,...patch,extra:{...r.extra,story:meta}}); };
  const move=(lines:Rec[],index:number,dir:-1|1)=>{
    const a=lines[index], b=lines[index+dir];
    if(!a||!b) return;
    if(a.order===b.order){ // renumber the set, then swap
      lines.forEach((r,i)=>{ if(r.order!==i+1) saveLine(r,{order:i+1}); });
    }
    saveLine(a,{order:b.order}); saveLine(b,{order:a.order});
    p.say(`Moved “${a.summary}” ${dir<0?"up":"down"} in Atlas — export to apply in ILY.`); };
  const addLine=(stage:Rec,setName="Manual",setOrder=0,siblings:Rec[]=[],setTriggerKind="manual")=>{
    const order=siblings.length?Math.max(...siblings.map(r=>r.order))+1:1;
    const r=blankNarration(stage,setName,setOrder,order);
    const meta=storyMetaOf(r);
    const rec={...r,extra:{...r.extra,story:{...meta,triggerKind:setTriggerKind}}};
    p.onSave(rec); setEditingId(rec.id); setDraftText(rec.summary); setDraftTrigger("0");
    setOpenStages(prev=>new Set(prev).add(stage.id));
    setOpenSets(prev=>new Set(prev).add(`${stage.id}|${setName}`));
    p.say(`New narration line added to Stage ${stageCode(stage)} — edit it, then export instructions for ILY.`); };
  const doPasteSync=()=>{
    try{
      const d=JSON.parse(pasteText);
      const lines=Array.isArray(d)?d:d.lines;
      if(!Array.isArray(lines)||!lines.length)
        throw new Error("no lines array found (expected the Story JSON export shape)");
      p.onPasteSync(lines.map((l:any)=>({
        id:String(l.id??""),stageId:String(l.stageId??""),
        set:String(l.set??"Manual"),setOrder:Number(l.setOrder??0),
        order:Number(l.order??0),text:String(l.text??l.summary??""),
        triggerKind:String(l.triggerKind??"manual"),
        triggerValue:Number(l.triggerValue??0),phase:String(l.phase??""),
        sceneTitle:String(l.sceneTitle??l.scene??""),
        sceneId:String(l.sceneId??""),
        sourceRef:String(l.sourceRef??l.source??"Pasted narration sync (Story tab)") })),
        "pasted ILY narration");
      setPasteText("");
    }catch(e){ p.say(`Paste sync failed: ${(e as Error).message}`); } };
  const stateBadge=(r:Rec)=>{
    const st=storyStateOf(r); const m=storyMetaOf(r);
    if(st==="missing") return <span className="text-[11px] font-bold text-[var(--red)]">missing in ILY</span>;
    if(st==="new") return <span className="text-[11px] font-bold text-[var(--violet)]">new — not in ILY</span>;
    if(st==="edited") return <span className="text-[11px] font-bold text-[var(--gold)]">edited vs ILY{m.enabled?"":" · disabled"}</span>;
    return <span className="text-[11px] text-[var(--dim)]">in sync</span>; };
  return <section aria-label="Story narration" className="px-3 pb-8">
    <nav aria-label="Story sub-tabs" className="flex gap-1 mb-3">
      <button aria-label="Story sub-tab narration lines" aria-pressed={subTab==="narration"}
        className={`btn ${subTab==="narration"?"btn-on":""}`}
        onClick={()=>setSubTab("narration")}>Narration lines</button>
      <button aria-label="Story sub-tab metaphor exploration" aria-pressed={subTab==="metaphors"}
        className={`btn ${subTab==="metaphors"?"btn-on":""}`}
        onClick={()=>setSubTab("metaphors")}>Metaphor exploration</button>
    </nav>
    {subTab==="metaphors"
      ?<MetaphorView records={p.records} isOwner={p.isOwner} say={p.say}
          onSave={p.onSave} onApply={p.onApplyMetaphors}/>
      :<>
    <div className="card mb-3">
      <h3 className="font-atlas text-lg font-bold">Story — narration in every Stage</h3>
      <p className="text-sm text-[var(--dim)]">
        {p.isOwner?<>{counts.total} lines ({counts.enabled} enabled) under {counts.covered} of {counts.stages} Stages
        across {worlds.length} Worlds · {counts.edited} edited vs ILY · {counts.fresh} new · {counts.missing} missing in ILY.</>
        :<>The words she'll read along the way, Stage by Stage, across {worlds.length} Worlds.</>}
        {p.isOwner&&(counts.total
          ?"Synced from ILY (vD:0.19.18): 366 lines — opening Original (24) + Reset 1–20 (23→4) under Transit 0.1, 11 Beat narrations, 61 stage cues across 21 Stages (exportStory registry)."
          :"Not synced yet — Apply story bundle (owner) loads 366 ILY narration lines (opening + Beat + vD:0.19.18 stage cues), the Kafka House plan, metaphors, the Terrarium → Caldera Minima → Tiny Temple → wormhole chain, vD:0.19.18 (Prism 6×3, signs stacking, Lil' Lava Lamp) and vD:0.19.20 (soft caps/milestones, flash off, Prism all layers) and vD:0.19.21 (ceilings +200/100 zero +300/200 max, base 1.80/.66/.30/.12, avg .69/1.07/1.43/2.00, reference 186, hold throw ball at other) and vD:0.19.22 (dot 0.9px pop 14 full 96, perspective hoops lit 2.70 unlit/dot 1.80, Prism hidden rainbow sparkle unlock, prism talent tree) and vD:0.19.23 (ball bonus hoops 47% shrink 20% both gone 20s flat 0.25 no Shimmer, Prism Lens 5 reveal tree/values icon border, Wonderland 90 psychedelic between rainforest and Caldera). "
        +"Every other Stage is listed empty, ready to author. Edits here never change ILY — export the instructions, apply them there, then sync back.")}</p>
      {p.isOwner&&<><div className="flex flex-wrap gap-2 mt-3">
        <button aria-label="Sync narration from ILY snapshot" className="btn btn-on" disabled={!p.isOwner}
          onClick={p.onSync}>⟳ Sync from ILY snapshot</button>
        <button aria-label="Apply story bundle narration Kafka metaphor" className="btn" disabled={!p.isOwner}
          onClick={p.onApplyBundle}>Apply story bundle (narration + Kafka + metaphors + chain + vD:0.19.18 + vD:0.19.20 + vD:0.19.21 + vD:0.19.22 + vD:0.19.23)</button>
        <button aria-label="Copy narration instructions Markdown" className="btn"
          onClick={async()=>p.say(await copyText(storyExportMarkdown(p.records))
            ?"Narration instructions copied (contract + changes + full listing).":"Copy blocked — download instead.")}>Copy MD instructions</button>
        <button aria-label="Copy narration changes only Markdown" className="btn"
          onClick={async()=>p.say(await copyText(storyExportMarkdown(p.records,true))
            ?"Narration changes copied.":"Copy blocked — download instead.")}>Copy changes only</button>
        <button aria-label="Download narration Markdown" className="btn"
          onClick={()=>download("ily-narration-instructions.md",storyExportMarkdown(p.records),"text/markdown")}>Download MD</button>
        <button aria-label="Download narration JSON" className="btn"
          onClick={()=>download("ily-narration.json",storyExportJson(p.records),"application/json")}>Download JSON</button>
      </div>
      <details className="mt-3">
        <summary aria-label="Paste sync narration from ILY" className="text-sm font-semibold cursor-pointer">
          Sync from ILY by paste (exportStory export shape)</summary>
        <p className="text-xs text-[var(--dim)] mt-1">Paste a line list in the Story JSON export shape
          (<span className="mono">{"{lines:[{id,stageId,set,order,text,triggerKind,triggerValue}]}"}</span>).
          Unedited lines adopt ILY's text/order; your Atlas edits and disabled flags are preserved and conflicts reported;
          lines gone from ILY are flagged, never deleted.</p>
        <textarea aria-label="Paste narration JSON to sync" value={pasteText} rows={4}
          onChange={e=>setPasteText(e.target.value)} className="inp w-full mono text-xs mt-2"
          placeholder="Paste ILY narration JSON…"/>
        <button aria-label="Sync pasted narration" className="btn btn-on mt-2"
          disabled={!p.isOwner||!pasteText.trim()} onClick={doPasteSync}>Sync pasted lines</button>
      </details></>}
      <div className="flex flex-wrap gap-2 mt-3 items-center">
        <input aria-label="Search narration lines" placeholder="Search lines, sets, stage codes…"
          value={query} onChange={e=>setQuery(e.target.value)} className="inp flex-1 min-w-40"/>
        {p.isOwner&&<button aria-label="Show only lines changed versus ILY" aria-pressed={changedOnly}
          className={`btn ${changedOnly?"btn-on":""}`} onClick={()=>setChangedOnly(!changedOnly)}>
          Changed vs ILY ({counts.edited+counts.fresh+counts.missing})</button>}
      </div>
      <div className="flex flex-wrap gap-1 mt-2" role="group" aria-label="Filter story by world">
        <button aria-label="Show all worlds in story" aria-pressed={!worldFilter}
          className={`btn ${!worldFilter?"btn-on":""}`} onClick={()=>setWorldFilter("")}>All worlds</button>
        {worlds.map(w=><button key={w.name} aria-label={`Show story world ${w.num||""} ${w.name}`}
          aria-pressed={worldFilter===w.name} className={`btn ${worldFilter===w.name?"btn-on":""}`}
          onClick={()=>setWorldFilter(worldFilter===w.name?"":w.name)}>
          {w.num?`${w.num} · `:""}{w.name} ({w.lineCount})</button>)}
      </div>
      {p.isOwner&&!counts.total&&<p className="text-sm mt-3" role="status">No narration lines yet —{" "}
        <button aria-label="Sync narration from ILY snapshot now" className="btn btn-on" disabled={!p.isOwner}
          onClick={p.onSync}>Sync from ILY snapshot</button>{" "}to load the 366 lines ILY already has.</p>}
    </div>
    {worlds.filter(w=>!worldFilter||w.name===worldFilter).map(w=>{
      const stages=w.stages.filter(stageVisible);
      if(!stages.length) return null;
      return <div key={w.name} className="mb-4">
        <h4 className="font-atlas font-bold flex items-center gap-2">
          <span aria-hidden className="inline-block rounded-full" style={{width:12,height:12,
            background:w.num?worldPrimaryColor(w.name):"var(--dim)"}}/>
          {w.num?`World ${w.num} · `:""}{w.name}
          <span className="text-xs font-normal text-[var(--dim)]">
            {w.stages.length} Stages · {w.lineCount} lines</span></h4>
        {stages.map(s=>{
          const stageOpen=openStages.has(s.stage.id)||!!q||changedOnly;
          const changed=s.lines.filter(r=>storyStateOf(r)!=="in-sync").length;
          return <div key={s.stage.id} className="card mt-2 !p-3">
            <div className="flex flex-wrap items-center gap-2">
              <button aria-label={`${stageOpen?"Collapse":"Expand"} stage ${stageCode(s.stage)} narration`}
                aria-expanded={stageOpen} className="btn"
                onClick={()=>toggle(openStages,s.stage.id,setOpenStages)}>{stageOpen?"▾":"▸"}</button>
              <b className="text-sm">Stage {stageCode(s.stage)}</b>
              <span className="text-sm">{s.stage.title}</span>
              <span className="text-xs text-[var(--dim)]">{s.stage.zone}{p.isOwner?` · ${s.stage.status}`:""} ·{" "}
                {s.lines.length?`${s.lines.length} lines${p.isOwner&&changed?` · ${changed} changed`:""}`:"no narration yet"}</span>
              {p.isOwner&&<span className="ml-auto flex gap-1">
                <button aria-label={`Add narration line to stage ${stageCode(s.stage)}`} className="btn"
                  onClick={()=>addLine(s.stage)}>＋ Line</button>
              </span>}
            </div>
            {stageOpen&&!s.lines.length&&<p className="text-sm text-[var(--dim)] mt-2">
              {p.isOwner?"No narration in this Stage yet. Add a line and it exports as a new-line instruction for the ILY runtime.":"No narration in this Stage yet."}</p>}
            {stageOpen&&s.sets.map(set=>{
              const setKey=`${s.stage.id}|${set.name}`;
              const setOpen=openSets.has(setKey)||!!q||changedOnly||s.sets.length===1;
              const lines=set.lines.filter(r=>(!q||lineMatches(r)
                ||s.stage.title.toLowerCase().includes(q))
                &&(!changedOnly||storyStateOf(r)!=="in-sync"));
              if(!lines.length&&!q&&!changedOnly) return null;
              return <div key={setKey} className="mt-2 border-t border-[var(--border)] pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button aria-label={`${setOpen?"Collapse":"Expand"} set ${set.name} stage ${stageCode(s.stage)}`}
                    aria-expanded={setOpen} className="btn"
                    onClick={()=>toggle(openSets,setKey,setOpenSets)}>{setOpen?"▾":"▸"}</button>
                  <b className="text-sm">{set.name}</b>
                  <span className="text-xs text-[var(--dim)]">{set.lines.length} lines{p.isOwner?` · ${set.lines.filter(r=>storyMetaOf(r).enabled).length} enabled`:""}</span>
                  {p.isOwner&&<button aria-label={`Add line to set ${set.name} stage ${stageCode(s.stage)}`}
                    className="btn ml-auto"
                    onClick={()=>addLine(s.stage,set.name,set.setOrder,set.lines,
                      storyMetaOf(set.lines[0]!).triggerKind)}>＋ Line in set</button>}
                </div>
                {setOpen&&<ol className="mt-1">
                  {lines.map(r=>{
                    const m=storyMetaOf(r);
                    const idx=set.lines.indexOf(r);
                    const editing=editingId===r.id;
                    return <li key={r.id} className="flex gap-2 items-start py-1.5 border-t border-[var(--border)]/60">
                      {p.isOwner&&<input type="checkbox" checked={m.enabled}
                        aria-label={`${m.enabled?"Disable":"Enable"} narration line ${r.order} ${r.summary}`}
                        className="mt-1 flex-none" style={{width:20,height:20}}
                        onChange={e=>{ saveLine(r,{},{enabled:e.target.checked});
                          p.say(e.target.checked?`Enabled “${r.summary}”.`
                            :`Disabled “${r.summary}” — export tells ILY to remove/skip it.`); }}/>}
                      <span className="text-xs mono text-[var(--dim)] mt-1 flex-none w-7 text-right">{r.order}.</span>
                      <div className="flex-1 min-w-0">
                        {editing?<div>
                          <textarea {...FIELDS.upsertRecord.record.summary} aria-label={`Edit narration line ${r.order} text`} value={draftText}
                            rows={2} className="inp w-full" onChange={e=>setDraftText(e.target.value)}/>
                          <div className="flex flex-wrap gap-2 mt-1 items-center">
                            <label className="text-xs text-[var(--dim)]">
                              {m.triggerKind==="progress-threshold"?"Progress threshold /340":
                               m.triggerKind==="beat-entry"?"Beat number":"Trigger value"}{" "}
                              <input aria-label={`Trigger value line ${r.order}`} type="number"
                                value={draftTrigger} onChange={e=>setDraftTrigger(e.target.value)}
                                className="inp w-24"/></label>
                            <button aria-label={`Save narration line ${r.order}`} className="btn btn-on"
                              disabled={!draftText.trim()}
                              onClick={()=>{ const text=draftText.trim();
                                saveLine(r,{summary:text,title:text.slice(0,300)},
                                  {triggerValue:Number(draftTrigger)||0});
                                setEditingId(""); p.say(`Saved “${text}” in Atlas — export to apply in ILY.`); }}>Save</button>
                            <button aria-label={`Cancel editing line ${r.order}`} className="btn"
                              onClick={()=>setEditingId("")}>Cancel</button>
                          </div>
                          {m.syncedText&&m.syncedText!==draftText.trim()&&
                            <p className="text-xs text-[var(--dim)] mt-1">ILY now: {JSON.stringify(m.syncedText)}</p>}
                        </div>
                        :p.isOwner?<button aria-label={`Edit narration line ${r.order} ${r.summary}`}
                            className="text-left w-full"
                            onClick={()=>{ setEditingId(r.id); setDraftText(r.summary);
                              setDraftTrigger(String(m.triggerValue)); }}>
                            <span className={`text-sm ${m.enabled?"":"line-through opacity-60"}`}>{r.summary}</span>
                          </button>
                        :<span className="text-sm">{r.summary}</span>}
                        <div className="flex flex-wrap gap-x-2 gap-y-0.5 items-center mt-0.5">
                          <span className="text-[11px] text-[var(--dim)]">{storyTriggerLabel(r)}
                            {r.scene?` · ${r.scene}`:""}</span>
                          {p.isOwner&&stateBadge(r)}
                        </div>
                      </div>
                      {p.isOwner&&<span className="flex flex-none gap-1">
                        <button aria-label={`Move line ${r.order} up in ${set.name}`} className="btn !px-2"
                          disabled={!p.isOwner||idx<=0} onClick={()=>move(set.lines,idx,-1)}>↑</button>
                        <button aria-label={`Move line ${r.order} down in ${set.name}`} className="btn !px-2"
                          disabled={!p.isOwner||idx>=set.lines.length-1} onClick={()=>move(set.lines,idx,1)}>↓</button>
                        {confirmDeleteId===r.id
                          ?<button aria-label={`Confirm delete line ${r.order}`} className="btn btn-on"
                              onClick={()=>{ p.onDelete(r.id); setConfirmDeleteId("");
                                p.say(m.syncedText
                                  ?"Deleted in Atlas — sync from ILY will restore it; disable instead to keep it out of ILY."
                                  :"Deleted."); }}>Delete?</button>
                          :<button aria-label={`Delete narration line ${r.order} ${r.summary}`} className="btn !px-2"
                              onClick={()=>setConfirmDeleteId(r.id)}>✕</button>}
                      </span>}
                    </li>; })}
                </ol>}
              </div>; })}
          </div>; })}
      </div>; })}
    </>}
  </section>;
}

/* Metaphor exploration sub-tab: theme / metaphor / meaning /
 * intent behind every Stage, grouped by World, editable in place. */
function MetaphorView(p:{records:Rec[];isOwner:boolean;say:(m:string)=>void;
  onSave:(r:Rec)=>void;onApply:()=>void}){
  const worlds=useMemo(()=>storyTree(p.records),[p.records]);
  const [query,setQuery]=useState("");
  const [worldFilter,setWorldFilter]=useState("");
  const [editingId,setEditingId]=useState("");
  const [draft,setDraft]=useState({theme:"",metaphor:"",meaning:"",intent:""});
  const stages=worlds.flatMap(w=>w.stages);
  const covered=stages.filter(s=>metaphorOf(s.stage)).length;
  const q=query.trim().toLowerCase();
  const matches=(s:{stage:Rec})=>{
    if(!q) return true;
    const m=metaphorOf(s.stage);
    return s.stage.title.toLowerCase().includes(q)
      ||stageCode(s.stage).toLowerCase()===q
      ||!!m&&[m.theme,m.metaphor,m.meaning,m.intent].join(" ").toLowerCase().includes(q); };
  const startEdit=(stage:Rec)=>{
    const m=metaphorOf(stage);
    setDraft({theme:m?.theme??"",metaphor:m?.metaphor??"",
      meaning:m?.meaning??"",intent:m?.intent??""});
    setEditingId(stage.id); };
  const save=(stage:Rec)=>{
    const prev=metaphorOf(stage);
    p.onSave({...stage,extra:{...stage.extra,metaphor:{
      ...draft,source:prev?.source??"authored"}}});
    setEditingId("");
    p.say(`Metaphor for Stage ${stageCode(stage)} saved in Atlas.`); };
  return <div>
    <div className="card mb-3">
      <h3 className="font-atlas text-lg font-bold">Metaphor exploration — why each Stage exists</h3>
      <p className="text-sm text-[var(--dim)]">
        {p.isOwner?`Theme, metaphor, meaning and intent for ${covered} of ${stages.length} Stages.`:"What each Stage means."}
        Through-line: a love letter structured as nested scale — a heart containing a planet
        containing a house containing a terrarium containing a garden — and every Stage is one
        way of paying attention to another person. <b>Authored</b> entries read the playable
        Journey; <b>planned-draft</b> entries propose a reading of the planned Worlds{p.isOwner?" — argue with them, edit them in place":""}.</p>
      {p.isOwner&&<div className="flex flex-wrap gap-2 mt-3">
        {covered<stages.length&&<button aria-label="Apply metaphor exploration to all stages"
          className="btn btn-on" disabled={!p.isOwner} onClick={p.onApply}>
          Apply metaphor exploration ({stages.length-covered} stages missing)</button>}
        <button aria-label="Copy metaphor exploration Markdown" className="btn"
          onClick={async()=>p.say(await copyText(metaphorExportMarkdown(p.records))
            ?"Metaphor exploration copied.":"Copy blocked — download instead.")}>Copy MD</button>
        <button aria-label="Download metaphor exploration Markdown" className="btn"
          onClick={()=>download("ily-metaphor-exploration.md",
            metaphorExportMarkdown(p.records),"text/markdown")}>Download MD</button>
      </div>}
      <div className="flex flex-wrap gap-2 mt-3 items-center">
        <input aria-label="Search metaphors" placeholder="Search theme, metaphor, meaning, stage…"
          value={query} onChange={e=>setQuery(e.target.value)} className="inp flex-1 min-w-40"/>
      </div>
      <div className="flex flex-wrap gap-1 mt-2" role="group" aria-label="Filter metaphors by world">
        <button aria-label="Show all worlds in metaphors" aria-pressed={!worldFilter}
          className={`btn ${!worldFilter?"btn-on":""}`} onClick={()=>setWorldFilter("")}>All worlds</button>
        {worlds.map(w=><button key={w.name} aria-label={`Show metaphors world ${w.num||""} ${w.name}`}
          aria-pressed={worldFilter===w.name} className={`btn ${worldFilter===w.name?"btn-on":""}`}
          onClick={()=>setWorldFilter(worldFilter===w.name?"":w.name)}>
          {w.num?`${w.num} · `:""}{w.name}</button>)}
      </div>
    </div>
    {worlds.filter(w=>!worldFilter||w.name===worldFilter).map(w=>{
      const visible=w.stages.filter(matches);
      if(!visible.length) return null;
      return <div key={w.name} className="mb-4">
        <h4 className="font-atlas font-bold flex items-center gap-2">
          <span aria-hidden className="inline-block rounded-full" style={{width:12,height:12,
            background:w.num?worldPrimaryColor(w.name):"var(--dim)"}}/>
          {w.num?`World ${w.num} · `:""}{w.name}</h4>
        {WORLD_THEMES[w.name]&&<p className="text-sm italic text-[var(--dim)] mt-0.5">
          {WORLD_THEMES[w.name]}</p>}
        {visible.map(s=>{
          const m=metaphorOf(s.stage);
          const editing=editingId===s.stage.id;
          return <div key={s.stage.id} className="card mt-2 !p-3">
            <div className="flex flex-wrap items-center gap-2">
              <b className="text-sm">Stage {stageCode(s.stage)}</b>
              <span className="text-sm">{s.stage.title}</span>
              {m&&<span className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--surface2)]">
                {m.theme}</span>}
              <span className="text-xs text-[var(--dim)]">{s.stage.zone}{p.isOwner?` · ${s.stage.status}`:""} ·{" "}
                {s.lines.length} narration lines{p.isOwner&&m?` · ${m.source}`:""}</span>
              {p.isOwner&&!editing&&<button aria-label={`Edit metaphor stage ${stageCode(s.stage)}`}
                className="btn ml-auto"
                onClick={()=>startEdit(s.stage)}>{m?"Edit":"Add metaphor"}</button>}
            </div>
            {editing?<div className="grid gap-2 mt-2">
              {([["theme","Theme",1],["metaphor","Metaphor",2],
                 ["meaning","Meaning",3],["intent","Intent",3]] as const).map(([k,label,rows])=>
                <div key={k}><label className="lbl" htmlFor={`meta-${s.stage.id}-${k}`}>{label}</label>
                  <textarea id={`meta-${s.stage.id}-${k}`}
                    aria-label={`${label} stage ${stageCode(s.stage)}`} rows={rows}
                    className="inp w-full" value={draft[k]}
                    onChange={e=>setDraft(d=>({...d,[k]:e.target.value}))}/></div>)}
              <div className="flex gap-2">
                <button aria-label={`Save metaphor stage ${stageCode(s.stage)}`}
                  className="btn btn-on" onClick={()=>save(s.stage)}>Save</button>
                <button aria-label={`Cancel metaphor edit stage ${stageCode(s.stage)}`}
                  className="btn" onClick={()=>setEditingId("")}>Cancel</button>
              </div>
            </div>
            :m?<dl className="grid gap-1 mt-2 text-sm">
              <div><dt className="inline font-bold">Metaphor: </dt><dd className="inline">{m.metaphor}</dd></div>
              <div><dt className="inline font-bold">Meaning: </dt><dd className="inline">{m.meaning}</dd></div>
              <div><dt className="inline font-bold">Intent: </dt><dd className="inline">{m.intent}</dd></div>
            </dl>
            :<p className="text-sm text-[var(--dim)] mt-2">{p.isOwner
              ?"No metaphor entry yet — apply the exploration above or add one."
              :"No metaphor entry yet."}</p>}
          </div>; })}
      </div>; })}
  </div>;
}

/* ---------------- Changes / Export ---------------- */
function ChangesView(p:{staged:Staged[];setStaged:any;changes:any[];applyStaged:()=>Promise<void>;say:(m:string)=>void;edges:Edge[];isOwner?:boolean}){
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
        {p.isOwner&&<button aria-label="Apply staged to Atlas" className="btn" onClick={()=>void p.applyStaged()}>Apply to Atlas only</button>}
        <button aria-label="Discard staged changes" className="btn" onClick={()=>p.setStaged([])}>Discard all</button>
      </div>}
    </div>
    <div className="card"><h3 className="font-atlas font-bold">Change history{p.isOwner?" (undo/redo in header)":""}</h3>
      <ul className="text-sm space-y-1 mt-2">{p.changes.map(c=><li key={c.id}>{c.undone?"↩ undone · ":""}{c.summary}
        <span className="text-xs text-[var(--dim)]"> {new Date(c.createdAt).toLocaleString()}</span></li>)}</ul></div>
  </section>;
}
function ExportView(p:{records:Rec[];filtered:Rec[];edges:Edge[];selected?:Rec;checked:Set<string>;staged:Staged[];
  issues:string[];say:(m:string)=>void;isOwner?:boolean;onImport:(r:Rec[],e:Edge[],m:"merge"|"replace")=>void;onSeed:(f:boolean)=>void;
  onApplySpec:()=>void;onApplySemantic:()=>void;onApplyDarkRoom:()=>void;onApply0193:()=>void;onApply0194:()=>void;onApply0195:()=>void;onApply0196:()=>void;onApplyPlanned:()=>void;onApplyTinyPlanet:()=>void;onApplyTerrarium0197:()=>void;onApply0198:()=>void;onApplyPlannedWorlds:()=>void;onApply01910:()=>void;onApply01911:()=>void;onApply01912:()=>void;onApply01913:()=>void;onApply01914:()=>void;onApply01915:()=>void;onApply01916:()=>void;onApply01917:()=>void;onApplyWorldBalance:()=>void;onApplyStorySync:()=>void;onApplyKafkaPlan:()=>void;onApplyMetaphorPlan:()=>void;onApplyChainCorrection:()=>void;onApplyAliceWorld:()=>void;onApply01918:()=>void;onApply01920:()=>void;onApply01921:()=>void;onApply01922:()=>void;onApply01923:()=>void;onApply01924:()=>void;onApplyStageTwo:()=>void;views:any[];saveView:(n:string)=>void;loadView:(c:string)=>void;deleteView:(id:string)=>void}){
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
      {p.isOwner&&<div className="card"><h3 className="font-atlas font-bold">Import JSON / Markdown</h3>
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
          <button aria-label="Apply ILY vD 0.19.3 update" className="btn" onClick={p.onApply0193}>Apply ILY vD:0.19.3 update</button>{" "}
          <button aria-label="Apply ILY vD 0.19.4 update" className="btn" onClick={p.onApply0194}>Apply ILY vD:0.19.4 update</button>{" "}
          <button aria-label="Apply ILY vD 0.19.5 update" className="btn" onClick={p.onApply0195}>Apply ILY vD:0.19.5 update</button>{" "}
          <button aria-label="Apply ILY vD 0.19.6 update" className="btn" onClick={p.onApply0196}>Apply ILY vD:0.19.6 update</button>{" "}
          <button aria-label="Expand planned content" className="btn" onClick={p.onApplyPlanned}>Expand planned content</button>{" "}
          <button aria-label="Apply Tiny Planet update" className="btn btn-on" onClick={p.onApplyTinyPlanet}>Apply Tiny Planet update (Kafka House · garden · quiz/coupon · torn fragments)</button>{" "}
          <button aria-label="Apply Terrarium correction and ILY vD 0.19.7 update" className="btn btn-on" onClick={p.onApplyTerrarium0197}>Apply Terrarium correction + ILY vD:0.19.7 update (Terrarium rainforest · ripples 100px/s greyscale→crowd colour)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.8 update" className="btn btn-on" onClick={p.onApply0198}>Apply ILY vD:0.19.8 update (faceted rainbow shimmers cap 520 · ripples 10px/s cap 36)</button>{" "}
          <button aria-label="Apply planned worlds and ILY vD 0.19.9 update" className="btn btn-on" onClick={p.onApplyPlannedWorlds}>Apply planned worlds + ILY vD:0.19.9 update</button>{" "}
          <button aria-label="Apply ILY vD 0.19.10 update" className="btn btn-on" onClick={p.onApply01910}>Apply ILY vD:0.19.10 update (rings half 4 · owner sidebar FPS/reset)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.11 update" className="btn btn-on" onClick={p.onApply01911}>Apply ILY vD:0.19.11 update (taps&lt;350ms merge held min radius · charge ×4/95/×2.4 10→60 · combo-bar colour + tether)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.12 update" className="btn btn-on" onClick={p.onApply01912}>Apply ILY vD:0.19.12 update (ripple tether removed · bar shimmer highest→bottom release 350–1600ms speed ×1.5 max · frozen satellites 20 combo +every 20 cap 5 · Astral FX)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.13 update" className="btn btn-on" onClick={p.onApply01913}>Apply ILY vD:0.19.13 update (shimmer shared current flow · ribbon bursts · FPS allocation-free/adaptive resolution/explosion uncapped · bench shimmer 5.34→1.18ms)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.14 update" className="btn btn-on" onClick={p.onApply01914}>Apply ILY vD:0.19.14 update (satellites per-ripple streak fix · shimmer 2 passes brighter iridescent · red dot +60 total 340 bouncing bottom half rainbow/hint · second centre pixel grows merge 98–130 · messages every 18)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.15 update" className="btn btn-on" onClick={p.onApply01915}>Apply ILY vD:0.19.15 update (shimmers 4x · bar drop 8 passes · orb third smaller flat minimalist erratic faster)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.16 update" className="btn btn-on" onClick={p.onApply01916}>Apply ILY vD:0.19.16 update (first dot half start red→pink · half growth jump-off · half rate jumping full ~87 · multiplier rings recentre orb awards 3/1.1/.5/.2)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.17 update" className="btn btn-on" onClick={p.onApply01917}>Apply ILY vD:0.19.17 update (all-4 progress bonus bounce 8 · bar 10 · frozen 10 · charge 8, max 36 · base ×0.81 · pacing 241 taps preserved)</button>{" "}
          <button aria-label="Apply world balance rework" className="btn btn-on" onClick={p.onApplyWorldBalance}>Apply world balance — superseded by Stage-2 reorganisation, do not re-apply after it</button>{" "}
          <button aria-label="Sync narration from ILY snapshot" className="btn btn-on" onClick={p.onApplyStorySync}>Sync narration from ILY (Story tab: 366 lines — opening + Beat + vD:0.19.18 cues)</button>{" "}
          <button aria-label="Apply Kafka House plan" className="btn btn-on" onClick={p.onApplyKafkaPlan}>Apply Kafka House plan (stage start · Permit Door first · illusions/forced perspective/non-Euclidean · planned narration)</button>{" "}
          <button aria-label="Apply metaphor exploration" className="btn btn-on" onClick={p.onApplyMetaphorPlan}>Apply metaphor exploration (theme/metaphor/meaning/intent, all 99 Stages)</button>{" "}
          <button aria-label="Apply chain correction Caldera Minima Tiny Temple" className="btn btn-on" onClick={p.onApplyChainCorrection}>Apply chain correction (Terrarium → Caldera Minima → Tiny Temple → wormhole to space)</button>{" "}
          <button aria-label="Apply Alice in Wonderland world between Terrarium and Caldera Minima" className="btn btn-on" onClick={p.onApplyAliceWorld}>Apply Alice in Wonderland world (Terrarium → Alice → Caldera Minima, chain/Item Map/Story)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.18 update" className="btn btn-on" onClick={p.onApply01918}>Apply ILY vD:0.19.18 update (Prism upgrades 6×3 · narration every stage + exportStory · astral signs stacking · rainforest 120 / Caldera 90 / Temple 90 · Lil' Lava Lamp · earn-rate deviation pending Dayne)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.20 update" className="btn btn-on" onClick={p.onApply01920}>Apply ILY vD:0.19.20 update (soft caps + milestones · base 2.07/.76/.35/.14 · avg .81/1.05/1.36/2.00 at 10/100/200/400 · reference 195 · flash off · bounce 0/1/2/3 · Prism all layers)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.21 update" className="btn btn-on" onClick={p.onApply01921}>Apply ILY vD:0.19.21 update (ceilings +200/100 zero · +300/200 max Prism · base 1.80/.66/.30/.12 · avg .69/1.07/1.43/2.00 at 10/100/200/400 · reference 186 · hold throw ball at other dot)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.22 update" className="btn btn-on" onClick={p.onApply01922}>Apply ILY vD:0.19.22 update (dot 0.9px · pop 14 · full 96 · ball perspective · hoops lit 2.70 / unlit 1.80 / dot 1.80 · Prism hidden, rainbow sparkle unlock · prism talent tree)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.23 update" className="btn btn-on" onClick={p.onApply01923}>Apply ILY vD:0.19.23 update (ball bonus hoops 47% · shrink 20%/cycle · both scored ball gone 20s · flat +0.25/hoop, no Shimmer · Prism Lens 5 reveals tree + earning values, lens icon/gold border · Wonderland 90 psychedelic between rainforest and Caldera)</button>{" "}
          <button aria-label="Apply ILY vD 0.19.24 update" className="btn btn-on" onClick={p.onApply01924}>Apply ILY vD:0.19.24 update (instructions removed · orbit dot 36°/tap · hoops at the very top · perspective slow · streak Lens only · Lens dev default owner)</button>{" "}
          <button aria-label="Apply Stage 2 reorganisation" className="btn btn-on" onClick={p.onApplyStageTwo}>Apply Stage-2 reorganisation (World 2 like World 1: Astral Plane half + Kafka House half, Lab stage end → World 3, fork 2A Kafka / 2B Barren Wasteland, duplicate Kafka Regions merged)</button>{" "}
          <button aria-label="Load ILY seed if empty" className="btn" onClick={()=>p.onSeed(false)}>Load ILY seed (if empty)</button>{" "}
          {!confirmReseed?<button aria-label="Re-seed from ILY source" className="btn" onClick={()=>setConfirmReseed(true)}>Re-seed from ILY source…</button>
          :<span className="text-sm">Replace all Atlas records with fresh ILY seed?{" "}
            <button aria-label="Confirm re-seed" className="btn btn-on" onClick={()=>{p.onSeed(true);setConfirmReseed(false);}}>Yes, replace</button>{" "}
            <button aria-label="Cancel re-seed" className="btn" onClick={()=>setConfirmReseed(false)}>Cancel</button></span>}
        </div>
      </div>}
      <div className="card"><h3 className="font-atlas font-bold">Saved views</h3>
        {p.isOwner&&<div className="flex gap-2"><input aria-label="Saved view name" className="inp flex-1" value={viewName}
          onChange={e=>setViewName(e.target.value)} placeholder="View name (current filters/layers)"/>
          <button aria-label="Save current view" className="btn btn-on" disabled={!viewName.trim()}
            onClick={()=>{p.saveView(viewName.trim());setViewName("");}}>Save</button></div>}
        <ul className="mt-2 space-y-1 text-sm">{p.views.map(v=><li key={v.id} className="flex gap-2 items-center">
          <button aria-label={`Load view ${v.name}`} className="underline decoration-dotted" onClick={()=>p.loadView(v.config)}>{v.name}</button>
          {p.isOwner&&<button aria-label={`Delete view ${v.name}`} className="btn" onClick={()=>p.deleteView(v.id)}>Delete</button>}</li>)}</ul>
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
    className="min-h-full bg-[var(--surface)] p-4">
    <div className="flex flex-wrap items-start gap-2">
      <span aria-hidden className="flex-none grid place-items-center rounded-full text-xl"
        style={{width:44,height:44,background:"var(--surface2)",
          color:statusMeta(draft.status).color,border:`2px solid ${statusMeta(draft.status).color}`}}>
        {typeGlyph(draft.type)}</span>
      <div className="min-w-[7rem] flex-1"><h2 className="font-atlas text-xl font-bold leading-tight">{draft.title}</h2>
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
