import {useEffect,useRef,useState} from 'react';
import {activePlacePostcard,beginWorldEntry,enterRoamieWorld,makeJoinInvite,acceptJoinInvite,rememberInvite,palFindingProgress,collectPostcard,receiverPreviewProfile,replyFromToken,type PreviewState,type FriendInvite,type FriendReply,type ChallengeCrypto} from '@rymzi/core';
export type WorldEntryChange=(action:(state:PreviewState)=>PreviewState)=>PreviewState|Promise<PreviewState>;
export const WORLD_ENTRY_DEMO_INTERVAL=1250;
const demoAvatars=['sprout','tizzy','astro','sunny','orbit'] as const;
export function useWorldEntry(state:PreviewState,change:WorldEntryChange,crypto:ChallengeCrypto,onCreate:()=>void,onEnter:()=>void,reduced:boolean){
 const bottle=activePlacePostcard(state),progress=palFindingProgress(state),ready=!!bottle&&progress.unlocked,[opened,setOpened]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[invite,setInvite]=useState<FriendInvite|null>(null),[preview,setPreview]=useState(false),[importing,setImporting]=useState(false),[confirmation,setConfirmation]=useState(''),lock=useRef(false),alive=useRef(true);
 const [demoing,setDemoing]=useState(false),[demoJoined,setDemoJoined]=useState<number|null>(null),latestChange=useRef(change),demoWait=useRef<{timer:ReturnType<typeof setTimeout>;resolve:()=>void}|null>(null);
 latestChange.current=change;
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;if(demoWait.current){clearTimeout(demoWait.current.timer);demoWait.current.resolve();demoWait.current=null;}};},[]);
 useEffect(()=>{if(!ready){setOpened(false);return;}if(reduced){setOpened(true);return;}const timer=setTimeout(()=>setOpened(true),1900);return()=>clearTimeout(timer);},[ready,reduced]);
 async function run<T>(action:()=>Promise<T>|T){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{return await action();}catch(e){if(alive.current)setError((e as Error).message||'Couldn’t save. Try again.');}finally{lock.current=false;if(alive.current)setBusy(false);}}
 async function create(){await run(async()=>{await change(s=>beginWorldEntry(s));onCreate();});}
 async function getInvite(){let fresh:FriendInvite|undefined;await change(s=>{const next=beginWorldEntry(s);fresh=makeJoinInvite(next,crypto);return rememberInvite(next,fresh);});if(!fresh)throw Error('Couldn’t create your invitation.');if(alive.current)setInvite(fresh);return fresh;}
 async function share(send:(invite:FriendInvite)=>Promise<void>){await run(async()=>send(await getInvite()));}
 async function previewInvite(){await run(async()=>{await getInvite();if(alive.current)setPreview(true);});}
 // Local receiver previews only. No invitation is sent and no game is consumed.
 async function demo(){if(!bottle||ready)return;await run(async()=>{
  setDemoing(true);setDemoJoined(null);setImporting(false);const owner=state.profile?.name,bottleId=bottle.inviteId;
  try{for(let i=0;i<5;i++){
   await new Promise<void>(resolve=>{const timer=setTimeout(()=>{demoWait.current=null;resolve();},WORLD_ENTRY_DEMO_INTERVAL);demoWait.current={timer,resolve};});
   if(!alive.current)return;
   // Read the current change callback after every pause: native callbacks capture
   // their rendered state. Each invite and reply are committed together.
   const next=await latestChange.current(s=>{
    if(s.profile?.name!==owner||activePlacePostcard(s)?.inviteId!==bottleId)throw Error('Your bottle changed. Try Demo again.');
    const current=palFindingProgress(s);if(current.unlocked)return s;
    const fresh=makeJoinInvite(s,crypto),prepared=rememberInvite(s,fresh),guest={...receiverPreviewProfile(prepared,fresh),avatar:demoAvatars[current.count]};
    return collectPostcard(prepared,acceptJoinInvite(fresh,guest,crypto));
   });
   if(!alive.current)return;
   const joined=palFindingProgress(next);setDemoJoined(joined.count);if(joined.unlocked)break;
  }}finally{if(alive.current)setDemoing(false);}
 });}
 async function join(reply:FriendReply){await change(s=>collectPostcard(s,reply));if(alive.current)setPreview(false);}
 async function importReply(){await run(async()=>{const raw=confirmation.trim(),token=raw.includes('#/join/result/')?raw.split('#/join/result/')[1]:raw;const reply=replyFromToken(token);await change(s=>collectPostcard(s,reply));if(alive.current){setImporting(false);setConfirmation('');}});}
 async function enter(){if(!opened||!ready)return;await run(async()=>{await change(s=>enterRoamieWorld(s));onEnter();});}
 return {bottle,progress,ready,opened,busy,error,invite,preview,importing,confirmation,demoing,demoJoined,guest:invite?{...receiverPreviewProfile(state,invite),avatar:demoAvatars[Math.min(progress.count,4)]}:undefined,create,share,previewInvite,demo,join,enter,importReply,setConfirmation,setImporting,closePreview:()=>setPreview(false),clearError:()=>setError('')};
}
