import {useEffect,useRef,useState,type ReactNode,type RefObject} from 'react';
import {fieldScrollOffset} from '../../../packages/shared/keyboardVisibility';

type CaptionBindings={ref:RefObject<HTMLTextAreaElement|null>;onFocus:()=>void;onBlur:()=>void;onInput:()=>void};
export function CheckInLayout({editor,complete,sharing,footer,tail,children}:{editor:boolean;complete:boolean;sharing:boolean;footer:ReactNode;tail:ReactNode;children:(caption:CaptionBindings)=>ReactNode}){
 const root=useRef<HTMLDivElement>(null),body=useRef<HTMLDivElement>(null),dock=useRef<HTMLElement>(null),input=useRef<HTMLTextAreaElement>(null),focused=useRef(false),baseline=useRef(0),frame=useRef<number|undefined>(undefined),[keyboard,setKeyboard]=useState({inset:0,open:false});
 function reveal(){
  if(frame.current!==undefined)cancelAnimationFrame(frame.current);
  frame.current=requestAnimationFrame(()=>{
   if(!focused.current||!body.current||!input.current)return;
   const viewport=body.current.getBoundingClientRect(),field=input.current.getBoundingClientRect(),visibleBottom=window.visualViewport?window.visualViewport.offsetTop+window.visualViewport.height:window.innerHeight,bottom=Math.min(viewport.bottom,dock.current?.getBoundingClientRect().top??Infinity,visibleBottom),target=fieldScrollOffset(body.current.scrollTop,field,{top:viewport.top,bottom});
   if(Math.abs(target-body.current.scrollTop)>1)body.current.scrollTo({top:target,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
 }
 function update(){
  const viewport=window.visualViewport,height=viewport?.height??window.innerHeight,bottom=(viewport?.offsetTop??0)+height,inset=focused.current?Math.max(0,(root.current?.getBoundingClientRect().bottom??bottom)-bottom):0,open=focused.current&&(inset>0||baseline.current-height>80);
  setKeyboard(previous=>Math.abs(previous.inset-inset)<1&&previous.open===open?previous:{inset,open});reveal();
 }
 useEffect(()=>{
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(update);if(root.current)observer?.observe(root.current);const viewport=window.visualViewport;viewport?.addEventListener('resize',update);viewport?.addEventListener('scroll',update);window.addEventListener('resize',update);
  return()=>{observer?.disconnect();viewport?.removeEventListener('resize',update);viewport?.removeEventListener('scroll',update);window.removeEventListener('resize',update);if(frame.current!==undefined)cancelAnimationFrame(frame.current);};
 },[]);
 useEffect(reveal,[keyboard.inset,keyboard.open]);
 useEffect(()=>{if(editor||complete){focused.current=false;if(body.current)body.current.scrollTop=0;setKeyboard({inset:0,open:false});}},[editor,complete]);
 const caption:CaptionBindings={ref:input,onFocus:()=>{focused.current=true;baseline.current=window.visualViewport?.height??window.innerHeight;update();},onBlur:()=>{focused.current=false;setKeyboard({inset:0,open:false});},onInput:reveal};
 return <div ref={root} className={'photo-checkin-flow'+(sharing?' is-sharing':'')+(keyboard.open?' is-keyboard-open':'')} style={{paddingBottom:complete?0:keyboard.inset}}>
  {complete?children(caption):<div ref={body} className={'photo-checkin-content'+(editor?' is-photo-editor':'')}>{children(caption)}</div>}
  {footer&&<footer ref={dock} className="photo-checkin-footer">{footer}</footer>}{tail}
 </div>;
}
