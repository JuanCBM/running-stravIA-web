import {Component,computed,inject,signal} from '@angular/core';
import {ActivatedRoute,Router} from '@angular/router';
import {toSignal} from '@angular/core/rxjs-interop';
import {DataService} from '../domain/data.service';
import {ActivityFilters,filterActivities} from '../domain/metrics';
import {Sport,SPORTS} from '../domain/model';
import {monthName} from '../domain/format';
import {IconComponent} from '../ui/icon.component';
import {SubnavComponent} from '../ui/subnav.component';
import {ActivityRowComponent} from '../ui/activity-row.component';
const TYPES=['all','running','cycling','strength','walking','other'] as const;
const SORT=['recent','oldest','distance','pace'] as const;
@Component({standalone:true,imports:[SubnavComponent,IconComponent,ActivityRowComponent],template:`
<h1>Entrenos</h1><rs-subnav/>
<section class="filters" aria-label="Filtros de entrenamientos">
  <div class="filter-grid">
    <label class="field search-field"><span>Buscar</span><div class="input-wrap"><rs-icon name="search"/><input type="search" placeholder="Nombre o fecha…" [value]="filters().query" (input)="update('q',$any($event.target).value)"></div></label>
    <button type="button" class="button secondary filter-open" aria-haspopup="dialog" (click)="sheet.set(true)">Filtrar@if(active()){ ({{active()}})}</button>
  </div>
  @if(sheet()){<button type="button" class="scrim" aria-label="Cerrar filtros" (click)="sheet.set(false)"></button>
  <div class="sheet" role="dialog" aria-label="Filtros" (keydown.escape)="sheet.set(false)"><h2>Filtros</h2><div class="sheet-grid">
    <label class="field"><span>Actividad</span><select aria-label="Actividad" [value]="filters().type" (change)="update('type',$any($event.target).value)"><option value="all">Todos los deportes</option>@for(s of sports;track s){<option [value]="s" [selected]="s===filters().type">{{labels[s]}}</option>}</select></label>
    <label class="field"><span>Orden</span><select aria-label="Orden" [value]="filters().sort" (change)="update('sort',$any($event.target).value)"><option value="recent" [selected]="filters().sort==='recent'">Más recientes</option><option value="oldest" [selected]="filters().sort==='oldest'">Más antiguos</option><option value="distance" [selected]="filters().sort==='distance'">Mayor distancia</option><option value="pace" [selected]="filters().sort==='pace'">Ritmo más rápido</option></select></label>
    <label class="field"><span>Año</span><select aria-label="Año" (change)="update('y',$any($event.target).value)"><option value="">Todos</option>@for(y of years();track y){<option [value]="y" [selected]="y===year()">{{y}}</option>}</select></label>
    <label class="field"><span>Mes</span><select aria-label="Mes" (change)="update('m',$any($event.target).value)"><option value="">Todos</option>@for(m of months;track m.value){<option [value]="m.value" [selected]="m.value===month()">{{m.name}}</option>}</select></label>
  </div><button type="button" class="button" (click)="sheet.set(false)">Ver {{filtered().length}} entrenos</button></div>}
  <div class="filter-foot"><p aria-live="polite">{{filtered().length}} {{filtered().length===1?'entrenamiento':'entrenamientos'}}</p><button class="text-button" (click)="clear()">Limpiar filtros</button></div>
  @if(filters().sort==='pace'){<p class="note">Orden por ritmo registrado, o tiempo/distancia cuando falta. Las sesiones sin ritmo quedan al final.</p>}
</section>
<section class="block" aria-label="Resultados">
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
    return {query:(p.get('q')??'').slice(0,100),type:TYPES.includes(type as typeof TYPES[number])?type as ActivityFilters['type']:'all',
      sort:SORT.includes(sort as typeof SORT[number])?sort as ActivityFilters['sort']:'recent',from:'',to:''};
  });
  readonly year=computed(()=>this.params().get('y')??'');readonly month=computed(()=>this.params().get('m')??'');
  readonly years=computed(()=>[...new Set(this.store.data()!.activities.map(a=>a.date.slice(0,4)))].sort().reverse());
  readonly months=Array.from({length:12},(_,i)=>{const value=String(i+1).padStart(2,'0');return {value,name:monthName('2000-'+value+'-01')};});
  readonly filtered=computed(()=>filterActivities(this.store.data()!.activities,this.filters()).filter(a=>(!this.year()||a.date.startsWith(this.year()))&&(!this.month()||a.date.slice(5,7)===this.month())));
  readonly pageCount=computed(()=>Math.max(1,Math.ceil(this.filtered().length/this.pageSize)));
  readonly page=computed(()=>Math.min(this.pageCount(),Math.max(1,Math.floor(Number(this.params().get('page'))||1))));
  readonly visible=computed(()=>this.filtered().slice((this.page()-1)*this.pageSize,this.page()*this.pageSize));
  readonly sheet=signal(false);
  readonly active=computed(()=>[this.filters().type!=='all',this.filters().sort!=='recent',!!this.year(),!!this.month()].filter(Boolean).length);
  update(key:string,value:string){
    void this.router.navigate([],{relativeTo:this.route,queryParams:{[key]:value||null,page:null},queryParamsHandling:'merge',replaceUrl:key==='q'});
  }
  clear(){void this.router.navigate([],{relativeTo:this.route,queryParams:{}});}
  go(page:number){void this.router.navigate([],{relativeTo:this.route,queryParams:{page:page===1?null:page},queryParamsHandling:'merge'});}
}
