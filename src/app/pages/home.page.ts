import {Component,computed,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {dayDifference} from '../domain/metrics';
import {formState,weekStreak,weeks} from '../domain/training';
import {newsFor} from '../domain/news';
import * as f from '../domain/format';
import {ChartComponent} from '../ui/chart.component';
import {ActivityRowComponent} from '../ui/activity-row.component';
@Component({standalone:true,imports:[RouterLink,ChartComponent,ActivityRowComponent],template:`
<section class="block ring-card">
  <svg viewBox="0 0 120 120" class="ring" role="img" [attr.aria-label]="f.integer(s.thisYear().distanceKm)+' de '+f.integer(s.goal())+' kilómetros'"><circle cx="60" cy="60" r="52"/><circle class="done" cx="60" cy="60" r="52" pathLength="100" [style.stroke-dasharray]="cap(s.thisYear().distanceKm/s.goal()*100)+' 100'"/><text x="60" y="60">{{f.integer(s.thisYear().distanceKm)}}</text><text class="sub" x="60" y="80">de {{f.integer(s.goal())}} km</text></svg>
  <div><h2>Objetivo {{s.year}}</h2><p><b>{{f.integer(abs(pace()))}} km {{pace()>=0?'por delante':'por detrás'}}</b> del ritmo necesario.</p><p class="note">{{f.km(perWeek())}} km por semana bastan para llegar.</p></div>
</section>
@if(news().length){<section class="block"><h2>Novedades</h2><ul class="news">@for(n of news();track n.title){<li><a [routerLink]="n.link"><span aria-hidden="true">{{n.icon}}</span><span><b>{{n.title}}</b><small>{{n.text}}</small></span></a></li>}</ul></section>}
<div class="split">
  <section class="block">
    <h1>Esta semana</h1>
    <dl class="figures big"><div><dt>Distancia</dt><dd>{{f.km(week().km)}}<small> km</small></dd></div><div><dt>Tiempo</dt><dd>{{f.hours(week().sec)}}</dd></div><div><dt>Carreras</dt><dd>{{week().sessions}}</dd></div></dl>
    <h2 class="minor">Últimas 12 semanas</h2>
    <rs-chart label="Kilómetros por semana" [labels]="weekLabels()" [series]="weekSeries()" [dates]="weekDates()" [window]="12" [format]="kmFormat" [height]="190"/>
    @if(streak()>1){<p class="note">Llevas <b>{{streak()}} semanas seguidas</b> saliendo a correr.</p>}
  </section>
  @if(next();as r){<section class="block next-race">
    <h2>Próxima carrera</h2>
    <a routerLink="/carreras" class="countdown"><strong>{{days(r.date!)}}</strong><span>{{days(r.date!)===1?'día':'días'}} para<br><b>{{r.name}}</b></span></a>
    <p class="pills">@for(d of r.distances;track d.distanceKm){<b>{{f.distanceLabel(d.distanceKm)}}</b>@if(d.elevationM){<b>+{{d.elevationM}} m</b>}}</p>
    <p>{{f.fullDate(r.date!)}}@if(r.dateStatus==='estimated'){ (fecha prevista)}</p>
    <a class="link" routerLink="/carreras">Ver las {{s.races().length}} carreras</a>
  </section>}
</div>
@if(onThisDay().length){<section class="block"><h2>Tal día como hoy</h2>@for(a of onThisDay();track a.id){<rs-activity-row [activity]="a"/>}</section>}
<div class="split">
  @if(now();as d){<section class="block">
    <h2>Forma: {{state()!.label.toLowerCase()}}</h2><p class="lead">{{state()!.text}}</p>
    <rs-chart label="Forma de las últimas ocho semanas" [labels]="fitLabels()" [series]="fitSeries()" [dates]="fitDates()" [window]="56" [height]="170"/>
    <p class="note">La forma es tu carga media de seis semanas. Más alta significa más entreno acumulado. En Progreso tienes los niveles y cuándo frenar.</p>
    <a class="link" routerLink="/progreso">Ver todo el progreso</a>
  </section>}
  <section class="block">
    <h2>Ajustes</h2>
    <p class="note">En {{s.year-1}} hiciste {{f.integer(s.lastYear().distanceKm)}} km.</p>
    <form class="goal-form" (submit)="saveGoal($event)"><label>Objetivo del año <input name="km" type="number" inputmode="numeric" min="1" max="20000" [value]="s.goal()"> km</label><button class="button small">Guardar</button></form>
  </section>
</div>
<section class="block"><h2>Últimos entrenos</h2>@for(a of recent();track a.id){<rs-activity-row [activity]="a"/>}<a class="link" routerLink="/entrenos">Ver todos</a></section>`})
export class HomePage{
  readonly s=inject(SeasonService);readonly f=f;readonly kmFormat=(n:number)=>f.oneDecimal(n)+' km';
  readonly weeks=computed(()=>{const first=this.s.rows().map(a=>a.date).sort()[0]??this.s.today;return weeks(this.s.rows(),this.s.threshold(),this.s.today,Math.max(12,Math.floor(dayDifference(first,this.s.today)/7)+1));});readonly week=computed(()=>this.weeks().at(-1)!);
  readonly weekDates=computed(()=>this.weeks().map(w=>w.start));
  readonly weekLabels=computed(()=>this.weeks().map(w=>f.weekLabel(w.start)));
  readonly weekSeries=computed(()=>[{name:'Distancia',values:this.weeks().map(w=>w.km),area:true,dots:true}]);
    readonly streak=computed(()=>weekStreak(this.s.rows(),this.s.today));
  readonly next=computed(()=>this.s.races()[0]);
  days(d:string){return dayDifference(this.s.today,d);}
  readonly now=computed(()=>this.s.fitness().at(-1));readonly state=computed(()=>this.now()?formState(this.now()!):null);
  private readonly fit=computed(()=>this.s.fitness());
  readonly fitDates=computed(()=>this.fit().map(d=>d.date));
  readonly fitLabels=computed(()=>this.fit().map(d=>f.datedLabel(d.date)));
  readonly fitSeries=computed(()=>[{name:'Forma física',values:this.fit().map(d=>d.fitness),area:true}]);
    readonly perWeek=computed(()=>Math.max(0,this.s.goal()-this.s.thisYear().distanceKm)/Math.max(1,(dayDifference(this.s.today,this.s.year+'-12-31')+1)/7));
  readonly recent=computed(()=>[...this.s.rows()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4));
  readonly onThisDay=computed(()=>this.s.rows().filter(a=>a.type==='running'&&a.date.slice(5)===this.s.today.slice(5)&&a.date<this.s.today).sort((a,b)=>b.date.localeCompare(a.date)));
  readonly pace=computed(()=>this.s.thisYear().distanceKm-this.s.goal()*(dayDifference(this.s.year+'-01-01',this.s.today)+1)/365);
  saveGoal(e:Event){e.preventDefault();this.s.setGoal(Number(new FormData(e.target as HTMLFormElement).get('km')));}
  readonly news=computed(()=>newsFor(this.s.rows(),this.s.today,this.s.goal(),this.s.shoes()));
  abs(n:number){return Math.abs(n);}
  cap(n:number){return Math.max(0,Math.min(100,n));}
}
