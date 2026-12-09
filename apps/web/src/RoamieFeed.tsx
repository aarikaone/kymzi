import {useState,type ReactNode} from 'react';
import {placeCheckInFeed,readTravelProfile,travelCityById,visitedPhotoAlbums,wishFulfillmentPosts,type PreviewState,type PlaceFeedItem,type TravelCityId,type CityArrival} from '@rymzi/core';
import {useWishStopFeed} from '../../../packages/shared/useWishStopFeed';
import {mixRoamieFeed,type RoamieFeedEntry} from '../../../packages/shared/roamieFeed';
import {WishStopCarousel,WishfulStopCard} from './TravelWorld';
import {MemoryCard} from './VisitedPhotos';
import {WishPost} from './WishFulfilledFeed';
import {CitySheet} from './TravelSetup';
import {TravelCityArt} from './TravelArt';
import {Icon} from './icons';

export function RoamieFeed({state,now,cityFilter,renderPlace}:{state:PreviewState;now:Date;cityFilter:string;renderPlace:(place:PlaceFeedItem,activity:'check-in'|'memory')=>ReactNode}){
 const groups=useWishStopFeed(state,'all'),[selection,setSelection]=useState<{cityId:TravelCityId;placeId?:string}|null>(null),fulfilled=wishFulfillmentPosts(state),entries:RoamieFeedEntry<ReactNode>[]=[];
 for(const p of placeCheckInFeed(state,undefined,now)){const kind=p.activity??(p.maps?'memory':'check-in');entries.push({id:p.id,kind,author:p.peerId??p.circleFriendId??'you',city:p.location.city,node:renderPlace(p,kind)});}
 for(const g of groups){const city=travelCityById(g.cityId)!;entries.push({id:'wish:'+g.id,kind:'wish',author:g.roamieId,city:city.city,node:g.wishes.length>1?<WishStopCarousel group={g} onOpen={setSelection}/>:<WishfulStopCard event={g.wishes[0]} onOpen={()=>setSelection(g.wishes[0])}/>});}
 for(const a of readTravelProfile(state.profile?.travel).arrivals){entries.push({id:'arrival:'+a.id,kind:'check-in',author:'you',city:travelCityById(a.cityId)!.city,node:<CityCheckInPost arrival={a} onOpen={()=>setSelection({cityId:a.cityId})}/>});}
 for(const a of visitedPhotoAlbums(state.profile?.travel).filter(a=>!fulfilled.some(f=>f.cityId===a.cityId&&f.placeId===a.placeId))){entries.push({id:'album:'+a.id,kind:'memory',author:'you',city:travelCityById(a.cityId)!.city,node:<MemoryCard album={a} avatar={state.profile!.avatar} avatarPhoto={state.profile?.avatarPhoto?.image}/>});}
 for(const p of fulfilled){entries.push({id:'fulfilled:'+p.id,kind:'memory',author:'you',city:travelCityById(p.cityId)!.city,node:<WishPost state={state} post={p}/>});}
 const stories=mixRoamieFeed(entries).filter(p=>cityFilter==='all'||p.city===cityFilter);
 return <><section className="roamie-stories" aria-label="Roamie stories">{stories.map(p=><div key={p.id} data-story-id={p.id} data-story-kind={p.kind}>{p.node}</div>)}</section><CitySheet cityId={selection?.cityId??null} initialPlaceId={selection?.placeId} onClose={()=>setSelection(null)}/></>;
}
function CityCheckInPost({arrival,onOpen}:{arrival:CityArrival;onOpen:()=>void}){const city=travelCityById(arrival.cityId)!;return <article className="feed-checkin feed-city-checkin" data-feed-kind="check-in"><button className="feed-checkin-photo" aria-label={`Explore checked-in city ${city.city}`} onClick={onOpen}><TravelCityArt cityId={city.id}/><span className="feed-checkin-shade"/><span className="feed-checkin-location"><small><Icon name="pin" size={12}/>YOU CHECKED IN</small><strong>{city.city}</strong><span>{city.flag} {city.name}</span></span></button><footer className="feed-checkin-footer"><span><Icon name="pin" size={20}/><span><strong>Your city check-in</strong><small>{arrival.source==='demo'?'Preview check-in':'Device location checked'}</small></span></span><time>{new Date(arrival.at).toLocaleDateString('en',{month:'short',day:'numeric'})}</time></footer></article>;}
