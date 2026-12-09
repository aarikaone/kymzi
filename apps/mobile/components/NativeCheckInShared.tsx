import {useEffect,useRef} from 'react';
import {AccessibilityInfo,Animated,Easing,StyleSheet,Text,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {NativeImage} from './NativeImage';

export function NativeCheckInShared({image,place,city}:{image:string;place:string;city:string}){
 const progress=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  let alive=true,animation:Animated.CompositeAnimation|undefined;
  AccessibilityInfo.announceForAccessibility('Shared with your Roamies.');
  void AccessibilityInfo.isReduceMotionEnabled().then(reduced=>{
   if(!alive)return;
   if(reduced){progress.setValue(1);return;}
   animation=Animated.timing(progress,{toValue:1,duration:800,easing:Easing.out(Easing.cubic),useNativeDriver:true});animation.start();
  },()=>{if(alive)progress.setValue(1);});
  return()=>{alive=false;animation?.stop();};
 },[progress]);
 return <View style={S.page}>
  <View style={S.art} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
   <Animated.View style={[S.ring,{opacity:progress.interpolate({inputRange:[0,.4,1],outputRange:[0,.45,0]}),transform:[{scale:progress.interpolate({inputRange:[0,1],outputRange:[.55,1.18]})}]}]}/>
   <Animated.View style={[S.photo,{opacity:progress,transform:[{translateY:progress.interpolate({inputRange:[0,1],outputRange:[25,0]})},{scale:progress.interpolate({inputRange:[0,1],outputRange:[.85,1]})},{rotate:progress.interpolate({inputRange:[0,1],outputRange:['-9deg','-3deg']})}]}]}>
    <NativeImage source={{uri:image}} showLoader style={S.image}/>
   </Animated.View>
   {[{left:12,top:20,x:92,y:70,color:'#C8BEFF',ground:'#302540'},{left:220,top:63,x:-96,y:30,color:'#D5F88F',ground:'#25351D'},{left:29,top:164,x:80,y:-62,color:'#A5CBFF',ground:'#1D2C43'}].map((item,index)=><Animated.View key={index} style={[S.person,{left:item.left,top:item.top,backgroundColor:item.ground,borderColor:item.color,opacity:progress.interpolate({inputRange:[0,.2,1],outputRange:[0,0,1]}),transform:[{translateX:progress.interpolate({inputRange:[0,1],outputRange:[item.x,0]})},{translateY:progress.interpolate({inputRange:[0,1],outputRange:[item.y,0]})},{scale:progress.interpolate({inputRange:[0,.7,1],outputRange:[.4,1.08,1]})}]}]}><Ionicons name="person-outline" size={20} color={item.color}/></Animated.View>)}
   <Animated.View style={[S.check,{opacity:progress.interpolate({inputRange:[0,.45,1],outputRange:[0,0,1]}),transform:[{scale:progress.interpolate({inputRange:[0,.45,.8,1],outputRange:[.5,.5,1.12,1]})}]}]}><Ionicons name="checkmark" size={25} color="#17250F"/></Animated.View>
  </View>
  <Text accessibilityRole="header" style={S.title}>Shared with your Roamies</Text>
  <View style={S.place}><Ionicons name="location-outline" size={15} color="#C8BEFF"/><Text numberOfLines={2} style={S.location}>{place} · {city}</Text></View>
 </View>;
}
const S=StyleSheet.create({page:{flex:1,minHeight:0,alignItems:'center',justifyContent:'center',gap:17,paddingHorizontal:25,paddingVertical:18},art:{width:280,height:230,flexShrink:1,minHeight:180,alignItems:'center',justifyContent:'center'},ring:{position:'absolute',width:222,height:222,borderRadius:111,borderWidth:1,borderColor:'#C8BEFF'},photo:{width:170,height:170,borderRadius:25,padding:5,backgroundColor:'#243027',borderWidth:1,borderColor:'#59754A'},image:{width:'100%',height:'100%',borderRadius:20,resizeMode:'cover'},person:{position:'absolute',width:42,height:42,borderRadius:21,borderWidth:1,alignItems:'center',justifyContent:'center'},check:{position:'absolute',right:43,bottom:15,width:48,height:48,borderRadius:24,borderWidth:5,borderColor:'#090C0A',backgroundColor:'#D5F88F',alignItems:'center',justifyContent:'center'},title:{fontSize:29,lineHeight:35,fontWeight:'600',letterSpacing:-.8,color:'#F1F5EB',textAlign:'center',maxWidth:310},place:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,maxWidth:300},location:{flexShrink:1,fontSize:13,lineHeight:19,color:'#AFBEA5',textAlign:'center'}});
