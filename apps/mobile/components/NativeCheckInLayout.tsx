import {useEffect,useRef,useState,type ReactNode,type RefObject} from 'react';
import {Keyboard,KeyboardAvoidingView,Platform,ScrollView,StyleSheet,TextInput,View} from 'react-native';
import {useHeaderHeight} from '@react-navigation/elements';
import {fieldScrollOffset} from '../../../packages/shared/keyboardVisibility';

type CaptionBindings={ref:RefObject<TextInput|null>;onFocus:()=>void;onBlur:()=>void;onContentSizeChange:()=>void;onSubmitEditing:()=>void;returnKeyType:'done';submitBehavior:'blurAndSubmit'};
export function NativeCheckInLayout({editor,complete,bottomInset,footer,children}:{editor:boolean;complete:boolean;bottomInset:number;footer:ReactNode;children:(caption:CaptionBindings)=>ReactNode}){
 const headerHeight=useHeaderHeight(),anchor=useRef<View>(null),[top,setTop]=useState(0),scroll=useRef<ScrollView>(null),input=useRef<TextInput>(null),focused=useRef(false),offset=useRef(0),footerHeight=useRef(0),frame=useRef<number|undefined>(undefined),[keyboardOpen,setKeyboardOpen]=useState(false);
 function measureTop(){anchor.current?.measure((_x,_y,_width,_height,_pageX,pageY)=>{if(Number.isFinite(pageY))setTop(pageY);});}
 function reveal(){
  if(frame.current!==undefined)cancelAnimationFrame(frame.current);
  frame.current=requestAnimationFrame(()=>{
   if(!focused.current||!input.current||!scroll.current)return;
   const field=input.current,view=scroll.current;
   view.getNativeScrollRef()?.measureInWindow((_x,y,_width,height)=>{
    if(!focused.current||height<=0)return;
    field.measureInWindow((_fx,fy,_fw,fh)=>{
     if(!focused.current)return;
     const keyboardTop=Keyboard.metrics()?.screenY??Infinity,bottom=Math.min(y+height,keyboardTop-footerHeight.current),target=fieldScrollOffset(offset.current,{top:fy,bottom:fy+fh},{top:y,bottom});
     if(Math.abs(target-offset.current)>1)view.scrollTo({y:target,animated:true});
    });
   });
  });
 }
 useEffect(()=>{
  const show=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillShow':'keyboardDidShow',()=>{setKeyboardOpen(true);reveal();}),shown=Keyboard.addListener('keyboardDidShow',reveal),hide=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillHide':'keyboardDidHide',()=>setKeyboardOpen(false));
  return()=>{show.remove();shown.remove();hide.remove();if(frame.current!==undefined)cancelAnimationFrame(frame.current);};
 },[]);
 useEffect(()=>{if(editor||complete){focused.current=false;offset.current=0;Keyboard.dismiss();}},[editor,complete]);
 const caption:CaptionBindings={ref:input,onFocus:()=>{focused.current=true;measureTop();reveal();},onBlur:()=>{focused.current=false;},onContentSizeChange:reveal,onSubmitEditing:()=>Keyboard.dismiss(),returnKeyType:'done',submitBehavior:'blurAndSubmit'},content=children(caption);
 return <View ref={anchor} collapsable={false} style={S.page} onLayout={measureTop}><KeyboardAvoidingView style={S.page} enabled={!editor&&!complete} behavior="padding" keyboardVerticalOffset={top||(Platform.OS==='ios'?headerHeight:0)}>
  {complete?<View style={S.complete}>{content}</View>:editor?<View style={S.editor}>{content}</View>:<ScrollView ref={scroll} style={S.scroll} contentContainerStyle={S.content} onLayout={reveal} onScroll={event=>{offset.current=event.nativeEvent.contentOffset.y;}} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'} contentInsetAdjustmentBehavior="never" automaticallyAdjustKeyboardInsets={false} showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}>{content}</ScrollView>}
  {footer&&<View style={[S.footer,{paddingBottom:keyboardOpen&&!complete?12:Math.max(15,bottomInset)}]} onLayout={event=>{footerHeight.current=event.nativeEvent.layout.height;reveal();}}>{footer}</View>}
 </KeyboardAvoidingView></View>;
}
const S=StyleSheet.create({page:{flex:1,minHeight:0,backgroundColor:'#090C0A'},scroll:{flex:1,minHeight:0},content:{flexGrow:1,paddingHorizontal:22,paddingTop:12,paddingBottom:24,gap:17},editor:{flex:1,minHeight:0,paddingHorizontal:22,paddingTop:6,paddingBottom:8,gap:10},complete:{flex:1,minHeight:0},footer:{paddingHorizontal:22,paddingTop:12,borderTopWidth:1,borderColor:'#29372E',backgroundColor:'#0C110E'}});
