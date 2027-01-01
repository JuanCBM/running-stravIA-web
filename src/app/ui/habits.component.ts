import {Component,computed,inject,signal} from '@angular/core';
import {SeasonService} from '../domain/season.service';
import {addDays,monday,summarize,within} from '../domain/metrics';
import {weekday} from '../domain/fun';
import * as f from '../domain/format';
import {BarsComponent} from './bars.component';
@Component({selector:'rs-habits',standalone:true,imports:[BarsComponent],template:`
@if(s.shoes().length){<section class="block"><h2>Desgaste de zapatillas</h2><ul class="wear">@for(z of s.shoes();track z.name){<li [class]="z.state">
  <p><b>{{z.name}}</b><span>{{f.integer(z.km)}} de {{f.integer(z.limit)}} km</span></p><div class="meter" aria-hidden="true"><i [style.width.%]="z.share>1?100:z.share*100"></i></div>
  <div class="wear-foot"><span>{{z.state==='over'?'Toca cambiarlas':z.state==='soon'?'Ve pensando en relevo, quedan '+f.integer(z.left)+' km':'Quedan '+f.integer(z.left)+' km'}}</span><label>Límite <input type="number" inputmode="numeric" min="100" max="3000" step="50" [value]="z.limit" (change)="s.setLimit(z.name,+$any($event.target).value)"> km</label></div></li>}</ul>
  <p class="note">Total de cada par desde que lo estrenaste. El límite es orientativo, lo pones tú y se guarda en este dispositivo.</p></section>}
@if(s.data().shoes?.length){<section class="block"><div class="head"><h2>Zapatillas por año</h2><label class="pick"><span class="sr">Año</span><select aria-label="Año de las zapatillas" (change)="shoeYear.set(+$any($event.target).value)">@for(y of shoeYears();track y){<option [value]="y" [selected]="y===shoeYearShown()">{{y}}</option>}</select></label></div>
  <div class="shoes"><rs-bars [bars]="shoes()"/></div>
  <p class="note">@if(shoeYearShown()===snapshot()){Foto fija sacada de Strava el 1 de enero de 2027.}@else{Se suma sola con cada entreno que lleve zapatilla anotada.@if(missing()>0){ Hay {{f.oneDecimal(missing())}} km sin zapatilla.}}</p></section>}
<section class="block"><div class="head"><h2>Constancia</h2><label class="pick"><span class="sr">Año</span><select aria-label="Año del calendario" (change)="year.set($any($event.target).value)">@for(y of years();track y){<option [value]="y" [selected]="y===year()">{{y}}</option>}</select></label></div>
  <div class="year-dots" role="img" [attr.aria-label]="active()+' días corriendo en '+year()">@for(m of calendar();track m.name){<span>{{m.name}}</span>@for(d of m.days;track d.date){<i [class]="'d'+d.level" [title]="d.title"></i>}}</div>
  <p class="note"><b>{{active()}} días</b> corriendo en {{year()}}. Cada fila es un mes. Más oscuro, más kilómetros.</p></section>
<section class="block"><h2>Qué día corres más</h2><rs-bars [bars]="days()"/></section>
<section class="block"><h2>En qué mes vas más rápido</h2><rs-bars [bars]="months()"/><p class="note">Ritmo medio de todos los años. La barra más larga es el mes más rápido.</p></section>
<section class="block"><h2>Cuánto sueles correr</h2><rs-bars [bars]="sizes()"/></section>
<section class="block"><h2>Otros deportes</h2>
  <table class="ledger periods"><thead><tr><th>Año</th><th>Carrera</th><th>Bici</th><th>Fuerza</th><th>Andar</th></tr></thead><tbody>@for(r of sports();track r.year){<tr><th scope="row">{{r.year}}</th>@for(v of r.values;track $index){<td class="num">{{v}}</td>}</tr>}</tbody></table>
  <p class="note">Número de sesiones.</p></section>`})
export class HabitsComponent{
  readonly s=inject(SeasonService);readonly f=f;
  private readonly runs=computed(()=>this.s.rows().filter(a=>a.type==='running'));
  readonly years=computed(()=>[...new Set(this.runs().map(a=>a.date.slice(0,4)))].sort().reverse());
  readonly year=signal(String(this.s.today.slice(5,7)==='01'?this.s.year-1:this.s.year));
  readonly cells=computed(()=>{const y=this.year(),km=new Map<string,number>();for(const a of this.runs())km.set(a.date,(km.get(a.date)??0)+(a.distanceKm??0));
    const out:{date:string;level:string;title:string}[]=[];
    for(let d=monday(y+'-01-01');d<=y+'-12-31';d=addDays(d,1)){const v=km.get(d);out.push({date:d,level:!d.startsWith(y)?'x':v===undefined?'0':v<5?'1':v<8?'2':v<14?'3':'4',title:f.fullDate(d)+(v?': '+f.oneDecimal(v)+' km':'')});}
    return out;});
  readonly calendar=computed(()=>Array.from({length:12},(_,i)=>{const mm=String(i+1).padStart(2,'0');return {name:f.monthName('2000-'+mm+'-01').slice(0,1).toUpperCase(),days:this.cells().filter(c=>c.date.startsWith(this.year()+'-'+mm)).concat(Array.from({length:31},(_,k)=>({date:'x'+mm+k,level:'x',title:''}))).slice(0,31)};}));
  private readonly worn=computed(()=>this.s.data().shoes??[]);
  readonly shoeYears=computed(()=>[...new Set(this.worn().map(z=>z.year))].sort((a,b)=>b-a));
  readonly snapshot=computed(()=>Math.min(...this.shoeYears()));
  readonly shoeYear=signal<number|null>(null);readonly shoeYearShown=computed(()=>this.shoeYear()??this.shoeYears()[0]);
  readonly shoes=computed(()=>this.worn().filter(z=>z.year===this.shoeYearShown()).sort((a,b)=>b.km-a.km).map(z=>({name:z.name,value:z.km,text:f.oneDecimal(z.km)+' km'})));
  readonly missing=computed(()=>Math.round((this.runs().filter(a=>a.date.startsWith(String(this.shoeYearShown()))).reduce((n,a)=>n+(a.distanceKm??0),0)-this.shoes().reduce((n,z)=>n+z.value,0))*10)/10);
  readonly active=computed(()=>this.cells().filter(c=>!['x','0'].includes(c.level)).length);
  readonly days=computed(()=>['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((name,i)=>{const n=this.runs().filter(a=>weekday(a.date)===i).length;return {name,value:n,text:String(n)};}));
  readonly months=computed(()=>{const rows=Array.from({length:12},(_,i)=>{const mm=String(i+1).padStart(2,'0');return {name:f.monthName('2000-'+mm+'-01'),pace:summarize(this.runs().filter(a=>a.date.slice(5,7)===mm)).paceSecPerKm};}).filter(r=>r.pace!==null);
    const slow=Math.max(...rows.map(r=>r.pace!)),fast=Math.min(...rows.map(r=>r.pace!));
    return rows.map(r=>({name:r.name,value:slow===fast?1:.25+.75*(slow-r.pace!)/(slow-fast),text:f.pace(r.pace)}));});
  readonly sizes=computed(()=>([['Menos de 5 km',0,5],['5 a 8 km',5,8],['8 a 12 km',8,12],['12 a 18 km',12,18],['18 km o más',18,1e9]] as const).map(([name,a,b])=>{const n=this.runs().filter(x=>x.distanceKm!==null&&x.distanceKm>=a&&x.distanceKm<b).length;return {name,value:n,text:String(n)};}));
  readonly sports=computed(()=>this.years().map(year=>{const r=within(this.s.rows(),year+'-01-01',year+'-12-31');return {year,values:(['running','cycling','strength','walking'] as const).map(t=>r.filter(a=>a.type===t).length)};}));
}
