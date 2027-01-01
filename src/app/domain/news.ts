import type {Activity,ShoeLife} from './model';
import {addDays,dayDifference,monday,nextMonth,monthStart,summarize,within} from './metrics';
import {RECORD_DISTANCES,efforts,raceResult,weekStreak} from './training';
import * as f from './format';
export const SHOE_LIMIT=700;
export interface ShoeWear {name:string;km:number;limit:number;left:number;share:number;state:'ok'|'soon'|'over';}
export function shoeWear(shoes:ShoeLife[],limits:Record<string,number>):ShoeWear[]{
  return shoes.filter(s=>!s.retired).map(s=>{const limit=limits[s.name]??SHOE_LIMIT,share=s.km/limit;
    return {name:s.name,km:s.km,limit,left:limit-s.km,share,state:share>=1?'over' as const:share>=.85?'soon' as const:'ok' as const};}).sort((a,b)=>b.share-a.share);
}
export interface News {icon:string;title:string;text:string;link:string;}
export const raceSlug=(name:string)=>name.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
/** Ediciones de una misma carrera, de la más reciente a la más antigua. */
export function raceHistory(rows:Activity[],slug:string){
  const list=rows.filter(a=>a.race&&raceSlug(a.race.name)===slug).sort((a,b)=>b.date.localeCompare(a.date)).map(raceResult)
    .map(r=>({...r,pace:r.distanceKm&&r.durationSec?r.durationSec/r.distanceKm:null}));
  const best=Math.min(...list.map(r=>r.pace??Infinity));
  return list.map((r,i)=>{const p=list[i+1];
    // Solo se comparan tiempos si la distancia es casi la misma.
    const same=!!p&&r.distanceKm!==null&&p.distanceKm!==null&&Math.abs(r.distanceKm-p.distanceKm)/p.distanceKm<=.03;
    return {...r,best:list.length>1&&r.pace===best,sameDistance:same,
      deltaSec:same&&r.durationSec!==null&&p.durationSec!==null?r.durationSec-p.durationSec:null,
      deltaPace:p&&r.pace!==null&&p.pace!==null?r.pace-p.pace:null};});
}
/** Lo que merece contarse hoy, de más a menos importante. Vacío si no hay nada. */
export function newsFor(rows:Activity[],today:string,goal:number,shoes:ShoeWear[]):News[]{
  const out:News[]=[],runs=rows.filter(a=>a.type==='running'&&a.date<=today),ago=(d:string)=>dayDifference(d,today);
  const marks=RECORD_DISTANCES.flatMap(km=>{const [top,second]=efforts(runs,km);return top&&second&&ago(top.date)<=10?[{km,top,gain:second.durationSec-top.durationSec}]:[];}).filter(m=>m.gain>0);
  const mark=marks.at(-1);
  if(mark)out.push({icon:'⚡',title:'Marca nueva en '+f.distanceLabel(mark.km)+': '+f.duration(mark.top.durationSec),text:'Mejoras la anterior en '+f.duration(mark.gain)+'.'+(marks.length>1?' Y van '+marks.length+' marcas en estos días.':''),link:'/marcas'});
  const race=runs.filter(a=>a.race&&ago(a.date)<=7).sort((a,b)=>b.date.localeCompare(a.date))[0];
  if(race){const h=raceHistory(runs,raceSlug(race.race!.name));
    out.push({icon:'🏁',title:race.race!.name+': '+f.duration(h[0].durationSec),text:h.length>1?'Ya la has corrido '+h.length+' veces. Mira la comparación.':'Tu primera vez en esta carrera.',link:'/carreras/'+raceSlug(race.race!.name)});}
  for(const s of shoes)if(s.state!=='ok')out.push({icon:'👟',title:s.state==='over'?'Toca cambiar las '+s.name:'Ve pensando en relevo para las '+s.name,text:'Llevan '+f.integer(s.km)+' km de '+f.integer(s.limit)+'.',link:'/progreso'});
  const kmOf=(from:string,to:string)=>summarize(within(runs,from,to)).distanceKm;
  const week=monday(today);
  for(const start of [week,addDays(week,-7)]){
    if(start!==week&&ago(addDays(start,6))>3)break;
    const km=kmOf(start,addDays(start,6));let n=0;while(km>0&&n<104&&kmOf(addDays(start,-7*(n+1)),addDays(start,-7*n-1))<km)n++;
    if(n>=8){out.push({icon:'🔥',title:'Tu semana con más kilómetros en '+(n>=104?'más de dos años':n+' semanas'),text:f.oneDecimal(km)+' km '+(start===week?'esta semana.':'la semana pasada.'),link:'/progreso'});break;}
  }
  const streak=weekStreak(runs,today);
  if(streak>=10&&streak%10===0)out.push({icon:'📆',title:streak+' semanas seguidas corriendo',text:'Ni una en blanco.',link:'/progreso'});
  const year=today.slice(0,4),total=kmOf(year+'-01-01',today),before=kmOf(year+'-01-01',addDays(today,-7)>=year+'-01-01'?addDays(today,-7):year+'-01-01');
  if(goal>0&&total>=goal&&before<goal)out.unshift({icon:'🎉',title:'Objetivo del año cumplido',text:f.integer(total)+' km de '+f.integer(goal)+'.',link:'/resumen'});
  else{const q=[.75,.5,.25].find(x=>goal>0&&total>=goal*x&&before<goal*x);if(q)out.push({icon:'🎯',title:'Ya llevas el '+q*100+' % del objetivo',text:f.integer(total)+' km de '+f.integer(goal)+'.',link:'/progreso'});}
  if(Number(today.slice(8))<=5){
    if(today.slice(5,7)==='01'){const last=String(Number(year)-1),km=kmOf(last+'-01-01',last+'-12-31'),prev=kmOf(Number(last)-1+'-01-01',Number(last)-1+'-12-31');
      if(km>0)out.push({icon:'🎬',title:'Cerraste '+last+' con '+f.integer(km)+' km',text:prev>0?f.integer(Math.abs(km-prev))+' km '+(km>=prev?'más':'menos')+' que en '+(Number(last)-1)+'.':'Mira tu año en resumen.',link:'/resumen'});}
    else{const m=nextMonth(monthStart(today),-1),p=nextMonth(m,-1),km=kmOf(m,addDays(monthStart(today),-1)),prev=kmOf(p,addDays(m,-1));
      if(km>0)out.push({icon:'🗓️',title:'Cerraste '+f.monthName(m)+' con '+f.integer(km)+' km',text:f.integer(Math.abs(km-prev))+' km '+(km>=prev?'más':'menos')+' que en '+f.monthName(p)+'.',link:'/progreso'});}
  }
  return out.slice(0,3);
}
