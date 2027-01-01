import {Component,computed,input,signal} from '@angular/core';
export interface ChartPoint {label:string;value:number|null;display:string;detail:string;partial?:boolean;}
@Component({
  selector:'rs-bar-chart',standalone:true,
  template:`
  <div class="bar-chart" role="group" [attr.aria-label]="label()">
    @for(point of points();track $index){
      <button type="button" class="bar-row" [class.selected]="selected()===$index" [attr.aria-pressed]="selected()===$index"
        [attr.aria-label]="point.label+': '+point.display+(point.partial?', periodo parcial':'')+'. '+point.detail" (click)="selected.set($index)">
        <span class="bar-label">{{point.label}} @if(point.partial){<small>Parcial</small>}</span>
        <span class="bar-track" aria-hidden="true"><span class="bar-fill" [class.partial]="point.partial" [style.width.%]="point.value!==null?point.value/max()*100:0"></span></span>
        <strong class="bar-value">{{point.display}}</strong>
      </button>
    }
  </div>
  @if(points()[selected()];as p){<div class="chart-note" aria-live="polite">{{p.label}} · {{p.detail}}</div>}
  `
})
export class BarChartComponent{
  readonly points=input.required<ChartPoint[]>();
  readonly label=input.required<string>();
  readonly selected=signal(-1);
  readonly max=computed(()=>Math.max(1,...this.points().map(p=>p.value??0)));
}
