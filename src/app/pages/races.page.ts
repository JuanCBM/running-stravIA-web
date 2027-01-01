import {Component,computed,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {dayDifference} from '../domain/metrics';
import {editions,predictRace,raceResult} from '../domain/training';
import * as f from '../domain/format';
@Component({standalone:true,imports:[RouterLink],template:`
<h1>Carreras {{s.year}}</h1>
@if(list().length){
<section class="block"><h2 class="sr">La temporada de un vistazo</h2>
  <div class="season" role="img" [attr.aria-label]="list().length+' carreras entre '+f.fullDate(list()[0].race.date!)+' y '+f.fullDate(list()[list().length-1].race.date!)">
    <div class="season-line">@for(r of list();track r.race.name){<i [class.est]="r.race.dateStatus==='estimated'" [class.next]="$index===0" [style.left.%]="r.pos"></i>}</div>
    <div class="season-months">@for(m of 'EFMAMJJASOND'.split('');track $index){<span>{{m}}</span>}</div>
  </div>
  <p class="note season-key"><i></i> fecha oficial <i class="est"></i> fecha prevista, aún por confirmar</p>
  @if(cluster();as c){<p class="lead"><b>{{c.n}} carreras en {{c.days}} días</b>, del {{f.datedLabel(c.from)}} al {{f.datedLabel(c.to)}}. Elige una o dos para ir a por tiempo y usa el resto de rodaje.</p>}
</section>
<ol class="races">@for(r of list();track r.race.name){
  <li [class.first]="$index===0">
    <div class="race-date"><strong>{{r.day}}</strong><span>{{f.monthName(r.race.date!)}}</span><span>{{r.race.date!.slice(0,4)}}</span></div>
    <div class="race-body"><h2>{{r.race.name}}</h2>
      <p>Faltan {{r.days}} días. {{r.race.kind==='trail'?'Montaña':'Asfalto o mixto'}}. @if(r.race.dateStatus==='estimated'){<span class="est-tag">Fecha prevista</span>}</p>
      <ul class="plain-rows">@for(d of r.distances;track d.km){<li><span>{{f.distanceLabel(d.km)}}@if(d.climb){, {{d.climb}} m de subida}</span><span>@if(d.sec){estimado <b>{{f.duration(f.round(d.sec,10))}}</b>, {{f.pace(d.sec/d.km)}} /km}@else{sin estimación}</span></li>}</ul>
      @if(r.past.length){<h3>Tus tiempos</h3><ul class="plain-rows">@for(l of r.past;track l.activity.id){<li><span>{{l.activity.date.slice(0,4)}}@if(l.distanceKm){, {{f.number(f.round(l.distanceKm,.01))}} km}</span><a [routerLink]="['/entrenos',l.activity.id]"><b>{{f.duration(l.durationSec)}}</b></a></li>}</ul>}
    </div>
  </li>}</ol>
<p class="note">Estimado: fórmula de Riegel sobre tu mejor esfuerzo de los últimos seis meses. En montaña, cada 100 m de subida cuentan como un kilómetro más. «Tus tiempos» son reales.</p>
}@else{<p>No hay carreras próximas guardadas.</p>}
@if(history().length){
<section class="block"><h2>Historial</h2><p class="note">{{total()}} carreras corridas.</p>
  @for(y of history();track y.year){<h3>{{y.year}} ({{y.items.length}})</h3>
    <ul class="plain-rows">@for(l of y.items;track l.activity.id){<li><span>{{f.datedLabel(l.activity.date)}}, {{l.activity.race!.name}}@if(l.distanceKm){, {{f.number(f.round(l.distanceKm,.01))}} km}</span><a [routerLink]="['/entrenos',l.activity.id]"><b>{{f.duration(l.durationSec)}}</b></a></li>}</ul>}
</section>}`})
export class RacesPage{
  readonly s=inject(SeasonService);readonly f=f;
  readonly list=computed(()=>this.s.races().map(race=>({race,day:Number(race.date!.slice(8)),days:dayDifference(this.s.today,race.date!),pos:dayDifference(this.s.year+'-01-01',race.date!)/3.65,past:editions(race,this.s.rows()),
    distances:race.distances.map(d=>({km:d.distanceKm,climb:d.elevationM,sec:predictRace(this.s.rows(),race,d,this.s.today)}))})));
  readonly history=computed(()=>{
    const years=new Map<string,ReturnType<typeof raceResult>[]>();
    for(const a of this.s.rows().filter(a=>a.race).sort((a,b)=>b.date.localeCompare(a.date))){const y=a.date.slice(0,4);years.set(y,[...(years.get(y)??[]),raceResult(a)]);}
    return [...years].map(([year,items])=>({year,items}));
  });
  readonly total=computed(()=>this.history().reduce((n,y)=>n+y.items.length,0));
  /** Tramo de tres o más carreras separadas por 16 días como mucho. */
  readonly cluster=computed(()=>{
    const d=this.list().map(r=>r.race.date!);let best:string[]=[],run:string[]=[];
    for(const x of d){run=run.length&&dayDifference(run[run.length-1],x)<=16?[...run,x]:[x];if(run.length>best.length)best=run;}
    return best.length>=3?{n:best.length,from:best[0],to:best[best.length-1],days:dayDifference(best[0],best[best.length-1])+1}:null;
  });
}
