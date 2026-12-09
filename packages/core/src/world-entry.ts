import {activePlacePostcard} from './place-postcards.ts';
import {emptyLaunch,palFindingProgress,invitedFriends} from './launch.ts';
import type {PreviewState} from './preview.ts';
import type {AgeBand} from './types.ts';
export type WorldEntry={owner:string;ageBand:AgeBand;startedAt:string;enteredAt?:string};
export function readWorldEntry(raw:unknown,now=new Date()):WorldEntry|undefined{
 const v=raw as Partial<WorldEntry>|null;if(!v||typeof v.owner!=='string'||!/^\d{6}$/.test(v.owner)||!['13-15','16-17','18-20','21-24','25-30'].includes(v.ageBand??'')||typeof v.startedAt!=='string'||!Number.isFinite(Date.parse(v.startedAt))||Date.parse(v.startedAt)>now.getTime()+30000)return;
 const entered=typeof v.enteredAt==='string'&&Number.isFinite(Date.parse(v.enteredAt))&&Date.parse(v.enteredAt)>=Date.parse(v.startedAt)&&Date.parse(v.enteredAt)<=now.getTime()+30000;
 return {owner:v.owner,ageBand:v.ageBand!,startedAt:new Date(v.startedAt).toISOString(),...(entered?{enteredAt:new Date(v.enteredAt!).toISOString()}:{})};
}
export function pendingWorldEntry(state:PreviewState){const p=state.profile,e=state.launch?.worldEntry;return !!p&&p.ageBand!=='10-12'&&!!e&&e.owner===p.name&&e.ageBand===p.ageBand&&!e.enteredAt;}
export function beginWorldEntry(state:PreviewState,now=new Date()):PreviewState{
 if(!state.profile||state.profile.ageBand==='10-12')throw new Error('Create a public profile first.');
 if(pendingWorldEntry(state))return state;
 return {...state,launch:{...(state.launch??emptyLaunch(now)),worldEntry:{owner:state.profile.name,ageBand:state.profile.ageBand,startedAt:now.toISOString()}}};
}
export function enterRoamieWorld(state:PreviewState,now=new Date()):PreviewState{
 if(!activePlacePostcard(state))throw new Error('Send your bottle drifting first.');
 if(!palFindingProgress(state).unlocked)throw new Error('Five friends need to join before the door opens.');
 if(state.launch?.worldEntry?.enteredAt)return state;
 const next=beginWorldEntry(state,now);return {...next,launch:{...next.launch!,worldEntry:{...next.launch!.worldEntry!,enteredAt:now.toISOString()}}};
}

/** Older accounts with shared moments or matched Roamies keep their existing home. New launch sessions stay gated until entry. */
export function needsWorldEntry(state:PreviewState){
 if(!state.profile||state.profile.ageBand==='10-12'||!state.launch)return false;
 if(pendingWorldEntry(state))return true;
 if(palFindingProgress(state).canPlay)return false;
 return invitedFriends(state).length===0&&!(state.placeJournal?.entries??[]).some(p=>p.ageBand===state.profile!.ageBand)&&!(state.profile.travel?.memories?.length)&&!(state.profile.travel?.wishFulfillments?.length);
}
