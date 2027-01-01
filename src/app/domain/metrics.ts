import type { Activity, Plan, Sport, Mark } from './model';
const DAY=86400000;
export function madridDate(date=new Date()):string {
  const part=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  const get=(k:string)=>part.find(p=>p.type===k)?.value??'';
  return get('year')+'-'+get('month')+'-'+get('day');
}
export function parseDate(date:string):Date{return new Date(date+'T00:00:00Z');}
export function addDays(date:string,days:number):string{return new Date(parseDate(date).getTime()+days*DAY).toISOString().slice(0,10);}
export function dayDifference(a:string,b:string):number{return Math.round((parseDate(b).getTime()-parseDate(a).getTime())/DAY);}
export function monday(date:string):string{return addDays(date,-((parseDate(date).getUTCDay()+6)%7));}
export function monthStart(date:string):string{return date.slice(0,7)+'-01';}
export function nextMonth(date:string,offset=1):string{const d=parseDate(monthStart(date));d.setUTCMonth(d.getUTCMonth()+offset);return d.toISOString().slice(0,10);}
export interface Period {start:string;end:string;fullEnd:string;partial:boolean;}
export function periodFor(date:string,kind:'week'|'month',today:string):Period{
  const start=kind==='week'?monday(date):monthStart(date);
  const fullEnd=kind==='week'?addDays(start,6):addDays(nextMonth(start),-1);
  const end=today<fullEnd&&today>=start?today:fullEnd;
  return {start,end,fullEnd,partial:end<fullEnd};
}
export function previousPeriod(p:Period,kind:'week'|'month'):Period{
  const start=kind==='week'?addDays(p.start,-7):nextMonth(p.start,-1);
  const fullEnd=addDays(p.start,-1);
  const aligned=addDays(start,dayDifference(p.start,p.end));
  const end=p.partial&&aligned<fullEnd?aligned:fullEnd;
  return {start,end,fullEnd,partial:end<fullEnd};
}
export function within(activities:Activity[],start:string,end:string):Activity[]{return activities.filter(a=>a.date>=start&&a.date<=end);}
export interface Summary {sessions:number;distanceKm:number;durationSec:number;paceSecPerKm:number|null;elevationM:number;distanceCount:number;durationCount:number;paceCount:number;elevationCount:number;}
export function summarize(activities:Activity[],sport:Sport='running'):Summary{
  const rows=activities.filter(a=>a.type===sport);
  let distanceKm=0,durationSec=0,elevationM=0,dist=0,time=0,distanceCount=0,durationCount=0,paceCount=0,elevationCount=0;
  for(const a of rows){
    if(a.distanceKm!==null){distanceKm+=a.distanceKm;distanceCount++;}
    if(a.durationSec!==null){durationSec+=a.durationSec;durationCount++;}
    if(a.elevationM!==null){elevationM+=a.elevationM;elevationCount++;}
    if(a.distanceKm!==null&&a.distanceKm>0&&a.durationSec!==null&&a.durationSec>0){dist+=a.distanceKm;time+=a.durationSec;paceCount++;}
  }
  return {sessions:rows.length,distanceKm,durationSec,elevationM,paceSecPerKm:dist>0?time/dist:null,distanceCount,durationCount,paceCount,elevationCount};
}
export function changePercent(value:number,previous:number):number|null{return previous>0?(value-previous)/previous*100:null;}
export function trends(activities:Activity[],today:string,kind:'week'|'month',count:number){
  const first=kind==='week'?monday(today):monthStart(today);
  return Array.from({length:count},(_,i)=>{
    const offset=i-count+1,anchor=kind==='week'?addDays(first,offset*7):nextMonth(first,offset);
    const p=periodFor(anchor,kind,today);
    return {...p,summary:summarize(within(activities,p.start,p.end))};
  });
}
export function recordedPace(a:Activity):number|null{
  return a.paceSecPerKm??(a.distanceKm!==null&&a.distanceKm>0&&a.durationSec!==null?a.durationSec/a.distanceKm:null);
}
export function similarActivities(activity:Activity,activities:Activity[],limit=5):Activity[]{
  const distance=activity.distanceKm??0,duration=activity.durationSec??0;
  if(distance<=0&&duration<=0)return [];
  const metric=(a:Activity)=>distance>0?a.distanceKm:a.durationSec;
  const target=distance>0?distance:duration;
  return activities.filter(a=>a.id!==activity.id&&a.type===activity.type&&metric(a)!==null&&Math.abs(metric(a)!-target)/target<=0.2+1e-10)
    .sort((a,b)=>Math.abs(metric(a)!-target)-Math.abs(metric(b)!-target)||b.date.localeCompare(a.date)).slice(0,limit);
}
export function planProgress(plan:Plan,activity:Activity|undefined):number|null{
  return plan.targetDistanceKm!==null&&plan.targetDistanceKm>0&&activity?.distanceKm!=null?activity.distanceKm/plan.targetDistanceKm*100:null;
}
export function planSummary(plans:Plan[],activities:Activity[]){
  const map=new Map(activities.map(a=>[a.id,a]));
  const comparable=plans.filter(p=>p.status==='confirmed'&&p.activityId!==null&&planProgress(p,map.get(p.activityId))!==null);
  const target=comparable.reduce((s,p)=>s+(p.targetDistanceKm??0),0);
  const actual=comparable.reduce((s,p)=>s+(map.get(p.activityId!)?.distanceKm??0),0);
  return {count:comparable.length,target,actual,percent:target>0?actual/target*100:null};
}
export interface MarkResult extends Mark {date:string;activityId:string;kind:'mark'|'recorded-race';}
export function recordGroups(activities:Activity[]){
  const rows:MarkResult[]=[];
  for(const a of activities){
    for(const m of a.marks)rows.push({...m,date:a.date,activityId:a.id,kind:'mark'});
    // Only use recorded race results at exactly the nominal distance; never estimate a PR from a longer GPS activity.
    if(a.race?.distanceKm!=null&&a.distanceKm!=null&&a.durationSec!=null&&Math.abs(a.race.distanceKm-a.distanceKm)<1e-6){
      rows.push({distanceKm:a.race.distanceKm,durationSec:a.durationSec,date:a.date,activityId:a.id,kind:'recorded-race'});
    }
  }
  const map=new Map<number,MarkResult[]>();
  for(const r of rows){const ar=map.get(r.distanceKm)??[];if(!ar.some(x=>x.date===r.date&&x.durationSec===r.durationSec))ar.push(r);map.set(r.distanceKm,ar);}
  return [...map.entries()].sort(([a],[b])=>a-b).map(([distanceKm,results])=>({
    distanceKm,results:results.sort((a,b)=>a.date.localeCompare(b.date)),
    best:[...results].sort((a,b)=>a.durationSec-b.durationSec)[0]
  }));
}
export function calendarMonths(year:number,activities:Activity[]){
  const byDay=new Map<string,Activity[]>();
  for(const a of activities){if(a.date.startsWith(String(year))){const ar=byDay.get(a.date)??[];ar.push(a);byDay.set(a.date,ar);}}
  return Array.from({length:12},(_,i)=>{
    const start=String(year)+'-'+String(i+1).padStart(2,'0')+'-01',end=addDays(nextMonth(start),-1);
    const offset=(parseDate(start).getUTCDay()+6)%7;
    const days=Array.from({length:Number(end.slice(-2))},(_,j)=>{
      const date=addDays(start,j),rows=byDay.get(date)??[],sum=summarize(rows);
      return {date,day:j+1,activities:rows.length,km:sum.distanceKm,runs:sum.sessions,distanceCount:sum.distanceCount};
    });
    return {start,offset,days,summary:summarize(within(activities,start,end))};
  });
}
export interface ActivityFilters {query:string;type:Sport|'all';sort:'recent'|'oldest'|'distance'|'pace';from:string;to:string;}
export function filterActivities(rows:Activity[],f:ActivityFilters):Activity[]{
  const query=f.query.trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu,'');
  const norm=(s:string)=>s.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu,'');
  return rows.filter(a=>(f.type==='all'||a.type===f.type)&&(!f.from||a.date>=f.from)&&(!f.to||a.date<=f.to)&&(!query||norm(a.name+' '+a.date+' '+a.type).includes(query)))
    .sort((a,b)=>{switch(f.sort){
      case 'oldest':return a.date.localeCompare(b.date)||a.id.localeCompare(b.id);
      case 'distance':return (b.distanceKm??-1)-(a.distanceKm??-1)||b.date.localeCompare(a.date);
      case 'pace':return (recordedPace(a)??Infinity)-(recordedPace(b)??Infinity)||b.date.localeCompare(a.date);
      default:return b.date.localeCompare(a.date)||a.id.localeCompare(b.id);
    }});
}
