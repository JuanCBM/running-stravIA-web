import {Component,computed,inject,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {dayDifference} from '../domain/metrics';
import {editions,predictRace,raceResult} from '../domain/training';
import * as f from '../domain/format';
@Component({standalone:true,imports:[RouterLink],template:`
<h1>Carreras</h1>
<div class="seg view" role="group" aria-label="Vista"><button type="button" [attr.aria-pressed]="view()==='done'" (click)="view.set('done')">Corridas</button><button type="button" [attr.aria-pressed]="view()==='next'" (click)="view.set('next')">Próximas</button></div>
@if(view()==='done'){
@if(all().length){
<dl class="tiles"><div><dt>Carreras</dt><dd>{{all().length}}</dd></div><div><dt>Medias</dt><dd>{{halves()}}</dd></div><div><dt>Km compitiendo</dt><dd>{{f.integer(totalKm())}}</dd></div></dl>
<section class="block"><h2>En qué meses compites</h2>
  <div class="heat" role="table" aria-label="Carreras por mes y año">
    <div class="heat-row head-row" role="row"><span></span>@for(m of 'EFMAMJJASOND'.split('');track $index){<span role="columnheader">{{m}}</span>}</div>
    @for(r of heat();track r.year){<div class="heat-row" role="row"><button type="button" [attr.aria-pressed]="year()===r.year" (click)="pick(r.year)">{{r.year}}</button>@for(c of r.months;track $index){<i role="cell" [class]="'h'+(c>3?3:c)" [attr.aria-label]="monthNames[$index]+': '+c">{{c||''}}</i>}</div>}
  </div>
  <p class="note">Toca un año para filtrar la tabla.</p>
</section>
<section class="block"><h2>Resultados{{year()?' de '+year():''}}</h2>
  @if(year()){<button type="button" class="text-button" (click)="year.set('')">Ver todos los años</button>}
  @for(g of table();track g.year){
    <table class="results"><caption>{{g.year}}<small>{{g.items.length}} {{g.items.length===1?'carrera':'carreras'}}</small></caption>
      <thead><tr><th>Fecha</th><th>Carrera</th><th>Km</th><th>Tiempo</th></tr></thead>
      <tbody>@for(l of g.items;track l.activity.id){<tr>
        <td class="when"><b>{{l.activity.date.slice(8)}}</b>{{f.monthName(l.activity.date).slice(0,3)}}</td>
        <th scope="row"><a [routerLink]="['/entrenos',l.activity.id]">{{l.activity.race!.name}}</a>@if(l.activity.race!.place){<small>{{l.activity.race!.place}}</small>}</th>
        <td class="num">{{l.distanceKm?f.oneDecimal(l.distanceKm):'—'}}</td>
        <td class="num">{{f.duration(l.durationSec)}}@if(l.distanceKm&&l.durationSec){<small>{{f.pace(l.durationSec/l.distanceKm)}} /km</small>}</td></tr>}</tbody>
    </table>}
</section>
@if(places().length){<section class="block"><h2>Dónde compites</h2>
  <ol class="places">@for(p of places();track p.name){<li><span>{{p.name}}</span><span class="place-track" aria-hidden="true"><i [style.width.%]="p.width"></i></span><b>{{p.n}}</b></li>}</ol>
</section>}
}@else{<p>Todavía no hay carreras guardadas.</p>}
}@else{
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
}`})
export class RacesPage{
  readonly s=inject(SeasonService);readonly f=f;
  readonly list=computed(()=>this.s.races().map(race=>({race,day:Number(race.date!.slice(8)),days:dayDifference(this.s.today,race.date!),pos:dayDifference(this.s.year+'-01-01',race.date!)/3.65,past:editions(race,this.s.rows()),
    distances:race.distances.map(d=>({km:d.distanceKm,climb:d.elevationM,sec:predictRace(this.s.rows(),race,d,this.s.today)}))})));
  readonly view=signal<'done'|'next'>('done');readonly year=signal('');
  readonly monthNames=Array.from({length:12},(_,i)=>f.monthName('2000-'+String(i+1).padStart(2,'0')+'-01'));
  readonly all=computed(()=>this.s.rows().filter(a=>a.race).sort((a,b)=>b.date.localeCompare(a.date)).map(raceResult));
  readonly halves=computed(()=>this.all().filter(r=>(r.distanceKm??0)>=21).length);
  readonly totalKm=computed(()=>this.all().reduce((n,r)=>n+(r.distanceKm??0),0));
  private readonly years=computed(()=>[...new Set(this.all().map(r=>r.activity.date.slice(0,4)))]);
  readonly heat=computed(()=>this.years().map(year=>({year,months:this.monthNames.map((_,i)=>this.all().filter(r=>r.activity.date.startsWith(year+'-'+String(i+1).padStart(2,'0'))).length)})));
  readonly table=computed(()=>this.years().filter(y=>!this.year()||y===this.year()).map(year=>({year,items:this.all().filter(r=>r.activity.date.startsWith(year))})));
  readonly places=computed(()=>{const m=new Map<string,number>();for(const r of this.all()){const p=r.activity.race!.place;if(p)m.set(p,(m.get(p)??0)+1);}
    const rows=[...m].sort((a,b)=>b[1]-a[1]),max=rows[0]?.[1]??1;return rows.map(([name,n])=>({name,n,width:n/max*100}));});
  pick(y:string){this.year.set(this.year()===y?'':y);}
  /** Tramo de tres o más carreras separadas por 16 días como mucho. */
  readonly cluster=computed(()=>{
    const d=this.list().map(r=>r.race.date!);let best:string[]=[],run:string[]=[];
    for(const x of d){run=run.length&&dayDifference(run[run.length-1],x)<=16?[...run,x]:[x];if(run.length>best.length)best=run;}
    return best.length>=3?{n:best.length,from:best[0],to:best[best.length-1],days:dayDifference(best[0],best[best.length-1])+1}:null;
  });
}
