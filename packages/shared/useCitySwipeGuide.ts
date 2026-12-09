import {useEffect,useRef,useState} from 'react';
export const CITY_SWIPE_GUIDE_KEY='rymzi.places.swipe-guide.v1';
export const CITY_SWIPE_GUIDE_STEP_MS=1400;
export const CITY_SWIPE_GUIDE_STEPS=[
 {action:'next',label:'Swipe left · Next',x:-62,y:0},
 {action:'save',label:'Swipe right · Save',x:62,y:0},
 {action:'ask',label:'Swipe up · Ask',x:0,y:-58},
] as const;
export type SwipeGuideStorage={getItem:(key:string)=>string|null|Promise<string|null>;setItem:(key:string,value:string)=>void|Promise<void>};
/** A dry run: this hook never calls a favourite, navigation or messaging action. */
export function useCitySwipeGuide(ready:boolean,storage:SwipeGuideStorage){
 const [step,setStep]=useState<number|null>(null),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),generation=useRef(0),alive=useRef(false);
 function clear(){if(timer.current!==undefined)clearTimeout(timer.current);timer.current=undefined;}
 function remember(){try{void Promise.resolve(storage.setItem(CITY_SWIPE_GUIDE_KEY,'seen')).catch(()=>{});}catch{}}
 function stop(markSeen=true){generation.current++;clear();setStep(null);if(markSeen)remember();}
 function start(){const token=++generation.current;clear();setStep(null);function show(index:number){if(!alive.current||token!==generation.current)return;if(index===CITY_SWIPE_GUIDE_STEPS.length){setStep(null);remember();return;}setStep(index);timer.current=setTimeout(()=>show(index+1),CITY_SWIPE_GUIDE_STEP_MS);}timer.current=setTimeout(()=>show(0),400);}
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;generation.current++;clear();};},[]);
 useEffect(()=>{if(!ready)return;let active=true;const token=generation.current;void Promise.resolve().then(()=>storage.getItem(CITY_SWIPE_GUIDE_KEY)).then(seen=>{if(active&&alive.current&&token===generation.current&&!seen)start();},()=>{if(active&&alive.current&&token===generation.current)start();});return()=>{active=false;};},[ready,storage]);
 return {step,cue:step===null?null:CITY_SWIPE_GUIDE_STEPS[step],start,stop};
}
