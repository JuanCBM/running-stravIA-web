import {Component,computed,inject} from '@angular/core';
import {ActivatedRoute,Router} from '@angular/router';
import {toSignal} from '@angular/core/rxjs-interop';
import {DataService} from '../domain/data.service';
import {ActivityFilters,filterActivities} from '../domain/metrics';
import {Sport,SPORTS} from '../domain/model';
import {IconComponent} from '../ui/icon.component';
import {ActivityRowComponent} from '../ui/activity-row.component';
const TYPES=['all','running','cycling','strength','walking','other'] as const;
const SORT=['recent','oldest','distance','pace'] as const;
@Component({standalone:true,imports:[IconComponent,ActivityRowComponent],template:`
<header class="page-heading"><div><p class="eyebrow">Diario</p><h1>Entrenos</h1><p>Busca, filtra y recupera cada sesión registrada.</p></div></header>
<section class="panel filters-panel" aria-label="Filtros de entrenamientos">
  <div class="filter-grid">
    <label class="field search-field"><span>Buscar</span><div class="input-wrap"><rs-icon name="search"/><input type="search" placeholder="Nombre o fecha…" [value]="filters().query" (input)="update('q',$any($event.target).value)"></div></label>
    <label class="field"><span>Actividad</span><select aria-label="Actividad" [value]="filters().type" (change)="update('type',$any($event.target).value)"><option value="all">Todos los deportes</option>@for(s of sports;track s){<option [value]="s">{{labels[s]}}</option>}</select></label>
    <label class="field"><span>Orden</span><select aria-label="Orden" [value]="filters().sort" (change)="update('sort',$any($event.target).value)"><option value="recent">Más recientes</option><option value="oldest">Más antiguos</option><option value="distance">Mayor distancia</option><option value="pace">Ritmo más rápido</option></select></label>
    <label class="field"><span>Desde</span><input type="date" [value]="filters().from" (change)="update('from',$any($event.target).value)"></label>
    <label class="field"><span>Hasta</span><input type="date" [value]="filters().to" (change)="update('to',$any($event.target).value)"></label>
  </div>
  <div class="filter-foot"><p aria-live="polite">{{filtered().length}} {{filtered().length===1?'entrenamiento':'entrenamientos'}}</p><button class="text-button" (click)="clear()">Limpiar filtros</button></div>
  @if(filters().sort==='pace'){<p class="data-caption">Orden por ritmo registrado, o tiempo/distancia cuando falta. Las sesiones sin ritmo quedan al final.</p>}
  @if(filters().from&&filters().to&&filters().from>filters().to){<p role="alert">La fecha inicial debe ser anterior a la final.</p>}
</section>
<section class="panel activity-list" aria-label="Resultados">
  @for(a of visible();track a.id){<rs-activity-row [activity]="a"/>} @empty {<div class="empty-state"><h2>No hay entrenos con estos filtros</h2><p>Prueba otro deporte, fecha o nombre.</p><button class="button" (click)="clear()">Limpiar filtros</button></div>}
  @if(filtered().length>pageSize){
    <div class="pagination"><button class="icon-button" aria-label="Página anterior" [disabled]="page()===1" (click)="go(page()-1)"><rs-icon name="left"/></button><span>Página {{page()}} de {{pageCount()}}</span><button class="icon-button" aria-label="Página siguiente" [disabled]="page()>=pageCount()" (click)="go(page()+1)"><rs-icon name="right"/></button></div>
  }
</section>`})
export class ActivitiesPage{
  private readonly store=inject(DataService); private readonly route=inject(ActivatedRoute);private readonly router=inject(Router);
  readonly params=toSignal(this.route.queryParamMap,{initialValue:this.route.snapshot.queryParamMap});
  readonly labels=SPORTS;readonly sports=TYPES.slice(1) as Sport[];readonly pageSize=20;
  readonly filters=computed<ActivityFilters>(()=>{
    const p=this.params(),type=p.get('type')??'all',sort=p.get('sort')??'recent';
    const date=(v:string|null)=>v&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v:'';
    return {query:(p.get('q')??'').slice(0,100),type:TYPES.includes(type as typeof TYPES[number])?type as ActivityFilters['type']:'all',
      sort:SORT.includes(sort as typeof SORT[number])?sort as ActivityFilters['sort']:'recent',from:date(p.get('from')),to:date(p.get('to'))};
  });
  readonly filtered=computed(()=>filterActivities(this.store.data()!.activities,this.filters()));
  readonly pageCount=computed(()=>Math.max(1,Math.ceil(this.filtered().length/this.pageSize)));
  readonly page=computed(()=>Math.min(this.pageCount(),Math.max(1,Math.floor(Number(this.params().get('page'))||1))));
  readonly visible=computed(()=>this.filtered().slice((this.page()-1)*this.pageSize,this.page()*this.pageSize));
  update(key:string,value:string){
    void this.router.navigate([],{relativeTo:this.route,queryParams:{[key]:value||null,page:null},queryParamsHandling:'merge',replaceUrl:key==='q'});
  }
  clear(){void this.router.navigate([],{relativeTo:this.route,queryParams:{}});}
  go(page:number){void this.router.navigate([],{relativeTo:this.route,queryParams:{page:page===1?null:page},queryParamsHandling:'merge'});}
}
