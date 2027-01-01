import {Component,computed,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {DataService} from '../domain/data.service';
import {madridDate,periodFor,previousPeriod,summarize,within,changePercent,trends,addDays,dayDifference} from '../domain/metrics';
import * as f from '../domain/format';
import {BarChartComponent} from '../ui/bar-chart.component';
import {ActivityRowComponent} from '../ui/activity-row.component';
import {IconComponent} from '../ui/icon.component';
@Component({standalone:true,imports:[RouterLink,BarChartComponent,ActivityRowComponent,IconComponent],
template:`
<header class="page-heading">
  <div><p class="eyebrow">Cuaderno de carrera</p><h1>Tu temporada</h1><p>Último registro: {{f.fullDate(latest())}}.</p></div>
  <span class="date-chip">{{todayYear}}</span>
</header>
<section class="hero-week">
  <div class="week-main">
    <p class="hero-label">Esta semana <span>·</span> {{f.weekLabel(period.start)}}</p>
    <div class="hero-number">{{summary().distanceCount?f.km(summary().distanceKm):'—'}} <span>km</span></div>
    <p>{{summary().sessions}} {{summary().sessions===1?'sesión de running':'sesiones de running'}} registradas @if(period.partial){ · semana en curso}</p>
    @if(summary().distanceCount&&previous().distanceCount){<div class="hero-compare">{{f.signed(delta())}} % frente al mismo periodo anterior</div>}
    @else {<div class="hero-compare">Sin comparación de volumen suficiente</div>}
  </div>
  <div class="week-breakdown">
    <div class="week-stats">
      <div><span>Tiempo registrado</span><strong>{{summary().durationCount?f.duration(summary().durationSec):'—'}}</strong></div>
      <div><span>Ritmo medio</span><strong>{{f.pace(summary().paceSecPerKm)}} <small>min/km</small></strong></div>
      <div><span>Desnivel +</span><strong>{{summary().elevationCount?f.integer(summary().elevationM):'—'}} <small>m</small></strong></div>
    </div>
    <div class="week-days" aria-label="Distancia registrada por día">
      @for(day of days();track day.date){<div [class.future]="day.date>today" [class.today]="day.date===today" [attr.aria-label]="day.date+', '+(day.count?f.km(day.km)+' kilómetros':day.date>today?'día futuro':'sin distancia registrada')"><span>{{day.label}}</span><strong>{{day.count?f.km(day.km):'—'}}</strong></div>}
    </div>
  </div>
</section>
<div class="data-caption">Ritmo medio = tiempo total / distancia total, solo en sesiones con ambas métricas. Los días sin registro no se consideran descanso.</div>
<div class="dashboard-grid">
  <section class="panel trend-panel">
    <div class="section-head"><div><p class="eyebrow">Últimas 8 semanas</p><h2>Continuidad</h2></div><a class="text-link" routerLink="/progreso">Ver progreso <rs-icon name="arrow"/></a></div>
    <rs-bar-chart [points]="weekly()" label="Kilómetros de running registrados por semana"/>
  </section>
  <section class="panel next-panel">
    <div class="section-head"><div><p class="eyebrow">Horizonte</p><h2>Próxima carrera</h2></div><rs-icon name="trophy"/></div>
    @if(nextRace();as e){<div class="countdown">{{daysUntil(e.date!)}}<span>días</span></div><h3>{{e.name}}</h3><p>{{f.fullDate(e.date!)}}</p>}
    @else{<div class="race-empty"><span aria-hidden="true" class="race-flag">///</span><h3>Sin fecha confirmada</h3><p>{{data().events.length}} carreras de interés en el calendario.</p></div>}
    <a class="text-link" routerLink="/carreras">Carreras y marcas <rs-icon name="arrow"/></a>

  </section>
</div>
<section class="panel recent-panel">
  <div class="section-head"><div><p class="eyebrow">Histórico</p><h2>Últimos entrenos</h2></div><a class="text-link" routerLink="/entrenos">Ver todos <rs-icon name="arrow"/></a></div>
  @for(a of recent();track a.id){<rs-activity-row [activity]="a"/>} @empty {<p>Sin actividades registradas.</p>}
</section>
`})
export class HomePage{
  readonly data=computed(()=>injectSafe(this.store)); private readonly store=inject(DataService);
  readonly today=madridDate();readonly todayYear=this.today.slice(0,4);readonly f=f;
  readonly period=periodFor(this.today,'week',this.today);readonly prev=previousPeriod(this.period,'week');
  readonly summary=computed(()=>summarize(within(this.data().activities,this.period.start,this.period.end)));
  readonly previous=computed(()=>summarize(within(this.data().activities,this.prev.start,this.prev.end)));
  readonly delta=computed(()=>changePercent(this.summary().distanceKm,this.previous().distanceKm));
  readonly weekly=computed(()=>trends(this.data().activities,this.today,'week',8).map(p=>({
    label:f.shortDate(p.start),value:p.summary.distanceCount?p.summary.distanceKm:null,display:p.summary.distanceCount?f.km(p.summary.distanceKm)+' km':'—',
    detail:p.summary.sessions+' sesiones · '+(p.summary.distanceCount?f.km(p.summary.distanceKm)+' km registrados':'sin distancia registrada'),partial:p.partial
  })));
  readonly days=computed(()=>['L','M','X','J','V','S','D'].map((label,i)=>{
    const date=addDays(this.period.start,i),s=summarize(within(this.data().activities,date,date));return{label,date,km:s.distanceKm,count:s.distanceCount};
  }));
  readonly recent=computed(()=>[...this.data().activities].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5));
  readonly latest=computed(()=>this.recent()[0]?.date??this.today);
  readonly nextRace=computed(()=>this.data().events.filter(e=>e.date!==null&&e.date>=this.today).sort((a,b)=>a.date!.localeCompare(b.date!))[0]);
  daysUntil(date:string){return dayDifference(this.today,date);}
}
function injectSafe(store:DataService){return store.data()!;}
