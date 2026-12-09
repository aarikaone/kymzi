import {useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {publicCdnImage,type AvatarId} from '@rymzi/core';
import {WORLD_JOURNEY_STEPS,JOURNEY_ANSWERS,JOURNEY_CITIES,journeyCitySVG,journeyRouteSVG,useWorldJourneyGuide} from '../../../packages/shared/useWorldJourneyGuide';
import {bottleSVG} from '../../../packages/shared/postcardBottleArt';
import {WorldDoorScene} from './WorldDoorScene';
import {Icon} from './icons';
import './world-journey-guide.css';

export function WorldJourneyGuide({avatar,reduced,onClose,onComplete,busy=false,error=''}:{avatar:AvatarId;reduced:boolean;onClose:()=>void;onComplete:()=>void;busy?:boolean;error?:string}){
 const guide=useWorldJourneyGuide(reduced),root=useRef<HTMLElement>(null),primary=useRef<HTMLButtonElement>(null),returnFocus=useRef<HTMLElement|null>(null);
 useEffect(()=>{
  returnFocus.current=document.activeElement as HTMLElement;
  const siblings=[...document.querySelector('.app-shell')!.children].filter(el=>el!==root.current) as HTMLElement[];
  const before=siblings.map(el=>el.inert);siblings.forEach(el=>{el.inert=true;});primary.current?.focus();
  return()=>{siblings.forEach((el,i)=>{el.inert=before[i];});if(returnFocus.current?.isConnected)returnFocus.current.focus();};
 },[]);
 useEffect(()=>{const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!busy){event.preventDefault();onClose();}};document.addEventListener('keydown',escape);return()=>document.removeEventListener('keydown',escape);},[busy,onClose]);
 useEffect(()=>{primary.current?.focus();},[guide.run]);
 const cityIndex=Math.min(9,Math.floor(guide.progress*10)),city=JOURNEY_CITIES[cityIndex],joins=Math.min(5,Math.floor(guide.progress*9));
 return createPortal(<section ref={root} className="world-journey-guide" role="dialog" aria-modal="true" aria-label="Your bottle journey" data-reduced={reduced} data-paused={guide.paused} onKeyDown={e=>{
  if(e.key==='Tab'){const items=[...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled):not([aria-hidden=true])')],first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}
 }}>
  <header className="journey-guide-top"><button aria-label={guide.index?'Previous scene':'Close journey guide'} disabled={busy} onClick={guide.index?guide.previous:onClose}><Icon name="back" size={23}/></button><span>KYMZI JOURNEYS</span><button aria-label="Close journey guide" disabled={busy} onClick={onClose}><Icon name="close" size={22}/></button></header>
  <div className="journey-guide-progress" aria-label={`Scene ${guide.index+1} of ${WORLD_JOURNEY_STEPS.length}`}>{WORLD_JOURNEY_STEPS.map((s,i)=><span key={s.id}><i style={{transform:`scaleX(${i<guide.index?1:i===guide.index?guide.progress:0})`}}/></span>)}</div>
  <div className="journey-guide-copy" aria-live="polite"><h1>{guide.step.title}</h1><p>{guide.step.copy}</p></div>
  <div className="journey-guide-art" key={`${guide.run}:${guide.index}`} aria-hidden="true">
   {guide.step.id==='pack'&&<div className="journey-pack-scene"><div className="journey-pack-glow"/><div className="journey-pack-bottle" dangerouslySetInnerHTML={{__html:bottleSVG(guide.progress>.6)}}/>{JOURNEY_ANSWERS.map((answer,i)=><div key={answer} className="journey-answer-note" style={{animationDelay:`${i*.7}s`,top:20+i*42}}><span>0{i+1}</span><strong>{answer}</strong><Icon name="check" size={17}/></div>)}<span className="journey-pack-caption">3 little pieces of you</span></div>}
   {guide.step.id==='city'&&<div className="journey-city-scene"><div dangerouslySetInnerHTML={{__html:journeyCitySVG}}/><div className="journey-first-stop"><span>YOUR FIRST STOP</span><strong>🇯🇵 Tokyo<Icon name="pin" size={19}/></strong></div><div className="journey-city-options"><span>Paris</span><span className="is-picked">Tokyo<Icon name="check" size={12}/></span><span>Anywhere</span></div></div>}
   {guide.step.id==='door'&&<div className="journey-door-scene"><WorldDoorScene count={joins} opening={joins===5} filled reduced={reduced}/><div className="journey-friend-count"><strong>{joins}<small> / 5</small></strong><span>{joins===5?'Your world is open.':'Friends join. The door opens.'}</span></div></div>}
   {guide.step.id==='drift'&&<div className="journey-route-scene"><div dangerouslySetInnerHTML={{__html:journeyRouteSVG(cityIndex)}}/><div className="journey-route-bottle" style={{transform:`translate(${city.x-24}px,${city.y-78}px)`}} dangerouslySetInnerHTML={{__html:bottleSVG(true)}}/><div className="journey-route-city"><small>DAY {cityIndex+1} / 10</small><strong>{city.flag} {city.name}</strong></div><span className="journey-route-caption">One city a day. Then your route repeats.</span></div>}
   {guide.step.id==='match'&&<div className="journey-match-scene"><div className="journey-match-bottle" dangerouslySetInnerHTML={{__html:bottleSVG(true,false)}}/><div className="journey-match-pair"><img src={publicCdnImage(`/avatars/${avatar}.webp`)} alt=""/><span><Icon name="link" size={24}/></span><img src={publicCdnImage('/avatars/sprout.webp')} alt=""/></div><div className="journey-match-checks">{[true,true,false].map((same,i)=><i key={i} className={same?'is-match':''} style={{animationDelay:`${.4+i*.55}s`}}><Icon name={same?'check':'close'} size={20}/></i>)}</div><strong className="journey-match-caption">2 matches. One new Roamie.</strong><small>Not a match? Your bottle keeps drifting.</small></div>}
  </div>
  <footer className="journey-guide-footer">{error&&<p role="alert">{error}</p>}<button ref={primary} className="place-primary" disabled={busy||guide.index===guide.last&&!guide.finished} onClick={guide.index===guide.last?onComplete:guide.next}>{busy?'One moment…':guide.index===guide.last?'Choose my first city':'Next'}<Icon name="arrow" size={21}/></button><div className="journey-guide-tools"><span>{guide.index+1} / {WORLD_JOURNEY_STEPS.length}</span>{guide.finished?<button onClick={guide.replay}><Icon name="replay" size={15}/>Replay</button>:!reduced?<button aria-label={guide.paused?'Play guide':'Pause guide'} onClick={guide.togglePause}>{guide.paused?'Play':'Pause'}</button>:<span/>}</div></footer>
 </section>,document.querySelector('.app-shell')!);
}
