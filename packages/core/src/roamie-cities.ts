import {countryById,type Country,type CountryId} from './countries.ts';
import {worldPlaces} from './exploration.ts';
import {palSummaries} from './pal-loop.ts';
import {circleFriends} from './receiver-preview.ts';
import {profileDisplayName} from './profile-identity.ts';
import {placeCheckInFeed,type PlaceFeedItem} from './place-checkins.ts';
import {normalizedPlaceText} from './map-links.ts';
import type {PreviewState} from './preview.ts';
import type {AvatarId} from './types.ts';
export type CityRoamie={id:string;name:string;avatar:AvatarId};
export type RoamieCity={country:Country;roamies:CityRoamie[];posts:PlaceFeedItem[]};
function belongsToCity(post:PlaceFeedItem,country:Country){
 return normalizedPlaceText(post.location.city)===normalizedPlaceText(country.city)&&
  (post.location.countryCode===country.id||normalizedPlaceText(post.location.country)===normalizedPlaceText(country.name)||post.location.country.toUpperCase()===country.id);
}
/** A collection of existing connections and shared posts, never evidence of live presence. */
export function roamieCities(state:PreviewState,now=new Date()):RoamieCity[]{
 if(!state.profile)return [];
 const cities=new Map<CountryId,RoamieCity>();
 function add(id:CountryId,roamie?:CityRoamie){const country=countryById(id);if(!country||roamie&&state.blocked.includes(roamie.id))return;const city=cities.get(id)??{country,roamies:[],posts:[]};if(roamie&&!city.roamies.some(r=>r.id===roamie.id))city.roamies.push(roamie);cities.set(id,city);}
 if(state.profile.ageBand==='10-12')for(const place of worldPlaces(state).filter(p=>p.uncovered))add(place.country.id);
 else{
  for(const pal of palSummaries(state))add(pal.countryId,{id:pal.id,name:pal.alias,avatar:pal.imageAvatar});
  for(const friend of circleFriends(state))add(friend.countryId,{id:friend.id,name:profileDisplayName(friend),avatar:friend.avatar});
 }
 const feed=placeCheckInFeed(state,undefined,now);
 for(const city of cities.values()){
  const connected=new Set(city.roamies.map(r=>r.id));
  city.posts=feed.filter(p=>belongsToCity(p,city.country)&&(p.you||connected.has(p.peerId??p.circleFriendId??''))).sort((a,b)=>Date.parse(b.checkedInAt)-Date.parse(a.checkedInAt)||a.id.localeCompare(b.id));
 }
 return [...cities.values()];
}
