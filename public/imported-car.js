import * as T from './three.module.js';
import {GLTFLoader} from './GLTFLoader.js';
export async function loadEnelCar(compat=false){
 const response=await fetch(compat?'./models/enel-car-lite.glb.gz':'./models/enel-car.glb.gz');
 if(!response.ok)throw new Error('Carro: HTTP '+response.status);
 const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const gltf=await new GLTFLoader().parseAsync(bytes,'./models/');
 const group=new T.Group();group.name='Enel Brasil · carro com escada';
 const model=gltf.scene;model.scale.setScalar(6.5);group.add(model);
 const wheels=[],steering=[];
 model.traverse(o=>{if(!o.isMesh)return;o.castShadow=!compat;o.receiveShadow=true;
  o.material.side=T.DoubleSide;
  if(o.name==='glass'){o.material.transparent=true;o.material.opacity=.16;o.material.depthWrite=false;o.userData.fountainSurface=true;}
  else{o.userData.memorialRound=true;o.userData.importedCar=true;o.material.roughness=.68;}
 });
 // The scanned wheels include uneven fragments of the wheel wells. Replace them
 // with closed, rotationally symmetric tires and rigid rims on centered axles.
 const axleZ=[.2927101,-.3022899],axleY=.087,axleX=.199;
 const moving=[];model.traverse(o=>{if(o.isMesh&&o.name.startsWith('wheel_'))moving.push(o);});
 for(const old of moving){old.parent.remove(old);old.geometry.dispose();}
 model.traverse(o=>{
  if(!o.isMesh||o.name!=='body')return;
  const g=o.geometry,p=g.attributes.position,index=g.index,keep=[];
  for(let k=0;k<(index?index.count:p.count);k+=3){const ids=[0,1,2].map(j=>index?index.getX(k+j):k+j);let x=0,y=0,z=0;for(const i of ids){x+=p.getX(i)/3;y+=p.getY(i)/3;z+=p.getZ(i)/3;}
   const tireArea=Math.abs(x)>.143&&axleZ.some(cz=>Math.hypot(y-axleY,z-cz)<.094);
   if(!tireArea)keep.push(...ids);
  }
  g.setIndex(keep);g.computeBoundingSphere();
 });
 const rubber=new T.MeshStandardMaterial({color:'#171b20',roughness:.93}),silver=new T.MeshStandardMaterial({color:'#a6adb3',metalness:.6,roughness:.35}),dark=new T.MeshStandardMaterial({color:'#242930',roughness:.8});
 function wheelMesh(parent,geometry,material){const m=new T.Mesh(geometry,material);m.userData.fountainSurface=true;m.castShadow=!compat;parent.add(m);return m;}
 for(const side of [-1,1])for(const z of axleZ){
  const pivot=new T.Group(),roll=new T.Group();pivot.position.set(side*axleX,axleY,z);model.add(pivot);pivot.add(roll);wheels.push(roll);if(z>0)steering.push(pivot);
  const tire=wheelMesh(roll,new T.LatheGeometry([new T.Vector2(.056,-.028),new T.Vector2(.074,-.028),new T.Vector2(.084,-.021),new T.Vector2(.087,-.013),new T.Vector2(.087,.013),new T.Vector2(.084,.021),new T.Vector2(.074,.028),new T.Vector2(.056,.028)],40),rubber);tire.rotation.z=Math.PI/2;
  const disc=wheelMesh(roll,new T.CylinderGeometry(.058,.058,.054,40),silver);disc.rotation.z=Math.PI/2;
  for(const face of [-1,1]){
   const lip=wheelMesh(roll,new T.TorusGeometry(.057,.003,8,40),silver);lip.rotation.y=Math.PI/2;lip.position.x=face*.028;
   for(let n=0;n<8;n++){const a=n*Math.PI/4,hole=wheelMesh(roll,new T.CircleGeometry(.008,10),dark);hole.rotation.y=face*Math.PI/2;hole.position.set(face*.0271,Math.cos(a)*.041,Math.sin(a)*.041);}
   const hub=wheelMesh(roll,new T.CylinderGeometry(.018,.018,.003,20),dark);hub.rotation.z=Math.PI/2;hub.position.x=face*.029;
   const valve=wheelMesh(roll,new T.BoxGeometry(.003,.008,.004),dark);valve.position.set(face*.030,.052,0);
  }
  const arch=wheelMesh(model,new T.TorusGeometry(.096,.0035,8,40,Math.PI),rubber);arch.rotation.y=Math.PI/2;arch.position.set(side*.216,axleY,z);
 }
 const interior=new T.Group();group.add(interior);
 const mat=new T.MeshStandardMaterial({color:'#303943',roughness:.9});
 function box(x,y,z,w,h,d){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);interior.add(m);return m;}
 for(const x of [-.68,.68]){box(x,.77,.12,.72,.14,.78);box(x,1.09,-.27,.72,.58,.13);box(x,1.40,-.30,.34,.19,.14);}
 box(0,1.23,1.15,2.2,.16,.25);
 const steeringWheel=new T.Group();steeringWheel.position.set(.68,1.27,.94);steeringWheel.rotation.x=-.45;interior.add(steeringWheel);
 const ring=new T.Mesh(new T.TorusGeometry(.22,.025,6,24),mat);ring.userData.fountainSurface=true;steeringWheel.add(ring);
 group.userData={wheels,steering,rearLights:[],steeringWheel,width:3.44,length:6.45,wheelRadius:.087*6.5,driver:new T.Vector3(.68,.10,.25),roof:2.60};
 return group;
}