import {Component,computed,inject} from '@angular/core';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {toSignal} from '@angular/core/rxjs-interop';
import {SeasonService} from '../domain/season.service';
import {dayDifference} from '../domain/metrics';
import {raceHistory,raceSlug} from '../domain/news';
import * as f from '../domain/format';
import {BarsComponent} from '../ui/bars.component';
@Component({standalone:true,imports:[RouterLink,BarsComponent],template:`
<a class="back" routerLink="/carreras">Carreras</a>
@if(list().length){
<h1>{{name()}}</h1><p class="lead race-place">{{place()}}</p>
<dl class="tiles"><div><dt>{{list().length===1?'Edición corrida':'Ediciones corridas'}}</dt><dd>{{list().length}}</dd></div><div><dt>Mejor ritmo</dt><dd>{{f.pace(top())}}</dd></div><div><dt>Último tiempo</dt><dd>{{f.duration(list()[0].durationSec)}}</dd></div></dl>
@if(next();as e){<section class="block"><h2>Próxima edición</h2><p>{{f.fullDate(e.date!)}}@if(e.dateStatus==='estimated'){ (fecha prevista)}. Faltan {{days(e.date!)}} días.</p></section>}
<section class="block"><h2>Tus ediciones</h2><ol class="editions">@for(r of list();track r.activity.id){<li><a [routerLink]="['/entrenos',r.activity.id]">
  <span class="ed-year">{{r.activity.date.slice(0,4)}}<small>{{f.shortDate(r.activity.date)}}</small></span>
  <span class="ed-main"><b>{{f.duration(r.durationSec)}}</b><small>{{r.distanceKm===null?'':f.number(f.round(r.distanceKm,.01))+' km, '}}{{f.pace(r.pace)}} /km</small></span>
  <span class="ed-delta">@if(r.best){<i>Mejor ritmo</i>}@if(r.deltaSec!==null){<span [class.up]="r.deltaSec<0">{{change(r.deltaSec)}}</span>}@else if(r.deltaPace!==null){<span [class.up]="r.deltaPace<0">{{change(r.deltaPace)}} /km</span>}</span></a></li>}</ol>
  @if(list().length>1){<p class="note">La diferencia es con la edición anterior.@if(mixed()){ Si cambia la distancia, se compara el ritmo.}</p>}</section>
@if(list().length>1){<section class="block"><h2>Ritmo por edición</h2><rs-bars [bars]="bars()"/><p class="note">La barra más larga es la más rápida.</p></section>}
@if(splits();as s){<section class="block"><h2>Kilómetro a kilómetro</h2><table class="ledger compare"><thead><tr><th>Km</th>@for(y of s.heads;track $index){<th>{{y}}</th>}</tr></thead><tbody>@for(r of s.rows;track r.km){<tr><th scope="row">{{r.km}}</th>@for(c of r.cells;track $index){<td class="num" [class.best]="c.best">{{c.text}}</td>}</tr>}</tbody></table><p class="note">En color, el kilómetro más rápido. Solo salen las ediciones con parciales.</p></section>}
}@else{<h1>Carrera no encontrada</h1><p class="lead">No hay ninguna edición corrida con ese nombre.</p>}`})
export class RacePage{
  readonly s=inject(SeasonService);readonly f=f;private readonly route=inject(ActivatedRoute);
  private readonly params=toSignal(this.route.paramMap,{initialValue:this.route.snapshot.paramMap});
  readonly slug=computed(()=>this.params().get('slug')??'');
  readonly list=computed(()=>raceHistory(this.s.rows(),this.slug()));
  readonly name=computed(()=>this.list()[0].activity.race!.name);readonly place=computed(()=>this.list()[0].activity.race!.place??'');
  readonly top=computed(()=>{const p=this.list().flatMap(r=>r.pace===null?[]:[r.pace]);return p.length?Math.min(...p):null;});
  readonly next=computed(()=>this.s.races().find(e=>raceSlug(e.name)===this.slug()));
  days(d:string){return dayDifference(this.s.today,d);}
  change(n:number){return (n<0?'−':'+')+f.duration(Math.abs(n));}
  readonly mixed=computed(()=>this.list().some(r=>r.deltaPace!==null&&r.deltaSec===null));
  readonly bars=computed(()=>{const top=this.top()??1;return this.list().filter(r=>r.pace!==null).map(r=>({name:r.activity.date.slice(0,4),value:top/r.pace!,text:f.pace(r.pace)}));});
  readonly splits=computed(()=>{const l=this.list().filter(r=>r.activity.splits.length).slice(0,3);if(l.length<2)return null;
    const n=Math.max(...l.map(r=>r.activity.splits.length));
    return {heads:l.map(r=>r.activity.date.slice(0,4)),rows:Array.from({length:n},(_,i)=>{const p=l.map(r=>r.activity.splits[i]?.paceSecPerKm??null),b=Math.min(...p.map(x=>x??Infinity));return {km:i+1,cells:p.map(x=>({text:f.pace(x),best:x!==null&&x===b&&p.filter(y=>y!==null).length>1}))};})};});
}
