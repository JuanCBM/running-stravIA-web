import {Component,computed,input} from '@angular/core';
import {trip} from '../domain/fun';
import * as f from '../domain/format';
@Component({selector:'rs-journey',standalone:true,template:`
<div class="journey"><p class="journey-km">{{f.integer(km())}} <small>km {{label()}}</small></p>
  @if(t().done;as d){<p>Podrías haber ido de <b>Madrid a {{d.place}}</b> y aún te sobrarían {{f.integer(d.spare)}} km.</p>}
  @if(t().next;as n){<div class="meter" aria-hidden="true"><i [style.width.%]="n.share"></i></div><p class="note">Te faltan {{f.integer(n.left)}} km para {{n.place==='la vuelta al mundo'?'dar '+n.place:'llegar a '+n.place}}.</p>}
</div>`})
export class JourneyComponent{readonly km=input.required<number>();readonly label=input('corriendo');readonly f=f;readonly t=computed(()=>trip(this.km()));}
