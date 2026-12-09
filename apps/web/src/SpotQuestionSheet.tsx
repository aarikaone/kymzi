import {useEffect,useRef,useState} from 'react';
import {publicCdnImage} from '@rymzi/core';
import {SPOT_QUESTIONS} from '../../../packages/shared/cityPostcards';
import type {SpotQuestionFlow} from '../../../packages/shared/useSpotQuestion';
import {Icon} from './icons';
export function SpotQuestionSheet({flow}:{flow:SpotQuestionFlow}){
 const dialog=useRef<HTMLDialogElement>(null),field=useRef<HTMLTextAreaElement>(null),[viewport,setViewport]=useState({bottom:0,height:0});
 useEffect(()=>{if(!flow.card)return;const node=dialog.current;node?.showModal();function resize(){const v=window.visualViewport;setViewport({bottom:Math.max(0,window.innerHeight-(v?.height??window.innerHeight)-(v?.offsetTop??0)),height:v?.height??window.innerHeight});}resize();const v=window.visualViewport;v?.addEventListener('resize',resize);v?.addEventListener('scroll',resize);return()=>{v?.removeEventListener('resize',resize);v?.removeEventListener('scroll',resize);node?.close();};},[flow.card?.id]);
 if(!flow.card)return null;const {author,spot}=flow.card;
 return <dialog ref={dialog} className="spot-question-sheet" aria-label={`Ask ${author.name} about ${spot.name}`} style={{bottom:viewport.bottom,maxHeight:viewport.height?viewport.height-20:undefined}} onCancel={e=>{e.preventDefault();flow.close();}} onClick={e=>{if(e.target===e.currentTarget)flow.close();}}>
  <div className="spot-question-handle"/><button className="spot-question-close" aria-label="Close question" disabled={flow.busy} onClick={flow.close}><Icon name="close" size={22}/></button>
  {flow.sent?<div className="spot-question-sent" role="status"><span><Icon name="check" size={30}/></span><h2>Question sent</h2><p>To {author.name} · {spot.name}</p><button className="place-primary" onClick={flow.close}>Keep exploring<Icon name="arrow" size={18}/></button></div>:<form onSubmit={e=>{e.preventDefault();field.current?.blur();void flow.send();}}>
   <div className="spot-question-person"><img src={publicCdnImage(`/avatars/${author.avatar}.webp`)} alt=""/><div><strong>Ask {author.name}</strong><small><Icon name="pin" size={12}/>{spot.name}</small></div></div>
   <div className="spot-question-ideas">{SPOT_QUESTIONS.map(q=><button key={q.label} type="button" disabled={flow.busy} onClick={()=>flow.setBody(q.question(spot.name))}>{q.label}</button>)}</div>
   <textarea ref={field} aria-label="Your question about this spot" value={flow.body} onChange={e=>flow.setBody(e.target.value)} placeholder="What would you like to know?" maxLength={180} rows={3} disabled={flow.busy}/>
   {flow.error&&<p role="alert" className="spot-question-error">{flow.error}</p>}
   <button className="place-primary" disabled={flow.busy||!flow.body.trim()}>{flow.busy?'Sending…':'Send question'}<Icon name="plane" size={19}/></button>
  </form>}
 </dialog>;
}
