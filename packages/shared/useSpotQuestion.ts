import {useEffect,useRef,useState} from 'react';
import {SPOT_QUESTIONS,type CityPostcard} from './cityPostcards';
export function useSpotQuestion(onSend:(postId:string,body:string)=>void|Promise<void>){
 const [card,setCard]=useState<CityPostcard|null>(null),[body,setBody]=useState(''),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState(''),lock=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 function open(next:CityPostcard){if(lock.current||next.author.you)return;setCard(next);setBody(SPOT_QUESTIONS[2].question(next.spot.name));setSent(false);setError('');}
 function close(){if(!lock.current)setCard(null);}
 async function send(){if(!card||lock.current||!body.trim())return;lock.current=true;setBusy(true);setError('');try{await onSend(card.view.post.id,body.trim());if(alive.current)setSent(true);}catch(e){if(alive.current)setError((e as Error).message||'Couldn’t send. Try again.');}finally{lock.current=false;if(alive.current)setBusy(false);}}
 return {card,body,setBody,busy,sent,error,open,close,send};
}
export type SpotQuestionFlow=ReturnType<typeof useSpotQuestion>;
