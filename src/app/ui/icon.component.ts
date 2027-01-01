import {Component,input} from '@angular/core';
@Component({
  selector:'rs-icon',standalone:true,
  template:`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    @switch(name()){
      @case('home'){<path d="m3 10 9-7 9 7v10H4V10M9 20v-6h6v6"/>}
      @case('progress'){<path d="M3 20h18M5 16v-5m5 5V7m5 9v-3m5 3V4"/>}
      @case('activity'){<path d="M3 12h4l3-7 4 14 3-7h4"/>}
      @case('trophy'){<path d="M7 4h10v7a5 5 0 0 1-10 0V4ZM7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 4v4m-4 0h8"/>}
      @case('plan'){<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18m5 5h4m-4 3h7"/>}
      @case('sun'){<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>}
      @case('moon'){<path d="M20 15.5A9 9 0 0 1 8.5 4a9 9 0 1 0 11.5 11.5Z"/>}
      @case('arrow'){<path d="M5 12h14m-6-6 6 6-6 6"/>}
      @case('left'){<path d="m14 6-6 6 6 6"/>}
      @case('right'){<path d="m10 6 6 6-6 6"/>}
      @case('search'){<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>}
    }
  </svg>`,
  styles:[':host{display:inline-flex;align-items:center;justify-content:center;flex:none}']
})
export class IconComponent {readonly name=input.required<string>();}
