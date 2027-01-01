import {Component,computed,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {dayDifference} from '../domain/metrics';
import {HALF,formState,predict,predictRace,weekStreak,weeks} from '../domain/training';
import {JourneyComponent} from '../ui/journey.component';
import * as f from '../domain/format';
import {ChartComponent} from '../ui/chart.component';
import {ActivityRowComponent} from '../ui/activity-row.component';
@Component({standalone:true,imports:[RouterLink,ChartComponent,ActivityRowComponent,JourneyComponent],template:`
<div class="split">
  <section class="block">
    <h1>Esta semana</h1>
    <dl class="figures big"><div><dt>Distancia</dt><dd>{{f.km(week().km)}}<small> km</small></dd></div><div><dt>Tiempo</dt><dd>{{f.hours(week().sec)}}</dd></div><div><dt>Carreras</dt><dd>{{week().sessions}}</dd></div></dl>
    <h2 class="minor">Últimas 12 semanas</h2>
    <rs-chart label="Kilómetros por semana" [labels]="weekLabels()" [series]="weekSeries()" [axis]="weekAxis()" [format]="kmFormat" [height]="190"/>
    @if(streak()>1){<p class="note">Llevas <b>{{streak()}} semanas seguidas</b> saliendo a correr.</p>}
  </section>
  @if(next();as r){<section class="block next-race">
    <h2>Próxima carrera</h2>
    <a routerLink="/carreras" class="countdown"><strong>{{days(r.date!)}}</strong><span>{{days(r.date!)===1?'día':'días'}} para<br><b>{{r.name}}</b></span></a>
    <p>{{f.fullDate(r.date!)}}@if(r.dateStatus==='estimated'){ (fecha prevista)}</p>
    <ul class="plain-rows">@for(d of r.distances;track d.distanceKm){<li><span>{{f.distanceLabel(d.distanceKm)}}@if(d.elevationM){, {{d.elevationM}} m de subida}</span><span>@if(time(r,d);as t){hoy harías unos <b>{{f.duration(f.round(t,10))}}</b>}@else{sin estimación}</span></li>}</ul>
    <a class="link" routerLink="/carreras">Ver las {{s.races().length}} carreras</a>
  </section>}
</div>
<section class="block"><h2>Tu viaje</h2><rs-journey [km]="total()"/><a class="link" routerLink="/resumen">Ver tu año en resumen</a></section>
@if(onThisDay().length){<section class="block"><h2>Tal día como hoy</h2>@for(a of onThisDay();track a.id){<rs-activity-row [activity]="a"/>}</section>}
<div class="split">
  @if(now();as d){<section class="block">
    <h2>Forma: {{state()!.label.toLowerCase()}}</h2><p class="lead">{{state()!.text}}</p>
    <rs-chart label="Forma de las últimas ocho semanas" [labels]="fitLabels()" [series]="fitSeries()" [axis]="fitAxis()" [height]="170"/>
    <p class="note">La forma es tu carga media de seis semanas. Más alta significa más entreno acumulado. En Progreso tienes los niveles y cuándo frenar.</p>
    <a class="link" routerLink="/progreso">Ver todo el progreso</a>
  </section>}
  <section class="block">
    <h2>Lo que harías hoy</h2><p class="lead">Estimación con tu mejor esfuerzo de los últimos seis meses.</p>
    <table class="ledger"><tbody>@for(p of predictions();track p.km){<tr><th scope="row">{{f.distanceLabel(p.km)}}</th><td class="num">{{f.duration(p.sec)}}</td><td>{{f.pace(p.sec/p.km)}} /km</td></tr>}</tbody></table>
    <a class="link" routerLink="/marcas">Ver tus marcas</a>
    <h2 class="gap">Objetivo {{s.year}}</h2>
    <div class="goal"><p><strong>{{f.integer(s.thisYear().distanceKm)}}</strong> de {{f.integer(s.goal())}} km</p><div class="meter" aria-hidden="true"><i [style.width.%]="cap(s.thisYear().distanceKm/s.goal()*100)"></i></div>
    <p class="note">Vas <b>{{f.integer(abs(pace()))}} km {{pace()>=0?'por delante':'por detrás'}}</b> del ritmo necesario.</p>
    <p class="note">{{f.km(perWeek())}} km por semana bastan para llegar. En {{s.year-1}} hiciste {{f.integer(s.lastYear().distanceKm)}} km.</p></div>
  </section>
</div>
<section class="block"><h2>Últimos entrenos</h2>@for(a of recent();track a.id){<rs-activity-row [activity]="a"/>}<a class="link" routerLink="/entrenos">Ver todos</a></section>`})
export class HomePage{
  readonly s=inject(SeasonService);readonly f=f;readonly kmFormat=(n:number)=>f.oneDecimal(n)+' km';
  readonly weeks=computed(()=>weeks(this.s.rows(),this.s.threshold(),this.s.today,12));readonly week=computed(()=>this.weeks()[11]);
  readonly weekLabels=computed(()=>this.weeks().map(w=>f.weekLabel(w.start)));
  readonly weekSeries=computed(()=>[{name:'Distancia',values:this.weeks().map(w=>w.km),area:true,dots:true}]);
  readonly weekAxis=computed(()=>f.monthAxis(this.weeks().map(w=>w.start)));
  readonly streak=computed(()=>weekStreak(this.s.rows(),this.s.today));
  readonly next=computed(()=>this.s.races()[0]);
  days(d:string){return dayDifference(this.s.today,d);}
  time(r:Parameters<typeof predictRace>[1],d:Parameters<typeof predictRace>[2]){return predictRace(this.s.rows(),r,d,this.s.today);}
  readonly now=computed(()=>this.s.fitness().at(-1));readonly state=computed(()=>this.now()?formState(this.now()!):null);
  private readonly fit=computed(()=>this.s.fitness().slice(-56));
  readonly fitLabels=computed(()=>this.fit().map(d=>f.datedLabel(d.date)));
  readonly fitSeries=computed(()=>[{name:'Forma física',values:this.fit().map(d=>d.fitness),area:true}]);
  readonly fitAxis=computed(()=>f.monthAxis(this.fit().map(d=>d.date)));
  readonly predictions=computed(()=>[5,10,HALF].flatMap(km=>{const p=predict(this.s.rows(),km,this.s.today);return p?[{km,sec:p.durationSec}]:[];}));
  readonly perWeek=computed(()=>Math.max(0,this.s.goal()-this.s.thisYear().distanceKm)/Math.max(1,(dayDifference(this.s.today,this.s.year+'-12-31')+1)/7));
  readonly recent=computed(()=>[...this.s.rows()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4));
  readonly total=computed(()=>this.s.rows().reduce((t,a)=>t+(a.type==='running'?a.distanceKm??0:0),0));
  readonly onThisDay=computed(()=>this.s.rows().filter(a=>a.type==='running'&&a.date.slice(5)===this.s.today.slice(5)&&a.date<this.s.today).sort((a,b)=>b.date.localeCompare(a.date)));
  readonly pace=computed(()=>this.s.thisYear().distanceKm-this.s.goal()*(dayDifference(this.s.year+'-01-01',this.s.today)+1)/365);
  abs(n:number){return Math.abs(n);}
  cap(n:number){return Math.max(0,Math.min(100,n));}
}
