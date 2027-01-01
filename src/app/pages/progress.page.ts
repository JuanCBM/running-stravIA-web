import {Component,computed,inject,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {DataService} from '../domain/data.service';
import {madridDate,periodFor,previousPeriod,summarize,within,changePercent,trends,addDays,nextMonth,calendarMonths,monday,monthStart} from '../domain/metrics';
import * as f from '../domain/format';
import {BarChartComponent} from '../ui/bar-chart.component';
import {IconComponent} from '../ui/icon.component';
type Metric='distanceKm'|'paceSecPerKm'|'elevationM';
@Component({standalone:true,imports:[RouterLink,BarChartComponent,IconComponent],template:`
<header class="page-heading"><div><p class="eyebrow">Evolución</p><h1>Progreso</h1><p>Volumen, ritmo y desnivel registrados.</p></div></header>
<section class="panel period-panel">
  <div class="period-toolbar">
    <div class="segmented" role="group" aria-label="Periodo"><button [attr.aria-pressed]="kind()==='week'" (click)="setKind('week')">Semanal</button><button [attr.aria-pressed]="kind()==='month'" (click)="setKind('month')">Mensual</button></div>
    <div class="period-nav">
      <button class="icon-button" aria-label="Periodo anterior" (click)="move(-1)"><rs-icon name="left"/></button>
      <strong>{{periodLabel()}}</strong>
      <button class="icon-button" aria-label="Periodo siguiente" [disabled]="atCurrent()" (click)="move(1)"><rs-icon name="right"/></button>
    </div>
  </div>
  <div class="comparison-note"><span>Comparado con {{f.shortDate(prev().start)}} – {{f.shortDate(prev().end)}}</span>@if(period().partial){<span class="tag">Periodo en curso</span>}</div>
  <div class="metric-strip">
    <div><span>Km registrados</span><strong>{{current().distanceCount?f.km(current().distanceKm):'—'}} <small>km</small></strong><span>{{current().distanceCount}} de {{current().sessions}} sesiones con distancia</span><b>{{volumeChange()!==null?f.signed(volumeChange())+' %':'Sin base comparable'}}</b></div>
    <div><span>Ritmo medio</span><strong>{{f.pace(current().paceSecPerKm)}} <small>min/km</small></strong><span>{{current().paceCount}} sesiones con tiempo y distancia</span><b>{{paceChange()!==null?f.signed(paceChange())+' s/km':'Sin base comparable'}}</b></div>
    <div><span>Desnivel +</span><strong>{{current().elevationCount?f.integer(current().elevationM):'—'}} <small>m</small></strong><span>{{current().elevationCount}} de {{current().sessions}} sesiones con desnivel</span><b>{{elevationChange()!==null?f.signed(elevationChange())+' %':'Sin base comparable'}}</b></div>
    <div><span>Tiempo de carrera</span><strong>{{current().durationCount?f.duration(current().durationSec):'—'}}</strong><span>{{current().sessions}} sesiones registradas</span></div>
  </div>
  <p class="data-caption">Distancia y desnivel: suma de valores registrados de running. Ritmo: tiempo/distancia ponderado. Variación: diferencia respecto al periodo anterior; si el actual está en curso, se comparan los mismos días (hasta el último día disponible del mes anterior).</p>
</section>
<section class="panel">
  <div class="section-head chart-head"><div><p class="eyebrow">Tendencia</p><h2>{{kind()==='week'?'Últimas 8 semanas':'Últimos 6 meses'}}</h2></div>
    <div class="segmented metric-segment" role="group" aria-label="Métrica del gráfico">
      <button [attr.aria-pressed]="metric()==='distanceKm'" (click)="metric.set('distanceKm')">Km</button>
      <button [attr.aria-pressed]="metric()==='paceSecPerKm'" (click)="metric.set('paceSecPerKm')">Ritmo</button>
      <button [attr.aria-pressed]="metric()==='elevationM'" (click)="metric.set('elevationM')">Desnivel</button>
    </div>
  </div>
  <rs-bar-chart [points]="series()" [label]="chartLabel()"/>
  <p class="data-caption">Cada barra representa el total o ritmo medio registrado. Una barra ausente indica información no disponible.@if(metric()==='paceSecPerKm'){ Una barra más corta representa un ritmo más rápido (menos segundos por kilómetro).}</p>
</section>
<section class="panel annual-panel">
  <div class="section-head"><div><p class="eyebrow">Consistencia</p><h2>Calendario anual</h2></div>
  <label class="inline-field">Año <select aria-label="Año del calendario" [value]="year()" (change)="year.set(+$any($event.target).value)">@for(y of years();track y){<option [value]="y">{{y}}</option>}</select></label></div>
  <div class="calendar-legend"><span><i class="legend-square no-data"></i> Sin registro</span><span><i class="legend-square other-data"></i> + Otra actividad</span><span><i class="legend-square run-data"></i> • Running</span><span><i class="legend-square unknown-distance"></i> ? Running sin km</span></div>
  <div class="calendar-year">
    @for(month of months();track month.start){
      <section class="calendar-month">
        <h3>{{f.monthName(month.start)}} <small>{{month.summary.distanceCount?f.km(month.summary.distanceKm)+' km':'—'}}</small></h3>
        <div class="mini-calendar" aria-hidden="true">
          @for(d of dayLabels;track $index){<span class="day-label">{{d}}</span>}
          @for(empty of blanks(month.offset);track $index){<span></span>}
          @for(day of month.days;track day.date){<span class="cal-day" [class]="dayClass(day)" [title]="day.date">{{day.day}}@if(day.runs){<small>{{day.distanceCount?'•':'?'}}</small>}@else if(day.activities){<small>+</small>}</span>}
        </div>
        <a class="calendar-month-link" routerLink="/entrenos" [queryParams]="{from:month.start,to:month.days[month.days.length-1].date}">{{month.summary.sessions}} {{month.summary.sessions===1?'carrera':'carreras'}} · Ver entrenos <rs-icon name="right"/></a>
      </section>
    }
  </div>
  <p class="data-caption">El calendario muestra registros disponibles, no días de descanso. Cada mes enlaza al listado filtrado.</p>
</section>`})
export class ProgressPage{
  private readonly store=inject(DataService);readonly data=computed(()=>this.store.data()!);
  readonly today=madridDate();readonly f=f;readonly kind=signal<'week'|'month'>('week');readonly anchor=signal(this.today);readonly metric=signal<Metric>('distanceKm');
  readonly year=signal(Math.max(...this.store.data()!.activities.map(a=>+a.date.slice(0,4)), +this.today.slice(0,4)-1));readonly dayLabels=['L','M','X','J','V','S','D'];
  readonly period=computed(()=>periodFor(this.anchor(),this.kind(),this.today));
  readonly prev=computed(()=>previousPeriod(this.period(),this.kind()));
  readonly atCurrent=computed(()=>this.period().start===(this.kind()==='week'?monday(this.today):monthStart(this.today)));
  readonly periodLabel=computed(()=>this.kind()==='week'?f.weekLabel(this.period().start):f.monthName(this.period().start)+' '+this.period().start.slice(0,4));
  readonly current=computed(()=>summarize(within(this.data().activities,this.period().start,this.period().end)));
  readonly previous=computed(()=>summarize(within(this.data().activities,this.prev().start,this.prev().end)));
  readonly volumeChange=computed(()=>this.current().distanceCount&&this.previous().distanceCount?changePercent(this.current().distanceKm,this.previous().distanceKm):null);
  readonly elevationChange=computed(()=>this.current().elevationCount&&this.previous().elevationCount?changePercent(this.current().elevationM,this.previous().elevationM):null);
  readonly paceChange=computed(()=>this.current().paceSecPerKm!==null&&this.previous().paceSecPerKm!==null?this.current().paceSecPerKm!-this.previous().paceSecPerKm!:null);
  readonly chartLabel=computed(()=>({distanceKm:'Kilómetros por periodo',paceSecPerKm:'Ritmo medio por periodo',elevationM:'Desnivel por periodo'})[this.metric()]);
  readonly series=computed(()=>trends(this.data().activities,this.period().end,this.kind(),this.kind()==='week'?8:6).map(p=>{
    const m=this.metric(),s=p.summary;
    const value=m==='distanceKm'?(s.distanceCount?s.distanceKm:null):m==='elevationM'?(s.elevationCount?s.elevationM:null):s.paceSecPerKm;
    const display=value===null?'—':m==='distanceKm'?f.km(value)+' km':m==='elevationM'?f.integer(value)+' m':f.pace(value)+' /km';
    return {label:this.kind()==='week'?f.shortDate(p.start):f.monthName(p.start).slice(0,3)+' '+p.start.slice(2,4),value,display,detail:s.sessions+' sesiones · '+display,partial:p.partial};
  }));
  readonly years=computed(()=>[...new Set([+this.today.slice(0,4),...this.data().activities.map(a=>+a.date.slice(0,4))])].sort((a,b)=>b-a));
  readonly months=computed(()=>calendarMonths(this.year(),this.data().activities));
  setKind(k:'week'|'month'){this.kind.set(k);this.anchor.set(this.today);}
  move(delta:number){if(delta>0&&this.atCurrent())return;this.anchor.set(this.kind()==='week'?addDays(this.period().start,delta*7):nextMonth(this.period().start,delta));}
  blanks(n:number){return Array.from({length:n});}
  dayClass(d:{activities:number;runs:number;distanceCount:number}){return d.runs?(d.distanceCount?'run-data':'unknown-distance'):d.activities?'other-data':'no-data';}
}
