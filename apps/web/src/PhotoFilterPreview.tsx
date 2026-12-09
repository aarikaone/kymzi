import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {drawCheckInPhoto,loadCheckInImage} from './checkInPhoto';
import type {PhotoRecipe} from '../../../packages/shared/photoFilters';
import './photo-filter-preview.css';

// All 24 thumbnails share one decoded photo rather than 24 separate image loads.
const images=new Map<string,Promise<HTMLImageElement>>();
function loadPhoto(source:string){
 let pending=images.get(source);
 if(!pending){pending=loadCheckInImage(source);images.set(source,pending);void pending.catch(()=>{if(images.get(source)===pending)images.delete(source);});}
 while(images.size>2)images.delete(images.keys().next().value!);
 return pending;
}
export function FilterPhoto({source,recipe,zoom=1,x=50,y=50,thumbnail=false}:{source:string;recipe:PhotoRecipe;zoom?:number;x?:number;y?:number;thumbnail?:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),[image,setImage]=useState<{source:string;image:HTMLImageElement}|null>(null),[ready,setReady]=useState(''),[error,setError]=useState(false),[attempt,setAttempt]=useState(0),[spinner,setSpinner]=useState(false);
 useEffect(()=>{let alive=true;setReady('');setError(false);setSpinner(false);const timer=setTimeout(()=>{if(alive)setSpinner(true);},180);loadPhoto(source).then(img=>{if(alive)setImage({source,image:img});},()=>{if(alive)setError(true);});return()=>{alive=false;clearTimeout(timer);};},[source,attempt]);
 useLayoutEffect(()=>{if(!canvas.current||image?.source!==source)return;try{drawCheckInPhoto(image.image,canvas.current,recipe,thumbnail?96:640,zoom,x,y);setReady(source);setError(false);}catch{setReady('');setError(true);}},[image,source,recipe,zoom,x,y,thumbnail]);
 return <span className="photo-filter-preview">
  <img key={attempt} src={source} alt="" aria-hidden="true" onError={()=>setError(true)}/>
  <canvas ref={canvas} width={thumbnail?96:640} height={thumbnail?96:640} role="img" aria-label={error?'Photo preview unavailable':'Square photo preview'} data-photo-look={recipe.preset} style={{opacity:ready===source&&!error?1:0}}/>
  {ready!==source&&!error&&spinner&&<span className="photo-filter-spinner" role="status" aria-label="Loading photo"/>}
  {error&&(thumbnail?<span className="photo-filter-retry" aria-hidden="true">↻</span>:<button type="button" className="photo-filter-retry" aria-label="Retry photo preview" onClick={event=>{event.stopPropagation();images.delete(source);setAttempt(n=>n+1);}}>↻</button>)}
 </span>;
}
