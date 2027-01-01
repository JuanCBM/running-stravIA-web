import {Component,computed,inject,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {addDays,nextMonth,monthStart} from '../domain/metrics';
import {HALF,RECORD_DISTANCES,efforts,predict,raceResult} from '../domain/training';
import * as f from '../domain/format';
import {ChartComponent,Series} from '../ui/chart.component';
import {IconComponent} from '../ui/icon.component';
@Component({standalone:true,imports:[RouterLink,ChartComponent,IconComponent],template:`
<h1>Marcas</h1>
<section class="block records"><h2 class="sr">Mejores tiempos</h2>
@for(r of records();track r.km){
  <details><summary><span class="rec-dist">{{f.distanceLabel(r.km)}}</span><strong>{{f.duration(r.top[0].durationSec)}}</strong><span class="rec-when">{{f.fullDate(r.top[0].date)}}<small>{{f.pace(r.top[0].durationSec/r.km)}} /km, {{r.top[0].kind==='official'?'marca registrada':'suma de parciales'}}</small></span><rs-icon name="right"/></summary>
    <ol class="top">@for(t of r.top;track t.activityId){<li><a [routerLink]="['/entrenos',t.activityId]"><b>{{f.duration(t.durationSec)}}</b><span>{{t.name}}, {{f.fullDate(t.date)}}</span><span>@if($index>0){+{{f.duration(t.durationSec-r.top[0].durationSec)}}}</span></a></li>}</ol>
  </details>}
  <p class="note">Abre una distancia para ver tus tres mejores. «Suma de parciales» son kilómetros seguidos dentro de un entreno. La cinta no cuenta.</p>
</section>
<section class="block"><h2>Evolución de tu marca</h2>
  <div class="seg" role="group" aria-label="Distancia">@for(o of options;track o.km){<button type="button" [attr.aria-pressed]="km()===o.km" (click)="km.set(o.km)">{{o.label}}</button>}</div>
  @if(history().length){<ul class="plain-rows">@for(h of history();track h.activityId){<li><span>{{f.fullDate(h.date)}}</span><a [routerLink]="['/entrenos',h.activityId]"><b>{{f.duration(h.durationSec)}}</b>@if(h.gain){ <small>−{{f.duration(h.gain)}}</small>}</a></li>}</ul>
  <p class="note">Cada vez que has mejorado tu marca, la más reciente arriba.</p>}@else{<p class="note">Todavía no hay marca en esta distancia.</p>}
</section>
<section class="block">
  <div class="head"><h2>Cómo ha cambiado tu estimación</h2><div class="seg" role="group" aria-label="Distancia estimada">@for(o of options;track o.km){<button type="button" [attr.aria-pressed]="km()===o.km" (click)="km.set(o.km)">{{o.label}}</button>}</div></div>
  <rs-chart label="Tiempo estimado al cierre de cada mes" [labels]="evo().labels" [series]="evo().series" [axis]="evo().axis" [format]="timeFormat" [invert]="true" [zero]="false" [step]="km()===5?30:km()===10?60:120" [height]="230"/>
  <p class="note">Tiempo que habrías hecho al cierre de cada mes según tu mejor esfuerzo de los seis meses anteriores (fórmula de Riegel). Más arriba es más rápido.</p>
</section>
<section class="block"><h2>Carreras corridas</h2>
  @for(r of results();track r.activity.id){<a class="result" [routerLink]="['/entrenos',r.activity.id]"><span><b>{{r.activity.name}}</b><small>{{f.fullDate(r.activity.date)}}</small></span><span class="num">{{f.duration(r.durationSec)}}</span><span>{{f.number(r.distanceKm!==null?f.round(r.distanceKm,.01):null)}} km<small>{{r.durationSec&&r.distanceKm?f.pace(r.durationSec/r.distanceKm)+' /km':''}}</small></span></a>}
</section>`})
export class RecordsPage{
  readonly s=inject(SeasonService);readonly f=f;readonly timeFormat=(n:number)=>f.duration(n);
  readonly records=computed(()=>RECORD_DISTANCES.map(km=>({km,top:efforts(this.s.rows(),km).slice(0,3)})).filter(r=>r.top.length));
  readonly options=[{km:5,label:'5 km'},{km:10,label:'10 km'},{km:HALF,label:'Media'}];readonly km=signal(10);
  readonly evo=computed(()=>{
    const ends:string[]=[];for(let m=nextMonth(monthStart(this.s.today),-11);m<=this.s.today;m=nextMonth(m)){const e=addDays(nextMonth(m),-1);ends.push(e<this.s.today?e:this.s.today);}
    const pts=ends.map(date=>({date,sec:predict(this.s.rows(),this.km(),date)?.durationSec??null})).filter(p=>p.sec!==null);
    return {labels:pts.map(p=>f.fullDate(p.date)),axis:Object.fromEntries(pts.map((p,i)=>[i,f.monthName(p.date).slice(0,3)])),series:[{name:f.distanceLabel(this.km()),values:pts.map(p=>p.sec),dots:true}] as Series[]};
  });
  readonly history=computed(()=>{const out:{date:string;durationSec:number;activityId:string;gain:number}[]=[];let top=Infinity;
    for(const e of efforts(this.s.rows(),this.km()).sort((a,b)=>a.date.localeCompare(b.date)||a.durationSec-b.durationSec))if(e.durationSec<top){out.push({date:e.date,durationSec:e.durationSec,activityId:e.activityId,gain:Number.isFinite(top)?top-e.durationSec:0});top=e.durationSec;}
    return out.reverse();});
  readonly results=computed(()=>this.s.rows().filter(a=>a.race).sort((a,b)=>b.date.localeCompare(a.date)).map(raceResult));
}
