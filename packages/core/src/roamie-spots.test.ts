import test from 'node:test';
import assert from 'node:assert/strict';
import {groupRoamieSpots,spotAuthor,countryById,loadTravelCityPlaces,parseMapsPlaceLink,type RoamieCity,type PlaceFeedItem,type Profile} from './index.ts';
const profile:Profile={name:'123456',username:'ava_roams',ageBand:'25-30',avatar:'cloud'},people=[{id:'a',name:'@aya',avatar:'sprout' as const},{id:'b',name:'@bea',avatar:'boba' as const},{id:'c',name:'@cleo',avatar:'astro' as const}],now='2026-12-09T06:00:00Z';
const post=(id:string,peerId='a',change:Partial<PlaceFeedItem>={}):PlaceFeedItem=>({id,name:'Sensō-ji',categoryId:'attraction',location:{city:'Tokyo',country:'Japan',countryCode:'JP',source:'manual'},checkedInAt:now,ageBand:'25-30',alias:people.find(p=>p.id===peerId)?.name??'You',peerId,you:false,artworkId:'jp-1',activity:'memory',...change});
const city=(posts:PlaceFeedItem[],roamies=people):RoamieCity=>({country:countryById('JP')!,roamies,posts});
test('one spot retains each Roamie and their posts while counting people once',()=>{
 const a=post('a1','a',{activity:'check-in',photos:[{id:'p1',image:'photo-a'},{id:'p2',image:'photo-b'}]}),b=post('b1','b',{photos:[{id:'p1',image:'photo-c'}]}),again=post('a2','a',{activity:'check-in',photos:[{id:'p3',image:'photo-a'}]});
 const input=city([a,b,again,a]),original=JSON.stringify(input),spots=groupRoamieSpots(input,profile),s=spots[0];
 assert.equal(spots.length,1);assert.equal(s.posts.length,3);assert.equal(s.people.length,2);assert.equal(s.roamieCount,2);assert.equal(s.photoCount,3);assert.equal(s.views.length,3);assert.equal(s.checkInCount,1);assert.equal(spotAuthor(s,b)!.name,'@bea');assert.equal(s.people.find(p=>p.id==='a')!.postIds.length,2);assert.equal(JSON.stringify(input),original);
});
test('keeps same-name branches separate when Maps identifies different physical places',async()=>{
 const places=await loadTravelCityPlaces('JP'),a=post('first','a',{artworkId:undefined,maps:parseMapsPlaceLink('https://www.google.com/maps/search/?api=1&query=Sens%C5%8D-ji&query_place_id=physical-one')}),b=post('second','b',{artworkId:undefined,maps:parseMapsPlaceLink('https://www.google.com/maps/search/?api=1&query=Sens%C5%8D-ji&query_place_id=physical-two')});
 assert.equal(groupRoamieSpots(city([a,b]),profile,places).length,2);
 const renamed={...b,name:'Sensoji temple',maps:a.maps};assert.equal(groupRoamieSpots(city([a,renamed]),profile,places).length,1);
});
test('merges a known catalogue attraction with a named photo while retaining a stable post anchor',async()=>{
 const places=await loadTravelCityPlaces('JP'),a=post('known'),b=post('named','b',{artworkId:undefined});
 const before=groupRoamieSpots(city([a,b]),profile),after=groupRoamieSpots(city([a,b]),profile,places);assert.equal(after.length,1);assert.equal(after[0].place?.id,'jp-1');for(const p of [a,b])assert.ok(after.find(s=>s.posts.some(post=>post.id===p.id)));assert.equal(before.length,1);assert.equal(before[0].roamieCount,after[0].roamieCount);assert.equal(before.reduce((n,s)=>n+s.posts.length,0),2);
});
test('uses normalized names with exact addresses but does not guess unlocated same-name spots',()=>{
 const a=post('cafe-a','a',{name:'Corner Café',artworkId:undefined,location:{city:'Tokyo',country:'Japan',source:'manual',address:'1 River Street'}}),b=post('cafe-b','b',{name:'CORNER CAFE',artworkId:undefined,location:{city:'Tokyo',country:'Japan',source:'manual',address:'1 River Street'}});
 assert.equal(groupRoamieSpots(city([a,b]),profile).length,1);assert.equal(groupRoamieSpots(city([a,{...b,location:{...b.location,address:'99 River Street'}}]),profile).length,2);
 assert.equal(groupRoamieSpots(city([{...a,location:{...a.location,address:undefined}},{...b,location:{...b.location,address:undefined}}]),profile).length,2);
});
test('excludes other cohorts, cities and unconnected authors, and keeps private children private',()=>{
 const own=post('you','',{you:true,peerId:undefined,alias:'You'}),input=city([post('allowed'),post('unknown','stranger'),post('other-age','b',{ageBand:'16-17'}),post('other-city','b',{location:{city:'London',country:'Japan',source:'manual'}}),post('other-country','b',{location:{city:'Tokyo',country:'Canada',source:'manual'}}),own]);
 const result=groupRoamieSpots(input,profile)[0];assert.deepEqual(result.posts.map(p=>p.id).sort(),['allowed','you']);assert.equal(result.roamieCount,1);assert.equal(result.people.length,2);
 const child={...profile,ageBand:'10-12' as const},privateCity=city(input.posts.map(p=>({...p,ageBand:'10-12'})));assert.deepEqual(groupRoamieSpots(privateCity,child)[0].posts.map(p=>p.id),['you']);
 const withoutA=city([post('hidden'),post('shown','b')],people.filter(p=>p.id!=='a'));assert.deepEqual(groupRoamieSpots(withoutA,profile)[0].people.map(p=>p.id),['b']);
});
test('does not turn memories into check-ins or duplicate a shared illustration into multiple photos',()=>{
 const s=groupRoamieSpots(city([post('a'),post('b','b'),post('c','c')]),profile)[0];assert.equal(s.roamieCount,3);assert.equal(s.posts.length,3);assert.equal(s.photoCount,0);assert.equal(s.views.length,1);assert.equal(s.checkInCount,0);
});
