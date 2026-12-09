import {forwardRef,useEffect,useId,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Image,Pressable,StyleSheet,Text,View} from 'react-native';
import Svg,{Defs,Filter,FeColorMatrix,Image as SvgImage} from 'react-native-svg';
import {DEFAULT_PHOTO_RECIPE,photoColorMatrix,photoRenderLook,type PhotoRecipe} from '../../../packages/shared/photoFilters';
import {nativePhotoFilterEngine,renderPhotoWithEngine} from './nativePhotoFilterEngine';
import {createPhotoPreviewRenderer} from './nativePhotoPreview';
import {imageIdentity} from './image-loading';

const identity=photoColorMatrix(DEFAULT_PHOTO_RECIPE).join(',');
const renderPreview=nativePhotoFilterEngine?createPhotoPreviewRenderer(renderPhotoWithEngine):null;

/** Display native Core Image / GPUImage output using React Native's image loader. */
export const NativeFilterPhoto=forwardRef<Svg,{
 source:string;recipe:PhotoRecipe;thumbnail?:boolean;onLoad?:()=>void;onLoadStart?:()=>void;onError?:(message:string)=>void
}>(({source,recipe,thumbnail=false,onLoad,onLoadStart,onError},ref)=>{
 const matrix=photoColorMatrix(recipe),look=photoRenderLook(recipe),recipeKey=matrix.join(',')+(look?.key??''),original=!look&&matrix.join(',')===identity;
 const photoId=useMemo(()=>imageIdentity(source),[source]),key=`${photoId}:${recipeKey}`;
 const [frame,setFrame]=useState<{key:string;uri:string}|null>(null),[baseReadyPhoto,setBaseReadyPhoto]=useState(''),[readyKey,setReadyKey]=useState(''),[error,setError]=useState(''),[attempt,setAttempt]=useState(0),[size,setSize]=useState({width:0,height:0});
 const callbacks=useRef({onLoad,onLoadStart,onError});callbacks.current={onLoad,onLoadStart,onError};
 const rawId=useId(),id='kymzi_'+rawId.replace(/[^a-zA-Z0-9_]/g,'');
 useEffect(()=>{
  let current=true;setReadyKey('');setError('');callbacks.current.onLoadStart?.();
  if(!original&&renderPreview)void renderPreview(source,matrix,thumbnail,look).then(uri=>{if(current)setFrame({key,uri});},reason=>{if(current){const message=(reason as Error).message;setError(message);callbacks.current.onError?.(message);}});
  return()=>{current=false;};
 },[source,recipeKey,thumbnail,attempt]);
 function loaded(){setError('');setReadyKey(key);callbacks.current.onLoad?.();}
 useEffect(()=>{if(original&&baseReadyPhoto===photoId)loaded();},[key,original,baseReadyPhoto]);
 function failed(){const message='Couldn’t open this photo. Tap to retry.';setError(message);callbacks.current.onError?.(message);}
 const filtered=frame?.key===key?frame.uri:undefined,busy=readyKey!==key&&!error;
 return <View style={S.frame} accessibilityRole="image" accessibilityLabel="Square photo preview" accessibilityState={{busy}} onLayout={e=>setSize(e.nativeEvent.layout)}>
  {/* Always keep the chosen photo visible while a look is being rendered. */}
  <Image key={`${photoId}:original:${attempt}`} source={{uri:source}} resizeMode="cover" style={S.fill} onLoad={()=>setBaseReadyPhoto(photoId)} onError={failed}/>
  {!original&&renderPreview&&filtered&&<Image key={`${key}:${attempt}`} source={{uri:filtered}} resizeMode="cover" style={S.fill} onLoad={loaded} onError={failed}/>}
  {!renderPreview&&!look&&size.width>0&&size.height>0&&<Svg key={`${key}:${attempt}`} ref={ref} width={size.width} height={size.height} style={S.fill} viewBox="0 0 100 100">
   <Defs><Filter id={id} x="0%" y="0%" width="100%" height="100%"><FeColorMatrix type="matrix" values={matrix}/></Filter></Defs>
   <SvgImage href={{uri:source}} width={100} height={100} preserveAspectRatio="xMidYMid slice" filter={original?undefined:`url(#${id})`} onLoad={loaded}/>
  </Svg>}
  {busy&&<View pointerEvents="none" style={S.indicator}><ActivityIndicator size="small" color="#D5F88F"/></View>}
  {!!error&&<Pressable accessibilityRole="button" accessibilityLabel="Retry photo preview" onPress={event=>{event.stopPropagation();setBaseReadyPhoto('');setAttempt(n=>n+1);}} style={S.retry}><Text style={S.retryText}>↻</Text></Pressable>}
 </View>;
});
const S=StyleSheet.create({frame:{width:'100%',height:'100%',overflow:'hidden',backgroundColor:'#17231B'},fill:{...StyleSheet.absoluteFillObject,width:'100%',height:'100%'},indicator:{position:'absolute',top:8,right:8,padding:5,borderRadius:18,backgroundColor:'#09100EBB'},retry:{position:'absolute',inset:0,alignItems:'center',justifyContent:'center',backgroundColor:'#09100E55'},retryText:{fontSize:27,color:'#D5F88F'}});
