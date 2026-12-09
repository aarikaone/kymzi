import {useEffect,useRef,useState} from 'react';
import {makePhotoCheckIn,nearbyCheckInPlaces,searchCheckInPlaces,type CheckInPlace,type CityEvidence,type PlaceDraft} from '@rymzi/core';
import {DEFAULT_PHOTO_RECIPE,type PhotoRecipe} from './photoFilters';

export function usePhotoCheckIn(onPost:(draft:PlaceDraft)=>void|Promise<void>){
 const [step,setStep]=useState<'place'|'photo'|'review'|'done'>('place'),[query,setQuery]=useState(''),[place,setPlace]=useState<CheckInPlace|null>(null),[nearby,setNearby]=useState<CheckInPlace[]|null>(null),[locating,setLocating]=useState(false),[locationNote,setLocationNote]=useState(''),[photo,setPhoto]=useState(''),[recipe,setRecipe]=useState<PhotoRecipe>(DEFAULT_PHOTO_RECIPE),[tip,setTip]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[saved,setSaved]=useState<PlaceDraft|null>(null);
 const alive=useRef(true),locationLock=useRef(false),postLock=useRef(false),draftId=useRef('');
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 async function locate(request:()=>Promise<CityEvidence>){
  if(locationLock.current)return;locationLock.current=true;setLocating(true);setLocationNote('');setError('');
  try{const evidence=await request();if(!alive.current)return;const found=nearbyCheckInPlaces(evidence);setNearby(found);setQuery('');setLocationNote(found.length?'Places near you':'No nearby places in this preview. Search a place or city.');}
  catch{if(alive.current){setNearby(null);setLocationNote('Location unavailable. Search a place instead.');}}
  finally{locationLock.current=false;if(alive.current)setLocating(false);}
 }
 function choose(p:CheckInPlace){setPlace(p);setStep('photo');setError('');draftId.current=`checkin-${Date.now()}-${Math.random().toString(36).slice(2,10)}`;}
 async function publish(image:string){
  if(!place||postLock.current)return;postLock.current=true;setBusy(true);setError('');
  try{const draft=makePhotoCheckIn(place,image,tip,draftId.current);await onPost(draft);if(alive.current){setSaved(draft);setStep('done');}}
  catch(e){if(alive.current)setError((e as Error).message||'Couldn’t post. Try again.');}
  finally{postLock.current=false;if(alive.current)setBusy(false);}
 }
 return {step,setStep,query,setQuery,place,choose,results:query.trim()?searchCheckInPlaces(query):nearby??searchCheckInPlaces(''),nearby,locating,locationNote,locate,photo,setPhoto,recipe,setRecipe,tip,setTip,error,setError,busy,saved,publish};
}
