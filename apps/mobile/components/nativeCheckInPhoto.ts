import {nativePhotoFilterEngine,renderPhotoWithEngine} from './nativePhotoFilterEngine';
import {photoColorMatrix,photoRenderLook,type PhotoRecipe} from '../../../packages/shared/photoFilters';
import * as ImagePicker from 'expo-image-picker';
import {ImageManipulator,SaveFormat} from 'expo-image-manipulator';
import {cleanCityJpeg,MAX_CITY_PHOTO_LENGTH} from '@rymzi/core';
import type Svg from 'react-native-svg';

export async function pickCheckInPhoto(camera=false):Promise<string|undefined>{
 if(camera){const p=await ImagePicker.requestCameraPermissionsAsync();if(!p.granted)throw new Error('Allow camera access, or choose a photo from your library.');}
 const options:ImagePicker.ImagePickerOptions={mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:1,exif:false};
 const result=camera?await ImagePicker.launchCameraAsync(options):await ImagePicker.launchImageLibraryAsync(options);
 if(result.canceled)return;
 const asset=result.assets[0];if(!asset.width||!asset.height||(asset.fileSize??0)>15*1024*1024)throw new Error('Choose a photo under 15 MB.');
 const size=Math.min(asset.width,asset.height),ctx=ImageManipulator.manipulate(asset.uri);
 try{ctx.crop({originX:Math.floor((asset.width-size)/2),originY:Math.floor((asset.height-size)/2),width:size,height:size});ctx.resize({width:Math.min(1080,size),height:Math.min(1080,size)});const image=await ctx.renderAsync();try{const out=await image.saveAsync({format:SaveFormat.JPEG,base64:true,compress:.9});if(!out.base64)throw new Error('Couldn’t read this photo.');return `data:image/jpeg;base64,${out.base64}`;}finally{image.release();}}finally{ctx.release();}
}
export async function exportNativeCheckInPhoto(source:string,recipe:PhotoRecipe,svg:Svg|null=null):Promise<string>{
 if(nativePhotoFilterEngine)return cleanCityJpeg(await renderPhotoWithEngine(source,photoColorMatrix(recipe),MAX_CITY_PHOTO_LENGTH,photoRenderLook(recipe)));
 if(!svg)throw new Error('Photo is still loading. Try again.');
 const png=await new Promise<string>((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Couldn’t prepare the photo. Try again.')),12000);try{svg.toDataURL(value=>{clearTimeout(timer);value?resolve(`data:image/png;base64,${value}`):reject(new Error('Couldn’t prepare the photo.'));},{width:1080,height:1080});}catch(e){clearTimeout(timer);reject(e);}});
 for(const size of [900,720,540,420]){const ctx=ImageManipulator.manipulate(png);try{ctx.resize({width:size,height:size});const rendered=await ctx.renderAsync();try{for(const compress of [.86,.7,.5,.32]){const out=await rendered.saveAsync({format:SaveFormat.JPEG,base64:true,compress});const jpeg=`data:image/jpeg;base64,${out.base64}`;if(jpeg.length<=MAX_CITY_PHOTO_LENGTH)return cleanCityJpeg(jpeg);}}finally{rendered.release();}}finally{ctx.release();}}
 throw new Error('This photo is too large. Try another.');
}

export async function checkInPhotoThumbnail(source:string){const ctx=ImageManipulator.manipulate(source);try{ctx.resize({width:128,height:128});const rendered=await ctx.renderAsync();try{const out=await rendered.saveAsync({format:SaveFormat.JPEG,base64:true,compress:.7});return `data:image/jpeg;base64,${out.base64}`;}finally{rendered.release();}}finally{ctx.release();}}
