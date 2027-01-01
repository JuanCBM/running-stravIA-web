import {Component,computed,inject,input,output} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SeasonService} from '../domain/season.service';
import {addDays,nextMonth,within} from '../domain/metrics';
import * as f from '../domain/format';
import {ActivityRowComponent} from './activity-row.component';
/** Entrenos de la semana o el mes tocado en una gráfica. */
@Component({selector:'rs-period',standalone:true,imports:[RouterLink,ActivityRowComponent],template:`
<div class="period" aria-live="polite"><div class="period-head"><h3>{{title()}}</h3><button type="button" class="text-button" (click)="closed.emit()">Cerrar</button></div>
  @for(a of list().slice(0,8);track a.id){<rs-activity-row [activity]="a"/>}@empty{<p class="note">No hay entrenos en estas fechas.</p>}
  @if(list().length>8){<a class="link" routerLink="/entrenos" [queryParams]="{y:start().slice(0,4),m:start().slice(5,7)}">Ver los {{list().length}} entrenos del mes</a>}
</div>`})
export class PeriodComponent{
  private readonly s=inject(SeasonService);
  readonly start=input.required<string>();readonly unit=input<'week'|'month'>('week');readonly closed=output<void>();
  private readonly end=computed(()=>addDays(this.unit()==='week'?addDays(this.start(),7):nextMonth(this.start()),-1));
  readonly title=computed(()=>this.unit()==='week'?f.weekLabel(this.start()):f.monthName(this.start())+' '+this.start().slice(0,4));
  readonly list=computed(()=>within(this.s.rows(),this.start(),this.end()).sort((a,b)=>b.date.localeCompare(a.date)));
}
