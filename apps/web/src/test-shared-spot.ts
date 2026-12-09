import {emptyPreview,emptyLaunch,simulatePalUnlock,seedGlobalPals,rememberInvite,collectPostcard,confirmPlaceCheckIn,LAUNCH_SETS,type FriendInvite,type FriendReply,type PreviewState} from '@rymzi/core';
import {VISITED_JPEGS} from '../../../packages/core/src/visited-photo-fixture.ts';
/** Explicit test fixture with already-matched Roamies; never applied to user state. */
export function sharedSpotFixture(now=new Date(),images:readonly string[]=VISITED_JPEGS.slice(0,2)){
 let s:PreviewState=seedGlobalPals(simulatePalUnlock({...emptyPreview(now),profile:{name:'123456',username:'ava_roams',avatar:'cloud',age13Confirmed:true,ageBand:'25-30'},launch:emptyLaunch(now)},now),now);
 for(let i=0;i<6;i++){
  const invite:FriendInvite={version:1,id:(100+i).toString(16).padStart(32,'0'),createdAt:now.toISOString(),person:{name:s.profile!.name,avatar:s.profile!.avatar},ids:[...LAUNCH_SETS[0]],hashes:Array(3).fill('a'.repeat(64))};
  const reply:FriendReply={version:1,id:(200+i).toString(16).padStart(32,'0'),invite,completedAt:now.toISOString(),person:{name:String(654320+i),username:'roamer_'+i,avatar:i%2?'boba':'sprout'},hashes:[...invite.hashes]};
  s=collectPostcard(rememberInvite(s,invite,now),reply,now);
 }
 return confirmPlaceCheckIn(s,{id:'you-sensoji',name:'Sensō-ji',categoryId:'attraction',location:{city:'Tokyo',country:'Japan',countryCode:'JP',source:'manual'},photos:images.slice(0,2).map((image,i)=>({id:'your-photo-'+i,image})),tip:'The quiet courtyard is lovely in the morning.'},now);
}
