import {Component,computed,inject,signal} from '@angular/core';
import {SeasonService} from '../domain/season.service';
import {calendarMonths,monthStart} from '../domain/metrics';
import * as f from '../domain/format';
import {IconComponent} from '../ui/icon.component';
import {SubnavComponent} from '../ui/subnav.component';
import {ActivityRowComponent} from '../ui/activity-row.component';
@Component({standalone:true,imports:[IconComponent,SubnavComponent,ActivityRowComponent],template:`
<h1>Entrenos</h1><rs-subnav/>
<div class="year-pick"><button class="icon-button" aria-label="Año anterior" [disabled]="year()<=min()" (click)="set(-1)"><rs-icon name="left"/></button><h2>{{year()}}</h2><button class="icon-button" aria-label="Año siguiente" [disabled]="year()>=s.year" (click)="set(1)"><rs-icon name="right"/></button></div>
<div class="calendar">@for(m of months();track m.start){<section><h3>{{f.monthName(m.start)}}<small>{{f.integer(m.summary.distanceKm)}} km</small></h3>
  <div class="days">@for(d of m.days;track d.date){<button type="button" [class]="'day k'+level(d.km,d.activities)" [style.grid-column-start]="$first?m.offset+1:null" [disabled]="!d.activities" [attr.aria-pressed]="day()===d.date" [attr.aria-label]="f.fullDate(d.date)+': '+(d.activities?d.activities+' sesiones, '+f.number(d.km)+' km corriendo':'sin sesiones')" (click)="day.set(d.date)">{{d.day}}</button>}</div></section>}</div>
<p class="note scale">Menos <i class="k1"></i><i class="k2"></i><i class="k3"></i><i class="k4"></i> más kilómetros <i class="k0"></i> otro deporte</p>
<section class="block" aria-live="polite">@if(day();as d){<h2>{{f.fullDate(d)}}</h2>@for(a of picked();track a.id){<rs-activity-row [activity]="a"/>}}</section>`})
export class CalendarPage{
  readonly s=inject(SeasonService);readonly f=f;
  readonly min=computed(()=>Number((this.s.rows().map(a=>a.date).sort()[0]??String(this.s.year)).slice(0,4)));
  private readonly chosen=signal<number|null>(null);
  readonly latest=computed(()=>this.s.rows().map(a=>a.date).sort().at(-1)??this.s.today);
  readonly year=computed(()=>this.chosen()??Number(this.latest().slice(0,4)));readonly day=signal<string|null>(null);
  readonly months=computed(()=>{const first=this.s.rows().map(a=>a.date).sort()[0]??this.s.today;return calendarMonths(this.year(),this.s.rows()).filter(m=>m.start<=this.s.today&&m.start>=monthStart(first)).reverse();});
  readonly picked=computed(()=>this.s.rows().filter(a=>a.date===this.day()));
  set(n:number){this.chosen.set(this.year()+n);this.day.set(null);}
  level(km:number,n:number){return !n?'x':km<=0?0:km<6?1:km<9?2:km<13?3:4;}
}
