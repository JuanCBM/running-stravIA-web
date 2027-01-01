import {Component,computed,inject,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {dayDifference} from '../domain/metrics';
import {editions,raceResult} from '../domain/training';
import {SwipeDirective} from '../ui/swipe.directive';
import {raceSlug} from '../domain/news';
import {PrepareComponent} from '../ui/prepare.component';
import * as f from '../domain/format';
@Component({standalone:true,imports:[RouterLink,PrepareComponent,SwipeDirective],template:`
<h1>Carreras</h1>
<div class="page" (rsSwipe)="slide($event)">
<div class="seg view" role="group" aria-label="Vista"><button type="button" [attr.aria-pressed]="view()==='done'" (click)="view.set('done')">Corridas</button><button type="button" [attr.aria-pressed]="view()==='next'" (click)="view.set('next')">Próximas</button><button type="button" [attr.aria-pressed]="view()==='prep'" (click)="view.set('prep')">Preparar</button></div>
@if(view()==='prep'){<rs-prepare/>}
@if(view()==='done'){
@if(all().length){
<dl class="tiles"><div><dt>Carreras</dt><dd>{{all().length}}</dd></div><div><dt>Medias</dt><dd>{{halves()}}</dd></div><div><dt>Km compitiendo</dt><dd>{{f.integer(totalKm())}}</dd></div></dl>
<section class="block"><h2>Resultados</h2>
  <div class="race-filters">
    <label class="field">Año<select (change)="year.set($any($event.target).value)"><option value="">Todos</option>@for(y of years();track y){<option [value]="y" [selected]="y===year()">{{y}}</option>}</select></label>
    <label class="field">Lugar<select (change)="place.set($any($event.target).value)"><option value="">Todos</option>@for(p of places();track p.name){<option [value]="p.name">{{p.name}}</option>}</select></label>
    <label class="field">Distancia<select (change)="band.set($any($event.target).value)"><option value="">Todas</option><option value="s">Hasta 7 km</option><option value="m">De 7 a 18 km</option><option value="l">Más de 18 km</option></select></label>
  </div>
  <div class="race-tools"><div class="seg" role="group" aria-label="Formato"><button type="button" [attr.aria-pressed]="!table()" (click)="table.set(false)">Dorsales</button><button type="button" [attr.aria-pressed]="table()" (click)="table.set(true)">Tabla</button></div>
    <select aria-label="Ordenar" (change)="sortBy($any($event.target).value)"><option value="date:-1">Recientes</option><option value="date:1">Antiguas</option><option value="pace:1">Más rápidas</option><option value="km:-1">Más largas</option><option value="climb:-1">Más desnivel</option></select></div>
  <p class="note" aria-live="polite">{{rows().length}} de {{all().length}} carreras.</p>
  @if(!table()){<ul class="bibs">@for(r of rows().slice(0,bibs());track r.id){<li><a [routerLink]="['/carreras',slug(r.name)]"><span class="bib-top">{{r.date.slice(8)}} {{f.monthName(r.date).slice(0,3)}} {{r.date.slice(0,4)}}@if(r.place){ en {{r.place}}}</span><b class="bib-time">{{r.sec===null?'—':f.duration(r.sec)}}</b><span class="bib-name">{{r.name}}</span><span class="bib-data">{{r.km===null?'—':f.oneDecimal(r.km)+' km'}}<i>{{r.pace===null?'':f.pace(r.pace)+' /km'}}</i><i>{{r.climb===null?'':'+'+f.integer(r.climb)+' m'}}</i></span>@if(r.times>1){<span class="bib-times">La has corrido {{r.times}} veces</span>}</a></li>}@empty{<li>Ninguna carrera con esos filtros.</li>}</ul>
  @if(bibs()<rows().length){<button type="button" class="button secondary" (click)="bibs.set(bibs()+6)">Ver más carreras</button>}}
  @else{
  <div class="race-scroll"><table class="race-table">
    <thead><tr>@for(c of columns;track c.key){<th scope="col" [attr.aria-sort]="sort().key===c.key?(sort().dir===1?'ascending':'descending'):null"><button type="button" (click)="order(c.key)">{{c.label}}<span aria-hidden="true">{{sort().key===c.key?(sort().dir===1?' ↑':' ↓'):''}}</span></button></th>}</tr></thead>
    <tbody>@for(r of rows();track r.id){<tr>
      <th scope="row"><a [routerLink]="['/carreras',slug(r.name)]">{{r.name}}</a></th>
      <td>{{r.date.slice(8)}} {{f.monthName(r.date).slice(0,3)}} {{r.date.slice(2,4)}}</td>
      <td class="n">{{r.km===null?'—':f.oneDecimal(r.km)}}</td>
      <td class="n"><b>{{r.sec===null?'—':f.duration(r.sec)}}</b></td>
      <td class="n">{{r.pace===null?'—':f.pace(r.pace)}}</td>
      <td class="n">{{r.climb===null?'—':f.integer(r.climb)+' m'}}</td>
      <td>{{r.place||'—'}}</td></tr>}
      @empty{<tr><td [attr.colspan]="columns.length">Ninguna carrera con esos filtros.</td></tr>}</tbody>
  </table></div>}
</section>
<section class="block"><h2>En qué meses compites</h2>
  <div class="heat" role="table" aria-label="Carreras por mes y año">
    <div class="heat-row head-row" role="row"><span></span>@for(m of 'EFMAMJJASOND'.split('');track $index){<span role="columnheader">{{m}}</span>}</div>
    @for(r of heat();track r.year){<div class="heat-row" role="row"><button type="button" [attr.aria-pressed]="year()===r.year" (click)="pick(r.year)">{{r.year}}</button>@for(c of r.months;track $index){<i role="cell" [class]="'h'+(c>3?3:c)" [attr.aria-label]="monthNames[$index]+': '+c">{{c||''}}</i>}</div>}
  </div>
  <p class="note">Toca un año para verlo en la tabla.</p>
</section>
@if(places().length){<section class="block"><h2>Dónde compites</h2>
  <ol class="places">@for(p of places();track p.name){<li><span>{{p.name}}</span><span class="place-track" aria-hidden="true"><i [style.width.%]="p.width"></i></span><b>{{p.n}}</b></li>}</ol>
</section>}
}@else{<p>Todavía no hay carreras guardadas.</p>}
}@if(view()==='next'){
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
      <ul class="plain-rows">@for(d of r.distances;track d.km){<li><span>{{f.distanceLabel(d.km)}}</span><span>@if(d.climb){{{d.climb}} m de subida}</span></li>}</ul>
      @if(r.past.length){<h3>Tus tiempos</h3><ul class="plain-rows">@for(l of r.past;track l.activity.id){<li><span>{{l.activity.date.slice(0,4)}}@if(l.distanceKm){, {{f.number(f.round(l.distanceKm,.01))}} km}</span><a [routerLink]="['/entrenos',l.activity.id]"><b>{{f.duration(l.durationSec)}}</b></a></li>}</ul>}
    </div>
  </li>}</ol>

}@else{<p>No hay carreras próximas guardadas.</p>}
}</div>`})
export class RacesPage{
  readonly s=inject(SeasonService);readonly f=f;
  readonly list=computed(()=>this.s.races().map(race=>({race,day:Number(race.date!.slice(8)),days:dayDifference(this.s.today,race.date!),pos:dayDifference(this.s.year+'-01-01',race.date!)/3.65,past:editions(race,this.s.rows()),
    distances:race.distances.map(d=>({km:d.distanceKm,climb:d.elevationM}))})));
  readonly view=signal<'done'|'next'|'prep'>('done');readonly year=signal('');
  readonly monthNames=Array.from({length:12},(_,i)=>f.monthName('2000-'+String(i+1).padStart(2,'0')+'-01'));
  readonly all=computed(()=>this.s.rows().filter(a=>a.race).sort((a,b)=>b.date.localeCompare(a.date)).map(raceResult));
  readonly halves=computed(()=>this.all().filter(r=>(r.distanceKm??0)>=21).length);
  readonly totalKm=computed(()=>this.all().reduce((n,r)=>n+(r.distanceKm??0),0));
  readonly years=computed(()=>[...new Set(this.all().map(r=>r.activity.date.slice(0,4)))]);
  readonly heat=computed(()=>this.years().map(year=>({year,months:this.monthNames.map((_,i)=>this.all().filter(r=>r.activity.date.startsWith(year+'-'+String(i+1).padStart(2,'0'))).length)})));
  readonly places=computed(()=>{const m=new Map<string,number>();for(const r of this.all()){const p=r.activity.race!.place;if(p)m.set(p,(m.get(p)??0)+1);}
    const rows=[...m].sort((a,b)=>b[1]-a[1]),max=rows[0]?.[1]??1;return rows.map(([name,n])=>({name,n,width:n/max*100}));});
  readonly place=signal('');readonly band=signal('');
  readonly columns=[{key:'name',label:'Carrera'},{key:'date',label:'Fecha'},{key:'km',label:'Km'},{key:'sec',label:'Tiempo'},{key:'pace',label:'Ritmo'},{key:'climb',label:'Desnivel'},{key:'place',label:'Lugar'}] as const;
  readonly sort=signal<{key:'name'|'date'|'km'|'sec'|'pace'|'climb'|'place';dir:1|-1}>({key:'date',dir:-1});
  order(key:'name'|'date'|'km'|'sec'|'pace'|'climb'|'place'){this.sort.update(s=>({key,dir:s.key===key?(s.dir===1?-1:1):(key==='date'||key==='km'||key==='climb'?-1:1)}));}
  readonly rows=computed(()=>{const {key,dir}=this.sort(),b=this.band();
    return this.all().map(r=>({id:r.activity.id,name:r.activity.race!.name,date:r.activity.date,place:r.activity.race!.place??'',km:r.distanceKm,sec:r.durationSec,pace:r.distanceKm&&r.durationSec?r.durationSec/r.distanceKm:null,climb:r.activity.elevationM,times:this.all().filter(x=>x.activity.race!.name===r.activity.race!.name).length}))
      .filter(r=>(!this.year()||r.date.startsWith(this.year()))&&(!this.place()||r.place===this.place())&&(!b||(r.km!==null&&(b==='s'?r.km<7:b==='m'?r.km>=7&&r.km<=18:r.km>18))))
      .sort((x,y)=>{const i=x[key],j=y[key];if(i===j)return 0;if(i===null||i==='')return 1;if(j===null||j==='')return -1;return (typeof i==='string'?i.localeCompare(j as string,'es'):i-(j as number))*dir;});
  });
  readonly slug=raceSlug;readonly table=signal(false);readonly bibs=signal(6);
  sortBy(v:string){const [key,dir]=v.split(':');this.sort.set({key:key as 'date'|'pace'|'km'|'climb',dir:dir==='1'?1:-1});}
  slide(d:number){const v=['done','next','prep'] as const,i=v.indexOf(this.view())+d;if(v[i])this.view.set(v[i]);}
  pick(y:string){this.year.set(this.year()===y?'':y);}
  /** Tramo de tres o más carreras separadas por 16 días como mucho. */
  readonly cluster=computed(()=>{
    const d=this.list().map(r=>r.race.date!);let best:string[]=[],run:string[]=[];
    for(const x of d){run=run.length&&dayDifference(run[run.length-1],x)<=16?[...run,x]:[x];if(run.length>best.length)best=run;}
    return best.length>=3?{n:best.length,from:best[0],to:best[best.length-1],days:dayDifference(best[0],best[best.length-1])+1}:null;
  });
}
