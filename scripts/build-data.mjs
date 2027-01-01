import { readdir, readFile, mkdir, writeFile, rename, rm } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

// Los nombres de carrera salen del repo de datos (catálogo y objetivos), nunca de este código.
// Solo se admiten campos con nombre propio de carrera, no texto libre de entrenos.
const safeName=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=80&&!/[@<>\n]|https?:|www\./i.test(v);
function catalogOf(c){
  const map=new Map();
  for(const [title,v] of Object.entries(c?.races??{})){
    if(!Array.isArray(v)||!safeName(v[0])||!(v[1]===null||(typeof v[1]==='number'&&v[1]>0))||!(v[2]==null||safeName(v[2])))throw Error('invalid-race-catalog');
    map.set(title,v);
  }
  return map;
}
const SPORT_LABELS = { running:'Carrera', cycling:'Bicicleta', strength:'Fuerza', walking:'Caminata', other:'Otro entrenamiento' };
const TRAINING_LABELS = new Map(Object.entries({
  intervals:'Series', intervals_10x2min:'Series', intervals_5x1000:'Series', intervals_3x2000:'Series',
  intervals_4x1000:'Series', intervals_6x1min:'Series', intervals_6x400m:'Series', interval_run:'Series',
  intervals_3x1000:'Series', fartlek:'Fartlek', 'Nike Run Club - Repeticiones':'Series',
  recovery_run:'Recuperación', easy_run:'Rodaje suave', very_easy_run_or_run_walk:'Rodaje suave',
  easy_progressive:'Rodaje progresivo', progressive_run:'Rodaje progresivo', aerobic_run_with_faster_finish:'Rodaje progresivo',
  aerobic_run:'Rodaje aeróbico', long_run:'Tirada larga', aerobic_long_run:'Tirada larga', easy_long_run:'Tirada larga',
  long_run_with_unplanned_fast_finish:'Tirada larga', long_run_with_faster_finish:'Tirada larga',
  tempo_intervals:'Tempo', tempo_5km_with_strides:'Tempo', tempo_6km:'Tempo', tempo_3km:'Tempo',
  tempo_continuous:'Tempo', tempo_2x8min:'Tempo', half_marathon_intervals_2x4k:'Ritmo de media maratón',
  half_marathon_specific:'Ritmo de media maratón', intervals_2x4km:'Ritmo de media maratón',
  treadmill:'Cinta', treadmill_pyramid:'Cinta', treadmill_pyramid_intervals:'Cinta', treadmill_intervals:'Cinta',
  treadmill_run_walk:'Cinta', treadmill_easy:'Cinta', treadmill_activation:'Cinta', treadmill_recovery:'Cinta', treadmill_long_run:'Cinta',
  run_walk:'Correr y caminar', trail_run:'Trail', trail_race:'Carrera de trail', race:'Competición',
  half_marathon_race:'Media maratón', half_marathon:'Media maratón', race_10k:'10 km', race_activation:'Activación',
  indoor_cycling:'Bicicleta estática', upper_body_supersets:'Fuerza de torso', walking:'Caminata'
}));
const GROUP = { confirmed:'confirmed', explicit_user_plan:'confirmed', confirmed_user_acceptance:'confirmed',
  assistant_proposal_not_confirmed:'proposal', confirmed_programmed_not_user_acceptance:'programmed',
  screenshot_plan_association_unconfirmed:'unverified' };
const PHASE = new Map(Object.entries({
  warmup:'Calentamiento', warmup_walk:'Calentamiento', warmup_run:'Calentamiento', warmup_easy:'Calentamiento',
  easy:'Suave', easy_opening:'Suave', easy_aerobic:'Aeróbico', aerobic:'Aeróbico', cooldown:'Vuelta a la calma',
  cooldown_walk:'Vuelta a la calma', controlled_finish:'Final controlado', steady:'Ritmo sostenido', work:'Trabajo',
  mobility:'Movilidad', optional:'Opcional', progressive:'Progresivo', strides:'Progresivos', tempo:'Tempo',
  treadmill:'Cinta', recovery:'Recuperación', controlled_start:'Inicio controlado', controlled_follow:'Controlado',
  controlled:'Controlado', finish:'Final', strong_finish:'Final rápido', final:'Final', post_session_walk:'Caminata', downhill_start:'Inicio'
}));
const MARK_DIST = { half_marathon_seconds:21.0975, twenty_km_seconds:20, ten_miles_seconds:16.09344 };
const SPORT = new Set(Object.keys(SPORT_LABELS));
const NAMES = new Set([...Object.values(SPORT_LABELS), ...TRAINING_LABELS.values(), '10 km de Ávila', 'Carrera de montaña']);
const PHASE_NAMES = new Set([...PHASE.values(),'Bloque']);
const STATUS = new Set(['confirmed','proposal','programmed','unverified']);
const SCHEMA = 2;

function fail(code) { throw new Error(code); }
function obj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function validDate(v) {
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d=new Date(v+'T00:00:00Z');
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
}
function num(v, name, {positive=false, integer=false, signed=false}={}) {
  if(v==null) return null;
  if(typeof v!=='number'||!Number.isFinite(v)||(!signed&&v<0)||(positive&&v<=0)||(integer&&!Number.isInteger(v))) fail('invalid-'+name);
  return v;
}
function pace(v) {
  if(v==null)return null;
  if(typeof v==='string'&&/^\d+:[0-5]\d$/.test(v)){
    const [m,s]=v.split(':').map(Number);return num(m*60+s,'pace',{positive:true});
  }
  return num(v,'pace',{positive:true});
}
function typeOf(a) {
  if(a.type==='other'&&a.session_type==='walking')return 'walking';
  if(a.type==='unspecified')return 'other';
  if(!SPORT.has(a.type))fail('unknown-activity-type');
  return a.type;
}
function label(a, type) { return TRAINING_LABELS.get(a.session_type)??SPORT_LABELS[type]; }
function raceOf(a,catalog) {
  for(const key of ['event','title','name']){
    const found=catalog.get(a[key]);
    if(found) {
      // The generic mountain title does not prove a competition.
      if(a[key]==='Carrera de montaña vespertina')return null;
      return {name:found[0],distanceKm:found[1],place:found[2]??null};
    }
  }
  if(a.session_type==='race_10k')return {name:'10 km',distanceKm:10,place:null};
  if(a.session_type==='half_marathon_race')return {name:'Media maratón',distanceKm:21.0975,place:null};
  if(a.session_type==='trail_race')return {name:'Carrera de trail',distanceKm:null,place:null};
  if(a.session_type==='race')return {name:'Competición',distanceKm:null,place:null};
  return null;
}
function splitsOf(a) {
  if(a.splits==null)return [];
  if(!Array.isArray(a.splits)) fail('invalid-splits');
  return a.splits.map((s,i)=>{
    if(!obj(s))fail('invalid-split');
    let distance=null;
    if(s.distance_km_displayed!=null)distance=num(s.distance_km_displayed,'split-distance',{positive:true});
    else if(typeof s.km==='number'&&s.km===i+1)distance=1;
    else if(typeof s.km==='number'&&s.km>0&&s.km<1)distance=s.km;
    // Unrecognized distance remains unknown, without inventing a kilometre.
    return {distanceKm:distance, paceSecPerKm:pace(s.pace), elevationDeltaM:num(s.elevation_delta_m,'split-elevation',{signed:true})};
  });
}
function marksOf(a) {
  if(a.personal_records==null)return [];
  if(!obj(a.personal_records))fail('invalid-marks');
  return Object.entries(MARK_DIST).flatMap(([k,d])=>{
    const time=num(a.personal_records[k],'mark-time',{positive:true});
    return time==null?[]:[{distanceKm:d,durationSec:time}];
  });
}
function project(a,date,id,duplicateMarks=[],catalog=new Map()) {
  if(!obj(a))fail('invalid-activity');
  const type=typeOf(a);
  const race=raceOf(a,catalog);
  const marks=[...marksOf(a),...duplicateMarks].filter((m,i,arr)=>arr.findIndex(x=>x.distanceKm===m.distanceKm&&x.durationSec===m.durationSec)===i);
  return {
    id,date,type,name:race?.name??(a.title==='Carrera de montaña vespertina'?'Carrera de montaña':label(a,type)),
    distanceKm:num(a.distance_km,'distance',{positive:true}), durationSec:num(a.duration_seconds,'duration',{positive:true}),
    paceSecPerKm:pace(a.pace_seconds_per_km), elevationM:num(a.elevation_gain_m,'elevation'),
    splits:splitsOf(a),race,marks
  };
}
function pair(v,key) {
  if(v==null)return null;
  if(!Array.isArray(v)||v.length!==2)fail('invalid-'+key);
  const a=num(v[0],key,{positive:true}),b=num(v[1],key,{positive:true});
  if(a==null||b==null||a>b)fail('invalid-'+key);
  return [a,b];
}
function blockOf(b) {
  if(!obj(b))fail('invalid-plan-block');
  const range=pair(b.pace_range_seconds_per_km,'block-pace-range');
  const min=pace(b.target_pace_min_seconds_per_km??b.target_pace_seconds_per_km??range?.[0]);
  const max=pace(b.target_pace_max_seconds_per_km??b.target_pace_seconds_per_km??range?.[1]);
  if(min!==null&&max!==null&&min>max)fail('invalid-block-pace-order');
  return {name:PHASE.get(b.phase)??'Bloque',repetitions:num(b.repetitions,'repetitions',{positive:true,integer:true}),
    distanceKm:num(b.target_distance_km??b.distance_km,'block-distance',{positive:true}),
    durationSec:num(b.target_duration_seconds,'block-duration',{positive:true}),
    paceMinSecPerKm:min,paceMaxSecPerKm:max,
    recoverySec:num(b.recovery_seconds,'recovery'),speedKmh:num(b.target_speed_kmh,'speed',{positive:true})};
}
function planOf(p,date,activityId,type='running',standalone=false){
  if(!obj(p))fail('invalid-plan');
  const rawDistance=p.target_total_distance_km??p.target_distance_km??p.distance_km;
  const range=pair(p.target_distance_range_km??p.target_range_km??p.distance_range_km??(Array.isArray(rawDistance)?rawDistance:null),'distance-range');
  const paceRange=pair(p.target_pace_range_seconds_per_km??p.pace_range_seconds_per_km,'pace-range');
  if(p.blocks!=null&&!Array.isArray(p.blocks))fail('invalid-plan-blocks');
  return {
    date,type,name:TRAINING_LABELS.get(p.session_type)??SPORT_LABELS[type],
    status:standalone?'proposal':(GROUP[p.verification]??'unverified'),
    activityId, targetDistanceKm:num(Array.isArray(rawDistance)?null:rawDistance,'target-distance',{positive:true}),
    targetDistanceRangeKm:range,targetDurationSec:num(p.target_total_duration_seconds,'target-duration',{positive:true}),
    targetPaceRangeSecPerKm:paceRange,blocks:(p.blocks??[]).map(blockOf)
  };
}
function plannedOf(r){
  if(r.date!=null&&!validDate(r.date))fail('invalid-race-date');
  if(r.date!=null&&!['confirmed','estimated'].includes(r.date_status))fail('invalid-race-date-status');
  if(!['road','trail'].includes(r.kind)||!Array.isArray(r.distances))fail('invalid-planned-race');
  return {name:r.name,date:r.date??null,dateStatus:r.date!=null?r.date_status:null,kind:r.kind,
    distances:r.distances.map(d=>({distanceKm:num(d?.distance_km,'race-distance',{positive:true}),elevationM:num(d?.elevation_gain_m,'race-elevation')}))};
}
function active(a,o) {
  if(a.completion_status!=null&&!['started_completion_not_reported','completed'].includes(a.completion_status))fail('unknown-completion-status');
  return o.status!=='in_progress'&&o.status!=='planned_not_completed'&&a.completion_status!=='started_completion_not_reported';
}
function itemsOf(o) {
  if(!obj(o)||!validDate(o.date))fail('invalid-session-date');
  if(o.status!=null&&!['completed','in_progress','planned_not_completed'].includes(o.status))fail('unknown-session-status');
  if(o.activities!==undefined){
    if(o.schema_version!=='1.0'||!Array.isArray(o.activities)||!o.activities.length||typeof o.id!=='string')fail('invalid-session-envelope');
    return o.activities;
  }
  // Legacy flat records present in this source; no schema-less arbitrary data.
  if(typeof o.type!=='string'||typeof o.status!=='string')fail('invalid-legacy-session');
  return [o];
}
// Kilómetros totales por par: lo que llevaba al cierre de la foto fija más lo sumado después.
function lifeOf(shoes,worn){
  if(shoes===null)return [];
  const life=new Map(shoes.shoes.map(s=>[s.name,{name:s.name,km:s.life_km??s.km,retired:s.retired===true}]));
  for(const [key,km] of worn){const name=key.split('|')[1],s=life.get(name)??{name,km:0,retired:false};s.km+=km;life.set(name,s);}
  return [...life.values()].map(s=>({...s,km:Math.round(s.km*100)/100}));
}
export function normalize({sessions, standalonePlans=[], goals=[], catalog=null, shoes=null}){
  const races=catalogOf(catalog);
  if(!Array.isArray(sessions)||!sessions.length)fail('no-sessions');
  const byRawId=new Map(),dupMarks=new Map(),indexByDay=new Map(),activities=[],plans=[],fingerprints=new Set();
  for(const o of sessions){
    itemsOf(o);
    if(o.id!=null){if(byRawId.has(o.id))fail('duplicate-source-id');byRawId.set(o.id,o);}
  }
  // A declared duplicate must resolve to one identical underlying run; enrich marks only.
  for(const o of sessions.filter(x=>x.duplicate_of!=null)){
    const target=byRawId.get(o.duplicate_of);
    if(!target||target.duplicate_of||target.date!==o.date)fail('invalid-duplicate-reference');
    const aa=itemsOf(o),bb=itemsOf(target);
    if(aa.length!==1||bb.length!==1||aa[0].type!==bb[0].type||aa[0].distance_km!==bb[0].distance_km||aa[0].duration_seconds!==bb[0].duration_seconds)fail('conflicting-duplicate');
    dupMarks.set(target.id,[...(dupMarks.get(target.id)??[]),...marksOf(aa[0])]);
  }
  // Los años posteriores a la foto fija se suman entreno a entreno con la zapatilla anotada.
  const worn=new Map(),since=shoes?.year??Infinity,known=new Map((shoes?.shoes??[]).map(s=>[s.name.toLowerCase(),s.name]));
  const wear=(a,date)=>{
    const year=Number(date.slice(0,4)),km=a.distance_km;
    if(year<=since||!safeName(a.shoes)||!(km>0))return;
    const low=a.shoes.toLowerCase();if(!known.has(low))known.set(low,a.shoes);
    const key=year+'|'+known.get(low);worn.set(key,(worn.get(key)??0)+km);
  };
  const ordered=[...sessions].sort((a,b)=>a.date.localeCompare(b.date));
  for(const o of ordered){
    if(o.duplicate_of!=null)continue;
    let runId=null;
    for(const a of itemsOf(o)){
      if(!active(a,o))continue;
      const type=typeOf(a),key=o.date+'-'+type,n=(indexByDay.get(key)??0)+1;
      indexByDay.set(key,n);
      const activity=project(a,o.date,key+'-'+n,dupMarks.get(o.id)??[],races);
      if(activity.distanceKm!=null&&activity.durationSec!=null){
        const f=[activity.date,activity.type,activity.distanceKm,activity.durationSec].join('|');
        if(fingerprints.has(f))fail('undeclared-identical-activity');
        fingerprints.add(f);
      }
      activities.push(activity);
      wear(a,o.date);
      if(type==='running'&&!runId)runId=activity.id;
    }
    if(o.planned_session!=null)plans.push(planOf(o.planned_session,o.date,runId));
  }
  for(const o of standalonePlans){
    if(!obj(o)||!validDate(o.date)||!obj(o.plan))fail('invalid-standalone-plan');
    const matching=activities.filter(a=>a.date===o.date&&a.type==='running');
    const activityId=matching.length===1?matching[0].id:null;
    const merged={...o.plan,session_type:o.session_type};
    const p=planOf(merged,o.date,activityId,'running',true);
    const index=plans.findIndex(x=>x.date===o.date&&x.type==='running');
    if(index>=0)plans.splice(index,1,p);else plans.push(p);
  }
  const events=[];
  const single=g=>g.events_of_interest===undefined&&g.planned_races===undefined&&g.status==='candidate'&&safeName(g.name);
  const add=e=>{if(!events.some(x=>x.name===e.name))events.push(e);};
  // Un fichero con otro formato se ignora: no debe bloquear la publicación.
  const valid=goals.filter(obj);
  for(const g of valid){
    if(g.planned_races!==undefined){
      if(!Array.isArray(g.planned_races))fail('invalid-planned-races');
      for(const race of g.planned_races)if(safeName(race?.name))add(plannedOf(race));
    }else if(Array.isArray(g.events_of_interest)){
      for(const name of g.events_of_interest)if(safeName(name))add({name,date:null,dateStatus:null,kind:null,distances:[]});
    }
  }
  // Candidatas sueltas al final, para no duplicar las del listado anual.
  for(const g of valid.filter(single)){
    if(g.date!=null&&!validDate(g.date))fail('invalid-race-date');
    const km=num(g.distance_km,'race-distance',{positive:true});
    add({name:g.name,date:g.date??null,dateStatus:g.date==null?null:g.verification==='confirmed'?'confirmed':'estimated',
      kind:null,distances:km===null?[]:[{distanceKm:km,elevationM:null}]});
  }
  if(!activities.length)fail('no-publishable-activities');
  const data={schemaVersion:SCHEMA,activities,plans:plans.sort((a,b)=>a.date.localeCompare(b.date)),events,
    shoes:shoes===null?[]:[...shoes.shoes.map(s=>({name:s.name,year:shoes.year,km:s.km})),
      ...[...worn].map(([key,km])=>{const [year,name]=key.split('|');return {name,year:Number(year),km:Math.round(km*100)/100};})],
    shoeLife:lifeOf(shoes,worn)};
  assertPublic(data);
  return data;
}
// Explicit recursive schema. Unknown fields at ANY depth fail the export test.
function exact(o,keys){if(!obj(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail('public-schema-keys');}
function isN(v,{signed=false,positive=false}={}){return v===null||(typeof v==='number'&&Number.isFinite(v)&&(signed||v>=0)&&(!positive||v>0));}
function allNums(o,keys,opts){if(keys.some(k=>!isN(o[k],opts)))fail('public-schema-number');}
function array(v){if(!Array.isArray(v))fail('public-schema-array');return v;}
function safeDate(v){if(!validDate(v))fail('public-schema-date');}
function safePair(v){if(v!==null&&(!Array.isArray(v)||v.length!==2||v.some(x=>x===null||!isN(x,{positive:true}))||v[0]>v[1]))fail('public-schema-range');}
export function assertPublic(d){
  exact(d,['schemaVersion','activities','plans','events','shoes','shoeLife']);if(d.schemaVersion!==SCHEMA)fail('public-schema-version');
  for(const s of array(d.shoes)){exact(s,['name','year','km']);if(!safeName(s.name)||!Number.isInteger(s.year)||s.km===null||!isN(s.km,{positive:true}))fail('public-shoe');}
  for(const s of array(d.shoeLife)){exact(s,['name','km','retired']);if(!safeName(s.name)||typeof s.retired!=='boolean'||s.km===null||!isN(s.km,{positive:true}))fail('public-shoe-life');}
  const ids=new Set();
  for(const a of array(d.activities)){
    exact(a,['id','date','type','name','distanceKm','durationSec','paceSecPerKm','elevationM','splits','race','marks']);
    safeDate(a.date);if(!SPORT.has(a.type)||!(NAMES.has(a.name)||(a.race!==null&&a.name===a.race?.name))||typeof a.id!=='string'||!new RegExp('^'+a.date+'-'+a.type+'-[1-9]\\d*$').test(a.id)||ids.has(a.id))fail('public-activity-label');
    ids.add(a.id);allNums(a,['distanceKm','durationSec','paceSecPerKm'],{positive:true});allNums(a,['elevationM']);
    for(const s of array(a.splits)){exact(s,['distanceKm','paceSecPerKm','elevationDeltaM']);allNums(s,['distanceKm','paceSecPerKm'],{positive:true});allNums(s,['elevationDeltaM'],{signed:true});}
    if(a.race!==null){exact(a.race,['name','distanceKm','place']);if(!safeName(a.race.name)||!(a.race.place===null||safeName(a.race.place))||!isN(a.race.distanceKm,{positive:true}))fail('public-race');}
    for(const m of array(a.marks)){exact(m,['distanceKm','durationSec']);if(m.distanceKm===null||m.durationSec===null)fail('public-mark');allNums(m,['distanceKm','durationSec'],{positive:true});}
  }
  for(const p of array(d.plans)){
    exact(p,['date','type','name','status','activityId','targetDistanceKm','targetDistanceRangeKm','targetDurationSec','targetPaceRangeSecPerKm','blocks']);
    safeDate(p.date);if(!SPORT.has(p.type)||!NAMES.has(p.name)||!STATUS.has(p.status)||(p.activityId!==null&&!ids.has(p.activityId)))fail('public-plan');
    allNums(p,['targetDistanceKm','targetDurationSec'],{positive:true});safePair(p.targetDistanceRangeKm);safePair(p.targetPaceRangeSecPerKm);
    for(const b of array(p.blocks)){exact(b,['name','repetitions','distanceKm','durationSec','paceMinSecPerKm','paceMaxSecPerKm','recoverySec','speedKmh']);if(!PHASE_NAMES.has(b.name))fail('public-phase');allNums(b,['repetitions','distanceKm','durationSec','paceMinSecPerKm','paceMaxSecPerKm','speedKmh'],{positive:true});allNums(b,['recoverySec']);}
  }
for(const e of array(d.events)){
    exact(e,['name','date','dateStatus','kind','distances']);if(!safeName(e.name))fail('public-event');if(e.date!==null)safeDate(e.date);
    if((e.date===null)!==(e.dateStatus===null)||![null,'confirmed','estimated'].includes(e.dateStatus)||![null,'road','trail'].includes(e.kind))fail('public-event');
    for(const x of array(e.distances)){exact(x,['distanceKm','elevationM']);if(x.distanceKm===null||!isN(x.distanceKm,{positive:true}))fail('public-event-distance');allNums(x,['elevationM']);}
  }
  return true;
}
async function jsonFiles(root,optional=false) {
  const values=[];
  async function walk(path){
    let entries;
    try{entries=await readdir(path,{withFileTypes:true});}catch(e){if(optional&&path===root&&e.code==='ENOENT')return;fail('missing-source-directory');}
    for(const ent of entries.sort((a,b)=>a.name.localeCompare(b.name))){
      const p=join(path,ent.name);
      if(ent.isSymbolicLink())fail('source-symlink');
      if(ent.isDirectory())await walk(p);
      else if(ent.isFile()&&ent.name.endsWith('.json')){
        try{values.push(JSON.parse(await readFile(p,'utf8')));}catch{fail('invalid-source-json');}
      }
    }
  }
  await walk(root);return values;
}
export async function buildData(source,output){
  const root=resolve(source);
  const data=normalize({sessions:await jsonFiles(join(root,'data/sessions')),standalonePlans:await jsonFiles(join(root,'data/plans'),true),goals:await jsonFiles(join(root,'data/goals'),true),
    catalog:JSON.parse(await readFile(join(root,'data/catalog/official-races.json'),'utf8')),
    shoes:(await jsonFiles(join(root,'data/catalog'))).find(x=>Array.isArray(x?.shoes))??null});
  assertPublic(data);
  const target=resolve(output),temp=target+'.tmp';
  await mkdir(dirname(target),{recursive:true});
  try{await writeFile(temp,JSON.stringify(data)+'\n',{mode:0o644});await rename(temp,target);}finally{await rm(temp,{force:true});}
  return {activities:data.activities.length,plans:data.plans.length,events:data.events.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{
    if(!process.argv[2])fail('source-directory-required');
    const totals=await buildData(process.argv[2],process.argv[3]??'public/data/athlete.json');
    console.log('Exportación pública validada:',totals);
  }catch(e){console.error('Exportación detenida:',/^[a-z0-9-]+$/.test(e?.message??'')?e.message:'source-validation-failed');process.exitCode=1;}
}
