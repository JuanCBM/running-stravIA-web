import test from 'node:test';
import assert from 'node:assert/strict';
import type {Activity,PlannedRace} from './model';
import {cumulative,efforts,fitnessSeries,lastEdition,load,predict,predictRace,recordsIn,thresholdPace,upcoming,weekStreak,weeks,zoneTimes} from './training';
const split=(p:number,d=1)=>({distanceKm:d,paceSecPerKm:p,elevationDeltaM:null});
const a=(o:Partial<Activity>={}):Activity=>({id:'x',date:'2026-12-01',type:'running',name:'Carrera',distanceKm:10,durationSec:3000,paceSecPerKm:300,elevationM:0,splits:[],race:null,marks:[],...o});
const ten=a({id:'ten',name:'10 km',durationSec:2780,race:{name:'10 km',distanceKm:10},splits:Array(10).fill(split(277))});
test('best efforts use consecutive full km, official time first, no treadmill',()=>{
  assert.equal(efforts([a({splits:[split(300),split(250),split(260),split(200,0.4)]})],3)[0].durationSec,810);
  assert.equal(efforts([a({splits:[split(300),split(250,0.9),split(260)]})],3).length,0);
  assert.equal(efforts([a({name:'Cinta',splits:[split(200)]})],1).length,0);
  assert.deepEqual([efforts([ten],10)[0].durationSec,efforts([ten],10)[0].kind],[2780,'official']);
  assert.ok(recordsIn(ten,[ten]).some(e=>e.distanceKm===5));
});
test('predictions follow Riegel, ignore old or future efforts',()=>{
  const p=predict([a({race:{name:'10 km',distanceKm:10},durationSec:2780})],21.0975,'2026-12-31')!;
  assert.equal(Math.round(p.durationSec),Math.round(2780*2.10975**1.06));
  assert.equal(predict([ten],10,'2027-09-01'),null);assert.equal(predict([ten],10,'2026-11-01'),null);
  const t=thresholdPace([a({race:{name:'10 km',distanceKm:10},durationSec:3600})],'2026-12-31')!;assert.equal(Math.round(t),360);
});
const trail:PlannedRace={name:'La Antigua',date:'2027-05-30',dateStatus:'estimated',kind:'trail',distances:[]};
test('trail needs known climb',()=>{
  assert.equal(predictRace([ten],trail,{distanceKm:15,elevationM:null},'2026-12-31'),null);
  assert.ok(predictRace([ten],trail,{distanceKm:15,elevationM:500},'2026-12-31')!>predictRace([ten],{...trail,kind:'road'},{distanceKm:15,elevationM:500},'2026-12-31')!);
});
test('an hour at threshold is 100 points; other sports and missing time add none',()=>{
  assert.equal(Math.round(load(a({distanceKm:12,durationSec:3600,paceSecPerKm:300}),300)),100);
  assert.equal(load(a({type:'cycling'}),300),0);assert.equal(load(a({durationSec:null}),300),0);
});
test('zones add up to the time run',()=>{
  const z=zoneTimes([a({splits:[split(300),split(400),split(280)]})],300);
  assert.equal(z.reduce((x,y)=>x+y,0),980);assert.deepEqual(z,[400,0,0,300,280]);
});
test('fitness skips warm-up and isolated old sessions',()=>{
  const rows=[a({date:'2025-10-19'}),...Array.from({length:10},(_,i)=>a({date:'2026-10-'+String(i*3+1).padStart(2,'0')}))];
  const s=fitnessSeries(rows,300,'2026-11-20');
  assert.equal(s[0].date,'2026-11-12');assert.equal(s.at(-1)!.date,'2026-11-20');assert.ok(s.at(-1)!.form>0);
  assert.deepEqual(fitnessSeries([],300,'2026-11-20'),[]);
});
test('weeks, streak, yearly total, race matching',()=>{
  const rows=['2026-12-29','2026-12-22','2026-12-15','2026-12-08','2026-12-01'].map(date=>a({date}));
  const w=weeks(rows,300,'2027-01-01',2);
  assert.deepEqual(w.map(x=>x.start),['2026-12-21','2026-12-28']);assert.equal(w[1].km,10);assert.ok(w[1].high!>w[1].low!);assert.equal(w[0].low,null);
  assert.equal(weekStreak(rows,'2027-01-01'),5);assert.equal(weekStreak(rows,'2027-01-05'),5);assert.equal(weekStreak(rows,'2027-01-12'),0);
  const c=cumulative(rows,2026,'2026-12-30');assert.equal(c[363],50);assert.equal(c[364],null);
  const old=a({name:'Carrera La Antigua',race:{name:'Carrera La Antigua',distanceKm:null}});
  assert.equal(lastEdition(trail,[old])!.activity,old);assert.equal(lastEdition(trail,[a({name:'La Antigua'})]),null);
  assert.deepEqual(upcoming([trail,{...trail,date:null},{...trail,date:'2026-05-30'}],'2027-01-01'),[trail]);
});
