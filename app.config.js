module.exports=({config})=>{
 const apiKey=process.env.ANDROID_MAPS_API_KEY;
 return apiKey?{...config,android:{...config.android,config:{googleMaps:{apiKey}}}}:config;
};
