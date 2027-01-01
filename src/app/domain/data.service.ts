import { Injectable, signal } from '@angular/core';
import type { AthleteData } from './model';

@Injectable({providedIn:'root'})
export class DataService {
  readonly data=signal<AthleteData|null>(null);
  readonly error=signal(false);
  readonly loading=signal(true);
  private requested=false;
  async load(){
    if(this.requested)return;
    this.requested=true;
    this.loading.set(true);this.error.set(false);
    try {
      const result=await fetch(new URL('data/athlete.json',document.baseURI),{cache:'no-cache'});
      if(!result.ok)throw new Error('unavailable');
      const d:unknown=await result.json();
      if(!d||typeof d!=='object'||!('schemaVersion' in d)||d.schemaVersion!==2||!('activities' in d)||!Array.isArray(d.activities)||!('plans' in d)||!Array.isArray(d.plans)||!('events' in d)||!Array.isArray(d.events))throw new Error('invalid');
      // «Carrera» queda para las competiciones: una salida sin nombre propio se llama «Salida».
      const data=d as AthleteData;
      this.data.set({...data,activities:data.activities.map(a=>a.type==='running'&&!a.race&&a.name==='Carrera'?{...a,name:'Salida'}:a)});
    }catch{this.error.set(true);this.requested=false;}finally{this.loading.set(false);}
  }
}
