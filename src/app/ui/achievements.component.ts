import {Component,computed,inject} from '@angular/core';
import {SeasonService} from '../domain/season.service';
import {monday,recordedPace} from '../domain/metrics';
import {HALF,weekStreak} from '../domain/training';
import {best,longestStreak,milestones} from '../domain/fun';
import * as f from '../domain/format';
import {JourneyComponent} from './journey.component';
@Component({selector:'rs-achievements',standalone:true,imports:[JourneyComponent],template:`
<section class="block"><h2>Tu viaje</h2><rs-journey [km]="marks().total"/></section>
<section class="block"><h2>Rachas</h2><dl class="tiles"><div><dt>Semanas seguidas ahora</dt><dd>{{streak()}}</dd></div><div><dt>Tu récord de semanas</dt><dd>{{longest()}}</dd></div><div><dt>Carreras oficiales</dt><dd>{{races()}}</dd></div></dl></section>
<section class="block"><h2>Medallas</h2><ul class="medals">@for(m of medals();track m.name){<li><span>{{m.icon}}</span><div><small>{{m.name}}</small><b>{{m.value}}</b><small>{{m.when}}</small></div></li>}</ul></section>
<section class="block"><h2>Hitos de kilómetros</h2>@if(marks().next;as n){<p class="lead">Siguiente: <b>{{f.integer(n)}} km</b>, te faltan {{f.integer(n-marks().total)}}.</p>}
  <ul class="plain-rows">@for(m of marks().done;track m.km){<li><span><b>{{f.integer(m.km)}} km</b></span><span>{{f.fullDate(m.date)}}</span></li>}</ul></section>`})
export class AchievementsComponent{
  readonly s=inject(SeasonService);readonly f=f;
  readonly marks=computed(()=>milestones(this.s.rows()));
  readonly streak=computed(()=>weekStreak(this.s.rows(),this.s.today));
  readonly longest=computed(()=>longestStreak(this.s.rows()));
  readonly races=computed(()=>this.s.rows().filter(a=>a.race).length);
  readonly medals=computed(()=>{
    const runs=this.s.rows().filter(a=>a.type==='running').sort((a,b)=>a.date.localeCompare(b.date)),out:{icon:string;name:string;value:string;when:string}[]=[];
    const add=(icon:string,name:string,value:string,when:string)=>out.push({icon,name,value,when});
    const race=runs.find(a=>a.race),half=runs.find(a=>(a.distanceKm??0)>=HALF),long=[...runs].sort((a,b)=>(b.distanceKm??0)-(a.distanceKm??0))[0];
    if(race)add('🏁','Primera carrera',race.race!.name,f.fullDate(race.date));
    if(half)add('🥇','Primera media distancia',f.oneDecimal(half.distanceKm!)+' km',f.fullDate(half.date));
    if(long?.distanceKm)add('📏','Salida más larga',f.oneDecimal(long.distanceKm)+' km',f.fullDate(long.date));
    const month=best(runs,a=>a.date.slice(0,7)),week=best(runs,a=>monday(a.date));
    if(month)add('📅','Mejor mes',f.oneDecimal(month[1])+' km',f.monthName(month[0]+'-01')+' de '+month[0].slice(0,4));
    if(week)add('🔥','Mejor semana',f.oneDecimal(week[1])+' km',f.weekLabel(week[0]));
    const climb=[...runs].sort((a,b)=>(b.elevationM??0)-(a.elevationM??0))[0];if(climb?.elevationM)add('⛰️','Más desnivel en un día',f.integer(climb.elevationM)+' m',f.fullDate(climb.date));
    const fast=runs.filter(a=>(a.distanceKm??0)>=5&&(recordedPace(a)??0)>150).sort((a,b)=>recordedPace(a)!-recordedPace(b)!)[0];
    if(fast)add('⚡','Ritmo más rápido (5 km o más)',f.pace(recordedPace(fast))+' /km',f.fullDate(fast.date));
    return out;
  });
}
