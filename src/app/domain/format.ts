import {parseDate,addDays} from './metrics';
const nf=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2});
const n1=new Intl.NumberFormat('es-ES',{minimumFractionDigits:1,maximumFractionDigits:2});
const n0=new Intl.NumberFormat('es-ES',{maximumFractionDigits:0});
export const number=(n:number|null)=>n===null||!Number.isFinite(n)?'—':nf.format(n);
export const km=(n:number|null)=>n===null||!Number.isFinite(n)?'—':n1.format(n);
export const integer=(n:number|null)=>n===null||!Number.isFinite(n)?'—':n0.format(n);
export function duration(sec:number|null):string{
  if(sec===null||!Number.isFinite(sec)||sec<0)return '—';
  const rounded=Math.round(sec),h=Math.floor(rounded/3600),m=Math.floor(rounded%3600/60),s=rounded%60;
  return h? h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0');
}
export function pace(sec:number|null):string{
  return sec===null||!Number.isFinite(sec)||sec<=0?'—':Math.floor(Math.round(sec)/60)+':'+String(Math.round(sec)%60).padStart(2,'0');
}
export const shortDate=(s:string)=>new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',timeZone:'UTC'}).format(parseDate(s)).replace('.','');
export const fullDate=(s:string)=>new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(parseDate(s));
export const monthName=(s:string)=>new Intl.DateTimeFormat('es-ES',{month:'long',timeZone:'UTC'}).format(parseDate(s));
export const datedLabel=(s:string)=>shortDate(s)+' '+s.slice(0,4);
export const weekLabel=(s:string)=>{const end=addDays(s,6);return (s.slice(0,4)===end.slice(0,4)?shortDate(s):datedLabel(s))+' – '+datedLabel(end);};
export const signed=(n:number|null)=>n===null||!Number.isFinite(n)?'—':(n>0?'+':'')+n0.format(n);
export const percent=(n:number|null)=>n===null?'—':integer(n)+' %';
export function distanceLabel(n:number):string{return Math.abs(n-21.0975)<0.001?'Media maratón':Math.abs(n-16.09344)<0.001?'10 millas':number(n)+' km';}
const d1=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1});
export const oneDecimal=(n:number)=>d1.format(n);
export const hours=(sec:number)=>{const m=Math.round(sec/60),h=Math.floor(m/60);return h?h+' h '+String(m%60).padStart(2,'0')+' min':m+' min';};
export const round=(n:number,to:number)=>Math.round(n/to)*to;
const shortMonth=(s:string)=>new Intl.DateTimeFormat('es-ES',{month:'short',timeZone:'UTC'}).format(parseDate(s)).replace('.','');
/** Etiqueta el primer punto de cada mes, sin amontonarlas. */
export function monthAxis(dates:string[]):Record<number,string>{
  const at:number[]=[];
  dates.forEach((d,i)=>{if(i>0&&d.slice(0,7)!==dates[i-1].slice(0,7))at.push(i);});
  const skip=Math.ceil(at.length/5),out:Record<number,string>={};
  at.forEach((i,k)=>{if(k%skip===0)out[i]=shortMonth(dates[i])+' '+dates[i].slice(2,4);});
  return out;
}
