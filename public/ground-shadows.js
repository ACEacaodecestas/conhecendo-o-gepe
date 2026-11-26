import * as T from './three.module.js';

// Sombras suaves próximas aos pés, com projeção orientada pela luz do sol ou
// pelo poste mais próximo. Não alteram colisões, deslocamento nem lógica de salas.
export function createGroundShadows({scene,actors,trees=[],lamps=[],sun,compat=false}){
 if(compat)return {update(){},entries:[]};
 const canvas=document.createElement('canvas');
 canvas.width=96;canvas.height=96;
 const ctx=canvas.getContext('2d');
 const gradient=ctx.createRadialGradient(48,48,5,48,48,47);
 gradient.addColorStop(0,'rgba(16,24,31,.64)');
 gradient.addColorStop(.34,'rgba(18,26,31,.43)');
 gradient.addColorStop(.74,'rgba(19,24,28,.12)');
 gradient.addColorStop(1,'rgba(19,24,28,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
 const geometry=new T.PlaneGeometry(1,1);
 const all=[...actors.map(actor=>({actor,tree:false})),...trees.map(tree=>({actor:tree.g,tree:true}))];
 const entries=all.map(({actor,tree})=>{
   const contact=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide}));
   const projection=new T.Group();
   const smear=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.18,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide}));
   contact.rotation.x=smear.rotation.x=-Math.PI/2;
   contact.renderOrder=2;smear.renderOrder=2;
   scene.add(contact,projection);projection.add(smear);
   const width=tree?2.25:.78;
   contact.scale.set(width,tree?1.35:.52,1);
   smear.scale.set(tree?3:1.05,tree?3:1.55,1);
   return {actor,contact,projection,smear,tree,x:null,z:null,dirX:null,dirZ:null,length:null};
 });
 const world=new T.Vector3();
 function update(dt=1/60){
   // O mapa solar atualiza lentamente para poupar GPU, mas os personagens
   // recebem esta sombra independente a cada frame, sem saltos.
   const seconds=Math.max(0,Math.min(Number.isFinite(dt)?dt:1/60,.075));
   const follow=1-Math.exp(-seconds*30);
   const directionFollow=1-Math.exp(-seconds*7.5);
   const night=T.MathUtils.clamp(scene.userData.night??0,0,1);
   const activeLamps=night>.18?lamps.filter(l=>l.light.intensity>.1).map(l=>{
     const p=new T.Vector3();l.light.getWorldPosition(p);
     return {x:p.x,z:p.z};
   }):[];
   for(const entry of entries){
     const {actor,tree,contact,projection,smear}=entry;
     actor.getWorldPosition(world);
     const targetX=world.x,targetZ=world.z;
     const skipBlend=entry.x===null||Math.hypot(entry.x-targetX,entry.z-targetZ)>2.5;
     if(skipBlend){entry.x=targetX;entry.z=targetZ;}
     else{
       entry.x+=(targetX-entry.x)*follow;
       entry.z+=(targetZ-entry.z)*follow;
     }
     const x=entry.x,z=entry.z;
     let dx=-sun.position.x,dz=-sun.position.z,weight=1-night,dist=0;
     if(activeLamps.length){
       let best=Infinity,nearest=null;
       for(const lamp of activeLamps){
         const d=Math.hypot(x-lamp.x,z-lamp.z);
         if(d<best){best=d;nearest=lamp;}
       }
       if(best<10&&nearest){
         dx=x-nearest.x;dz=z-nearest.z;dist=best;
         weight=Math.max(weight,Math.min(1,(1-best/11)*night));
       }
     }
     const d=Math.max(.001,Math.hypot(dx,dz));
     const ux=dx/d,uz=dz/d;
     if(entry.dirX===null){entry.dirX=ux;entry.dirZ=uz;}
     else{
       entry.dirX+=(ux-entry.dirX)*directionFollow;
       entry.dirZ+=(uz-entry.dirZ)*directionFollow;
     }
     const directionLength=Math.max(.001,Math.hypot(entry.dirX,entry.dirZ));
     const dirX=entry.dirX/directionLength,dirZ=entry.dirZ/directionLength;
     const reach=tree?(1+dist*.22):(.52+dist*.17);
     if(entry.length===null)entry.length=reach;
     else entry.length+=(reach-entry.length)*directionFollow;
     contact.position.set(x,.053,z);
     projection.position.set(x+dirX*entry.length*.52,.055,z+dirZ*entry.length*.52);
     projection.rotation.y=Math.atan2(dirX,dirZ);
     smear.scale.set(tree?2.5:1.02,entry.length*(tree?2.2:1.8),1);
     projection.visible=weight>.025;
     smear.material.opacity=(tree?.11:.16)*weight;
     contact.material.opacity=tree?.20:.27;
   }
 }
 update();
 return {update,entries};
}