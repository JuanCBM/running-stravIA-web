import test from 'node:test';
import assert from 'node:assert/strict';
import type {Activity} from './model';
import {newsFor,raceHistory,raceSlug,shoeWear} from './news';
let n=0;
const a=(date:string,km:number,sec:number,race:string|null=null):Activity=>({id:'t'+(++n),date,type:'running',name:race??'Carrera',distanceKm:km,durationSec:sec,paceSecPerKm:sec/km,elevationM:0,splits:[],race:race?{name:race,distanceKm:null,place:null}:null,marks:[]});
test('el desgaste usa el límite propio y omite las retiradas',()=>{
  const w=shoeWear([{name:'A',km:600,retired:false},{name:'B',km:600,retired:false},{name:'C',km:900,retired:true}],{B:600});
  assert.deepEqual(w.map(x=>[x.name,x.limit,x.state]),[['B',600,'over'],['A',700,'soon']]);
});
test('la ficha compara tiempo solo con distancia parecida',()=>{
  const h=raceHistory([a('2024-09-29',5.5,1500,'Legua Ñ'),a('2025-09-28',5.48,1600,'Legua Ñ'),a('2026-09-28',10,3000,'Legua Ñ')],raceSlug('Legua Ñ'));
  assert.equal(h[0].deltaSec,null);assert.ok(h[0].deltaPace!==null);assert.equal(h[1].deltaSec,100);assert.equal(h[2].best,true);assert.equal(h[2].deltaSec,null);
});
test('sin nada que contar no hay novedades',()=>{assert.deepEqual(newsFor([a('2026-05-01',5,1500)],'2026-06-15',1000,[]),[]);});
test('avisa de carrera reciente, zapatillas y cierre de año, tres como mucho',()=>{
  const rows=[a('2026-12-27',5,2000,'San Silvestre'),a('2025-12-27',5,1900,'San Silvestre')];
  const out=newsFor(rows,'2027-01-01',1500,shoeWear([{name:'A',km:690,retired:false}],{}));
  assert.ok(out.length<=3);assert.equal(out[0].link,'/carreras/san-silvestre');assert.match(out[1].title,/relevo/);assert.match(out[2].title,/2026/);
});
