import {useEffect,useRef,useState} from 'react';
import {Icon} from './icons';
import './create-action.css';
export function CreateAction({onCheckIn}:{onCheckIn:()=>void}){
 const [open,setOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null),action=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!open)return;action.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus();}if(e.key==='Tab'){e.preventDefault();(document.activeElement===action.current?trigger.current:action.current)?.focus();}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[open]);
 return <div className={'center-create'+(open?' is-open':'')}>
  {open&&<><button className="create-scrim" tabIndex={-1} aria-label="Close create menu" onClick={()=>{setOpen(false);trigger.current?.focus();}}/><div className="create-popover" id="create-menu" role="dialog" aria-label="Create a post"><span className="create-popover-handle"/><button ref={action} onClick={()=>{setOpen(false);onCheckIn();}}><span className="create-checkin-symbol"><Icon name="pin" size={25}/><i/></span><span><strong>Check in</strong><small>A place. Your photo.</small></span><Icon name="arrow" size={20}/></button></div></>}
  <button ref={trigger} className="center-create-button" aria-label={open?'Close create menu':'Create a post'} aria-expanded={open} aria-controls="create-menu" onClick={()=>setOpen(v=>!v)}><span className="create-plus"><i/><i/></span><span className="create-dot"/></button>
 </div>;
}
