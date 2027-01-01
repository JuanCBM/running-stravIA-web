import {Component,computed,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {addDays,dayDifference,summarize,within} from '../domain/metrics';
import {lastEdition,predictRace} from '../domain/training';
import type {PlannedRace} from '../domain/model';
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
  @if(cluster();as c){<p class="lead"><b>{{c.n}} carreras en {{c.days}} días</b>, del {{f.shortDate(c.from)}} al {{f.shortDate(c.to)}}. Elige una o dos para ir a por tiempo y usa el resto de rodaje.</p>}
</section>
<ol class="races">@for(r of list();track r.race.name){
  <li [class.first]="$index===0">
    <div class="race-date"><strong>{{r.day}}</strong><span>{{f.monthName(r.race.date!)}}</span></div>
    <div class="race-body"><h2>{{r.race.name}}</h2>
      <p>Faltan {{r.days}} días. {{r.race.kind==='trail'?'Montaña':'Asfalto o mixto'}}. @if(r.race.dateStatus==='estimated'){<span class="est-tag">Fecha prevista</span>}</p>
      <table class="ledger"><thead class="sr"><tr><th>Distancia</th><th>Tiempo estimado</th><th>Tirada larga</th></tr></thead><tbody>@for(d of r.distances;track d.km){<tr><th scope="row">{{f.distanceLabel(d.km)}}@if(d.climb){<small>{{d.climb}} m de subida</small>}</th><td class="num">{{d.sec?f.duration(f.round(d.sec,10)):'—'}}<small>{{d.sec?f.pace(d.sec/d.km)+' /km':'falta el desnivel'}}</small></td><td><span class="meter" aria-hidden="true"><i [style.width.%]="d.ready"></i></span><small>{{d.ready>=100?'distancia ya cubierta':'te faltan '+f.oneDecimal(d.km-longest())+' km'}}</small></td></tr>}</tbody></table>
      @if(r.last;as l){<p class="note">Tu última vez: <a [routerLink]="['/entrenos',l.activity.id]">{{f.duration(l.durationSec)}} el {{f.fullDate(l.activity.date)}}</a></p>}
    </div>
  </li>}</ol>
<section class="block"><h2>Cómo se calcula</h2><p class="note">El tiempo sale de tu mejor esfuerzo de los últimos seis meses. En montaña, cada 100 m de subida cuentan como un kilómetro más; en terreno técnico será más lento. La barra compara la distancia con tu tirada más larga de las últimas ocho semanas ({{f.oneDecimal(longest())}} km). Ahora haces {{f.oneDecimal(weekly())}} km por semana de media.</p></section>
}@else{<p>No hay carreras próximas guardadas.</p>}`})
export class RacesPage{
  readonly s=inject(SeasonService);readonly f=f;
  readonly longest=computed(()=>Math.max(0,...within(this.s.rows(),addDays(this.s.today,-56),this.s.today).filter(a=>a.type==='running').map(a=>a.distanceKm??0)));
  readonly weekly=computed(()=>summarize(within(this.s.rows(),addDays(this.s.today,-27),this.s.today)).distanceKm/4);
  readonly list=computed(()=>this.s.races().map(race=>({race,day:Number(race.date!.slice(8)),days:dayDifference(this.s.today,race.date!),pos:dayDifference(this.s.year+'-01-01',race.date!)/3.65,last:this.last(race),
    distances:race.distances.map(d=>({km:d.distanceKm,climb:d.elevationM,sec:predictRace(this.s.rows(),race,d,this.s.today),ready:Math.min(100,this.longest()/d.distanceKm*100)}))})));
  /** Tramo de tres o más carreras separadas por 16 días como mucho. */
  readonly cluster=computed(()=>{
    const d=this.list().map(r=>r.race.date!);let best:string[]=[],run:string[]=[];
    for(const x of d){run=run.length&&dayDifference(run[run.length-1],x)<=16?[...run,x]:[x];if(run.length>best.length)best=run;}
    return best.length>=3?{n:best.length,from:best[0],to:best[best.length-1],days:dayDifference(best[0],best[best.length-1])+1}:null;
  });
  private last(r:PlannedRace){return lastEdition(r,this.s.rows());}
}
