import {Component,computed,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {DataService} from '../domain/data.service';
import {recordGroups,madridDate} from '../domain/metrics';
import * as f from '../domain/format';
import {IconComponent} from '../ui/icon.component';
@Component({standalone:true,imports:[RouterLink,IconComponent],template:`
<header class="page-heading"><div><p class="eyebrow">Línea de meta</p><h1>Carreras y marcas</h1><p>Resultados registrados, sin estimar marcas que no existen.</p></div></header>
<section class="records-section">
  <div class="section-head"><div><p class="eyebrow">Mejores registros</p><h2>Marcas por distancia</h2></div></div>
  <div class="record-grid">
    @for(group of records();track group.distanceKm){
      <a class="record-tile" [routerLink]="['/entrenos',group.best.activityId]"><span>{{f.distanceLabel(group.distanceKm)}}</span><strong>{{f.duration(group.best.durationSec)}}</strong><span>{{f.fullDate(group.best.date)}} <rs-icon name="arrow"/></span></a>
    } @empty {<p>Todavía no hay marcas verificables por distancia.</p>}
  </div>
  <p class="data-caption">Se muestran las marcas explícitas de la fuente y el tiempo de una carrera cuando la distancia registrada coincide exactamente con la nominal. No son necesariamente cronometrajes oficiales.</p>
</section>
<section class="panel"><div class="section-head"><div><p class="eyebrow">Histórico</p><h2>Competiciones</h2></div><span class="tag">{{races().length}} registradas</span></div>
  @for(a of races();track a.id){
    <a class="race-row" [routerLink]="['/entrenos',a.id]"><span class="race-date">{{f.fullDate(a.date)}}</span><strong>{{a.race!.name}}</strong><span class="race-measures">{{f.number(a.distanceKm)}} km <b>{{f.duration(a.durationSec)}}</b><rs-icon name="right"/></span></a>
  } @empty {<p>No hay competiciones registradas.</p>}
  <p class="data-caption">Distancia GPS y tiempo de la actividad completa, no tiempos oficiales. La distancia nominal puede diferir.</p>
</section>
@if(comparableRaces().length){
<section class="panel"><div class="section-head"><div><p class="eyebrow">Evolución</p><h2>Resultados comparables</h2></div></div>
@for(g of comparableRaces();track g.distance){
  <div class="race-group"><h3>{{f.distanceLabel(g.distance)}}</h3>
  @for(a of g.results;track a.id){<a class="race-result" [routerLink]="['/entrenos',a.id]"><span>{{f.shortDate(a.date)}} {{a.date.slice(0,4)}} · {{a.race!.name}}</span><strong>{{f.duration(a.durationSec)}}</strong></a>}
  </div>
}
<p class="data-caption">Agrupadas por distancia nominal de la competición. Se comparan tiempos totales de las actividades, no parciales ni marcas oficiales.</p>
</section>}
@if(records().length){<section class="panel"><div class="section-head"><h2>Historial de marcas</h2></div>
@for(g of records();track g.distanceKm){<div class="race-group"><h3>{{f.distanceLabel(g.distanceKm)}}</h3>@for(r of g.results;track r.date+r.durationSec){<a class="race-result" [routerLink]="['/entrenos',r.activityId]"><span>{{f.fullDate(r.date)}} · {{r.kind==='mark'?'Marca registrada':'Tiempo de carrera'}}</span><strong>{{f.duration(r.durationSec)}}</strong></a>}</div>}
</section>}
@if(data().events.length){<section class="panel"><div class="section-head"><div><p class="eyebrow">Calendario</p><h2>Carreras de interés</h2></div></div><p class="data-caption">Sin compromiso de participación ni fecha confirmada cuando no constan en la fuente.</p><ul class="event-list">@for(e of data().events;track e.name){<li><strong>{{e.name}}</strong><span>{{e.date?f.fullDate(e.date):'Fecha pendiente'}}</span></li>}</ul></section>}`})
export class RacesPage{
  private readonly store=inject(DataService);readonly data=computed(()=>this.store.data()!);readonly f=f;
  readonly records=computed(()=>recordGroups(this.data().activities));
  readonly races=computed(()=>this.data().activities.filter(a=>a.race!==null).sort((a,b)=>b.date.localeCompare(a.date)));
  readonly comparableRaces=computed(()=>{
    const distances=[...new Set(this.races().flatMap(a=>a.race?.distanceKm!=null?[a.race.distanceKm]:[]))];
    return distances.map(distance=>({distance,results:this.races().filter(a=>a.race?.distanceKm===distance&&a.durationSec!==null).sort((a,b)=>a.date.localeCompare(b.date))})).filter(g=>g.results.length>1);
  });
}
