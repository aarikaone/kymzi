import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyPreview,emptyLaunch,seedGlobalPals,simulatePalUnlock,roamieCities,confirmPlaceCheckIn,loadTravelCityPlaces,type PreviewState} from './index.ts';
import {cityBoardColumns,cityBoardTiles} from '../../shared/roamieCityBoard.ts';
const now=new Date('2026-12-09T06:00:00Z');
function seed():PreviewState{return seedGlobalPals(simulatePalUnlock({...emptyPreview(now),profile:{name:'123456',avatar:'cloud',ageBand:'25-30'},launch:emptyLaunch(now)},now),now);}
test('groups only connected cities and their posts without mutating the save',()=>{
 let s=seed();s=confirmPlaceCheckIn(s,{id:'own-tokyo',name:'Tokyo corner café',categoryId:'cafe',location:{city:'Tokyo',country:'Japan',countryCode:'JP',source:'manual'}},now);
 s=confirmPlaceCheckIn(s,{id:'canada-london',name:'Canadian café',categoryId:'cafe',location:{city:'London',country:'Canada',countryCode:'CA',source:'manual'}},now);
 const original=JSON.stringify(s),cities=roamieCities(s,now),tokyo=cities.find(c=>c.country.id==='JP')!;
 assert.equal(cities.length,3);assert.ok(cities.every(c=>c.roamies.length===1));assert.ok(tokyo.posts.some(p=>p.id==='own-tokyo'));
 for(const city of cities){assert.ok(city.posts.every(p=>p.location.city===city.country.city));assert.ok(!city.posts.some(p=>p.id==='canada-london'));}
 assert.equal(JSON.stringify(s),original);
 const blocked={...s,blocked:[tokyo.roamies[0].id]};assert.ok(!roamieCities(blocked,now).some(c=>c.country.id==='JP'));
});
test('city board deduplicates photos and attractions, mixes sources and balances two columns',async()=>{
 const city=roamieCities(seed(),now).find(c=>c.country.id==='JP')!,places=await loadTravelCityPlaces('JP');assert.ok(city.posts.length>0);assert.ok(places.length>0);
 const shared={...city.posts[0],name:places[0].name,artworkId:places[0].id},posts=[shared,shared],all=cityBoardTiles([...places,places[0]],posts,'all');
 assert.equal(all.filter(t=>t.type==='post').length,1);assert.ok(!all.some(t=>t.type==='attraction'&&t.place.id===places[0].id));assert.equal(new Set(all.map(t=>t.id)).size,all.length);
 assert.equal(cityBoardTiles(places,posts,'attractions').length,places.length);assert.equal(cityBoardTiles(places,posts,'posts').length,1);
 const columns=cityBoardColumns(all);assert.ok(columns.every(c=>c.length>0));assert.equal(columns.flat().length,all.length);assert.deepEqual(cityBoardColumns(all),columns);
});
