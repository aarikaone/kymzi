import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {drawCheckInPhoto,loadCheckInImage} from './checkInPhoto';
import type {PhotoRecipe} from '../../../packages/shared/photoFilters';

export function FilterPhoto({source,recipe,zoom=1,x=50,y=50,thumbnail=false}:{source:string;recipe:PhotoRecipe;zoom?:number;x?:number;y?:number;thumbnail?:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),[image,setImage]=useState<HTMLImageElement|null>(null),[error,setError]=useState(false);
 useEffect(()=>{let alive=true;setImage(null);setError(false);loadCheckInImage(source).then(img=>{if(alive)setImage(img);},()=>{if(alive)setError(true);});return()=>{alive=false;};},[source]);
 useLayoutEffect(()=>{if(!canvas.current||!image)return;try{drawCheckInPhoto(image,canvas.current,recipe,thumbnail?96:640,zoom,x,y);}catch{setError(true);}},[image,recipe,zoom,x,y,thumbnail]);
 return <canvas ref={canvas} width={thumbnail?96:640} height={thumbnail?96:640} role="img" aria-label={error?'Photo preview unavailable':'Square photo preview'} data-photo-look={recipe.preset}/>;
}
