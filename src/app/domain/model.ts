export type Sport = 'running' | 'cycling' | 'strength' | 'walking' | 'other';
export interface Split { distanceKm: number|null; paceSecPerKm: number|null; elevationDeltaM: number|null; }
export interface Mark { distanceKm:number; durationSec:number; }
export interface Race { name:string; distanceKm:number|null; place?:string|null; }
export interface Activity {
  id:string; date:string; type:Sport; name:string;
  distanceKm:number|null; durationSec:number|null; paceSecPerKm:number|null; elevationM:number|null;
  splits:Split[]; race:Race|null; marks:Mark[];
}
export type PlanStatus = 'confirmed'|'proposal'|'programmed'|'unverified';
export interface PlanBlock {
  name:string; repetitions:number|null; distanceKm:number|null; durationSec:number|null;
  paceMinSecPerKm:number|null; paceMaxSecPerKm:number|null; recoverySec:number|null; speedKmh:number|null;
}
export interface Plan {
  date:string; type:Sport; name:string; status:PlanStatus; activityId:string|null;
  targetDistanceKm:number|null; targetDurationSec:number|null;
  targetDistanceRangeKm:[number,number]|null; targetPaceRangeSecPerKm:[number,number]|null; blocks:PlanBlock[];
}
export interface PlannedRace {
  name:string;date:string|null;dateStatus:'confirmed'|'estimated'|null;kind:'road'|'trail'|null;
  distances:{distanceKm:number;elevationM:number|null}[];
}
export interface AthleteData {schemaVersion:2;activities:Activity[];plans:Plan[];events:PlannedRace[];shoes?:{name:string;year:number;km:number}[];shoeLife?:ShoeLife[];}
export interface ShoeLife {name:string;km:number;retired:boolean;}
export const SPORTS: Record<Sport,string> = {
  running:'Carrera', cycling:'Bicicleta', strength:'Fuerza', walking:'Caminata', other:'Otros'
};
export const PLAN_STATUS: Record<PlanStatus,string> = {
  confirmed:'Confirmado', proposal:'Propuesta', programmed:'Programado', unverified:'Sin confirmar'
};
