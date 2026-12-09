import {cleanCityJpeg,MAX_CITY_PHOTO_LENGTH} from '@rymzi/core';
import {applyPhotoMatrix,photoColorMatrix,type PhotoRecipe} from '../../../packages/shared/photoFilters';
export async function loadCheckInImage(url:string):Promise<HTMLImageElement>{return new Promise((resolve,reject)=>{const img=new Image(),timer=setTimeout(()=>reject(new Error('Couldn’t open this photo. Try a JPG or PNG.')),15000);img.onload=()=>{clearTimeout(timer);resolve(img);};img.onerror=()=>{clearTimeout(timer);reject(new Error('Choose another photo.'));};img.src=url;});}
export async function prepareCheckInPhoto(file:File):Promise<string>{
 if(!/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(file.type)||file.size>15*1024*1024)throw new Error('Choose a photo under 15 MB (JPG, PNG, WebP or HEIC).');
 const url=URL.createObjectURL(file);try{const img=await loadCheckInImage(url),size=Math.min(img.naturalWidth,img.naturalHeight),canvas=document.createElement('canvas');canvas.width=canvas.height=Math.min(1080,size);const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Photo editing is unavailable.');ctx.fillStyle='#090c0a';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.92);}finally{URL.revokeObjectURL(url);}
}
export function drawCheckInPhoto(img:HTMLImageElement,canvas:HTMLCanvasElement,recipe:PhotoRecipe,size=640,zoom=1,x=50,y=50){
 canvas.width=canvas.height=size;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Photo editing is unavailable.');
 const crop=Math.min(img.naturalWidth,img.naturalHeight)/Math.max(1,zoom);ctx.drawImage(img,(img.naturalWidth-crop)*Math.max(0,Math.min(100,x))/100,(img.naturalHeight-crop)*Math.max(0,Math.min(100,y))/100,crop,crop,0,0,size,size);
 const pixels=ctx.getImageData(0,0,size,size);applyPhotoMatrix(pixels.data,photoColorMatrix(recipe));ctx.putImageData(pixels,0,0);
}
export async function exportCheckInPhoto(source:string,recipe:PhotoRecipe,zoom=1,x=50,y=50):Promise<string>{
 const img=await loadCheckInImage(source);
 for(const size of [900,720,540,420]){const canvas=document.createElement('canvas');drawCheckInPhoto(img,canvas,recipe,size,zoom,x,y);for(const quality of [.86,.7,.5,.32]){const result=canvas.toDataURL('image/jpeg',quality);if(result.length<=MAX_CITY_PHOTO_LENGTH)return cleanCityJpeg(result);}}
 throw new Error('This photo is too large. Try another.');
}
