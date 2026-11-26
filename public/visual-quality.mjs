/* GEPE — sombras e desempenho adaptativo sem alterar a lógica do jogo. */
export function configureVisuals({T,scene,renderer,sun,ambient,compat}){
 scene.background=new T.Color('#c7dfed');
 scene.fog=new T.Fog('#c7dfed',92,164);
 ambient.color.set('#fff5e9');ambient.groundColor.set('#a4b4a7');ambient.intensity=1.65;
 sun.color.set('#ffedce');sun.intensity=2.35;sun.position.set(-28,48,20);
 sun.shadow.bias=-.00012;sun.shadow.normalBias=.025;
 sun.shadow.radius=2.6;sun.shadow.camera.updateProjectionMatrix();
 if(!compat){
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.13;
  // As sombras complexas são atualizadas 10 a 14 vezes/s. A cena continua a
  // ser desenhada em todo frame, reduzindo os engasgos com muitas malhas.
  renderer.shadowMap.autoUpdate=false;
 }
 const select=document.querySelector('#graphicsQuality');
 const preferred=(()=>{try{return localStorage.getItem('gepe-visual-level')}catch{return null}})();
 const mobile=matchMedia('(max-width:700px)').matches;
 let quality='medium',shadowClock=0,slowClock=0,fastClock=0,renderScale=1;
 function baseRatio(){return Math.min(window.devicePixelRatio||1,quality==='high'?1.6:quality==='off'?1.15:1.35);}
 function applyResolution(){if(!compat){renderer.setPixelRatio(Math.max(.88,baseRatio()*renderScale));renderer.setSize(window.innerWidth,window.innerHeight,false);}}
 function setQuality(q){
  if(!['off','medium','high'].includes(q))q='medium';
  const changed=quality!==q;quality=q;
  scene.userData.graphicsQuality=q;
  if(select)select.value=q;
  if(!compat){
   const enabled=q!=='off';
   renderer.shadowMap.enabled=enabled;
   renderer.shadowMap.type=T.PCFSoftShadowMap;
   sun.castShadow=enabled;
   const size=q==='high'?1536:1024;
   if(sun.shadow.mapSize.x!==size){
    sun.shadow.mapSize.set(size,size);
    sun.shadow.map?.dispose();sun.shadow.map=null;
   }
   sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
   renderScale=1;slowClock=0;fastClock=0;
   applyResolution();
   if(changed)scene.traverse(o=>{if(o.isMesh){const materials=Array.isArray(o.material)?o.material:[o.material];for(const mat of materials)if(mat)mat.needsUpdate=true;}});
  }
  try{localStorage.setItem('gepe-visual-level',q)}catch{}
 }
 function update(dt){
  if(compat)return;
  if(renderer.shadowMap.enabled){
   shadowClock+=dt;
   const period=quality==='high'?1/14:1/10;
   if(shadowClock>=period){shadowClock%=period;renderer.shadowMap.needsUpdate=true;}
  }
  if(dt<=0||dt>.09||document.hidden)return;
  if(dt>.04){slowClock+=dt;fastClock=0;}
  else if(dt<.022){fastClock+=dt;slowClock=Math.max(0,slowClock-dt);}
  else{slowClock=Math.max(0,slowClock-dt*.25);fastClock=0;}
  if(slowClock>2.3&&renderScale>.76){renderScale=.76;slowClock=0;applyResolution();}
  if(fastClock>8&&renderScale<1){renderScale=1;fastClock=0;applyResolution();}
 }
 setQuality(preferred||(mobile?'off':'medium'));
 select?.addEventListener('change',()=>setQuality(select.value));
 return {setQuality,update,get level(){return quality;}};
}