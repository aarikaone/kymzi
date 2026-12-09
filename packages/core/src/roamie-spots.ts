import {normalizedPlaceText} from './map-links.ts';
import type {RoamieCity} from './roamie-cities.ts';
import type {PlaceFeedItem,PlacePhoto} from './place-checkins.ts';
import type {TravelPlace} from './world-catalogue.ts';
import type {AvatarId,Profile} from './types.ts';
export type SpotRoamie={id:string;name:string;avatar:AvatarId;you:boolean;postIds:string[]};
export type SpotView={id:string;post:PlaceFeedItem;photo?:PlacePhoto};
export type RoamieSpot={id:string;name:string;posts:PlaceFeedItem[];people:SpotRoamie[];views:SpotView[];roamieCount:number;photoCount:number;checkInCount:number;place?:TravelPlace;latestAt:string};
function cataloguePlace(post:PlaceFeedItem,places:readonly TravelPlace[]){
 const explicit=places.find(p=>p.id===post.artworkId);if(explicit)return explicit;
 if(post.maps&&/:id:|:short:/.test(post.maps.identity)||post.venue?.placeId)return undefined;
 const matches=places.filter(p=>normalizedPlaceText(p.name)===normalizedPlaceText(post.name));return matches.length===1?matches[0]:undefined;
}
function spotKey(post:PlaceFeedItem,place?:TravelPlace){
 if(place)return 'catalogue:'+place.id;
 if(post.artworkId)return 'catalogue:'+post.artworkId;
 if(post.maps&&(/:id:|:short:/.test(post.maps.identity)))return 'maps:'+post.maps.identity;
 if(post.venue?.placeId)return 'venue:'+post.venue.source+':'+post.venue.placeId;
 const pin=post.location.placePin,where=post.location.address?normalizedPlaceText(post.location.address):pin?`${pin.latitude.toFixed(5)},${pin.longitude.toFixed(5)}`:'unverified:'+post.id;
 return 'named:'+normalizedPlaceText(post.name)+'|'+where;
}
/** One physical spot, many connected perspectives. No new connections or presence are inferred. */
export function groupRoamieSpots(city:RoamieCity,profile:Profile,places:readonly TravelPlace[]=[]):RoamieSpot[]{
 const allowed=new Map(city.roamies.map(p=>[p.id,p])),groups=new Map<string,RoamieSpot>(),seen=new Set<string>();
 const eligible=(post:PlaceFeedItem)=>post.ageBand===profile.ageBand&&(post.you||profile.ageBand!=='10-12'&&allowed.has(post.peerId??post.circleFriendId??''))&&normalizedPlaceText(post.location.city)===normalizedPlaceText(city.country.city)&&(post.location.countryCode===city.country.id||normalizedPlaceText(post.location.country)===normalizedPlaceText(city.country.name)||post.location.country.toUpperCase()===city.country.id);
 const posts=city.posts.filter(eligible).sort((a,b)=>Date.parse(b.checkedInAt)-Date.parse(a.checkedInAt)||a.id.localeCompare(b.id)),aliases=new Map<string,Set<string>>();
 for(const post of posts)if(post.artworkId){const name=normalizedPlaceText(post.name),ids=aliases.get(name)??new Set<string>();ids.add(post.artworkId);aliases.set(name,ids);}
 for(const post of posts){
  const personId=post.you?'you:'+profile.name:post.peerId??post.circleFriendId??'',person=allowed.get(personId);
  if(seen.has(post.id)||post.ageBand!==profile.ageBand||!post.you&&(!person||profile.ageBand==='10-12'))continue;
  if(normalizedPlaceText(post.location.city)!==normalizedPlaceText(city.country.city)||!(post.location.countryCode===city.country.id||normalizedPlaceText(post.location.country)===normalizedPlaceText(city.country.name)||post.location.country.toUpperCase()===city.country.id))continue;
  seen.add(post.id);const place=cataloguePlace(post,places),known=aliases.get(normalizedPlaceText(post.name)),inferred=!post.artworkId&&!post.venue?.placeId&&!(post.maps&&/:id:|:short:/.test(post.maps.identity))&&known?.size===1?[...known][0]:undefined,id=city.country.id+':'+spotKey(inferred?{...post,artworkId:inferred}:post,place);
  const spot=groups.get(id)??{id,name:place?.name??post.name,posts:[],people:[],views:[],roamieCount:0,photoCount:0,checkInCount:0,...(place?{place}:{}),latestAt:post.checkedInAt};
  if(!spot.place&&place)spot.place=place;spot.posts.push(post);
  const author=spot.people.find(p=>p.id===personId);
  if(author)author.postIds.push(post.id);else spot.people.push({id:personId,name:post.you?'You':person!.name,avatar:post.you?profile.avatar:person!.avatar,you:post.you,postIds:[post.id]});
  groups.set(id,spot);
 }
 for(const spot of groups.values()){
  const images=new Set<string>();
  for(const post of spot.posts){
   if(post.photos?.length){for(const photo of post.photos){if(images.has(photo.image))continue;images.add(photo.image);spot.views.push({id:post.id+':'+photo.id,post,photo});spot.photoCount++;}}
   else{const key=post.illustration??'spot:'+spot.id;if(images.has(key))continue;images.add(key);spot.views.push({id:post.id,post});}
  }
  spot.roamieCount=spot.people.filter(p=>!p.you).length;
  spot.checkInCount=new Set(spot.posts.filter(p=>p.activity==='check-in').map(p=>p.you?'you:'+profile.name:p.peerId??p.circleFriendId)).size;
 }
 return [...groups.values()];
}
export function spotViewPost(view:SpotView):PlaceFeedItem{return view.photo?{...view.post,photos:[view.photo]}:view.post;}
export function spotAuthor(spot:RoamieSpot,post:PlaceFeedItem){return spot.people.find(p=>p.postIds.includes(post.id));}
