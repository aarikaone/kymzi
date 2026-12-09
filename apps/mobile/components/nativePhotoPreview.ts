import type {PhotoFilmRender} from '../../../packages/shared/photoFilmLooks.ts';
import {imageIdentity} from './image-loading.ts';

type RenderPhoto=(source:string,matrix:number[],maxLength:number,look?:PhotoFilmRender,previewSize?:number)=>Promise<string>;
type Job={source:string;matrix:number[];thumbnail:boolean;run:()=>Promise<void>};

/** Reuse rendered looks and keep full-size edits ahead of the thumbnail strip. */
export function createPhotoPreviewRenderer(render:RenderPhoto){
 const cache=new Map<string,{source:string;promise:Promise<string>;done:boolean}>(),queue:Job[]=[];
 let active=0;
 function drain(){
  while(active<2&&queue.length){
   const main=queue.findIndex(job=>!job.thumbnail),job=queue.splice(main<0?0:main,1)[0];
   active++;
   void job.run().finally(()=>{active--;drain();});
  }
 }
 return function preview(source:string,matrix:number[],thumbnail=false,look?:PhotoFilmRender):Promise<string>{
  const key=`${imageIdentity(source)}:${matrix.join(',')}:${look?.key??''}:${thumbnail}`,cached=cache.get(key);
  if(cached?.source===source){cache.delete(key);cache.set(key,cached);return cached.promise;}
  let resolve!:(value:string)=>void,reject!:(error:Error)=>void;
  const promise=new Promise<string>((yes,no)=>{resolve=yes;reject=no;}),entry={source,promise,done:false};
  cache.set(key,entry);
  queue.push({source,matrix,thumbnail,run:async()=>{
   let timer:ReturnType<typeof setTimeout>|undefined;
   try{
    const uri=await Promise.race([render(source,matrix,thumbnail?45_000:180_000,look,thumbnail?128:900),new Promise<never>((_,fail)=>{timer=setTimeout(()=>fail(new Error('Photo preview timed out. Tap to retry.')),12000);})]);
    if(!uri.startsWith('data:image/jpeg;base64,')||uri.length<100)throw new Error('Couldn’t prepare this photo. Tap to retry.');
    entry.done=true;resolve(uri);
    // Only completed entries are evicted; remounts share in-flight thumbnail work.
    for(const [oldKey,old] of cache){if(cache.size<=32)break;if(old.done)cache.delete(oldKey);}
   }catch(error){if(cache.get(key)===entry)cache.delete(key);reject(error instanceof Error?error:new Error('Couldn’t prepare this photo. Tap to retry.'));}
   finally{clearTimeout(timer);}
  }});
  drain();return promise;
 };
}
