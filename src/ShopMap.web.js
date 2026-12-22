import React,{useEffect,useRef} from 'react';
export default function ShopMap({zone,point,pick}){
 const ref=useRef();
 const {latitude,longitude,radiusMeters}=zone;
 useEffect(()=>{
 if(!window.L)return;
 const center=[latitude,longitude], map=L.map(ref.current,{zoomControl:false,attributionControl:true});
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:19}).addTo(map);
 const circle=L.circle(center,{radius:radiusMeters,color:'#168764',weight:2}).addTo(map);
 L.circleMarker(center,{radius:8,color:'white',fillColor:'#168764',fillOpacity:1}).addTo(map);
 const bounds=L.latLng(center).toBounds(radiusMeters*2);
 if(point){const p=[point.latitude,point.longitude];bounds.extend(p);L.circleMarker(p,{radius:8,color:'white',fillColor:'#236ade',fillOpacity:1}).addTo(map)}
 map.setView(center,16);if(ref.current.clientWidth>0)map.fitBounds(bounds,{padding:[24,64],maxZoom:18});
 if(pick)map.on('click',e=>pick({latitude:e.latlng.lat,longitude:e.latlng.lng}));
 return ()=>map.remove();
 },[latitude,longitude,radiusMeters,point?.latitude,point?.longitude,!!pick]);
 return <div ref={ref} style={{height:'100%',width:'100%',background:'#dceae4',position:'relative',zIndex:0}}>{!window.L?'Газрын зураг ачаалагдсангүй':null}</div>
}
