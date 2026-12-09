import {requireOptionalNativeModule} from 'expo';
export type NativePhotoFilterEngine={engine:'Core Image'|'GPUImage';renderAsync:(source:string,matrix:number[],maxLength:number)=>Promise<string>};
export const nativePhotoFilterEngine=requireOptionalNativeModule<NativePhotoFilterEngine>('KymziPhotoFilters');
