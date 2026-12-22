import React from 'react';
import {Platform,View,Text} from 'react-native';
import MapView,{Marker,Circle} from 'react-native-maps';
export default function ShopMap({zone,point,pick}){
 const {latitude,longitude,radiusMeters}=zone;
 const center={latitude,longitude};
 if(Platform.OS==='android' && process.env.EXPO_PUBLIC_MAP_READY==='no'){
   return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#dceee5'}}>
     <Text>Газрын зураг идэвхгүй · GPS ашиглана</Text>
     <Text>{latitude.toFixed(5)}, {longitude.toFixed(5)}</Text>
   </View>;
 }
 const delta=Math.max(.004,radiusMeters/20000,point?Math.abs(point.latitude-latitude)*3:0,point?Math.abs(point.longitude-longitude)*3:0);
 return <MapView style={{flex:1}} region={{...center,latitudeDelta:delta,longitudeDelta:delta}}
 onPress={pick?e=>pick(e.nativeEvent.coordinate):undefined}>
 <Circle center={center} radius={radiusMeters} strokeColor="#168764" fillColor="#16876433"/>
 <Marker coordinate={center} title="Дэлгүүр" pinColor="#168764"/>
 {point&&<Marker coordinate={point} title="Миний байршил" pinColor="blue"/>}
 </MapView>
}
