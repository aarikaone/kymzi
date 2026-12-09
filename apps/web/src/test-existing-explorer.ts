import {rememberInvite,collectPostcard,LAUNCH_SETS,type FriendInvite,type FriendReply,type PreviewState} from '@rymzi/core';
/** A pre-existing Roamie with a completed matching postcard, independent of referral joins. */
export function withExistingFriend(state:PreviewState,now=new Date()):PreviewState{
 if(!state.profile||state.profile.ageBand==='10-12')return state;
 const invite:FriendInvite={version:1,id:'1'.repeat(32),createdAt:now.toISOString(),person:{name:state.profile.name,username:state.profile.username,avatar:state.profile.avatar},ids:[...LAUNCH_SETS[0]],hashes:Array(3).fill('a'.repeat(64))};
 const reply:FriendReply={version:1,id:'2'.repeat(32),invite,completedAt:now.toISOString(),person:{name:'654320',username:'existing_friend',avatar:'sprout'},hashes:[...invite.hashes]};
 return collectPostcard(rememberInvite(state,invite,now),reply,now);
}
