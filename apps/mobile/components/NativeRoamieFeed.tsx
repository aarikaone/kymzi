import {useState,type ReactNode} from 'react';
import {View} from 'react-native';
import {placeCheckInFeed,readTravelProfile,travelCityById,visitedPhotoAlbums,wishFulfillmentPosts,type PreviewState,type PlaceFeedItem,type TravelCityId} from '@rymzi/core';
import {useWishStopFeed} from '../../../packages/shared/useWishStopFeed';
import {mixRoamieFeed,type RoamieFeedEntry} from '../../../packages/shared/roamieFeed';
import {NativeWishStopCarousel} from './NativeTravelWorld';
import {NativeWishCard,NativeCityArrivalCard} from './NativeFeedCards';
import {MemoryCard} from './NativeVisitedPhotos';
import {WishPost} from './NativeWishFulfilledFeed';
import {NativeCitySheet} from './NativeTravelSetup';

export function NativeRoamieFeed({state,now,cityFilter,renderPlace}:{state:PreviewState;now:Date;cityFilter:string;renderPlace:(place:PlaceFeedItem,activity:'check-in'|'memory')=>ReactNode}){
 const groups=useWishStopFeed(state,'all'),[selection,setSelection]=useState<{cityId:TravelCityId;placeId?:string}|null>(null),fulfilled=wishFulfillmentPosts(state),entries:RoamieFeedEntry<ReactNode>[]=[];
 for(const p of placeCheckInFeed(state,undefined,now)){const kind=p.activity??(p.maps?'memory':'check-in');entries.push({id:p.id,kind,author:p.peerId??p.circleFriendId??'you',city:p.location.city,node:renderPlace(p,kind)});}
 for(const g of groups){entries.push({id:'wish:'+g.id,kind:'wish',author:g.roamieId,city:travelCityById(g.cityId)!.city,node:g.wishes.length>1?<NativeWishStopCarousel group={g} onOpen={setSelection}/>:<NativeWishCard event={g.wishes[0]} onOpen={()=>setSelection(g.wishes[0])}/>});}
 for(const a of readTravelProfile(state.profile?.travel).arrivals){entries.push({id:'arrival:'+a.id,kind:'check-in',author:'you',city:travelCityById(a.cityId)!.city,node:<NativeCityArrivalCard arrival={a} cityId={a.cityId} onOpen={()=>setSelection({cityId:a.cityId})}/>});}
 for(const a of visitedPhotoAlbums(state.profile?.travel).filter(a=>!fulfilled.some(f=>f.cityId===a.cityId&&f.placeId===a.placeId))){entries.push({id:'album:'+a.id,kind:'memory',author:'you',city:travelCityById(a.cityId)!.city,node:<MemoryCard album={a} avatar={state.profile!.avatar} avatarPhoto={state.profile?.avatarPhoto?.image}/>});}
 for(const p of fulfilled){entries.push({id:'fulfilled:'+p.id,kind:'memory',author:'you',city:travelCityById(p.cityId)!.city,node:<WishPost state={state} post={p}/>});}
 return <><View accessibilityLabel="Roamie stories" style={{gap:22}}>{mixRoamieFeed(entries).filter(p=>cityFilter==='all'||p.city===cityFilter).map(p=><View key={p.id}>{p.node}</View>)}</View><NativeCitySheet cityId={selection?.cityId??null} initialPlaceId={selection?.placeId} onClose={()=>setSelection(null)}/></>;
}
