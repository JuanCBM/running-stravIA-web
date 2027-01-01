import {Component,computed,inject,input} from '@angular/core';
import {RouterLink} from '@angular/router';
import {DataService} from '../domain/data.service';
import {SPORTS} from '../domain/model';
import {recordedPace,similarActivities} from '../domain/metrics';
import * as f from '../domain/format';
import {BarChartComponent} from '../ui/bar-chart.component';
import {ActivityRowComponent} from '../ui/activity-row.component';
import {IconComponent} from '../ui/icon.component';
@Component({standalone:true,imports:[RouterLink,BarChartComponent,ActivityRowComponent,IconComponent],template:`
<a class="back-link" routerLink="/entrenos" queryParamsHandling="preserve"><rs-icon name="left"/> Entrenos</a>
@if(activity();as a){
  <header class="page-heading"><div><p class="eyebrow">{{sports[a.type]}} · {{f.fullDate(a.date)}}</p><h1>{{a.name}}</h1>@if(a.race){<p>Competición · tiempo de actividad registrado</p>}</div></header>
  <section class="detail-hero">
    <div><span>Distancia</span><strong>{{f.number(a.distanceKm)}} <small>km</small></strong></div>
    <div><span>Tiempo</span><strong>{{f.duration(a.durationSec)}}</strong></div>
    @if(a.type==='running'||a.type==='walking'){<div><span>Ritmo medio</span><strong>{{f.pace(recordedPace(a))}} <small>min/km</small></strong></div>}
    @if(a.type==='running'||a.elevationM!==null){<div><span>Desnivel +</span><strong>{{f.integer(a.elevationM)}} <small>m</small></strong></div>}
  </section>
  @if(a.paceSecPerKm===null&&recordedPace(a)!==null){<p class="data-caption">Ritmo calculado mediante tiempo / distancia.</p>}
  @if(a.splits.length){
    <section class="panel"><div class="section-head"><div><p class="eyebrow">Km a km</p><h2>Parciales</h2></div><span class="tag">{{a.splits.length}} parciales</span></div>
      <rs-bar-chart [points]="splitPoints()" label="Ritmos por parcial"/>
      <p class="data-caption">Los parciales finales o de longitud inferior a un kilómetro se muestran con su distancia registrada. Menos segundos por km = barra más corta.</p>
      <table class="data-table split-table"><thead><tr><th scope="col">Parcial</th><th scope="col">Distancia</th><th scope="col">Ritmo</th><th scope="col">Desnivel</th></tr></thead><tbody>
      @for(s of a.splits;track $index){<tr><th scope="row">{{$index+1}}</th><td>{{f.number(s.distanceKm)}}@if(s.distanceKm!==null){ km}</td><td>{{f.pace(s.paceSecPerKm)}}@if(s.paceSecPerKm!==null){ /km}</td><td>{{f.signed(s.elevationDeltaM)}}@if(s.elevationDeltaM!==null){ m}</td></tr>}
      </tbody></table>
    </section>
  }
  @if(a.marks.length){<section class="panel"><div class="section-head"><h2>Marcas registradas</h2></div><div class="mark-list">@for(m of a.marks;track m.distanceKm){<div><span>{{f.distanceLabel(m.distanceKm)}}</span><strong>{{f.duration(m.durationSec)}}</strong></div>}</div></section>}
  <section class="panel"><div class="section-head"><div><p class="eyebrow">Referencia</p><h2>Entrenamientos similares</h2></div></div>
    <p class="data-caption">Mismo deporte y distancia dentro de ±20 % (o tiempo si no hay distancia); primero los más próximos por esa métrica.</p>
    @for(s of similar();track s.id){<rs-activity-row [activity]="s"/>} @empty {<p>No hay otras sesiones suficientemente similares con datos comparables.</p>}
  </section>
}@else{<section class="panel empty-state"><h1>Entrenamiento no encontrado</h1><p>Puede que ya no esté disponible en el histórico.</p><a class="button" routerLink="/entrenos">Volver a entrenos</a></section>}`})
export class DetailPage{
  private readonly store=inject(DataService);readonly id=input<string>();
  readonly f=f;readonly sports=SPORTS;readonly recordedPace=recordedPace;
  readonly activity=computed(()=>this.store.data()!.activities.find(a=>a.id===this.id()));
  readonly similar=computed(()=>{const a=this.activity();return a?similarActivities(a,this.store.data()!.activities):[];});
  readonly splitPoints=computed(()=>this.activity()?.splits.map((s,i)=>({
    label:s.distanceKm!==null&&s.distanceKm<1?'P'+(i+1)+' · '+f.number(s.distanceKm)+' km':'Km '+(i+1),
    value:s.paceSecPerKm,display:s.paceSecPerKm!==null?f.pace(s.paceSecPerKm)+' /km':'—',
    detail:(s.distanceKm!==null?f.number(s.distanceKm)+' km':'distancia no registrada')+(s.elevationDeltaM!==null?' · '+f.signed(s.elevationDeltaM)+' m':'')
  }))??[]);
}
