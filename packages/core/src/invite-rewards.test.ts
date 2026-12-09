import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {emptyPreview,emptyLaunch,beginWorldEntry,beginDayCard,questionById,preparePlacePostcard,placePostcard,makeJoinInvite,rememberInvite,acceptJoinInvite,collectPostcard,palFindingProgress,inviteRewards,invitedFriends,circleFriends,palSummaries,roamieCities,myPostcardSignal,discoveryPostcards,readPreview,enterRoamieWorld,pendingWorldEntry,dailyBottleCards,beginPostcardPlay,answerPostcardPlay,type PreviewState,type Profile} from './index.ts';
const NOW=new Date('2026-12-09T06:00:00Z');let nonce=0;
const crypto={nonce:()=> (++nonce).toString(16).padStart(32,'0'),digest:async(v:string)=>createHash('sha256').update(v).digest('hex')};
const base=():PreviewState=>({...emptyPreview(NOW),profile:{name:'123456',username:'ava_roams',age13Confirmed:true,avatar:'cloud',ageBand:'25-30'},launch:emptyLaunch(NOW)});
async function bottle(){const s=beginDayCard(beginWorldEntry(base(),NOW),NOW),ids=s.launch!.preparation!.ids,answers=ids.map(id=>questionById(id)!.choices![0].label);return placePostcard(s,await preparePlacePostcard(s,'JP','jp-3',{ids,answers},crypto,NOW));}
function join(s:PreviewState,n:number){const invite=makeJoinInvite(s,crypto,NOW),guest:Profile={name:String(654321+n),username:'traveller_'+n,avatar:'sprout',ageBand:'25-30',age13Confirmed:true};return collectPostcard(rememberInvite(s,invite,NOW),acceptJoinInvite(invite,guest,crypto,NOW),NOW);}
function assertNoConnections(s:PreviewState){assert.equal(invitedFriends(s).length,0);assert.equal(circleFriends(s).length,0);assert.equal(palSummaries(s).length,0);assert.equal(roamieCities(s,NOW).length,0);assert.deepEqual(s.social.proofs,[]);}
test('opening the door awards points and priority while leaving the Roamie list empty',async()=>{
 let s=await bottle();const original=JSON.stringify(s),initialSignal=myPostcardSignal(s).signal;
 assert.throws(()=>enterRoamieWorld(s,NOW),/Five friends/);
 for(let i=0;i<5;i++){s=join(s,i);assert.equal(inviteRewards(s).points,(i+1)*100);assertNoConnections(s);}
 assert.equal(palFindingProgress(s).unlocked,true);assert.equal(pendingWorldEntry(s),true);
 s=enterRoamieWorld(s,NOW);assert.equal(pendingWorldEntry(s),false);assertNoConnections(s);
 assert.equal(myPostcardSignal(s).signal,initialSignal+40);
 assert.equal(discoveryPostcards(s).find(c=>c.you)!.signal,initialSignal+40);
 assert.equal(JSON.parse(original).launch.friendCredits.length,0);
});
test('keeps rewarding distinct joins beyond five after reload and deduplicates repeat joins',async()=>{
 let s=await bottle();for(let i=0;i<8;i++)s=join(s,i);
 assert.deepEqual(inviteRewards(s),{joined:8,points:800,pointsPerJoin:100,priorityBoost:64});assert.equal(palFindingProgress(s).count,5);
 s=readPreview(JSON.parse(JSON.stringify(s)),new Date(NOW.getTime()+40*86400000));
 assert.equal(inviteRewards(s).points,800);assert.equal(palFindingProgress(s).canPlay,true);assertNoConnections(s);
 // A new invitation and confirmation from the same person earns no extra points.
 s=join(s,0);assert.equal(inviteRewards(s).points,800);assertNoConnections(s);
});
test('a matching bottle creates the first Roamie independently of invite rewards',async()=>{
 let s=await bottle();for(let i=0;i<5;i++)s=join(s,i);s=enterRoamieWorld(s,NOW);
 const cards=dailyBottleCards(s,NOW),failed=cards[0],matched=cards[1];
 s=beginPostcardPlay(s,failed.id,NOW);
 for(const id of failed.questionIds)s=answerPostcardPlay(s,questionById(id)!.choices!.find(c=>c.label!==failed.picks[failed.questionIds.indexOf(id)])!.label,NOW);
 assertNoConnections(s);assert.equal(inviteRewards(s).points,500);
 s=beginPostcardPlay(s,matched.id,NOW);for(const answer of matched.picks)s=answerPostcardPlay(s,answer,NOW);
 assert.equal(palSummaries(s).length,1);assert.equal(palSummaries(s)[0].id,matched.ownerId);assert.equal(roamieCities(s,NOW).length,1);assert.equal(inviteRewards(s).points,500);
});
