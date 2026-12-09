import {forwardRef,useState} from 'react';
import {ScrollView,StyleSheet,View,useWindowDimensions,type ScrollViewProps} from 'react-native';

type Props=ScrollViewProps&{contained?:boolean;viewportWidth?:number;leadingInset?:number};
/** Page rails span the screen; media pagers span their own image frame. */
export const NativeHorizontalRail=forwardRef<ScrollView,Props>(function NativeHorizontalRail({contained=false,viewportWidth,leadingInset,style,contentContainerStyle,contentInset,scrollIndicatorInsets,...props},ref){
 const window=useWindowDimensions(),[available,setAvailable]=useState(0),width=Math.min(window.width,viewportWidth??window.width),bleed=available?Math.max(0,(width-available)/2):0;
 const start=leadingInset??(contained?0:bleed),content=[contentContainerStyle,S.noInset,{paddingLeft:start,paddingStart:start}],insets={...contentInset,left:0,right:0},indicators={...scrollIndicatorInsets,left:0,right:0};
 if(contained)return <ScrollView {...props} ref={ref} horizontal contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false} contentInset={insets} scrollIndicatorInsets={indicators} style={[style,S.noInset,S.noMargin]} contentContainerStyle={content} showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}/>;
 return <View style={S.anchor} onLayout={event=>{const next=event.nativeEvent.layout.width;if(next>0)setAvailable(current=>Math.abs(current-next)>.5?next:current);}}><ScrollView {...props} ref={ref} horizontal contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false} contentInset={insets} scrollIndicatorInsets={indicators} style={[S.rail,style,S.noInset,{width:available?width:undefined,marginLeft:-bleed,marginRight:-bleed,marginStart:-bleed,marginEnd:-bleed}]} contentContainerStyle={content} showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}/></View>;
});
const S=StyleSheet.create({anchor:{alignSelf:'stretch',minWidth:0,flexShrink:0,overflow:'visible'},rail:{flexGrow:0},noInset:{paddingLeft:0,paddingRight:0,paddingStart:0,paddingEnd:0},noMargin:{marginLeft:0,marginRight:0,marginStart:0,marginEnd:0}});
