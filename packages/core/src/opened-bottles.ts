import {discoveryCard,postcardScore,type DiscoveryCard} from './postcard-discovery.ts';
import {questionById} from './question-library.ts';
import type {PreviewState} from './preview.ts';
export type OpenedBottleStatus='matched'|'no-match'|'unfinished';
export type OpenedBottleQuestion={id:string;prompt:string;answer:string;roamieAnswer?:string;matched?:boolean};
export type OpenedBottle={id:string;card:DiscoveryCard;at:string;status:OpenedBottleStatus;shared:number|null;answered:number;questions:OpenedBottleQuestion[]};
/** Reading history never opens, charges, replays, or creates a connection. */
export function openedBottles(state:PreviewState):OpenedBottle[]{
 if(!state.profile||state.profile.ageBand==='10-12')return [];
 const discovery=state.postcardDiscovery,items:OpenedBottle[]=[],seen=new Set<string>();
 function resolve(cardId:string,answers:string[]){const card=discoveryCard(state,cardId);return card&&!card.you&&!state.blocked.includes(card.ownerId)&&Array.isArray(answers)&&answers.every((a,i)=>questionById(card.questionIds[i])?.choices?.some(c=>c.label===a))?card:undefined;}
 for(const result of discovery?.results??[]){const card=resolve(result.cardId,result.answers);if(!card||result.answers.length!==3||seen.has(result.id)||!Number.isFinite(Date.parse(result.at)))continue;seen.add(result.id);const score=postcardScore(card,result.answers);items.push({id:result.id,card,at:result.at,status:score.connects?'matched':'no-match',shared:score.shared,answered:3,questions:card.questionIds.map((id,i)=>({id,prompt:questionById(id)!.prompt,answer:result.answers[i],roamieAnswer:card.picks[i],matched:score.matched[i]}))});}
 const active=discovery?.active,card=active&&resolve(active.cardId,active.answers);
 if(active&&card&&active.answers.length<3&&!items.some(item=>item.card.id===card.id)&&Number.isFinite(Date.parse(active.startedAt))){items.push({id:'active:'+card.id,card,at:active.chargedAt??active.startedAt,status:'unfinished',shared:null,answered:active.answers.length,questions:active.answers.map((answer,i)=>({id:card.questionIds[i],prompt:questionById(card.questionIds[i])!.prompt,answer}))});}
 return items.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id));
}
export function openedBottle(state:PreviewState,id:string){const items=openedBottles(state);return items.find(item=>item.id===id)??(id.startsWith('active:')?items.find(item=>item.card.id===id.slice(7)):undefined);}
