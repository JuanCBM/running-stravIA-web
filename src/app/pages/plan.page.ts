import {Component,computed,inject,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {DataService} from '../domain/data.service';
import {Plan,PLAN_STATUS,PlanStatus} from '../domain/model';
import {planProgress,planSummary} from '../domain/metrics';
import * as f from '../domain/format';
import {IconComponent} from '../ui/icon.component';
@Component({standalone:true,imports:[RouterLink,IconComponent],template:`
<header class="page-heading"><div><p class="eyebrow">Entrenar con intención</p><h1>Plan</h1><p>Lo previsto frente a lo que quedó registrado.</p></div></header>
<section class="plan-hero">
  <div><span>Cumplimiento de distancia</span><strong>{{f.percent(summary().percent)}}</strong><p>{{summary().count}} {{summary().count===1?'plan confirmado comparable':'planes confirmados comparables'}}</p></div>
  <div class="plan-progress"><span>Previsto <b>{{summary().count?f.km(summary().target)+' km':'—'}}</b></span><span>Realizado <b>{{summary().count?f.km(summary().actual)+' km':'—'}}</b></span><div class="plan-meter" aria-hidden="true"><i [style.width.%]="cap(summary().percent)"></i></div></div>
</section>
<p class="data-caption">Cumplimiento = distancia total realizada / distancia objetivo total × 100, únicamente para planes confirmados con objetivo numérico y sesión vinculada. Superar el 100 % no significa entrenar mejor. Las propuestas no cuentan.</p>
<section class="panel">
  <div class="section-head"><div><p class="eyebrow">Sesiones previstas</p><h2>Planificación registrada</h2></div><label class="inline-field">Estado <select aria-label="Estado del plan" [value]="filter()" (change)="filter.set($any($event.target).value)"><option value="all">Todos</option><option value="confirmed">Confirmados</option><option value="proposal">Propuestas</option><option value="programmed">Programados</option><option value="unverified">Sin confirmar</option></select></label></div>
  <p class="data-caption">{{plans().length}} planes · No se interpreta la ausencia de confirmación como incumplimiento.</p>
  @for(p of displayed();track p.date+'-'+$index){
    <details class="plan-row"><summary><div class="plan-row-name"><span>{{f.fullDate(p.date)}}</span><strong>{{p.name}}</strong><span class="tag" [class.confirmed]="p.status==='confirmed'">{{labels[p.status]}}</span></div><div class="plan-row-numbers"><span>Previsto <b>{{target(p)}}</b></span><span>Realizado <b>{{actual(p)?.distanceKm!=null?f.km(actual(p)!.distanceKm)+' km':'—'}}</b></span></div><rs-icon name="right"/></summary>
      <div class="plan-expanded">
        @if(progress(p)!==null){<p><strong>{{f.percent(progress(p))}}</strong> de la distancia prevista @if(p.status!=='confirmed'){ (comparación con propuesta, no cumplimiento confirmado)}</p>}
        @if(p.targetDurationSec!==null){<p>Tiempo objetivo: {{f.duration(p.targetDurationSec)}}</p>}
        @if(p.targetPaceRangeSecPerKm;as r){<p>Ritmo objetivo: {{f.pace(r[0])}}–{{f.pace(r[1])}} min/km</p>}
        @if(p.blocks.length){<ul class="block-list">@for(b of p.blocks;track $index){<li><strong>{{b.name}}@if(b.repetitions!==null){ · ×{{b.repetitions}}}</strong><span>
          @if(b.distanceKm!==null){ {{f.number(b.distanceKm)}} km}
          @if(b.durationSec!==null){ · {{f.duration(b.durationSec)}}}
          @if(b.paceMinSecPerKm!==null){ · {{f.pace(b.paceMinSecPerKm)}}@if(b.paceMaxSecPerKm!==null&&b.paceMaxSecPerKm!==b.paceMinSecPerKm){–{{f.pace(b.paceMaxSecPerKm)}}} /km}
          @if(b.speedKmh!==null){ · {{f.number(b.speedKmh)}} km/h}
          @if(b.recoverySec!==null){ · rec. {{f.duration(b.recoverySec)}}}
        </span></li>}</ul>}
        @if(p.activityId){<a class="text-link" [routerLink]="['/entrenos',p.activityId]">Ver entrenamiento realizado <rs-icon name="arrow"/></a>} @else {<p>No hay una sesión asociada de forma inequívoca.</p>}
      </div>
    </details>
  } @empty {<p>No hay planes con este estado.</p>}
  @if(plans().length>displayed().length){<button class="button secondary" (click)="limit.set(limit()+20)">Mostrar más planes ({{plans().length-displayed().length}} restantes)</button>}
</section>`})
export class PlanPage{
  private readonly store=inject(DataService);readonly data=computed(()=>this.store.data()!);readonly f=f;readonly labels=PLAN_STATUS;
  readonly filter=signal<PlanStatus|'all'>('all');readonly limit=signal(20);
  readonly byId=computed(()=>new Map(this.data().activities.map(a=>[a.id,a])));
  readonly plans=computed(()=>[...this.data().plans].filter(p=>this.filter()==='all'||p.status===this.filter()).sort((a,b)=>b.date.localeCompare(a.date)));
  readonly displayed=computed(()=>this.plans().slice(0,this.limit()));
  readonly summary=computed(()=>planSummary(this.data().plans,this.data().activities));
  actual(p:Plan){return p.activityId?this.byId().get(p.activityId):undefined;}
  progress(p:Plan){return planProgress(p,this.actual(p));}
  target(p:Plan){return p.targetDistanceKm!==null?f.km(p.targetDistanceKm)+' km':p.targetDistanceRangeKm?p.targetDistanceRangeKm.map(f.number).join('–')+' km':'—';}
  cap(n:number|null){return Math.max(0,Math.min(100,n??0));}
}
