import {Directive,ElementRef,inject,output,DestroyRef} from '@angular/core';
/** Deslizar en horizontal: 1 hacia delante, -1 hacia atrás. Respeta gráficas, tablas y campos. */
@Directive({selector:'[rsSwipe]',standalone:true})
export class SwipeDirective{
  readonly rsSwipe=output<1|-1>();
  constructor(){
    const el=inject(ElementRef).nativeElement as HTMLElement;let from:Touch|null=null;
    const start=(e:TouchEvent)=>{from=e.touches.length===1&&!(e.target as HTMLElement).closest('.chart,.race-scroll,.grid-scroll,.table-scroll,select,input')?e.touches[0]:null;};
    const end=(e:TouchEvent)=>{if(!from)return;const t=e.changedTouches[0],dx=t.clientX-from.clientX,dy=t.clientY-from.clientY;from=null;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy))this.rsSwipe.emit(dx<0?1:-1);};
    el.addEventListener('touchstart',start,{passive:true});el.addEventListener('touchend',end,{passive:true});
    inject(DestroyRef).onDestroy(()=>{el.removeEventListener('touchstart',start);el.removeEventListener('touchend',end);});
  }
}
