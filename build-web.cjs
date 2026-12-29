const fs = require('node:fs');
const out = 'dist/staff';
fs.mkdirSync(out, {recursive:true});
require('esbuild').buildSync({
  stdin: { contents: `
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import App from './App';
    import {firebaseConfigured} from './src/firebase';
    if (!firebaseConfigured) throw Error('Missing staff configuration');
    createRoot(document.getElementById('root')).render(<App/>);
  `, loader:'jsx', resolveDir:process.cwd() },
  bundle:true, minify:true, outfile:out+'/staff.js',
  loader:{'.js':'jsx'}, resolveExtensions:['.web.js','.js','.json'],
  alias:{'react-native':'react-native-web','expo-location':'./src/browserLocation.js','react-native-svg':'./src/svgPreview.js'},
  define:{__DEV__:'false','process.env.NODE_ENV':'"production"','process.env':'{}'}
});
for (const ext of ['js','css']) {
  fs.copyFileSync('node_modules/leaflet/dist/leaflet.'+ext,out+'/leaflet.'+ext);
}
fs.copyFileSync('staff.html',out+'/index.html');
for(const file of ['push-sw.js','manifest.webmanifest'])fs.copyFileSync(file,out+'/'+file);
