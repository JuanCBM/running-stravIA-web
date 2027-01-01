import {Component,computed,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {JourneyComponent} from './journey.component';
import {SeasonService} from '../domain/season.service';
import {monday,recordedPace,summarize} from '../domain/metrics';
import {HALF,weekStreak} from '../domain/training';
import {TRIPS,best,longestStreak,milestones} from '../domain/fun';
import * as f from '../domain/format';
@Component({selector:'rs-achievements',standalone:true,imports:[RouterLink,JourneyComponent],template:`
<section class="block"><h2>Tu viaje</h2><rs-journey [km]="marks().total"/><ol class="route">@for(x of route();track x.place){<li [class.done]="x.done" [class.me]="x.me" [style.animation-delay.ms]="$index*180"><span>{{x.place}}</span><small>{{f.integer(x.km)}} km</small></li>}</ol><a class="link" routerLink="/resumen">Ver tu año en resumen</a></section>
<section class="block"><h2>Subiendo montañas</h2><p class="journey-km">{{f.integer(climb())}} <small>m de desnivel</small></p>
  <p>Equivale a subir <b>{{f.oneDecimal(climb()/3715)}} veces el Teide</b> desde el mar, o {{f.oneDecimal(climb()/8849)}} Everest.</p><p class="note">Solo cuentan las salidas con desnivel registrado.</p></section>
<section class="block"><h2>Rachas</h2><dl class="tiles"><div><dt>Semanas seguidas ahora</dt><dd>{{streak()}}</dd></div><div><dt>Tu récord de semanas</dt><dd>{{longest()}}</dd></div><div><dt>Carreras oficiales</dt><dd>{{races()}}</dd></div></dl></section>
<section class="block"><h2>Medallas</h2><ul class="medals">@for(m of medals();track m.name){<li><span>{{m.icon}}</span><div><small>{{m.name}}</small><b>{{m.value}}</b><small>{{m.when}}</small></div></li>}</ul></section>
`})
export class AchievementsComponent{
  readonly s=inject(SeasonService);readonly f=f;
  readonly marks=computed(()=>milestones(this.s.rows()));
  readonly route=computed(()=>{const total=this.marks().total,stops=TRIPS.filter(t=>t[1]<=11000).map(([place,km])=>({place,km,done:total>=km,me:false}));
    const at=stops.findIndex(x=>!x.done);stops.splice(at<0?stops.length:at,0,{place:'Tú vas por aquí',km:total,done:true,me:true});return stops;});
  readonly climb=computed(()=>summarize(this.s.rows().filter(a=>a.type==='running')).elevationM);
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
