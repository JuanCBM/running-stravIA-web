import {Component,computed,inject,signal} from '@angular/core';
import {SeasonService} from '../domain/season.service';
import {calendarMonths,monthStart,nextMonth} from '../domain/metrics';
import * as f from '../domain/format';
import {IconComponent} from '../ui/icon.component';
import {SubnavComponent} from '../ui/subnav.component';
import {ActivityRowComponent} from '../ui/activity-row.component';
import {SwipeDirective} from '../ui/swipe.directive';
@Component({standalone:true,imports:[IconComponent,SubnavComponent,ActivityRowComponent,SwipeDirective],template:`
<h1>Entrenos</h1><rs-subnav/>
<div class="block month" (rsSwipe)="move($event)">
  <div class="month-head"><button class="icon-button" aria-label="Mes anterior" [disabled]="month()<=first()" (click)="move(-1)"><rs-icon name="left"/></button><h2>{{f.monthName(month())}} {{month().slice(0,4)}}</h2><button class="icon-button" aria-label="Mes siguiente" [disabled]="month()>=last" (click)="move(1)"><rs-icon name="right"/></button></div>
  @if(data();as m){<p class="note">{{f.oneDecimal(m.summary.distanceKm)}} km corriendo. Desliza para cambiar de mes.</p>
  <div class="days week-head" aria-hidden="true">@for(d of 'LMXJVSD'.split('');track $index){<span>{{d}}</span>}</div>
  <div class="days">@for(d of m.days;track d.date){<button type="button" [class]="'day k'+level(d.km,d.activities)+' '+sport(d.date)" [style.grid-column-start]="$first?m.offset+1:null" [disabled]="!d.activities" [attr.aria-pressed]="day()===d.date" [attr.aria-label]="f.fullDate(d.date)+': '+(d.activities?d.activities+' sesiones, '+f.number(d.km)+' km corriendo':'sin sesiones')" (click)="day.set(d.date)">{{d.day}}</button>}</div>}
  <p class="note legend"><span class="t-running">Carrera</span><span class="t-cycling">Bici</span><span class="t-strength">Fuerza</span><span class="t-walking">Caminata</span></p>
</div>
@if(day();as d){<section class="block" aria-live="polite"><h2>{{f.fullDate(d)}}</h2>@for(a of picked();track a.id){<rs-activity-row [activity]="a"/>}</section>}`})
export class CalendarPage{
  readonly s=inject(SeasonService);readonly f=f;readonly last=monthStart(this.s.today);
  readonly first=computed(()=>monthStart(this.s.rows().map(a=>a.date).sort()[0]??this.s.today));
  readonly month=signal(this.last);readonly day=signal<string|null>(null);
  readonly data=computed(()=>calendarMonths(Number(this.month().slice(0,4)),this.s.rows()).find(m=>m.start===this.month()));
  readonly picked=computed(()=>this.s.rows().filter(a=>a.date===this.day()));
  move(n:number){const m=n>0?nextMonth(this.month()):nextMonth(this.month(),-1);if(m>=this.first()&&m<=this.last){this.month.set(m);this.day.set(null);}}
  sport(date:string){const t=this.s.rows().filter(a=>a.date===date);return t.length&&!t.some(a=>a.type==='running')?'o-'+t[0].type:'';}
  level(km:number,n:number){return !n?'x':km<=0?0:km<6?1:km<9?2:km<13?3:4;}
}
