import {useEffect,useRef,useState} from 'react';
import {activePlacePostcard,inviteRewards,needsWorldEntry,palFindingProgress,type PreviewState} from '@rymzi/core';
export const BOTTLE_RISE_DELAY_MS=10_000;
export function bottleRiseContent(state:PreviewState){
 const bottle=activePlacePostcard(state),rewards=inviteRewards(state),eligible=!!bottle&&!!state.profile&&state.profile.ageBand!=='10-12'&&palFindingProgress(state).canPlay&&!needsWorldEntry(state);
 return {sessionKey:eligible?`${state.profile!.name}:${state.profile!.ageBand}:${bottle!.id}`:null,...rewards,title:'Give your bottle a lift.',copy:`Invite friends. Earn ${rewards.pointsPerJoin} points per join. More points, more visibility.`};
}
/** Ten foreground seconds on Home; one presentation per bottle in this app session. */
export function useBottleRisePrompt(active:boolean,sessionKey:string|null){
 const shown=useRef(new Set<string>()),[visibleKey,setVisibleKey]=useState<string|null>(null);
 useEffect(()=>{
  if(!active||!sessionKey){setVisibleKey(null);return;}
  if(shown.current.has(sessionKey))return;
  const timer=setTimeout(()=>{shown.current.add(sessionKey);setVisibleKey(sessionKey);},BOTTLE_RISE_DELAY_MS);
  return()=>clearTimeout(timer);
 },[active,sessionKey]);
 return {visible:active&&!!sessionKey&&visibleKey===sessionKey,dismiss:()=>setVisibleKey(null)};
}
