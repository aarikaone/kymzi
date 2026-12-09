import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyPreview,makePhotoCheckIn,searchCheckInPlaces,nearbyCheckInPlaces,publishPhotoCheckIn,placeCheckInFeed,readPreview,cleanPlaceVenue,type PreviewState} from './index.ts';
import {VISITED_JPEGS} from './visited-photo-fixture.ts';
import {DEFAULT_PHOTO_RECIPE,PHOTO_FILTERS,photoColorMatrix,applyPhotoMatrix} from '../../shared/photoFilters.ts';
const NOW=new Date('2026-12-08T08:00:00Z'),seed=():PreviewState=>({...emptyPreview(NOW),profile:{name:'123456',avatar:'cloud',ageBand:'25-30'}});
test('nearby search uses device coordinates, a bounded radius and distance ordering',()=>{
 const found=nearbyCheckInPlaces({latitude:12.975,longitude:77.59333});assert.equal(found[0].name,'Cubbon Park');assert.equal(found[0].distanceKm,0);assert.ok(found.every(p=>p.city==='Bengaluru'));assert.ok(found.every((p,i)=>!i||p.distanceKm!>=found[i-1].distanceKm!));assert.equal(nearbyCheckInPlaces({latitude:0,longitude:0}).length,0);assert.equal(nearbyCheckInPlaces({latitude:Infinity,longitude:0}).length,0);assert.equal(nearbyCheckInPlaces({latitude:91,longitude:0}).length,0);
 assert.equal(searchCheckInPlaces('Bangalore')[0].city,'Bengaluru');assert.equal(searchCheckInPlaces('Hawa Jaipur')[0].name,'Hawa Mahal');assert.equal(searchCheckInPlaces('nonexistent xyz').length,0);
});
test('photo check-ins retain selected venue details after reload without claiming verified presence',()=>{
 const before=seed(),place=searchCheckInPlaces('Cubbon')[0],draft=makePhotoCheckIn(place,VISITED_JPEGS[0],'A quiet green escape.','checkin-1'),next=publishPhotoCheckIn(before,draft,NOW),restored=readPreview(JSON.parse(JSON.stringify(next)),NOW),post=placeCheckInFeed(restored,undefined,NOW).find(p=>p.id===draft.id)!;
 assert.equal(post.activity,'check-in');assert.equal(post.location.source,'maps');assert.deepEqual(post.location.placePin,{latitude:place.latitude,longitude:place.longitude});assert.deepEqual(post.venue,place.venue);assert.equal(post.photos?.length,1);assert.equal(post.tip,'A quiet green escape.');assert.deepEqual(restored.profile?.travel?.arrivals??[],[]);assert.deepEqual(JSON.parse(JSON.stringify(restored.daily)),JSON.parse(JSON.stringify(before.daily)));assert.equal(publishPhotoCheckIn(next,draft,NOW),next);assert.equal(publishPhotoCheckIn(next,{...draft,id:'checkin-2'},NOW).placeJournal?.entries.length,2);
 assert.throws(()=>publishPhotoCheckIn(before,{...draft,photos:[]},NOW),/photo/);assert.throws(()=>makePhotoCheckIn(place,'https://example.com/not-my-photo.jpg'),/photo/);
});
test('venue links strip unsafe schemes and retain a clearly marked sample source',()=>{
 const safe=cleanPlaceVenue({placeId:'test',source:'sample-places',website:'javascript:alert(1)',phone:'not a phone',hours:'Daily\n9–6'});assert.equal(safe.website,undefined);assert.equal(safe.phone,undefined);assert.equal(safe.hours,'Daily9–6');assert.throws(()=>cleanPlaceVenue({placeId:'',source:'sample-places'}));
});
test('all nine photo looks are finite, export identity at zero intensity and preserve opacity',()=>{
 assert.equal(PHOTO_FILTERS.length,9);assert.equal(new Set(PHOTO_FILTERS.map(p=>p.id)).size,9);
 for(const p of PHOTO_FILTERS){const matrix=photoColorMatrix({...DEFAULT_PHOTO_RECIPE,preset:p.id});assert.equal(matrix.length,20);assert.ok(matrix.every(Number.isFinite));const pixel=applyPhotoMatrix(new Uint8ClampedArray([30,80,150,220]),matrix);assert.equal(pixel[3],220);const zero=photoColorMatrix({...DEFAULT_PHOTO_RECIPE,preset:p.id,intensity:0});assert.deepEqual([...applyPhotoMatrix(new Uint8ClampedArray([30,80,150,220]),zero)],[30,80,150,220]);}
 const mono=applyPhotoMatrix(new Uint8ClampedArray([150,80,30,255]),photoColorMatrix({...DEFAULT_PHOTO_RECIPE,preset:'mono'}));assert.equal(mono[0],mono[1]);assert.equal(mono[1],mono[2]);
});
