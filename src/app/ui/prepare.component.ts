import {Component,computed,inject,signal} from '@angular/core';
import {SeasonService} from '../domain/season.service';
import {HALF,predict,raceResult} from '../domain/training';
import * as f from '../domain/format';
@Component({selector:'rs-prepare',standalone:true,template:`
<section class="block"><h2>Predictor</h2>
  <label class="field">Distancia en km<input type="number" inputmode="decimal" min="1" max="100" step="0.1" [value]="km()" (input)="setKm($any($event.target).value)"></label>
  <div class="chips">@for(p of presets;track p.km){<button type="button" [attr.aria-pressed]="km()===p.km" (click)="km.set(p.km);target.set(null)">{{p.label}}</button>}</div>
  @if(guess();as g){<p class="journey-km">{{f.duration(g)}} <small>{{f.pace(g/km())}} /km</small></p><p class="note">Con tu mejor esfuerzo de los últimos seis meses, en asfalto.</p>}@else{<p class="note">Sin datos recientes para estimar.</p>}
</section>
<section class="block"><h2>Plan de paso</h2>
  <div class="race-filters two"><label class="field">Tiempo objetivo<input type="text" inputmode="numeric" placeholder="h:mm:ss" [value]="f.duration(goal())" (change)="setTarget($any($event.target).value)"></label>
  <label class="field">Estrategia<select (change)="negative.set($any($event.target).value==='neg')"><option value="even">Ritmo constante</option><option value="neg">De menos a más</option></select></label></div>
  @if(plan().length){<table class="splits"><thead><tr><th>Km</th><th>Ritmo</th><th>Llevas</th></tr></thead><tbody>@for(p of plan();track p.km){<tr><td>{{p.km}}</td><td>{{f.pace(p.pace)}}</td><td><b>{{f.duration(p.total)}}</b></td></tr>}</tbody></table>}
</section>
<section class="block"><h2>Carrera contra carrera</h2>
  <div class="race-filters two">@for(side of [0,1];track side){<label class="field">{{side?'Contra':'Carrera'}}<select (change)="choose(side,$any($event.target).value)">@for(r of races();track r.activity.id){<option [value]="r.activity.id" [selected]="r.activity.id===pair()[side]?.activity?.id">{{r.activity.race!.name}}, {{r.activity.date.slice(0,4)}}</option>}</select></label>}</div>
  <table class="ledger compare"><thead><tr><th></th>@for(r of pair();track $index){<th>{{r.activity.date.slice(8)}} {{f.monthName(r.activity.date).slice(0,3)}} {{r.activity.date.slice(2,4)}}</th>}</tr></thead>
    <tbody>@for(row of versus();track row.name){<tr><th scope="row">{{row.name}}</th>@for(v of row.values;track $index){<td class="num" [class.best]="row.best===$index">{{v}}</td>}</tr>}</tbody></table>
</section>`})
export class PrepareComponent{
  readonly s=inject(SeasonService);readonly f=f;
  readonly presets=[{km:5,label:'5K'},{km:10,label:'10K'},{km:15,label:'15K'},{km:HALF,label:'Media'},{km:42.195,label:'Maratón'}];
  readonly km=signal(10);readonly target=signal<number|null>(null);readonly negative=signal(false);
  readonly guess=computed(()=>predict(this.s.rows(),this.km(),this.s.today)?.durationSec??null);
  readonly goal=computed(()=>this.target()??(this.guess()===null?null:f.round(this.guess()!,10)));
  setKm(v:string){const n=Number(v);if(n>=1&&n<=100){this.km.set(n);this.target.set(null);}}
  setTarget(v:string){const p=v.trim().split(':').map(Number);if(p.length>=2&&p.length<=3&&p.every(n=>Number.isFinite(n)&&n>=0)){const sec=p.reduce((t,n)=>t*60+n,0);if(sec>0)this.target.set(sec);}}
  readonly plan=computed(()=>{const total=this.goal(),km=this.km();if(total===null)return [];
    const parts=Array.from({length:Math.ceil(km-1e-9)},(_,i)=>Math.min(1,km-i)),mean=total/km;let done=0,sum=0;
    const raw=parts.map(d=>{const mid=(done+d/2)/km;done+=d;return {d,pace:mean*(this.negative()?1.03-.06*mid:1),end:done};});
    const fix=total/raw.reduce((t,p)=>t+p.pace*p.d,0);
    return raw.map(p=>{sum+=p.pace*fix*p.d;return {km:f.oneDecimal(p.end),pace:p.pace*fix,total:sum};});});
  readonly races=computed(()=>this.s.rows().filter(a=>a.race).sort((a,b)=>b.date.localeCompare(a.date)).map(raceResult));
  private readonly picked=signal<(string|null)[]>([null,null]);
  readonly pair=computed(()=>{const list=this.races();if(!list.length)return [];
    const a=list.find(r=>r.activity.id===this.picked()[0])??list.find(r=>list.some(o=>o!==r&&o.activity.race!.name===r.activity.race!.name))??list[0];
    const b=list.find(r=>r.activity.id===this.picked()[1])??list.find(r=>r!==a&&r.activity.race!.name===a.activity.race!.name)??list.find(r=>r!==a)??a;
    return [a,b];});
  choose(side:number,id:string){const p=this.pair().map(r=>r.activity.id);p[side]=id;this.picked.set(p);}
  readonly versus=computed(()=>{const p=this.pair();if(!p.length)return [];
    const row=(name:string,v:(number|null)[],show:(n:number)=>string,low:boolean)=>({name,values:v.map(x=>x===null?'—':show(x)),best:v[0]===null||v[1]===null||v[0]===v[1]?-1:(v[0]<v[1])===low?0:1});
    const out=[row('Tiempo',p.map(r=>r.durationSec),f.duration,true),row('Ritmo',p.map(r=>r.durationSec&&r.distanceKm?r.durationSec/r.distanceKm:null),f.pace,true),
      row('Km',p.map(r=>r.distanceKm),f.oneDecimal,false),row('Desnivel',p.map(r=>r.activity.elevationM),n=>f.integer(n)+' m',false)];
    const n=Math.max(...p.map(r=>r.activity.splits.length));
    for(let i=0;i<n;i++)out.push(row('Km '+(i+1),p.map(r=>r.activity.splits[i]?.paceSecPerKm??null),f.pace,true));
    return out;});
}
