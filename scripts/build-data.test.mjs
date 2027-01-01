import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, assertPublic, buildData } from './build-data.mjs';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const session=(over={})=>({schema_version:'1.0',id:'internal-test-id',date:'2026-12-01',
  activities:[{type:'running',distance_km:5,duration_seconds:1500,pace_seconds_per_km:300,elevation_gain_m:0,
    splits:[{km:1,pace:'5:05',heart_rate_avg_bpm:123,coordinates:[0,0]}]}],...over});
const exportOne=()=>normalize({sessions:[session()]});
test('new fields are never copied; nested sensitive fields and arbitrary text are not public',()=>{
  const src=session({notes:'private note',token:'fake-token',location:'private location',verification:'partial',source:'test'});
  Object.assign(src.activities[0],{title:'An arbitrary personal address',description:'private',local_start_time:'07:00',strava_id:123,power_avg_w:300,heart_rate_avg_bpm:123,polylines:['private'],weight_kg:50,new_field:'new'});
  const data=normalize({sessions:[src]});
  assert.equal(data.activities[0].name,'Carrera');
  assert.equal(data.activities[0].splits[0].paceSecPerKm,305);
  assert.equal(data.activities[0].elevationM,0);
  assert.equal(data.activities[0].id,'2026-12-01-running-1');
  const json=JSON.stringify(data);
  for(const key of ['notes','private','fake-token','location','heart_rate','coordinates','strava_id','local_start_time','new_field','internal-test-id','power_avg_w','weight_kg'])assert.ok(!json.includes(key));
  assert.ok(assertPublic(data));
});
test('public recursive allowlist rejects forbidden or unexpected fields at any depth',()=>{
  const candidates=[
    d=>d.token='secret',
    d=>d.activities[0].heart_rate_avg_bpm=145,
    d=>d.activities[0].splits[0].coordinates=[1,2],
    d=>d.activities[0].location='private',
    d=>d.activities[0].name='unreviewed free text',
    d=>d.activities[0].id='strava-id',
    d=>d.activities[0].extra=1,
    d=>d.activities[0].race={name:'Competición',distanceKm:10,polyline:'secret'},
    d=>d.activities[0].marks.push({distanceKm:5,durationSec:1000,weight_kg:50}),
  ];
  for(const change of candidates){const d=exportOne();change(d);assert.throws(()=>assertPublic(d));}
});
test('plans have strict allowlists at all depths and cannot publish notes or HR',()=>{
  const s=session({planned_session:{verification:'confirmed_user_acceptance',session_type:'easy_run',target_total_distance_km:5,
    notes:'private',blocks:[{phase:'easy',target_distance_km:5,target_heart_rate_bpm:140,note:'private'}]}});
  const d=normalize({sessions:[s]});
  assert.equal(d.plans[0].status,'confirmed');
  assert.equal(d.plans[0].blocks[0].distanceKm,5);
  assert.ok(!JSON.stringify(d).includes('private'));
  d.plans[0].blocks[0].target_heart_rate_bpm=145;
  assert.throws(()=>assertPublic(d));
});
test('legacy shape, missing metrics and partial splits preserved',()=>{
  const data=normalize({sessions:[{date:'2026-12-26',type:'running',status:'completed',distance_km:3.3,splits:[{km:1,pace:305},{km:.3,pace:'6:00',partial:true}]}]});
  const a=data.activities[0];assert.equal(a.durationSec,null);assert.equal(a.splits[1].distanceKm,.3);assert.equal(a.splits[0].paceSecPerKm,305);
});
test('declared duplicate enriches records without increasing volume',()=>{
  const target=session({id:'target'});
  const duplicate=session({id:'dup',duplicate_of:'target'});
  duplicate.activities[0].personal_records={half_marathon_seconds:1234};
  const d=normalize({sessions:[duplicate,target]});
  assert.equal(d.activities.length,1);assert.deepEqual(d.activities[0].marks,[{distanceKm:21.0975,durationSec:1234}]);
  duplicate.activities[0].distance_km=8;assert.throws(()=>normalize({sessions:[duplicate,target]}),/conflicting-duplicate/);
});
test('two sports on one day distinct, unmarked identical activities stop publication',()=>{
  const b=session({id:'different',activities:[{type:'cycling',distance_km:5,duration_seconds:1500}]});
  assert.equal(normalize({sessions:[session(),b]}).activities.length,2);
  assert.throws(()=>normalize({sessions:[session(),session({id:'another'})]}),/undeclared-identical/);
});
test('invalid input date and number fail; invalid source never replaces previous output',async()=>{
  assert.throws(()=>normalize({sessions:[session({date:'2026-02-31'})]}),/date/);
  const x=session();x.activities[0].distance_km=-1;assert.throws(()=>normalize({sessions:[x]}),/distance/);
  const root=await mkdtemp(join(tmpdir(),'stravia-test-'));
  try{
    await mkdir(join(root,'data/sessions'),{recursive:true});await writeFile(join(root,'data/sessions/a.json'),'{"bad":');
    const target=join(root,'old-public.json');await writeFile(target,'old');
    await assert.rejects(buildData(root,target));
    assert.equal(await readFile(target,'utf8'),'old');
  }finally{await rm(root,{force:true,recursive:true});}
});
test('planned and expressly unfinished sessions are excluded from actual results',()=>{
  const d=normalize({sessions:[session({status:'in_progress'}),session({id:'completed',date:'2026-12-02'})]});
  assert.deepEqual(d.activities.map(a=>a.date),['2026-12-02']);
});
test('unknown event titles omitted; reviewed event has no invented date',()=>{
  const d=normalize({sessions:[session()],goals:[{year:2027,events_of_interest:['Trail Íscar','unexpected personal title']}]});
  assert.deepEqual(d.events,[{name:'Trail Íscar',date:null,dateStatus:null,kind:null,distances:[]}]);
});
test('planned races publish only reviewed names, dates and distances',()=>{
  const race=(over={})=>({name:'La Antigua',date:'2027-05-30',date_status:'estimated',kind:'road',distances:[{distance_km:8,elevation_gain_m:null,note:'private'}],date_source:'private',...over});
  const run=races=>normalize({sessions:[session()],goals:[{year:2027,events_of_interest:['Trail Íscar'],planned_races:races}]});
  const d=run([race(),race({name:'unexpected personal title'})]);
  assert.deepEqual(d.events,[{name:'La Antigua',date:'2027-05-30',dateStatus:'estimated',kind:'road',distances:[{distanceKm:8,elevationM:null}]}]);
  assert.ok(!JSON.stringify(d).includes('private'));
  assert.throws(()=>run([race({date:'2027-02-30'})]),/race-date/);
  assert.throws(()=>run([race({date_status:undefined})]),/date-status/);
  d.events[0].note='x';assert.throws(()=>assertPublic(d));
});
