import {Component,computed,inject,signal} from '@angular/core';
import {SeasonService} from '../domain/season.service';
import {addDays,dayDifference,monday,monthStart,nextMonth,summarize,within} from '../domain/metrics';
import {ZONES,cumulative,formState,weeks,zoneTimes} from '../domain/training';
import * as f from '../domain/format';
import {ChartComponent,Series} from '../ui/chart.component';
import {HabitsComponent} from '../ui/habits.component';
import {AchievementsComponent} from '../ui/achievements.component';
type Measure='km'|'time'|'climb'|'runs';
@Component({standalone:true,imports:[ChartComponent,HabitsComponent,AchievementsComponent],template:`
<h1>Progreso</h1>
<div class="seg view" role="group" aria-label="Vista">@for(t of tabs;track t.id){<button type="button" [attr.aria-pressed]="tab()===t.id" (click)="tab.set(t.id)">{{t.label}}</button>}</div>
@if(tab()==='habits'){<rs-habits/>}@if(tab()==='goals'){<rs-achievements/>}
@if(tab()==='evo'){
<section class="block">
  <div class="head"><h2>Por {{unit()==='week'?'semanas':'meses'}}</h2><div class="pickers">
    <div class="seg" role="group" aria-label="Agrupar por"><button type="button" [attr.aria-pressed]="unit()==='week'" (click)="setUnit('week')">Semana</button><button type="button" [attr.aria-pressed]="unit()==='month'" (click)="setUnit('month')">Mes</button></div>
    <label class="pick"><span class="sr">Medida</span><select aria-label="Medida" (change)="measure.set($any($event.target).value)"><option value="km">Kilómetros</option><option value="time">Horas</option><option value="climb">Desnivel</option><option value="runs">Carreras</option></select></label>
  </div></div>
  <rs-chart label="Resumen por periodo" [columns]="true" [labels]="periodLabels()" [series]="periodSeries()" [axis]="periodAxis()" [format]="periodFormat()" [height]="220"/>
  <table class="ledger periods"><thead><tr><th>{{unit()==='week'?'Semana':'Mes'}}</th><th>Salidas</th><th>Km</th><th>Tiempo</th><th>Ritmo</th></tr></thead><tbody>@for(p of periodRows();track p.start){<tr><th scope="row">{{p.label}}</th><td class="num">{{p.sum.sessions}}</td><td class="num">{{f.oneDecimal(p.sum.distanceKm)}}</td><td>{{f.hours(p.sum.durationSec)}}</td><td class="num">{{p.sum.paceSecPerKm===null?'—':f.pace(p.sum.paceSecPerKm)}}</td></tr>}</tbody></table>
  @if(shown()<periods().length){<button type="button" class="button small" (click)="shown.set(shown()+12)">Ver anteriores</button>}
</section>
<section class="block">
  <div class="head"><h2>Forma y fatiga</h2><div class="seg" role="group" aria-label="Periodo">@for(r of ranges;track r.days){<button type="button" [attr.aria-pressed]="range()===r.days" (click)="range.set(r.days)">{{r.label}}</button>}</div></div>
  @if(now();as d){
    <dl class="figures"><div><dt>Forma física</dt><dd>{{f.integer(d.fitness)}}</dd></div><div><dt>Fatiga</dt><dd>{{f.integer(d.fatigue)}}</dd></div><div><dt>Frescura</dt><dd>{{f.signed(d.form)}}</dd></div></dl>
    <p class="lead"><b>{{state(d).label}}.</b> {{state(d).text}}</p>
    <dl class="explain">
      <dt>Forma física</dt><dd>Tu carga diaria media de las últimas seis semanas. Más alta significa más entreno acumulado, así que mejor si sube poco a poco. No hay un número bueno o malo: compárala solo contigo.</dd>
      <dt>Fatiga</dt><dd>La misma media, de la última semana. Sube al apretar y baja al descansar. Alta no es mala por sí sola. Lo que importa es cuánto supera a tu forma.</dd>
      <dt>Frescura</dt><dd>Forma menos fatiga. En positivo llegas descansado. En negativo estás cargando.</dd>
    </dl>
    <table class="ledger levels"><caption>Cuándo preocuparse</caption><thead><tr><th>Estado</th><th>Tu fatiga hoy</th><th>Qué hacer</th></tr></thead><tbody>
      @for(l of levels(d.fitness);track l.name){<tr [attr.aria-current]="state(d).label===l.name?'true':null"><th scope="row">{{l.name}}</th><td class="num">{{l.range}}</td><td>{{l.todo}}</td></tr>}
    </tbody></table>
    <p class="note">Los cortes son una guía orientativa de esta web, no un límite médico. El método sigue el modelo de carga y fatiga de Banister. Para de entrenar ante dolor que cambia tu forma de correr, dolor en el pecho, mareo o fiebre, marque lo que marque la gráfica.</p>
    <rs-chart label="Forma física y fatiga por día" [labels]="fitLabels()" [series]="fitSeries()" [axis]="fitAxis()" [height]="240"/>
    <p class="note">Se calcula con el ritmo y el tiempo de cada carrera. Cien puntos equivalen a una hora a {{f.pace(s.threshold())}} /km. No cuenta la bici ni la fuerza.</p>
  }@else{<p>Hacen falta seis semanas seguidas de entrenos para dibujar esta curva.</p>}
</section>
<section class="block"><h2>Carga semanal</h2>
  <rs-chart label="Carga por semana con margen sugerido" [labels]="weekLabels()" [series]="loadSeries()" [band]="band()" bandName="Margen" [axis]="weekAxis()" [height]="220"/>
  <p class="note">La franja gris va de 0,8 a 1,3 veces la media de tus cuatro semanas anteriores. Por encima subes demasiado rápido, así que conviene frenar. Por debajo estás descargando.</p>
</section>
<section class="block">
  <div class="head"><h2>{{s.year}} frente a {{s.year-1}}</h2><form class="goal-form" (submit)="saveGoal($event)"><label>Objetivo del año <input name="km" type="number" inputmode="numeric" min="1" max="20000" [value]="s.goal()"> km</label><button class="button small">Guardar</button></form></div>
  <rs-chart label="Kilómetros acumulados por día del año" [labels]="dayLabels()" [series]="yearSeries()" [axis]="yearAxis" [format]="kmFormat" [reference]="s.goal()" referenceName="Objetivo" [height]="240" [start]="dayIndex"/>
  <p class="note">El objetivo se guarda solo en este dispositivo.@if(firstLast();as d){ Los datos de {{s.year-1}} empiezan el {{f.fullDate(d)}}.}</p>
</section>
<section class="block"><h2>Ritmo medio por mes</h2>
  <rs-chart label="Ritmo medio mensual" [labels]="monthLabels()" [series]="paceSeries()" [axis]="monthAxis()" [format]="paceFormat" [invert]="true" [zero]="false" [step]="15" [height]="220"/>
  <p class="note">Cuanto más arriba, más rápido. Mezcla rodajes, series y carreras.</p>
</section>
<section class="block">
  <div class="head"><h2>Reparto de ritmos</h2><div class="seg" role="group" aria-label="Periodo de ritmos">@for(r of zoneRanges;track r.days){<button type="button" [attr.aria-pressed]="zoneDays()===r.days" (click)="zoneDays.set(r.days)">{{r.label}}</button>}</div></div>
  <ol class="zones">@for(z of zones();track z.name){<li><span>{{z.name}}<small>{{z.range}}</small></span><span class="zone-track" aria-hidden="true"><i [class]="'z'+$index" [style.width.%]="z.width"></i></span><b>{{z.share}} %</b><span class="zone-time">{{f.hours(z.sec)}}</span></li>}</ol>
  <p class="note">Tiempo corriendo en cada ritmo, kilómetro a kilómetro cuando hay parciales.</p>
</section>
<section class="block"><h2>Carrera a pie por año</h2>
  <rs-chart label="Kilómetros de carrera por año" [columns]="true" [labels]="yearLabels()" [series]="yearKm()" [axis]="yearTicks()" [format]="kmFormat" [height]="190"/>
  <table class="ledger"><thead><tr><th>Año</th><th>Salidas</th><th>Km</th><th>Tiempo</th></tr></thead><tbody>@for(y of years();track y.year){<tr><th scope="row">{{y.year}}</th><td class="num">{{f.integer(y.sessions)}}</td><td class="num">{{f.integer(y.distanceKm)}}</td><td>{{f.hours(y.durationSec)}}</td></tr>}</tbody></table>
  <p class="note">El historial se está importando desde Strava por bloques. Los años antiguos pueden estar incompletos.</p>
</section>
<section class="block">
  <div class="head"><h2>Comparar años</h2><div class="pickers">
    <label class="pick"><span class="sr">Año</span><select aria-label="Año" (change)="pickA.set(+$any($event.target).value)">@for(y of yearList();track y){<option [value]="y" [selected]="y===yearA()">{{y}}</option>}</select></label>
    <span>contra</span>
    <label class="pick"><span class="sr">Año de referencia</span><select aria-label="Año de referencia" (change)="pickB.set(+$any($event.target).value)">@for(y of yearList();track y){<option [value]="y" [selected]="y===yearB()">{{y}}</option>}</select></label>
  </div></div>
  <rs-chart label="Kilómetros acumulados de los dos años" [labels]="dayLabels()" [series]="compareSeries()" [axis]="yearAxis" [format]="kmFormat" [height]="220"/>
  <table class="ledger compare"><thead><tr><th>Carrera a pie</th><th>{{yearA()}}</th><th>{{yearB()}}</th></tr></thead><tbody>@for(r of compareRows();track r.name){<tr><th scope="row">{{r.name}}</th><td class="num" [class.best]="r.best===0">{{r.a}}</td><td class="num" [class.best]="r.best===1">{{r.b}}</td></tr>}</tbody></table>
  <p class="note">@if(partial()){Los dos años se cuentan hasta el mismo día.} En color, la cifra más alta o el ritmo más rápido.</p>
</section>
<section class="block">
  <div class="head"><h2>Meses entre años</h2><label class="pick"><span class="sr">Medida</span><select aria-label="Medida por mes y año" (change)="gridMeasure.set($any($event.target).value)"><option value="km">Kilómetros</option><option value="time">Horas</option><option value="runs">Salidas</option></select></label></div>
  <div class="grid-scroll"><table class="month-grid"><thead><tr><th scope="col">Mes</th>@for(y of yearList();track y){<th scope="col">{{y}}</th>}</tr></thead><tbody>
    @for(r of monthGrid();track r.name){<tr><th scope="row">{{r.name}}</th>@for(c of r.cells;track $index){<td [class.best]="c.best" [style.--heat]="c.heat">{{c.text}}</td>}</tr>}
  </tbody></table></div>
  <p class="note">Carrera a pie. Cuanto más intenso el color, mayor la cifra. En negrita, el mejor año de cada mes.</p>
</section>}`})
export class ProgressPage{
  readonly s=inject(SeasonService);readonly f=f;readonly state=formState;readonly kmFormat=(n:number)=>f.integer(n)+' km';readonly paceFormat=(n:number)=>f.pace(n);
  readonly ranges=[{label:'6 semanas',days:42},{label:'3 meses',days:92},{label:'1 año',days:365},{label:'Todo',days:99999}];readonly range=signal(92);
  levels(fit:number){const n=(x:number)=>f.integer(fit*x);return [
    {name:'Descansado',range:'Menos de '+n(.8),todo:'Buen momento para competir. Si dura semanas, pierdes forma.'},
    {name:'En equilibrio',range:n(.8)+' a '+n(1.1),todo:'Sigue igual.'},
    {name:'Sumando',range:n(1.1)+' a '+n(1.35),todo:'Normal al progresar. Mete un día suave.'},
    {name:'Muy cargado',range:'Más de '+n(1.35),todo:'Baja la carga unos días y descansa.'}];}
  readonly now=computed(()=>this.s.fitness().at(-1));
  private readonly fit=computed(()=>this.s.fitness().slice(-this.range()));
  readonly fitLabels=computed(()=>this.fit().map(d=>f.datedLabel(d.date)));readonly fitAxis=computed(()=>f.monthAxis(this.fit().map(d=>d.date)));
  readonly fitSeries=computed<Series[]>(()=>[{name:'Forma física',values:this.fit().map(d=>d.fitness),area:true},{name:'Fatiga',values:this.fit().map(d=>d.fatigue),tone:'second'}]);
  readonly weeks=computed(()=>weeks(this.s.rows(),this.s.threshold(),this.s.today,16));
  readonly weekLabels=computed(()=>this.weeks().map(w=>f.weekLabel(w.start)));readonly weekAxis=computed(()=>f.monthAxis(this.weeks().map(w=>w.start)));
  readonly loadSeries=computed<Series[]>(()=>[{name:'Carga',values:this.weeks().map(w=>w.load),dots:true}]);
  readonly band=computed(()=>this.weeks().map(w=>w.low!==null&&w.high!==null?[w.low,w.high] as [number,number]:null));
  readonly years=computed(()=>[...new Set(this.s.rows().filter(a=>a.type==='running').map(a=>a.date.slice(0,4)))].sort().reverse()
    .map(year=>({year,...summarize(within(this.s.rows(),year+'-01-01',year+'-12-31'))})));
  private readonly byYear=computed(()=>[...this.years()].reverse());
  readonly yearLabels=computed(()=>this.byYear().map(y=>y.year));
  readonly yearTicks=computed(()=>Object.fromEntries(this.byYear().map((y,i)=>[i,y.year.slice(2)])));
  readonly yearKm=computed<Series[]>(()=>[{name:'Distancia',values:this.byYear().map(y=>y.distanceKm)}]);
  readonly yearList=computed(()=>this.years().map(y=>+y.year));
  readonly pickA=signal<number|null>(null);readonly pickB=signal<number|null>(null);
  readonly yearA=computed(()=>this.pickA()??this.yearList().find(y=>y<this.s.year)??this.s.year);
  readonly yearB=computed(()=>this.pickB()??this.yearList().find(y=>y<this.yearA())??this.yearA());
  readonly partial=computed(()=>this.yearA()===this.s.year||this.yearB()===this.s.year);
  readonly compareSeries=computed<Series[]>(()=>[{name:String(this.yearA()),values:cumulative(this.s.rows(),this.yearA(),this.s.today)},{name:String(this.yearB()),values:cumulative(this.s.rows(),this.yearB(),this.s.today),tone:'second'}]);
  readonly compareRows=computed(()=>{
    const end=this.partial()?this.s.today.slice(4):'-12-31';
    const get=(y:number)=>{const rows=within(this.s.rows(),y+'-01-01',y+end).filter(a=>a.type==='running');const t=summarize(rows);
      return {...t,longest:Math.max(0,...rows.map(a=>a.distanceKm??0)),races:rows.filter(a=>a.race).length};};
    const a=get(this.yearA()),b=get(this.yearB());
    const row=(name:string,x:number|null,y:number|null,show:(n:number)=>string,low=false)=>({name,a:x===null?'—':show(x),b:y===null?'—':show(y),best:x===null||y===null||x===y?-1:(x>y)!==low?0:1});
    return [row('Salidas',a.sessions,b.sessions,n=>f.integer(n)),row('Km',a.distanceKm,b.distanceKm,n=>f.integer(n)),row('Horas',a.durationSec,b.durationSec,n=>f.hours(n)),
      row('Subida',a.elevationM,b.elevationM,n=>f.integer(n)+' m'),row('Ritmo medio',a.paceSecPerKm,b.paceSecPerKm,n=>f.pace(n),true),
      row('Tirada más larga',a.longest,b.longest,n=>f.oneDecimal(n)+' km'),row('Competiciones',a.races,b.races,n=>f.integer(n))];
  });
  readonly gridMeasure=signal<'km'|'time'|'runs'>('km');
  readonly monthGrid=computed(()=>{
    const m=this.gridMeasure(),rows=this.s.rows().filter(a=>a.type==='running');
    const value=(y:number,i:number):number|null=>{const start=y+'-'+String(i+1).padStart(2,'0')+'-01';if(start>this.s.today)return null;
      const list=within(rows,start,addDays(nextMonth(start),-1));if(!list.length)return null;const t=summarize(list);
      return m==='km'?t.distanceKm:m==='time'?t.durationSec/3600:t.sessions;};
    const grid=Array.from({length:12},(_,i)=>this.yearList().map(y=>value(y,i)));
    const max=Math.max(1,...grid.flat().map(v=>v??0));
    return grid.map((row,i)=>{const top=Math.max(0,...row.map(v=>v??0));
      return {name:f.monthName('2000-'+String(i+1).padStart(2,'0')+'-01').slice(0,3),cells:row.map(v=>({text:v===null?'—':f.integer(v),heat:v===null?0:Math.round(v/max*55),best:v!==null&&v===top}))};});
  });
  readonly dayIndex=Math.min(364,dayDifference(this.s.year+'-01-01',this.s.today));
  readonly dayLabels=computed(()=>Array.from({length:365},(_,i)=>f.shortDate(addDays(this.s.year+'-01-01',i))));
  readonly yearAxis=f.monthAxis(Array.from({length:365},(_,i)=>addDays(this.s.year+'-01-01',i)));
  readonly yearSeries=computed<Series[]>(()=>[{name:String(this.s.year),values:cumulative(this.s.rows(),this.s.year,this.s.today)},{name:String(this.s.year-1),values:cumulative(this.s.rows(),this.s.year-1,this.s.today),tone:'muted'}]);
  readonly firstLast=computed(()=>{const d=this.s.rows().filter(a=>a.type==='running'&&a.date.startsWith(String(this.s.year-1))).map(a=>a.date).sort()[0];return d&&d.slice(5)>'01-31'?d:null;});
  readonly measure=signal<Measure>('km');
  readonly tabs=[{id:'evo',label:'Evolución'},{id:'habits',label:'Hábitos'},{id:'goals',label:'Logros'}];readonly tab=signal('evo');
  readonly unit=signal<'week'|'month'>('week');readonly shown=signal(12);
  setUnit(u:'week'|'month'){this.unit.set(u);this.shown.set(12);}
  readonly periods=computed(()=>{
    const u=this.unit(),rows=this.s.rows().filter(a=>a.type==='running'),key=u==='week'?monday:monthStart,next=(d:string)=>u==='week'?addDays(d,7):nextMonth(d);
    const first=rows.map(a=>a.date).sort()[0]??this.s.today,out=[];
    for(let d=key(first);d<=this.s.today;d=next(d))out.push({start:d,label:u==='week'?f.weekLabel(d):f.monthName(d)+' '+d.slice(0,4),sum:summarize(within(rows,d,addDays(next(d),-1)))});
    return out.reverse();
  });
  readonly periodRows=computed(()=>this.periods().slice(0,this.shown()));
  private readonly chartRows=computed(()=>this.periods().slice(0,this.unit()==='week'?26:24).reverse());
  readonly periodLabels=computed(()=>this.chartRows().map(p=>p.label));
  readonly periodAxis=computed(()=>this.unit()==='week'?f.monthAxis(this.chartRows().map(p=>p.start)):Object.fromEntries(this.chartRows().map((p,i)=>[i,f.monthName(p.start).slice(0,1).toUpperCase()])));
  readonly periodFormat=computed(()=>{const u={km:' km',time:' h',climb:' m',runs:''}[this.measure()];return (n:number)=>f.oneDecimal(n)+u;});
  readonly periodSeries=computed<Series[]>(()=>{const m=this.measure();return [{name:{km:'Distancia',time:'Tiempo',climb:'Subida',runs:'Carreras'}[m],values:this.chartRows().map(x=>m==='km'?x.sum.distanceKm:m==='time'?x.sum.durationSec/3600:m==='climb'?x.sum.elevationM:x.sum.sessions)}];});
  readonly months=computed(()=>{
    const first=this.s.rows().filter(a=>a.type==='running'&&a.date>=(this.s.year-1)+'-01-01').map(a=>monthStart(a.date)).sort()[0]??monthStart(this.s.today);
    const out=[];for(let m=first;m<=this.s.today;m=nextMonth(m))out.push({start:m,sum:summarize(within(this.s.rows(),m,addDays(nextMonth(m),-1)))});
    return out.slice(-12);
  });
  readonly monthLabels=computed(()=>this.months().map(m=>f.monthName(m.start)+' '+m.start.slice(0,4)));
  readonly monthAxis=computed(()=>Object.fromEntries(this.months().map((m,i)=>[i,f.monthName(m.start).slice(0,1).toUpperCase()])));
  readonly paceSeries=computed<Series[]>(()=>[{name:'Ritmo',values:this.months().map(x=>x.sum.paceSecPerKm),dots:true}]);
  readonly zoneRanges=[{label:'4 semanas',days:28},{label:'3 meses',days:91},{label:'1 año',days:365}];readonly zoneDays=signal(91);
  readonly zones=computed(()=>{
    const t=this.s.threshold(),z=zoneTimes(within(this.s.rows(),addDays(this.s.today,1-this.zoneDays()),this.s.today),t),sum=z.reduce((a,b)=>a+b,0),max=Math.max(1,...z);
    return ZONES.map((x,i)=>({name:x.name,sec:z[i],share:sum?Math.round(z[i]/sum*100):0,width:z[i]/max*100,range:x.to===Infinity?'más lento de '+f.pace(x.from*t):x.from===0?'más rápido de '+f.pace(x.to*t):f.pace(x.from*t)+' a '+f.pace(x.to*t)}));
  });
  saveGoal(e:Event){e.preventDefault();this.s.setGoal(Number(new FormData(e.target as HTMLFormElement).get('km')));}
}
