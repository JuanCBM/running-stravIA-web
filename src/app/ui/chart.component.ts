import {monthAxis} from '../domain/format';
import {Component,DestroyRef,ElementRef,computed,inject,input,signal,viewChild,output,afterNextRender,linkedSignal} from '@angular/core';
export interface Series {name:string;values:(number|null)[];tone?:'main'|'second'|'muted';area?:boolean;dots?:boolean;}
const nice=(span:number,n:number)=>{const raw=span/n,m=10**Math.floor(Math.log10(raw)),r=raw/m;return (r<=1?1:r<=2?2:r<=2.5?2.5:r<=5?5:10)*m;};
/** Gráfica de líneas o columnas con lectura arriba; se recorre con el dedo, el ratón o las flechas. */
@Component({
  selector:'rs-chart',standalone:true,
  template:`
  <div class="readout" aria-live="polite">
    <span class="readout-label">{{view().labels[at()]}}</span>
    @for(s of view().series;track s.name){@if(s.values[at()]!=null||view().series.length>1){<span class="readout-item"><i [class]="'key '+(s.tone??'main')" aria-hidden="true"></i>{{s.name}} <b>{{s.values[at()]!=null?format()(s.values[at()]!):'—'}}</b></span>}}
    @if(view().band?.[at()];as b){<span class="readout-item"><i class="key band" aria-hidden="true"></i>{{bandName()}} <b>{{format()(b[0])}}–{{format()(b[1])}}</b></span>}
  </div>
  <div #host class="chart" tabindex="0" role="group" [attr.aria-label]="label()+'. Usa las flechas para recorrerla'+(opens()?' e Intro para ver los entrenos.':'.')"
    (pointerdown)="down($event)" (pointermove)="drag($event)" (pointerup)="up()" (pointercancel)="drop()" (pointerleave)="leave($event)" (keydown)="key($event)">
    <svg [attr.width]="w()" [attr.height]="height()" aria-hidden="true">
      @for(t of ticks();track t){<line class="grid" [attr.x1]="left()" [attr.x2]="w()" [attr.y1]="y(t)" [attr.y2]="y(t)"/><text class="tick" [attr.x]="left()-8" [attr.y]="y(t)+4" text-anchor="end">{{format()(t)}}</text>}
      @for(x of xTicks();track x.i){<text class="tick" [attr.x]="x.pos" [attr.y]="height()-5" [attr.text-anchor]="x.anchor">{{x.text}}</text>}
      @if(bandPath()){<path class="band" [attr.d]="bandPath()"/>}
      @if(columns()){@for(c of bars();track c.i){<path [class]="'col'+(c.i===at()?' on':'')" [attr.d]="c.d"/>}}
      @else{
        <line class="cursor" [attr.x1]="x(at())" [attr.x2]="x(at())" [attr.y1]="top" [attr.y2]="height()-bottom"/>
        @for(s of view().series;track s.name){
          @if(s.area){<path class="area" [attr.d]="path(s.values,true)"/>}
          <path [class]="'line '+(s.tone??'main')" [attr.d]="path(s.values,false)"/>
          @if(s.dots){@for(v of s.values;track $index){@if(v!==null){<circle [class]="'dot '+(s.tone??'main')" [attr.cx]="x($index)" [attr.cy]="y(v)" r="4"/>}}}
          @if(s.values[at()]!=null){<circle [class]="'dot '+(s.tone??'main')" [attr.cx]="x(at())" [attr.cy]="y(s.values[at()]!)" r="5.5"/>}
        }
      }
      @if(reference()!==null){<line class="ref" [attr.x1]="left()" [attr.x2]="w()" [attr.y1]="y(reference()!)" [attr.y2]="y(reference()!)"/><text class="tick strong" [attr.x]="w()" [attr.y]="y(reference()!)-6" text-anchor="end">{{referenceName()}} {{format()(reference()!)}}</text>}
    </svg>
  </div>
  @if(pannable()){<p class="pan-hint">{{opens()?'Toca para ver los entrenos y arrastra para moverte en el tiempo':'Arrastra la gráfica para moverte en el tiempo'}}</p>}
  @if(table()){<details class="chart-data" (toggle)="open.set($any($event.target).open)"><summary>Ver en tabla</summary>
    @if(open()){<div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">Fecha</th>@for(s of view().series;track s.name){<th scope="col">{{s.name}}</th>}</tr></thead><tbody>
      @for(i of rows();track i){<tr><th scope="row">{{view().labels[i]}}</th>@for(s of view().series;track s.name){<td>{{s.values[i]!=null?format()(s.values[i]!):'—'}}</td>}</tr>}</tbody></table></div>}
  </details>}`
})
export class ChartComponent{
  readonly label=input.required<string>();readonly labels=input.required<string[]>();readonly series=input.required<Series[]>();
  readonly axis=input<Record<number,string>>({});readonly format=input<(n:number)=>string>(n=>String(Math.round(n)));
  readonly columns=input(false);readonly height=input(200);readonly invert=input(false);readonly zero=input(true);
  readonly band=input<([number,number]|null)[]|null>(null);readonly bandName=input('');readonly step=input<number|null>(null);
  readonly window=input<number|null>(null);readonly dates=input<string[]|null>(null);readonly table=input(true);readonly opens=input(false);readonly opened=output<number>();
  readonly reference=input<number|null>(null);readonly referenceName=input('');readonly start=input<number|null>(null);
  readonly top=18;readonly bottom=24;
  readonly w=signal(320);readonly picked=signal<number|null>(null);readonly open=signal(false);
  private readonly host=viewChild.required<ElementRef<HTMLElement>>('host');
  constructor(){
    const destroy=inject(DestroyRef);
    afterNextRender(()=>{const el=this.host().nativeElement,o=new ResizeObserver(()=>{if(el.clientWidth)this.w.set(el.clientWidth);});o.observe(el);destroy.onDestroy(()=>o.disconnect());});
  }
  private readonly size=computed(()=>Math.min(this.window()??Infinity,this.labels().length));
  private readonly max=computed(()=>this.labels().length-this.size());
  readonly pannable=computed(()=>this.max()>0);
  /** Puntos que la ventana se ha desplazado hacia atrás desde el último. */
  private readonly back=linkedSignal({source:()=>this.labels().length+':'+this.window(),computation:()=>0});
  readonly view=computed(()=>{const to=this.labels().length-Math.min(this.back(),this.max()),from=to-this.size();
    return {labels:this.labels().slice(from,to),series:this.series().map(s=>({...s,values:s.values.slice(from,to)})),band:this.band()?.slice(from,to)??null,dates:this.dates()?.slice(from,to)??null};});
  readonly n=computed(()=>this.view().labels.length);
  readonly last=computed(()=>{const main=this.view().series[0]?.values??[];for(let i=main.length-1;i>=0;i--)if(main[i]!==null)return i;return 0;});
  readonly at=computed(()=>Math.min(this.picked()??this.start()??this.last(),Math.max(0,this.n()-1)));
  readonly rows=computed(()=>{const n=this.n(),k=Math.max(1,Math.ceil(n/60));return Array.from({length:n},(_,i)=>i).filter(i=>(n-1-i)%k===0&&this.view().series.some(s=>s.values[i]!=null));});
  readonly range=computed(()=>{
    const v=[...this.view().series.flatMap(s=>s.values),...(this.view().band??[]).flatMap(b=>b??[]),this.reference()].filter((x):x is number=>x!=null);
    let lo=Math.min(...v),hi=Math.max(...v);if(!v.length){lo=0;hi=1;}
    if(this.zero()){lo=Math.min(0,lo);hi=Math.max(0,hi);}
    if(hi-lo<1e-9)hi=lo+1;
    const st=this.step()??nice(hi-lo,4);
    return {lo:Math.floor(lo/st+1e-9)*st,hi:Math.ceil(hi/st-1e-9)*st,st};
  });
  readonly ticks=computed(()=>{const {lo,hi,st}=this.range(),skip=Math.ceil((hi-lo)/st/5),out:number[]=[];for(let i=0;lo+i*st<=hi+1e-9;i+=skip)out.push(lo+i*st);return out;});
  /** Hueco del eje según la cifra más larga. */
  readonly left=computed(()=>Math.max(44,...this.ticks().map(t=>this.format()(t).length*7.4+10)));
  readonly slot=computed(()=>(this.w()-this.left()-8)/Math.max(1,this.n()));
  x(i:number):number{return this.columns()?this.left()+4+(i+.5)*this.slot():this.left()+8+i*(this.w()-this.left()-20)/Math.max(1,this.n()-1);}
  y(v:number):number{const {lo,hi}=this.range(),r=(v-lo)/(hi-lo),h=this.height()-this.top-this.bottom;return this.top+(this.invert()?r:1-r)*h;}
  readonly xTicks=computed(()=>Object.entries(this.view().dates?monthAxis(this.view().dates!):this.axis()).map(([k,text])=>{const i=Number(k),pos=this.x(i);return {i,text,pos,anchor:pos>this.w()-22?'end':'middle'};}));
  readonly bars=computed(()=>this.view().series[0].values.map((v,i)=>{
    const b=Math.min(24,this.slot()-2),x=this.x(i)-b/2,y0=this.y(0),y1=this.y(v??0),r=Math.min(4,b/2,Math.max(0,y0-y1));
    return {i,d:!v?'':'M'+x+' '+y0+'V'+(y1+r)+'q0 '+-r+' '+r+' '+-r+'H'+(x+b-r)+'q'+r+' 0 '+r+' '+r+'V'+y0+'Z'};
  }));
  readonly bandPath=computed(()=>{
    const b=this.view().band;if(!b)return '';
    const on=b.map((v,i)=>v?{i,v}:null).filter((v):v is {i:number;v:[number,number]}=>v!==null);if(on.length<2)return '';
    return 'M'+on.map(o=>this.x(o.i)+' '+this.y(o.v[1])).join('L')+'L'+[...on].reverse().map(o=>this.x(o.i)+' '+this.y(o.v[0])).join('L')+'Z';
  });
  path(values:(number|null)[],area:boolean):string{
    const on=values.map((v,i)=>v===null?null:{x:this.x(i),y:this.y(v)}).filter(v=>v!==null);if(!on.length)return '';
    const line='M'+on.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join('L'),base=this.height()-this.bottom;
    return area?line+'L'+on[on.length-1].x+' '+base+'L'+on[0].x+' '+base+'Z':line;
  }
  move(e:PointerEvent){
    const px=e.clientX-this.host().nativeElement.getBoundingClientRect().left;
    const i=this.columns()?Math.floor((px-this.left()-4)/this.slot()):Math.round((px-this.left()-8)/(this.w()-this.left()-20)*(this.n()-1));
    this.picked.set(Math.max(0,Math.min(this.n()-1,i)));
  }
  private grab:{x:number;back:number;moved:boolean}|null=null;
  down(e:PointerEvent){this.grab={x:e.clientX,back:this.back(),moved:false};this.host().nativeElement.setPointerCapture?.(e.pointerId);this.move(e);}
  drag(e:PointerEvent){
    const g=this.grab;
    if(!g||!this.pannable()){this.move(e);return;}
    const dx=e.clientX-g.x;if(!g.moved&&Math.abs(dx)<8)return;
    g.moved=true;this.picked.set(null);this.pan(g.back+Math.round(dx/((this.w()-this.left())/this.size())));
  }
  /** Toque sin arrastre: avisa del punto elegido, contado desde el primero de toda la serie. */
  up(){if(this.grab&&!this.grab.moved)this.tap();this.grab=null;}
  drop(){this.grab=null;}
  private tap(){if(this.n())this.opened.emit(this.labels().length-Math.min(this.back(),this.max())-this.n()+this.at());}
  private pan(n:number){this.back.set(Math.max(0,Math.min(this.max(),n)));}
  leave(e:PointerEvent){if(e.pointerType==='mouse')this.picked.set(null);}
  key(e:KeyboardEvent){if(e.key==='Enter'&&this.opens()){e.preventDefault();this.tap();return;}const d=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;if(!d)return;e.preventDefault();const next=this.at()+d;if(next<0||next>=this.n()){this.pan(this.back()-d);return;}this.picked.set(Math.max(0,Math.min(this.n()-1,this.at()+d)));}
}
