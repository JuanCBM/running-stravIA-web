import {Component,computed,inject,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {yearSummary} from '../domain/fun';
import * as f from '../domain/format';
import {SwipeDirective} from '../ui/swipe.directive';
import {JourneyComponent} from '../ui/journey.component';
@Component({standalone:true,imports:[RouterLink,JourneyComponent,SwipeDirective],template:`
<a class="back" routerLink="/">Inicio</a>
<div class="wrapped">
  <div class="head"><h1>Tu {{year()}}</h1><select aria-label="Año del resumen" (change)="year.set($any($event.target).value)">@for(y of years();track y){<option [value]="y" [selected]="y===year()">{{y}}</option>}</select></div>
  <rs-journey [km]="d().distanceKm" [label]="'en '+year()"/>
  <dl class="wrapped-grid">@for(x of items();track x.name){<div><dt>{{x.name}}</dt><dd>{{x.value}}</dd></div>}</dl>
  <button type="button" class="button" (click)="story.set(0)">Ver como historias</button> <button type="button" class="button secondary" (click)="share()">Compartir</button><p class="note" aria-live="polite">{{message()}}</p>
</div>
@if(story()!==null){<div class="story" role="dialog" aria-modal="true" [attr.aria-label]="'Tu '+year()" (rsSwipe)="step($event)" (keydown.escape)="story.set(null)">
  <div class="story-bars">@for(x of slides();track x.name){<i [class.on]="$index<=story()!"></i>}</div>
  <button type="button" class="story-close" aria-label="Cerrar" (click)="story.set(null)">✕</button>
  <button type="button" class="story-body" aria-label="Siguiente" (click)="step(1)">@if(slides()[story()!];as x){<span>{{x.name}}</span><strong>{{x.value}}</strong><small>Tu {{year()}}</small>}</button>
  <div class="story-foot"><button type="button" [disabled]="story()===0" (click)="step(-1)">Anterior</button><button type="button" (click)="share()">Compartir</button></div>
</div>}`})
export class SummaryPage{
  readonly s=inject(SeasonService);
  readonly years=computed(()=>[...new Set(this.s.rows().filter(a=>a.type==='running').map(a=>a.date.slice(0,4)))].sort().reverse());
  readonly year=signal(String(this.s.today.slice(5,7)==='01'?this.s.year-1:this.s.year));
  readonly d=computed(()=>yearSummary(this.s.rows(),this.year()));
  readonly message=signal('');
  readonly items=computed(()=>{const d=this.d();return [
    {name:'Salidas',value:f.integer(d.sessions)},{name:'Horas corriendo',value:f.integer(d.durationSec/3600)},{name:'Días activos',value:f.integer(d.days)},
    {name:'Desnivel',value:f.integer(d.elevationM)+' m'},{name:'Más larga',value:f.oneDecimal(d.longest)+' km'},{name:'Ritmo medio',value:f.pace(d.paceSecPerKm)},
    {name:'Carreras',value:f.integer(d.races)},{name:'Semanas seguidas',value:f.integer(d.streak)},
    {name:'Mejor mes',value:d.month?f.monthName(d.month[0]+'-01'):'—'},{name:'Otros deportes',value:f.integer(d.other)}];});
  readonly story=signal<number|null>(null);
  readonly slides=computed(()=>[{name:'Kilómetros',value:this.fmt(this.d().distanceKm)},...this.items()]);
  private fmt(n:number){return f.integer(n);}
  step(d:number){const i=(this.story()??0)+d;this.story.set(i<0?0:i>=this.slides().length?null:i);}
  async share(){const d=this.d(),text='Mi '+this.year()+' corriendo: '+f.integer(d.distanceKm)+' km, '+d.sessions+' salidas y '+d.races+' carreras. '+location.href;
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);this.message.set('Copiado al portapapeles.');}}catch{}}
}
