import {forwardRef,useId} from 'react';
import type {StyleProp,ViewStyle,ViewProps} from 'react-native';
import {requireNativeView} from 'expo';
import Svg,{Defs,Filter,FeColorMatrix,Image as SvgImage} from 'react-native-svg';
import {photoColorMatrix,type PhotoRecipe} from '../../../packages/shared/photoFilters';
import {nativePhotoFilterEngine} from './nativePhotoFilterEngine';

type EngineViewProps=ViewProps & {source:string;matrix:number[];recipeKey:string;style?:StyleProp<ViewStyle>;onReady?:()=>void;onError?:(event:{nativeEvent:{message:string}})=>void};
const EngineView=nativePhotoFilterEngine?requireNativeView<EngineViewProps>('KymziPhotoFilters'):null;
/** Native builds use Core Image / GPUImage for both previews and JPEG export. */
export const NativeFilterPhoto=forwardRef<Svg,{source:string;recipe:PhotoRecipe;onLoad?:()=>void;onError?:(message:string)=>void}>(({source,recipe,onLoad,onError},ref)=>{
 const rawId=useId(),matrix=photoColorMatrix(recipe),recipeKey=matrix.join(','),id='kymzi_'+rawId.replace(/[^a-zA-Z0-9_]/g,'');
 if(EngineView)return <EngineView accessibilityLabel="Square photo preview" accessibilityRole="image" source={source} matrix={matrix} recipeKey={recipeKey} style={{width:'100%',height:'100%'}} onReady={onLoad} onError={e=>onError?.(e.nativeEvent.message)}/>;
 // Keeps older development binaries usable until the native update is installed.
 return <Svg key={recipeKey} ref={ref} width="100%" height="100%" viewBox="0 0 100 100" accessibilityLabel="Square photo preview"><Defs><Filter id={id} x="0%" y="0%" width="100%" height="100%"><FeColorMatrix type="matrix" values={matrix}/></Filter></Defs><SvgImage href={{uri:source}} width={100} height={100} preserveAspectRatio="xMidYMid slice" filter={`url(#${id})`} onLoad={onLoad}/></Svg>;
});
