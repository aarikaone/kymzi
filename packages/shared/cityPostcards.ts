import {groupRoamieSpots,spotAuthor,type Profile,type RoamieCity,type RoamieSpot,type SpotRoamie,type SpotView,type TravelPlace} from '@rymzi/core';
export type CityPostcard={id:string;spot:RoamieSpot;view:SpotView;author:SpotRoamie};
/** Real connected shares only. A small collection stays small; a busy city gets ten cards. */
export function cityPostcards(city:RoamieCity,profile:Profile,places:readonly TravelPlace[]=[],limit=10):CityPostcard[]{
 const cards=groupRoamieSpots(city,profile,places).flatMap(spot=>spot.posts.flatMap(post=>{const author=spotAuthor(spot,post)!;return (post.photos?.length?post.photos.map(photo=>({id:post.id+':'+photo.id,post,photo})):[{id:post.id,post}]).map(view=>({id:view.id,spot,view,author}));}));
 cards.sort((a,b)=>Number(a.author.you)-Number(b.author.you)||Date.parse(b.view.post.checkedInAt)-Date.parse(a.view.post.checkedInAt)||a.id.localeCompare(b.id));
 return [...new Map(cards.map(c=>[c.id,c])).values()].slice(0,Math.max(0,limit));
}
export type PostcardSwipe='next'|'save'|'ask';
export function postcardSwipe(x:number,y:number):PostcardSwipe|null{
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 if(y < -58&&Math.abs(y)>Math.abs(x)*1.1)return 'ask';
 if(Math.abs(x)>54&&Math.abs(x)>Math.abs(y)*.85)return x>0?'save':'next';
 return null;
}
export const SPOT_QUESTIONS=[{label:'Best time?',question:(name:string)=>`When is the best time to visit ${name}?`},{label:'Worth a visit?',question:(name:string)=>`What did you love most about ${name}?`},{label:'Any tips?',question:(name:string)=>`Any tips for visiting ${name}?`}];
