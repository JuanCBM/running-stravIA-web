import type {Activity} from './model';
import {addDays,monday,parseDate,summarize,within} from './metrics';
const runs=(rows:Activity[])=>rows.filter(a=>a.type==='running');
/** Distancias aproximadas desde Madrid en línea recta. */
export const TRIPS:[string,number][]=[['Valladolid',162],['Lisboa',503],['París',1050],['Berlín',1870],['Estambul',2740],['Moscú',3440],['Nueva York',5770],['Buenos Aires',10040],['Tokio',10760],['Sídney',17690],['la vuelta al mundo',40075]];
export function trip(km:number){
  const done=[...TRIPS].reverse().find(t=>km>=t[1]),next=TRIPS.find(t=>km<t[1]);
  return {done:done?{place:done[0],spare:km-done[1]}:null,next:next?{place:next[0],left:next[1]-km,share:km/next[1]*100}:null};
}
export function longestStreak(rows:Activity[]):number{
  const weeks=[...new Set(runs(rows).map(a=>monday(a.date)))].sort();let best=0,n=0,prev='';
  for(const w of weeks){n=prev&&addDays(prev,7)===w?n+1:1;prev=w;best=Math.max(best,n);}
  return best;
}
export function milestones(rows:Activity[]){
  let sum=0;const marks=[100,500,1000,2000,3000,4000,5000,7500,10000,15000,20000],out:{km:number;date:string}[]=[];
  for(const a of runs(rows).sort((a,b)=>a.date.localeCompare(b.date))){sum+=a.distanceKm??0;while(marks.length&&sum>=marks[0])out.push({km:marks.shift()!,date:a.date});}
  return {done:out.reverse(),next:marks[0]??null,total:sum};
}
/** Agrupa por clave y devuelve el grupo con más kilómetros. */
export function best(rows:Activity[],key:(a:Activity)=>string){
  const m=new Map<string,number>();for(const a of runs(rows))m.set(key(a),(m.get(key(a))??0)+(a.distanceKm??0));
  return [...m].sort((a,b)=>b[1]-a[1])[0]??null;
}
export const weekday=(d:string)=>(parseDate(d).getUTCDay()+6)%7;
export function yearSummary(rows:Activity[],year:string){
  const own=within(rows,year+'-01-01',year+'-12-31'),r=runs(own),s=summarize(own);
  return {...s,days:new Set(r.map(a=>a.date)).size,longest:Math.max(0,...r.map(a=>a.distanceKm??0)),races:r.filter(a=>a.race).length,
    month:best(r,a=>a.date.slice(0,7)),streak:longestStreak(r),other:own.length-r.length};
}
