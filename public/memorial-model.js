import {sampleWalk,poseWalkLeg} from './tribute-walk.js?v=126';
import {aimLeg} from './memorial-motion.js?v=112';
import { GLTFLoader } from './GLTFLoader.js';
import * as T from './three.module.js';
import { seatedParts } from './memorial-fit.js?v=101';
import { fitChair } from './memorial-seat.js?v=110';
import { shirt, sleeve, handArm } from './memorial-clothes.js?v=107';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const scale=2.38;
let asset;
async function unpack(text){
 const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0));
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Uint8Array(await new Response(stream).arrayBuffer());
}
function makeBone(parent,pos){
 const b=new T.Bone();parent.add(b);b.position.copy(pos);return b;
}
function attach(g,mesh,fabric,parts){
 const geometry=mesh.geometry.clone(),pos=geometry.attributes.position;
 const root=new T.Bone(),hip=makeBone(root,v(0,.455,-.045));
 const bones=[hip],legs=[],limbs=[];
 const cloth=new T.MeshStandardMaterial({map:fabric,roughness:.94,side:T.DoubleSide});
 const spine=makeBone(hip,v(0,0,0));
 const neck=makeBone(spine,v(0,.332,.005));
 const lining=shirt(spine,cloth);
 const denim=new Float32Array(pos.count);
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i);
  denim[i]=smooth(.105,.173,y)*(1-smooth(.340,.435,y));
 }
 geometry.setAttribute('seatedDenim',new T.Float32BufferAttribute(denim,1));
 const seat=fitChair(pos,geometry.attributes.normal);
 g.memorialAdvance=u=>seat.advance(u)*scale*g.scale.z;
 for(const s of [-1,1]){
  const thigh=makeBone(hip,v(s*.079,0,s<0?-.021:.042));
  const knee=makeBone(thigh,v(0,-.225,s<0?-.014:.011));
  const ankle=makeBone(knee,v(0,-.170,s<0?-.025:-.014));
  bones.push(thigh,knee);legs.push({thigh,knee,ankle});
 }
 for(const leg of legs)leg.ankleIndex=bones.push(leg.ankle)-1;
 for(const s of [-1,1]){
  const shoulderPos=v(s*.125,.745,-.047);
  const elbowPos=s<0?v(-.165,.602,-.002):v(.165,.587,.010);
  const upper=makeBone(spine,shoulderPos.clone().sub(hip.position));
  const rest=elbowPos.clone().sub(shoulderPos);
  const elbow=makeBone(upper,rest);bones.push(upper);
  limbs.push({s,upper,elbow,rest,free:handArm(elbow,s),sleeve:sleeve(upper,rest,s,cloth)});
 }
 const spineIndex=bones.push(spine)-1,neckIndex=bones.push(neck)-1;
 const ids=new Uint16Array(pos.count*4),weights=new Float32Array(ids.length);
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),j=i*4;
  
  if(y>.505){
   const trunk=smooth(.505,.59,y),head=smooth(.768,.836,y);
   ids[j+1]=spineIndex;ids[j+2]=neckIndex;
   weights[j]=1-trunk;weights[j+1]=trunk*(1-head);weights[j+2]=trunk*head;
  }else{
   const thigh=1-smooth(.365,.49,y),knee=1-smooth(.199,.265,y);
   // Both thighs share a continuous blend at the crotch, including the forward leg.
   const side=smooth(-.018,.018,x+.32*(z+.035));
   ids[j]=0;weights[j]=1-thigh;
   if(y<.154){
    const i=side>=.5?1:0,ankle=1-smooth(.078,.150,y);
    ids[j]=i?4:2;weights[j]=1-ankle;
    ids[j+1]=legs[i].ankleIndex;weights[j+1]=ankle;continue;
   }
   const k=side>=.5?4:2;
   ids[j+1]=1;weights[j+1]=thigh*(1-knee)*(1-side);
   ids[j+2]=3;weights[j+2]=thigh*(1-knee)*side;
   ids[j+3]=k;weights[j+3]=thigh*knee;
  }
 }
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const body=[],held=[],indices=geometry.index.array;
 for(let i=0;i<indices.length;i+=3){
  const t=i/3,target=(parts[t>>3]&(1<<(t%8)))?held:body;
  target.push(indices[i],indices[i+1],indices[i+2]);
 }
 const propGeometry=geometry.clone();geometry.setIndex(body);propGeometry.setIndex(held);propGeometry.setAttribute("position",pos);propGeometry.setAttribute("normal",geometry.attributes.normal);
 const mat=mesh.material.clone();mat.side=T.DoubleSide;
 const fabricFold={value:1};
 // The scan contains standing creases in both the color and normal textures.
 // Ease those baked shadows over the seated kneecap as the cloth stretches.
 mat.onBeforeCompile=shader=>{
  shader.uniforms.seatedFold=fabricFold;
  shader.vertexShader='attribute float seatedDenim; varying float denimArea;\n'+
   shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndenimArea=seatedDenim;');
  shader.fragmentShader='uniform float seatedFold; varying float denimArea;\n'+shader.fragmentShader
   .replace('#include <map_fragment>','#include <map_fragment>\nfloat amount=seatedFold*denimArea; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.063,.222),.26*amount);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,.93*amount));');
 };
 const model=new T.SkinnedMesh(geometry,mat),accessories=new T.SkinnedMesh(propGeometry,mat);
 model.add(root);model.updateMatrixWorld(true);
 const skeleton=new T.Skeleton(bones);model.bind(skeleton);accessories.bind(skeleton,model.bindMatrix);
 // Skeleton transforms already include their parent. Detached binding with identity would double-transform them.
 model.frustumCulled=accessories.frustumCulled=false;
 const holder=new T.Group();holder.scale.setScalar(scale);holder.add(model,accessories);g.add(holder);
 const aim=new T.Quaternion(),inverse=new T.Quaternion();
 let clock=0,blend=0,waveTime=0,lastYaw=g.rotation.y;const capture=new Float64Array(13);const previous=g.position.clone();
 g.memorialPose=(phase,t=0,dt=.016,stair=null)=>{
  const sitting=phase==='waiting',rise=phase==='rise',stand=sitting?0:rise?smooth(.23,1.62,t):1;
  const walk=['approach','aisle','step','center'].includes(phase);
  const hug=phase==='hug'?smooth(0,.85,t)*(1-smooth(2.65,3.35,t)):0;
  const beside=phase==='approach'?smooth(.58,1.30,t):phase==='hug'?1:phase==='aisle'?1-smooth(0,.72,t):0;
  const push=rise?smooth(0,.50,t)*(1-smooth(.55,1.65,t)):0;
  const side=g.memorialHugSide||1;
  spine.rotation.set(.16*beside+.19*push,0,-.115*beside*side);
  neck.rotation.set(.03*beside,.55*beside*side,-.13*beside*side);
  const stage=['wave','light','fade','after'].includes(phase);
  waveTime=stage?waveTime+dt:0;
  const nod=smooth(.10,.65,waveTime)*(1-smooth(.78,1.38,waveTime));
  neck.rotation.x+=.12*nod;
  const greeting=smooth(1.05,1.94,waveTime)*(1-smooth(4.10,5.22,waveTime));
  const distance=Math.hypot(g.position.x-previous.x,g.position.z-previous.z);
  previous.copy(g.position);
  const angle=g.rotation.y-lastYaw;lastYaw=g.rotation.y;
  const turn=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)));
  const travel=distance+.23*turn;
  const onFloor=walk&&phase!=='step'&&!stair;
  if(onFloor)clock+=travel/1.36;
  const moving=onFloor?Math.min(1,travel/Math.max(.001,dt)/.68):0;
  blend=T.MathUtils.damp(blend,moving,9,dt);
  const gait=stair||sitting||rise?0:blend;
  sampleWalk(clock,capture);
  spine.rotation.x+=capture[12]*.55*gait;
  spine.rotation.y-=capture[10]*.83*gait;
  spine.rotation.z-=capture[11]*.016*gait;
  neck.rotation.y+=capture[10]*.32*gait;
  hip.position.x=capture[11]*.012*gait;
  const seated=1-stand;
  // Keep shins near vertical, with the heels under the knees. Account for the chair's NPC offset.
  fabricFold.value=seated;
  const release=phase==='approach'?smooth(0,.75,t):stand===1&&!rise?1:0;
  hip.position.y=.455+seat.apply(stand,release);lining.visible=!sitting;
  const sag=stair?.crouch||0;
  holder.position.y=(-Math.min(0,g.position.y)-sag)/g.scale.y;
  accessories.visible=sitting;
  let soleHeight=Infinity;
  for(let i=0;i<2;i++){
   const leg=legs[i];
   if(stair){
    const foot=stair.feet[i];
    aimLeg(leg,foot.forward/(scale*g.scale.z),(foot.up+sag)/(scale*g.scale.y));
   }else if(gait>.0001){
    soleHeight=Math.min(soleHeight,poseWalkLeg(leg,i,capture,gait));
   }else{leg.thigh.rotation.x=leg.knee.rotation.x=leg.ankle.rotation.x=0;}
   const {s,upper,rest,free}=limbs[i];free.visible=limbs[i].sleeve.visible=!sitting;
   if(sitting){upper.quaternion.identity();continue;}
   const wave=stage&&s<0;
   const swing=Math.sin(waveTime*4.8);
   const arm=capture[5*i+3]*.84*gait;
   const toward=v(s*.045,-.15*Math.cos(arm),.012+.15*Math.sin(arm));
   const elbow=capture[5*i+4]*.76*gait;
   const fore=v(s*.006,-.145*Math.cos(elbow),.036*(1-gait)+.145*Math.sin(elbow));
   if(hug){
    const spread=Math.sin(Math.PI*smooth(0,1.1,t));
    toward.lerp(v(s*(.062+.03*spread)-.045*side,-.092,.125),hug);
    fore.lerp(v(-s*.078-.045*side,.034,.15),hug);
   }else if(wave){
    const lift=greeting,angle=.24+2.62*lift;
    toward.lerp(v(s*.126,-.019,.072),lift);
    fore.set(s*(.006+lift*(.013+.027*swing)),-.145*Math.cos(angle),.145*Math.sin(angle));
   
   }
   const k=1-Math.exp(-11*Math.min(.1,dt));
   aim.setFromUnitVectors(rest.clone().normalize(),toward.normalize());upper.quaternion.slerp(aim,k);
   if(rise){
    const start=s<0?v(.045,.133,.064):v(-.115,.008,.110);
    fore.lerp(start,1-stand);
   }
   const palmNormal=v(-s,.04,.10);
   if(wave)palmNormal.lerp(v(-s*.12,0,1),greeting);
   const yAxis=fore.normalize().multiplyScalar(-1);
   const xAxis=new T.Vector3().crossVectors(yAxis,palmNormal).normalize();
   const zAxis=new T.Vector3().crossVectors(xAxis,yAxis);
   aim.setFromRotationMatrix(new T.Matrix4().makeBasis(xAxis,yAxis,zAxis));
   aim.premultiply(inverse.copy(upper.quaternion).invert());free.quaternion.slerp(aim,k);
  }
  if(Number.isFinite(soleHeight))holder.position.y-=soleHeight*scale;
 };
 g.memorialPose('waiting');
}
export async function replaceTributeFigure(g){
 if(g.memorialLoadStarted)return;g.memorialLoadStarted=true;
 const old=[];g.traverse(o=>{if(o.isMesh){old.push([o,o.visible]);o.visible=false;}});
 try{
  asset??=Promise.all([new GLTFLoader().loadAsync('./models/homenageada-esde3-v83.glb'),new T.TextureLoader().loadAsync('./models/memorial-fabric-v101.webp'),unpack(seatedParts)]);
  const [file,fabric,mask]=await asset;fabric.colorSpace=T.SRGBColorSpace;
  attach(g,file.scene.getObjectByProperty('isMesh',true),fabric,mask);
  document.documentElement.dataset.esdeTripo='ready';
 }catch(e){for(const [o,visible] of old)o.visible=visible;g.memorialLoadFailed=true;console.error(e);}
}