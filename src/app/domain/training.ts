import type {Activity,PlannedRace} from './model';
import {addDays,dayDifference,monday,recordedPace,summarize,within} from './metrics';

/** Cálculos propios a partir de ritmo, tiempo y parciales. Ninguno usa frecuencia cardiaca. */
export const HALF=21.0975;
export const RECORD_DISTANCES=[1,3,5,10,15,16.09344,20,HALF];
const RIEGEL=1.06;
const runs=(rows:Activity[])=>rows.filter(a=>a.type==='running');
const treadmill=(a:Activity)=>/cinta/i.test(a.name);
const near=(a:number,b:number)=>Math.abs(a-b)<0.006;

export interface Effort {distanceKm:number;durationSec:number;date:string;activityId:string;name:string;kind:'official'|'splits';}
/** Mejor tiempo de una sesión en una distancia: marca registrada, carrera medida o kilómetros seguidos. */
export function effortOf(a:Activity,km:number):Effort|null{
  if(a.type!=='running')return null;
  const base={distanceKm:km,date:a.date,activityId:a.id,name:a.name};
  const mark=a.marks.find(m=>near(m.distanceKm,km));
  if(mark)return {...base,durationSec:mark.durationSec,kind:'official'};
  if(a.race?.distanceKm!=null&&a.distanceKm!==null&&a.durationSec!==null&&near(a.race.distanceKm,km)&&near(a.distanceKm,km))return {...base,durationSec:a.durationSec,kind:'official'};
  if(!Number.isInteger(km)||treadmill(a))return null;
  let best=Infinity;
  for(let i=0;i+km<=a.splits.length;i++){
    const part=a.splits.slice(i,i+km);
    if(part.every(s=>s.distanceKm===1&&s.paceSecPerKm!==null&&s.paceSecPerKm>0))best=Math.min(best,part.reduce((t,s)=>t+s.paceSecPerKm!,0));
  }
  return Number.isFinite(best)?{...base,durationSec:best,kind:'splits'}:null;
}
export function efforts(rows:Activity[],km:number):Effort[]{
  return rows.map(a=>effortOf(a,km)).filter((e):e is Effort=>e!==null).sort((a,b)=>a.durationSec-b.durationSec||a.date.localeCompare(b.date));
}
/** Distancias en las que esa sesión sigue siendo la mejor. */
export function recordsIn(a:Activity,rows:Activity[]):Effort[]{
  return RECORD_DISTANCES.map(km=>efforts(rows,km)[0]).filter(e=>e?.activityId===a.id);
}

/** Estimación de Riegel con el mejor esfuerzo de 3 km o más en los 180 días anteriores. */
export function predict(rows:Activity[],km:number,today:string):{durationSec:number;from:Effort}|null{
  const recent=within(rows,addDays(today,-180),today);
  let best:{durationSec:number;from:Effort}|null=null;
  for(const d of RECORD_DISTANCES.filter(d=>d>=3))for(const e of efforts(recent,d).slice(0,1)){
    const sec=e.durationSec*Math.pow(km/e.distanceKm,RIEGEL);
    if(!best||sec<best.durationSec)best={durationSec:sec,from:e};
  }
  return best;
}
/** En montaña, cada 100 m de subida cuentan como 1 km más. Sin desnivel conocido no se estima. */
export function predictRace(rows:Activity[],race:PlannedRace,d:{distanceKm:number;elevationM:number|null},today:string):number|null{
  if(race.kind==='trail'&&d.elevationM===null)return null;
  return predict(rows,d.distanceKm+(race.kind==='trail'?d.elevationM!/100:0),today)?.durationSec??null;
}
/** Ritmo que se aguantaría alrededor de una hora. */
export function thresholdPace(rows:Activity[],today:string):number|null{
  const p=predict(rows,10,today);
  return p?3600/(10*Math.pow(3600/p.durationSec,1/RIEGEL)):null;
}

/** Carga: 100 puntos equivalen a una hora a ritmo umbral. */
export function load(a:Activity,threshold:number):number{
  if(a.type!=='running')return 0;
  const part=(sec:number,pace:number)=>sec*Math.min(1.3,threshold/pace)**2/36;
  const ok=a.splits.filter(s=>s.distanceKm!==null&&s.paceSecPerKm!==null&&s.paceSecPerKm>0);
  if(ok.length&&ok.length===a.splits.length)return ok.reduce((t,s)=>t+part(s.distanceKm!*s.paceSecPerKm!,s.paceSecPerKm!),0);
  const pace=recordedPace(a);
  return a.durationSec!==null&&pace!==null&&pace>0?part(a.durationSec,pace):0;
}
export interface FitnessDay {date:string;fitness:number;fatigue:number;form:number;}
/** Medias ponderadas de 42 y 7 días. Las primeras seis semanas solo sirven para arrancar la curva. */
export function fitnessSeries(rows:Activity[],threshold:number,today:string):FitnessDay[]{
  const list=runs(rows).filter(a=>a.date<=today).sort((a,b)=>a.date.localeCompare(b.date));
  let first=list.length-1;
  while(first>0&&dayDifference(list[first-1].date,list[first].date)<=42)first--;
  if(first<0)return [];
  const byDay=new Map<string,number>();
  for(const a of list.slice(first))byDay.set(a.date,(byDay.get(a.date)??0)+load(a,threshold));
  const out:FitnessDay[]=[],start=list[first].date,days=dayDifference(start,today);
  let fitness=0,fatigue=0;
  for(let i=0;i<=days;i++){
    const date=addDays(start,i),x=byDay.get(date)??0;
    fitness+=(x-fitness)*(1-Math.exp(-1/42));fatigue+=(x-fatigue)*(1-Math.exp(-1/7));
    if(i>=42)out.push({date,fitness,fatigue,form:fitness-fatigue});
  }
  return out;
}
export function formState(d:FitnessDay):{label:string;text:string}{
  const r=d.fitness>0?d.form/d.fitness:0;
  if(r>0.2)return {label:'Descansado',text:'Llevas menos carga reciente que tu media. Es el punto habitual para llegar a una carrera.'};
  if(r>=-0.1)return {label:'En equilibrio',text:'La carga de esta semana es parecida a la que sueles hacer.'};
  if(r>=-0.35)return {label:'Sumando',text:'Estás entrenando por encima de tu media, que es lo que hace subir la forma.'};
  return {label:'Muy cargado',text:'La carga reciente está bastante por encima de tu media de seis semanas.'};
}

export const ZONES=[
  {name:'Suave',from:1.29,to:Infinity},{name:'Resistencia',from:1.14,to:1.29},{name:'Tempo',from:1.06,to:1.14},
  {name:'Umbral',from:0.99,to:1.06},{name:'Rápido',from:0,to:0.99}];
/** Segundos en cada zona de ritmo, sesión a sesión. */
export function zoneTimes(rows:Activity[],threshold:number):number[]{
  const out=ZONES.map(()=>0);
  const add=(sec:number,pace:number)=>{const r=pace/threshold,i=ZONES.findIndex(z=>r>=z.from&&r<z.to);if(i>=0)out[i]+=sec;};
  for(const a of runs(rows)){
    const ok=a.splits.filter(s=>s.distanceKm!==null&&s.paceSecPerKm!==null&&s.paceSecPerKm>0);
    if(ok.length)for(const s of ok)add(s.distanceKm!*s.paceSecPerKm!,s.paceSecPerKm!);
    else{const p=recordedPace(a);if(a.durationSec!==null&&p!==null)add(a.durationSec,p);}
  }
  return out;
}

export interface Week {start:string;km:number;sec:number;elevation:number;sessions:number;load:number;low:number|null;high:number|null;}
/** Semanas de lunes a domingo; margen = entre 0,8 y 1,3 veces la media de las cuatro anteriores. */
export function weeks(rows:Activity[],threshold:number,today:string,count:number):Week[]{
  const first=addDays(monday(today),-7*(count+3));
  const all=Array.from({length:count+4},(_,i)=>{
    const start=addDays(first,i*7),own=within(rows,start,addDays(start,6)),s=summarize(own);
    return {start,km:s.distanceKm,sec:s.durationSec,elevation:s.elevationM,sessions:s.sessions,load:own.reduce((t,a)=>t+load(a,threshold),0)};
  });
  return all.slice(4).map((w,i)=>{
    const before=all.slice(i,i+4),mean=before.reduce((t,x)=>t+x.load,0)/4,full=before.every(x=>x.sessions>0);
    return {...w,low:full?mean*0.8:null,high:full?mean*1.3:null};
  });
}
/** Semanas seguidas con al menos una carrera; la actual solo suma si ya has corrido. */
export function weekStreak(rows:Activity[],today:string):number{
  const set=new Set(runs(rows).map(a=>monday(a.date)));
  let w=monday(today),n=0;if(!set.has(w))w=addDays(w,-7);
  while(set.has(w)){n++;w=addDays(w,-7);}
  return n;
}
/** Kilómetros acumulados por día del año; null a partir de mañana. */
export function cumulative(rows:Activity[],year:number,today:string):(number|null)[]{
  const byDay=new Map<string,number>();
  for(const a of runs(rows))byDay.set(a.date,(byDay.get(a.date)??0)+(a.distanceKm??0));
  let sum=0;const start=year+'-01-01';
  return Array.from({length:365},(_,i)=>{const d=addDays(start,i);sum+=byDay.get(d)??0;return d>today?null:sum;});
}
const plain=(s:string)=>s.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu,'');
export interface RaceResult {activity:Activity;durationSec:number|null;distanceKm:number|null;}
export function raceResult(a:Activity):RaceResult{
  const d=a.race?.distanceKm??null,mark=d!==null?a.marks.find(m=>near(m.distanceKm,d)):undefined;
  return mark?{activity:a,durationSec:mark.durationSec,distanceKm:mark.distanceKm}:{activity:a,durationSec:a.durationSec,distanceKm:a.distanceKm};
}
export function lastEdition(race:PlannedRace,rows:Activity[]):RaceResult|null{
  const key=plain(race.name),found=rows.filter(a=>a.race&&(plain(a.name).includes(key)||plain(a.race.name).includes(key))&&(race.date===null||a.date<race.date)).sort((a,b)=>b.date.localeCompare(a.date))[0];
  return found?raceResult(found):null;
}
export function upcoming(events:PlannedRace[],today:string):PlannedRace[]{
  return events.filter(e=>e.date!==null&&e.date>=today).sort((a,b)=>a.date!.localeCompare(b.date!));
}
