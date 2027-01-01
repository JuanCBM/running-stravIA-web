import {Component,computed,inject,input} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {SPORTS} from '../domain/model';
import {recordedPace,similarActivities} from '../domain/metrics';
import {ZONES,load,recordsIn,zoneTimes} from '../domain/training';
import * as f from '../domain/format';
import {ActivityRowComponent} from '../ui/activity-row.component';
import {ChartComponent,Series} from '../ui/chart.component';
import {IconComponent} from '../ui/icon.component';
@Component({standalone:true,imports:[RouterLink,ActivityRowComponent,ChartComponent,IconComponent],template:`
<a class="back" routerLink="/entrenos" queryParamsHandling="preserve"><rs-icon name="left"/>Entrenos</a>
@if(activity();as a){
  <h1>{{a.name}}</h1><p class="lead">{{sports[a.type]}}, {{f.fullDate(a.date)}}@if(a.race){ <b class="race-tag">Carrera oficial</b>}</p>
  <dl class="figures big">
    <div><dt>Distancia</dt><dd>{{f.number(a.distanceKm)}}<small> km</small></dd></div><div><dt>Tiempo</dt><dd>{{f.duration(a.durationSec)}}</dd></div>
    @if(a.type==='running'||a.type==='walking'){<div><dt>Ritmo medio</dt><dd>{{f.pace(recordedPace(a))}}<small> /km</small></dd></div>}
    @if(a.elevationM!==null){<div><dt>Subida</dt><dd>{{f.integer(a.elevationM)}}<small> m</small></dd></div>}
    @if(points()>0){<div><dt>Carga</dt><dd>{{f.integer(points())}}</dd></div>}
  </dl>
  @if(best().length){<section class="block"><h2>Aquí hiciste tu mejor marca</h2><table class="ledger"><tbody>@for(m of best();track m.distanceKm){<tr><th scope="row">{{f.distanceLabel(m.distanceKm)}}</th><td class="num">{{f.duration(m.durationSec)}}</td><td>{{f.pace(m.durationSec/m.distanceKm)}} /km</td></tr>}</tbody></table></section>}
  @if(a.splits.length){<section class="block"><h2>Kilómetro a kilómetro</h2>
    <table class="splits"><thead><tr><th scope="col">Km</th><th scope="col">Ritmo</th><th scope="col"><span class="sr">Comparación</span></th><th scope="col">Desnivel</th></tr></thead><tbody>
    @for(s of a.splits;track $index){<tr><th scope="row">{{s.distanceKm!==null&&s.distanceKm<1?f.number(s.distanceKm):$index+1}}</th><td>{{f.pace(s.paceSecPerKm)}}</td><td class="bar"><i aria-hidden="true" [class.fast]="s.paceSecPerKm===fastest()" [style.width.%]="width(s.paceSecPerKm)"></i></td><td>{{f.signed(s.elevationDeltaM)}}@if(s.elevationDeltaM!==null){ m}</td></tr>}</tbody></table>
    <p class="note">Barra más larga, kilómetro más rápido. El mejor va en naranja.</p></section>}
  @if(zones().length){<section class="block"><h2>Ritmos del entreno</h2><div class="zone-bar" aria-hidden="true">@for(z of zones();track z.name){<i [class]="'z'+z.i" [style.flex-grow]="z.sec"></i>}</div><ul class="zone-key">@for(z of zones();track z.name){<li><i [class]="'z'+z.i" aria-hidden="true"></i>{{z.name}} <b>{{f.duration(z.sec)}}</b></li>}</ul></section>}
  @if(plan();as p){<section class="block"><h2>Lo que tenías previsto</h2><p class="lead">{{p.name}}: {{p.targetDistanceKm!==null?f.km(p.targetDistanceKm)+' km':p.targetDistanceRangeKm?f.number(p.targetDistanceRangeKm[0])+' a '+f.number(p.targetDistanceRangeKm[1])+' km':'sin distancia fijada'}}@if(p.targetPaceRangeSecPerKm;as r){, entre {{f.pace(r[0])}} y {{f.pace(r[1])}} /km}.</p></section>}
  <section class="block"><h2>Entrenos parecidos</h2>
    @if(trend();as t){<rs-chart label="Ritmo de los entrenos parecidos" [labels]="t.labels" [series]="t.series" [axis]="t.axis" [format]="paceFormat" [invert]="true" [zero]="false" [step]="15" [height]="190" [start]="t.at"/>}
    @for(x of similar();track x.id){<rs-activity-row [activity]="x"/>} @empty {<p>No hay otras sesiones de una distancia parecida.</p>}
    <p class="note">Mismo deporte y distancia a menos de un 20 %. Más arriba es más rápido.</p></section>
}@else{<section class="block"><h1>Entreno no encontrado</h1><p>Puede que ya no esté en el histórico.</p><a class="button" routerLink="/entrenos">Volver a entrenos</a></section>}`})
export class DetailPage{
  readonly s=inject(SeasonService);readonly id=input<string>();
  readonly f=f;readonly sports=SPORTS;readonly recordedPace=recordedPace;readonly paceFormat=(n:number)=>f.pace(n);
  readonly activity=computed(()=>this.s.data().activities.find(a=>a.id===this.id()));
  readonly points=computed(()=>{const a=this.activity();return a?load(a,this.s.threshold()):0;});
  readonly best=computed(()=>{const a=this.activity();return a?recordsIn(a,this.s.rows()):[];});
  readonly plan=computed(()=>this.s.data().plans.find(p=>p.activityId===this.id()));
  private readonly paces=computed(()=>this.activity()?.splits.map(x=>x.paceSecPerKm).filter((x):x is number=>x!==null)??[]);
  readonly fastest=computed(()=>Math.min(...this.paces()));
  width(p:number|null){if(p===null)return 0;const lo=this.fastest(),hi=Math.max(...this.paces());return 100-65*(p-lo)/Math.max(60,hi-lo);}
  readonly zones=computed(()=>{const a=this.activity();if(!a||!a.splits.length)return [];return zoneTimes([a],this.s.threshold()).map((sec,i)=>({i,sec,name:ZONES[i].name})).filter(z=>z.sec>0);});
  readonly similar=computed(()=>{const a=this.activity();return a?similarActivities(a,this.s.rows()):[];});
  readonly trend=computed(()=>{
    const a=this.activity();if(!a||a.type!=='running'||recordedPace(a)===null)return null;
    const rows=[a,...similarActivities(a,this.s.rows(),40)].filter(x=>recordedPace(x)!==null).sort((x,y)=>x.date.localeCompare(y.date));
    if(rows.length<3)return null;
    return {at:rows.findIndex(x=>x.id===a.id),labels:rows.map(x=>f.fullDate(x.date)),axis:f.monthAxis(rows.map(x=>x.date)),series:[{name:'Ritmo',values:rows.map(recordedPace),dots:true}] as Series[]};
  });
}
