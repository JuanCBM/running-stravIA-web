import {Injectable,computed,inject,signal} from '@angular/core';
import {DataService} from './data.service';
import {madridDate,summarize,within} from './metrics';
import {fitnessSeries,thresholdPace,upcoming} from './training';
const TARGETS:Record<number,number>={2027:1500};
/** Cálculos que comparten varias páginas. */
@Injectable({providedIn:'root'})
export class SeasonService{
  private readonly store=inject(DataService);
  readonly data=computed(()=>this.store.data()!);
  readonly today=madridDate();readonly year=Number(this.today.slice(0,4));
  readonly rows=computed(()=>this.data().activities.filter(a=>a.date<=this.today));
  readonly threshold=computed(()=>thresholdPace(this.rows(),this.today)??330);
  readonly fitness=computed(()=>fitnessSeries(this.rows(),this.threshold(),this.today));
  readonly races=computed(()=>upcoming(this.data().events,this.today));
  readonly thisYear=computed(()=>summarize(within(this.rows(),this.year+'-01-01',this.today)));
  readonly lastYear=computed(()=>summarize(within(this.rows(),this.year-1+'-01-01',this.year-1+'-12-31')));
  private readonly saved=signal<number|null>(null);
  readonly goal=computed(()=>this.saved()??TARGETS[this.year]??Math.max(100,Math.ceil(this.lastYear().distanceKm/50)*50));
  constructor(){try{const n=Number(localStorage.getItem('rs-goal-'+this.year));if(n>0)this.saved.set(n);}catch{}}
  setGoal(n:number){if(!Number.isFinite(n)||n<1||n>20000)return;const km=Math.round(n);this.saved.set(km);try{localStorage.setItem('rs-goal-'+this.year,String(km));}catch{}}
}
