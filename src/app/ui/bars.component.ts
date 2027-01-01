import {Component,computed,input} from '@angular/core';
export interface Bar {name:string;value:number;text:string;}
@Component({selector:'rs-bars',standalone:true,template:`
<ol class="places">@for(b of rows();track b.name){<li><span>{{b.name}}</span><span class="place-track" aria-hidden="true"><i [style.width.%]="b.width"></i></span><b>{{b.text}}</b></li>}</ol>`})
export class BarsComponent{readonly bars=input.required<Bar[]>();readonly rows=computed(()=>{const max=Math.max(1,...this.bars().map(b=>b.value));return this.bars().map(b=>({...b,width:b.value/max*100}));});}
