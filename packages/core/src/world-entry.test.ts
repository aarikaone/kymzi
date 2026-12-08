import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {emptyPreview,emptyLaunch,beginWorldEntry,pendingWorldEntry,needsWorldEntry,enterRoamieWorld,beginDayCard,questionById,preparePlacePostcard,placePostcard,activePlacePostcard,makeJoinInvite,acceptJoinInvite,rememberInvite,collectPostcard,palFindingProgress,readPreview,readWorldEntry,type PreviewState} from './index.ts';
const NOW=new Date('2026-12-08T06:00:00Z'),profile={name:'123456',avatar:'cloud' as const,ageBand:'25-30' as const},seed=():PreviewState=>({...emptyPreview(NOW),profile,launch:emptyLaunch(NOW)});
let nonce=0;const crypto={nonce:()=> (++nonce).toString(16).padStart(32,'0'),digest:async(value:string)=>createHash('sha256').update(value).digest('hex')};
async function bottle(){let s=beginDayCard(beginWorldEntry(seed(),NOW),NOW);const ids=s.launch!.preparation!.ids,answers=ids.map(id=>questionById(id)!.choices![0].label),prepared=await preparePlacePostcard(s,'JP','jp-3',{ids,answers},crypto,NOW);return placePostcard(s,prepared);}
test('the entry stays pending while a real saved bottle drifts, without spending any plays or granting referrals',async()=>{
 const s=await bottle(),card=activePlacePostcard(s)!;assert.ok(pendingWorldEntry(s));assert.equal(palFindingProgress(s).count,0);assert.equal(s.daily.playsToday,0);assert.equal(card.drift!.cities.length,10);assert.throws(()=>enterRoamieWorld(s,NOW),/Five friends/);
 const restored=readPreview(JSON.parse(JSON.stringify(s)),NOW);assert.equal(pendingWorldEntry(restored),true);assert.equal(activePlacePostcard(restored)!.inviteId,card.inviteId);
});
test('five distinct direct joins open the gate; entering persists and never changes the bottle or game',async()=>{
 let s=await bottle();const card=activePlacePostcard(s),daily=s.daily;
 for(let i=0;i<5;i++){const invite=makeJoinInvite(s,crypto,NOW),person={name:String(234560+i),username:'friend_'+i,avatar:'sprout' as const,ageBand:'25-30' as const},reply=acceptJoinInvite(invite,person,crypto,NOW);s=collectPostcard(rememberInvite(s,invite,NOW),reply,NOW);s=collectPostcard(s,reply,NOW);assert.equal(palFindingProgress(s).count,i+1);assert.ok(pendingWorldEntry(s));assert.ok(needsWorldEntry(s));assert.equal(needsWorldEntry({...s,launch:{...s.launch!,worldEntry:undefined}}),false);if(i<4)assert.throws(()=>enterRoamieWorld(s,NOW),/Five friends/);}
 assert.equal(palFindingProgress(s).canPlay,true);s=enterRoamieWorld(s,NOW);assert.equal(pendingWorldEntry(s),false);assert.deepEqual(activePlacePostcard(s),card);assert.deepEqual(s.daily,daily);assert.equal(enterRoamieWorld(s,NOW),s);assert.equal(pendingWorldEntry(readPreview(JSON.parse(JSON.stringify(s)),NOW)),false);
});
test('the door also needs a bottle, entry state is owner-scoped, and old unlocked accounts are not gated again',()=>{
 assert.throws(()=>enterRoamieWorld(seed(),NOW),/bottle/);const s=beginWorldEntry(seed(),NOW);assert.equal(pendingWorldEntry({...s,profile:{...profile,name:'654321'}}),false);assert.equal(pendingWorldEntry(seed()),false);assert.throws(()=>beginWorldEntry({...seed(),profile:{...profile,ageBand:'10-12'}},NOW),/public profile/);assert.equal(readWorldEntry({owner:'123456',ageBand:'25-30',startedAt:'2099-01-01'},NOW),undefined);
});
