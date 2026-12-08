import {makeJoinInvite,acceptJoinInvite,rememberInvite,collectPostcard,type PreviewState} from '@rymzi/core';
/** A pre-existing account with one direct friend, used by collection and photo tests. */
export function withExistingFriend(state:PreviewState,now=new Date()):PreviewState{
 if(!state.profile||state.profile.ageBand==='10-12')return state;
 const invite=makeJoinInvite(state,{nonce:()=> '1'.repeat(32)},now),reply=acceptJoinInvite(invite,{name:'654320',username:'existing_friend',avatar:'sprout',ageBand:state.profile.ageBand},{nonce:()=> '2'.repeat(32)},now);
 return collectPostcard(rememberInvite(state,invite,now),reply,now);
}
