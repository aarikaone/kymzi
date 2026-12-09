import {parseMapsPlaceLink} from './map-links.ts';
import {GEM_SEARCH_PLACES,searchGemPlaces,type GemSearchPlace} from './gem-place-search.ts';
import {cleanPlaceDraft,emptyPlaceJournal,type PlaceDraft} from './place-checkins.ts';
import type {PreviewState} from './preview.ts';

import {type PlaceVenue} from './place-venue.ts';
export {cleanPlaceVenue,type PlaceVenue} from './place-venue.ts';
const places:CheckInPlace[]=GEM_SEARCH_PLACES.filter(p=>p.latitude!==undefined&&p.longitude!==undefined).map((p,i)=>({...p,latitude:p.latitude!,longitude:p.longitude!,venue:{placeId:p.id,source:'sample-places',website:`https://example.com/places/${p.id}`,phone:`+1 202 555 ${String(100+i).padStart(4,'0')}`,hours:p.categoryId==='street'?'Open all day':'Daily · 9:00 AM–6:00 PM'}}));
export type CheckInPlace=GemSearchPlace & {latitude:number;longitude:number;venue:PlaceVenue;distanceKm?:number};
export function distanceKm(a:{latitude:number;longitude:number},b:{latitude:number;longitude:number}){
 const rad=(n:number)=>n*Math.PI/180,dlat=rad(b.latitude-a.latitude),dlon=rad(b.longitude-a.longitude),x=Math.sin(dlat/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(dlon/2)**2;
 return 6371*2*Math.atan2(Math.sqrt(Math.min(1,x)),Math.sqrt(Math.max(0,1-x)));
}
export function nearbyCheckInPlaces(point:{latitude:number;longitude:number},radiusKm=35):CheckInPlace[]{
 if(!Number.isFinite(point.latitude)||Math.abs(point.latitude)>90||!Number.isFinite(point.longitude)||Math.abs(point.longitude)>180)return [];
 return places.map(p=>({...p,distanceKm:distanceKm(point,p)})).filter(p=>p.distanceKm<=radiusKm).sort((a,b)=>a.distanceKm-b.distanceKm);
}
export function searchCheckInPlaces(query:string):CheckInPlace[]{const ids=new Set(searchGemPlaces(query).map(p=>p.id));return places.filter(p=>ids.has(p.id));}
export function makePhotoCheckIn(place:CheckInPlace,image:string,tip='',id=`checkin-${Date.now()}-${Math.random().toString(36).slice(2,10)}`):PlaceDraft{
 return cleanPlaceDraft({id,name:place.name,categoryId:place.categoryId,location:{city:place.city,country:place.country,address:place.address,placePin:{latitude:place.latitude,longitude:place.longitude},source:'maps'},venue:place.venue,maps:parseMapsPlaceLink(place.mapsUrl),photos:[{id:`${id}-photo`,image}],tip});
}
export function publishPhotoCheckIn(state:PreviewState,draft:PlaceDraft,now=new Date()):PreviewState{
 if(!state.profile)throw new Error('Create your profile first.');
 const entry=cleanPlaceDraft(draft),journal=state.placeJournal??emptyPlaceJournal(now);
 if(!entry.photos?.length||!entry.venue||!entry.location.placePin)throw new Error('Choose a place and add a photo.');
 if(journal.entries.some(p=>p.id===entry.id))return state;
 return {...state,placeJournal:{...journal,entries:[...journal.entries,{...entry,ageBand:state.profile.ageBand,checkedInAt:now.toISOString()}].slice(-120)}};
}
