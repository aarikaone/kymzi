import {useEffect,useId,useRef,useState} from 'react';
import type {PreviewState} from '@rymzi/core';
import {bottleRiseContent,useBottleRisePrompt} from '../../../packages/shared/useBottleRisePrompt';
import {BottleIcon} from './PostcardBottle';
import {Icon} from './icons';
import './bottle-rise-prompt.css';
export function BottleRisePrompt({state,active,onInvite}:{state:PreviewState;active:boolean;onInvite:()=>void}){
 const [available,setAvailable]=useState(()=>!document.hidden),dialog=useRef<HTMLDialogElement>(null),titleId=useId(),copyId=useId(),content=bottleRiseContent(state);
 // Wait while the tab is hidden or another dialog is open. Never stack prompts.
 useEffect(()=>{const update=()=>setAvailable(!document.hidden&&!document.querySelector('dialog[open]:not(.bottle-rise-sheet),[aria-modal="true"]:not(.bottle-rise-sheet)'));update();document.addEventListener('visibilitychange',update);const observer=new MutationObserver(update);observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','aria-modal']});return()=>{document.removeEventListener('visibilitychange',update);observer.disconnect();};},[]);
 const prompt=useBottleRisePrompt(active&&available,content.sessionKey);
 useEffect(()=>{const el=dialog.current;if(prompt.visible&&!el?.open)el?.showModal();else if(!prompt.visible&&el?.open)el.close();},[prompt.visible]);
 if(!content.sessionKey)return null;
 return <dialog ref={dialog} className="bottle-rise-sheet" aria-labelledby={titleId} aria-describedby={copyId} onClose={prompt.dismiss} onCancel={e=>{e.preventDefault();prompt.dismiss();}} onClick={e=>{if(e.target===e.currentTarget)prompt.dismiss();}}><div className="bottle-rise-handle"/><header><span className="bottle-rise-points"><Icon name="spark" size={15}/><strong>{content.points.toLocaleString('en')}</strong> points</span><button type="button" aria-label="Close bottle boost" onClick={prompt.dismiss}><Icon name="close" size={22}/></button></header><h2 id={titleId}>Give your bottle<br/><em>a lift.</em></h2><p id={copyId}>{content.copy}</p><div className="bottle-rise-art" role="img" aria-label="Invite points lift your bottle toward more visibility"><span className="bottle-rise-surface"><Icon name="spark" size={13}/>More visibility</span><i className="bottle-rise-trail"/><BottleIcon className="bottle-rise-ghost ghost-left"/><BottleIcon className="bottle-rise-ghost ghost-right"/><div className="bottle-rise-current"><BottleIcon/><span>Your bottle<Icon name="arrow" size={13}/></span></div><span className="bottle-rise-join">+{content.pointsPerJoin}<small>per join</small></span></div><button autoFocus type="button" className="bottle-rise-invite" onClick={()=>{prompt.dismiss();onInvite();}}>Invite friends<Icon name="arrow" size={20}/></button></dialog>;
}
