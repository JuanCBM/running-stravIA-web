import test from 'node:test';
import assert from 'node:assert/strict';
import type { Activity,Plan } from './model';
import {madridDate,monday,periodFor,previousPeriod,summarize,changePercent,similarActivities,planProgress,planSummary,calendarMonths,filterActivities,recordGroups} from './metrics';
import {pace,duration} from './format';
const a=(over:Partial<Activity>={}):Activity=>({id:'test',date:'2026-12-31',type:'running',name:'Rodaje suave',distanceKm:5,durationSec:1500,paceSecPerKm:300,elevationM:0,splits:[],race:null,marks:[],...over});
const p=(over:Partial<Plan>={}):Plan=>({date:'2026-12-31',type:'running',name:'Rodaje suave',status:'confirmed',activityId:'test',targetDistanceKm:4,targetDistanceRangeKm:null,targetDurationSec:null,targetPaceRangeSecPerKm:null,blocks:[],...over});
test('Madrid local calendar date at midnight and DST',()=>{
  assert.equal(madridDate(new Date('2026-12-31T23:30:00Z')),'2027-01-01');
  assert.equal(madridDate(new Date('2026-07-01T22:15:00Z')),'2026-07-02');
  assert.equal(monday('2027-01-01'),'2026-12-28');
  assert.equal(monday('2026-03-29'),'2026-03-23');
});
test('partial week compares same elapsed days, including cross-year',()=>{
  const x=periodFor('2027-01-01','week','2027-01-01');
  assert.deepEqual(x,{start:'2026-12-28',end:'2027-01-01',fullEnd:'2027-01-03',partial:true});
  assert.deepEqual(previousPeriod(x,'week'),{start:'2026-12-21',end:'2026-12-25',fullEnd:'2026-12-27',partial:true});
});
test('partial month clamps previous month and full month uses whole previous month',()=>{
  assert.equal(previousPeriod(periodFor('2028-03-30','month','2028-03-30'),'month').end,'2028-02-29');
  assert.equal(previousPeriod(periodFor('2026-02-01','month','2026-03-01'),'month').end,'2026-01-31');
});
test('weighted pace only uses sessions with distance and time; running separate from cycling',()=>{
  const s=summarize([a(),a({id:'b',distanceKm:10,durationSec:3600,elevationM:null}),a({distanceKm:3,durationSec:null}),a({type:'cycling',distanceKm:100})]);
  assert.equal(s.distanceKm,18);assert.equal(s.paceSecPerKm,5100/15);assert.equal(s.distanceCount,3);assert.equal(s.elevationCount,2);assert.equal(s.elevationM,0);
});
test('zero denominators return missing, not NaN or Infinity',()=>{
  assert.equal(summarize([]).paceSecPerKm,null);assert.equal(changePercent(8,0),null);assert.equal(planProgress(p({targetDistanceKm:0}),a()),null);assert.equal(planSummary([],[]).percent,null);
  assert.equal(pace(359.7),'6:00');assert.equal(duration(3699),'1:01:39');
});
test('similarity uses same sport, excludes self, distance within 20%',()=>{
  const x=a();const rows=[x,a({id:'b',distanceKm:6}),a({id:'c',distanceKm:4.9}),a({id:'d',distanceKm:6.1}),a({id:'e',type:'cycling'})];
  assert.deepEqual(similarActivities(x,rows).map(r=>r.id),['c','b']);
});
test('compliance uses confirmed comparable plans only',()=>{
  const x=planSummary([p(),p({status:'proposal'}),p({activityId:null}),p({targetDistanceKm:null})],[a()]);
  assert.deepEqual(x,{count:1,target:4,actual:5,percent:125});
});
test('calendar respects leap years, no-data distinct from other activity and missing distance',()=>{
  const months=calendarMonths(2028,[a({date:'2028-02-01',type:'cycling'}),a({date:'2028-02-02',distanceKm:null})]);
  assert.equal(months[1].days.length,29);assert.equal(months[1].days[0].activities,1);assert.equal(months[1].days[0].runs,0);assert.equal(months[1].days[1].runs,1);assert.equal(months[1].days[1].distanceCount,0);assert.equal(months[1].days[2].activities,0);
});
test('filters are accent-insensitive and integrate dates/type/sort',()=>{
  const rows=[a({name:'Competición',distanceKm:5}),a({name:'Competición',distanceKm:8,id:'b'}),a({name:'Competición',date:'2026-12-29'}),a({name:'Competición',type:'cycling'})];
  assert.deepEqual(filterActivities(rows,{query:'competicion',type:'running',sort:'distance',from:'2026-12-30',to:''}).map(r=>r.id),['b','test']);
});
test('race marks cannot be invented from an activity exceeding the nominal distance',()=>{
  const groups=recordGroups([a({race:{name:'10 km',distanceKm:10},distanceKm:10,durationSec:2780}),
    a({id:'different',race:{name:'Media maratón',distanceKm:21.0975},distanceKm:21.29,durationSec:6191,marks:[{distanceKm:21.0975,durationSec:6129}]})]);
  assert.equal(groups.length,2);assert.equal(groups[0].best.durationSec,2780);assert.equal(groups[1].best.durationSec,6129);assert.equal(groups[1].results.length,1);
});
