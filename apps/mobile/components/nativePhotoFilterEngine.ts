import {encodePhotoWithResize} from '../../../packages/shared/photoEncoding';
import {requireOptionalNativeModule} from 'expo';
import type {PhotoFilmRender} from '../../../packages/shared/photoFilmLooks';
export type NativePhotoFilterEngine={engine:'Core Image'|'GPUImage';renderAsync:(source:string,matrix:number[],maxLength:number)=>Promise<string>;renderLookAsync?:(source:string,matrix:number[],look:PhotoFilmRender,maxLength:number)=>Promise<string>};
export const nativePhotoFilterEngine=requireOptionalNativeModule<NativePhotoFilterEngine>('KymziPhotoFilters');

export async function renderPhotoWithEngine(source:string,matrix:number[],maxLength:number,look?:PhotoFilmRender,previewSize=0){if(!nativePhotoFilterEngine)throw new Error('Photo editing needs the latest Kymzi build.');if(look){if(!nativePhotoFilterEngine.renderLookAsync)throw new Error('The new film filters need the updated Kymzi build.');return encodePhotoWithResize(size=>nativePhotoFilterEngine!.renderLookAsync!(source,matrix,{...look,previewSize:size},maxLength),previewSize);}return nativePhotoFilterEngine.renderAsync(source,matrix,maxLength);}
