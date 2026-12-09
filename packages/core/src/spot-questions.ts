import {circleFriends} from './receiver-preview.ts';
import {placeCheckInFeed,emptyPlaceJournal,type PlaceQuestion} from './place-checkins.ts';
import {palFor} from './pal-loop.ts';
import {sendPalDM} from './pal-dm.ts';
import type {PreviewState} from './preview.ts';
/** Context stays attached to the actual author and post; this prototype persists locally. */
export function sendSpotQuestion(state:PreviewState,postId:string,question:string,now=new Date()):PreviewState{
 const post=placeCheckInFeed(state,undefined,now).find(p=>p.id===postId),recipientId=post?.peerId??post?.circleFriendId,body=question.replace(/[\u0000-\u001f]/g,' ').trim();
 if(!state.profile||state.profile.ageBand==='10-12'||!post||post.you||!recipientId||state.blocked.includes(recipientId)||!(palFor(state,recipientId)||circleFriends(state).some(p=>p.id===recipientId)))throw new Error('This Roamie’s share is unavailable.');
 if(!body||body.length>180)throw new Error('Write a question of 1–180 characters.');
 const next=post.peerId?sendPalDM(state,recipientId,`About ${post.name}: ${body}`,now):state,journal=next.placeJournal??emptyPlaceJournal(now),questions=journal.questions??[];
 const entry:PlaceQuestion={id:`spot-question:${now.getTime()}:${questions.length}`,postId,recipientId,placeName:post.name,body,at:now.toISOString()};
 return {...next,placeJournal:{...journal,questions:[...questions,entry].slice(-100)}};
}
