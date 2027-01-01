import {Component,computed,inject,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {HALF,RECORD_DISTANCES,efforts} from '../domain/training';
import * as f from '../domain/format';
import {IconComponent} from '../ui/icon.component';
@Component({standalone:true,imports:[RouterLink,IconComponent],template:`
<h1>Marcas</h1>
<section class="block records"><h2 class="sr">Mejores tiempos</h2><div class="rec-grid">
@for(r of records();track r.km){
  <details><summary><span class="rec-dist">{{f.distanceLabel(r.km)}}</span><strong>{{f.duration(r.top[0].durationSec)}}</strong><span class="rec-when">{{f.fullDate(r.top[0].date)}}<small>{{f.pace(r.top[0].durationSec/r.km)}} /km, {{r.top[0].kind==='official'?'marca registrada':'suma de parciales'}}</small></span><rs-icon name="right"/></summary>
    <ol class="top">@for(t of r.top;track t.activityId){<li><a [routerLink]="['/entrenos',t.activityId]"><b>{{f.duration(t.durationSec)}}</b><span>{{t.name}}, {{f.fullDate(t.date)}}</span><span>@if($index>0){+{{f.duration(t.durationSec-r.top[0].durationSec)}}}</span></a></li>}</ol>
  </details>}</div>
  <p class="note">Abre una distancia para ver tus tres mejores. «Suma de parciales» son kilómetros seguidos dentro de un entreno. La cinta no cuenta.</p>
</section>
<section class="block"><h2>Evolución de tu marca</h2>
  <div class="seg" role="group" aria-label="Distancia">@for(o of options;track o.km){<button type="button" [attr.aria-pressed]="km()===o.km" (click)="km.set(o.km)">{{o.label}}</button>}</div>
  @if(history().length){<ul class="plain-rows">@for(h of history();track h.activityId){<li><span>{{f.fullDate(h.date)}}</span><a [routerLink]="['/entrenos',h.activityId]"><b>{{f.duration(h.durationSec)}}</b>@if(h.gain){ <small>−{{f.duration(h.gain)}}</small>}</a></li>}</ul>
  <p class="note">Cada vez que has mejorado tu marca, la más reciente arriba.</p>}@else{<p class="note">Todavía no hay marca en esta distancia.</p>}
</section>
`})
export class RecordsPage{
  readonly s=inject(SeasonService);readonly f=f;
  readonly records=computed(()=>RECORD_DISTANCES.map(km=>({km,top:efforts(this.s.rows(),km).slice(0,3)})).filter(r=>r.top.length));
  readonly options=[{km:5,label:'5 km'},{km:10,label:'10 km'},{km:HALF,label:'Media'}];readonly km=signal(10);
  readonly history=computed(()=>{const out:{date:string;durationSec:number;activityId:string;gain:number}[]=[];let top=Infinity;
    for(const e of efforts(this.s.rows(),this.km()).sort((a,b)=>a.date.localeCompare(b.date)||a.durationSec-b.durationSec))if(e.durationSec<top){out.push({date:e.date,durationSec:e.durationSec,activityId:e.activityId,gain:Number.isFinite(top)?top-e.durationSec:0});top=e.durationSec;}
    return out.reverse();});
}
