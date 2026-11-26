import * as T from './three.module.js';
const materials=new Map(),boxGeo=new T.BoxGeometry(1,1,1),cylinderGeo=new T.CylinderGeometry(1,1,1,16);
const V=(x,y,z)=>new T.Vector3(x,y,z);
function mat(color,metal=0,opacity=1){
 const key=[color,metal,opacity].join('|');
 if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,metalness:metal,roughness:metal?.32:.76,transparent:opacity<1,opacity,depthWrite:opacity===1}));
 return materials.get(key);
}
function piece(parent,geo,x,y,z,w,h,d,color,metal=0,opacity=1){
 const mesh=new T.Mesh(geo,mat(color,metal,opacity));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.userData.fountainSurface=true;parent.add(mesh);return mesh;
}
function box(parent,x,y,z,w,h,d,color,metal=0,opacity=1){return piece(parent,boxGeo,x,y,z,w,h,d,color,metal,opacity);}
function bar(parent,a,b,width,color){
 const delta=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
 const mesh=box(parent,mid.x,mid.y,mid.z,width,delta.length(),width,color);
 mesh.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return mesh;
}
// Merge static geometry by material. Wheels and doors stay articulated.
function batch(parent){
 const buckets=new Map();
 for(const o of [...parent.children]){
  if(!o.isMesh||o.userData.keep)continue;o.updateMatrix();
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrix);
  const list=buckets.get(o.material)||[];list.push(geo);buckets.set(o.material,list);parent.remove(o);
 }
 for(const [material,list] of buckets){
  const geo=new T.BufferGeometry();
  for(const name of ['position','normal']){
   const arrays=list.map(g=>g.attributes[name].array),data=new Float32Array(arrays.reduce((n,a)=>n+a.length,0));
   let offset=0;for(const a of arrays){data.set(a,offset);offset+=a.length;}geo.setAttribute(name,new T.BufferAttribute(data,3));
  }
  const mesh=new T.Mesh(geo,material);mesh.userData.fountainSurface=true;parent.add(mesh);for(const g of list)g.dispose();
 }
}
function panel(parent,points,color,opacity=1){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,mat(color,.18,opacity));mesh.material.side=T.DoubleSide;mesh.userData.fountainSurface=true;parent.add(mesh);return mesh;
}
// Cross-section bodywork: shoulders, tapered nose and bevels instead of stacked boxes.
function coachwork(parent,rings,color){
 const vertices=[],indices=[];
 for(const [z,width,bottom,top] of rings){const b=.085;vertices.push(-width/2+b,bottom,z,width/2-b,bottom,z,width/2,bottom+b,z,width/2,top-b,z,width/2-b,top,z,-width/2+b,top,z,-width/2,top-b,z,-width/2,bottom+b,z);}
 for(let r=0;r<rings.length-1;r++)for(let j=0;j<8;j++){const a=r*8+j,b=r*8+(j+1)%8,c=b+8,d=a+8;indices.push(a,b,d,b,c,d);}
 // Rings are counterclockwise viewed from the front.
 for(let j=1;j<7;j++){indices.push(0,j+1,j);const a=(rings.length-1)*8;indices.push(a,a+j,a+j+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,mat(color,.35));mesh.material.side=T.DoubleSide;mesh.userData.fountainSurface=true;parent.add(mesh);return mesh;
}
export function makeCar(type='compact',color='#e3e5e1',index=0){
 const suv=type==='suv'||type==='van',sport=type==='sedan';
 const w=suv?2.05:1.88,l=suv?4.70:sport?4.55:3.92,roof=suv?1.83:sport?1.48:1.57;
 const group=new T.Group();group.name=suv?'SUV':sport?'Sedã esportivo':'Hatch';
 const wheels=[],steering=[],doors=[],rearLights=[];
 const black='#1c242c',chrome=sport?'#d4b563':'#c9d0d6',glass='#223847';
 const front=l/2,back=-l/2,baseFront=suv?.93:sport?.85:.85,topFront=baseFront-(suv?.43:.58),baseRear=suv?-1.82:sport?-1.34:-1.75,topRear=suv?-1.50:sport?-.82:-1.12;
 coachwork(group,[[back,w*.86,.40,.78],[back+.24,w*.99,.37,.95],[baseRear,w,.37,1.01],[baseFront,w,.37,1.01],[front-.38,w*.98,.38,.87],[front,w*.85,.44,.74]],color);
 // Sloping bonnet, short trunk and slim roof with chamfered perimeter.
 coachwork(group,[[topRear-.06,w*.80,roof-.09,roof],[topRear+.12,w*.84,roof-.09,roof+.018],[topFront-.13,w*.84,roof-.09,roof+.018],[topFront+.05,w*.79,roof-.09,roof]],color);
 panel(group,[[-w*.47,1.015,baseFront],[w*.47,1.015,baseFront],[w*.405,roof-.055,topFront],[-w*.405,roof-.055,topFront]],glass,.83);
 panel(group,[[w*.47,1.01,baseRear],[-w*.47,1.01,baseRear],[-w*.405,roof-.055,topRear],[w*.405,roof-.055,topRear]],glass,.88);
 for(const side of [-1,1]){
  const bx=side*w*.478,tx=side*w*.413;
  panel(group,[[bx,1.015,baseRear],[bx,1.015,baseFront],[tx,roof-.06,topFront],[tx,roof-.06,topRear]],glass,.86);
  bar(group,V(bx,1.0,baseFront+.035),V(tx,roof,topFront+.035),.085,color);
  bar(group,V(bx,1.0,baseRear-.035),V(tx,roof,topRear-.035),suv?.11:.13,color);
  bar(group,V(bx,1.015,-.30),V(tx,roof-.03,-.38),.070,black);
  bar(group,V(bx,1.01,baseRear),V(bx,1.01,baseFront),.045,black);
  bar(group,V(tx,roof-.035,topRear),V(tx,roof-.035,topFront),.045,black);
  // Panel seams and handles stay below the glass belt line.
  for(const z of [-.31,baseRear+.10,baseFront-.08])bar(group,V(side*(w/2+.005),.48,z),V(side*(w/2+.005),.96,z),.014,'#3c4650');
  for(const z of [-.12,baseRear+.34])box(group,side*(w/2+.018),.92,z,.035,.035,.18,black,.25);
  const mirror=box(group,side*(w/2+.10),1.08,baseFront-.12,.23,.115,.19,color,.3);mirror.rotation.y=side*.14;
  box(group,side*(w/2+.11),1.08,baseFront-.22,.19,.075,.015,'#a7c2cc',.7);
  box(group,side*w*.49,.39,-.05,.09,.09,l*.64,black);
  for(const z of [-l*.31,l*.31]){
   const pivot=new T.Group();pivot.position.set(side*(w/2+.015),.39,z);group.add(pivot);
   const roll=new T.Group();pivot.add(roll);wheels.push(roll);if(z>0)steering.push(pivot);
   // Rounded tire shoulders and a dark recessed hub leave five spokes clearly visible.
   const tireGeo=new T.LatheGeometry([new T.Vector2(.255,-.145),new T.Vector2(.335,-.145),new T.Vector2(.377,-.11),new T.Vector2(.39,-.065),new T.Vector2(.39,.065),new T.Vector2(.377,.11),new T.Vector2(.335,.145),new T.Vector2(.255,.145)],28);
   const tire=piece(roll,tireGeo,0,0,0,1,1,1,'#13191f');tire.rotation.z=Math.PI/2;
   const recess=piece(roll,cylinderGeo,side*.145,0,0,.275,.018,.275,'#171f27');recess.rotation.z=Math.PI/2;
   const lip=new T.Mesh(new T.TorusGeometry(.268,.022,6,28),mat(chrome,.65));lip.rotation.y=Math.PI/2;lip.position.x=side*.164;lip.userData.fountainSurface=true;roll.add(lip);
   for(let k=0;k<5;k++){
    const a=k*2*Math.PI/5;const spoke=box(roll,side*.178,Math.cos(a)*.15,Math.sin(a)*.15,.025,.225,.042,chrome,.7);spoke.rotation.x=a;
   }
   const hub=piece(roll,cylinderGeo,side*.194,0,0,.067,.025,.067,chrome,.6);hub.rotation.z=Math.PI/2;
   // Smooth tire silhouette; the five spokes and valve make rotation visible.
   box(roll,side*.193,.23,0,.025,.045,.025,'#111820');
   const caliper=box(pivot,side*.14,.06,-.18,.035,.15,.065,sport?'#b63a30':'#737c85');
   // A single continuous wheel-arch trim replaces the detached rectangular blocks.
   const arch=new T.Mesh(new T.TorusGeometry(.445,.025,8,48,Math.PI),mat(suv?black:color,.25));
   arch.rotation.y=Math.PI/2;arch.position.set(side*(w/2+.015),.39,z);arch.userData.fountainSurface=true;group.add(arch);
   batch(roll);
  }
 }
 // Shaped bumpers follow the tapered front and rear rather than full-width blocks.
 coachwork(group,[[front-.15,w*.94,.31,.61],[front+.06,w*.83,.35,.57]],black);
 coachwork(group,[[back-.04,w*.84,.34,.58],[back+.16,w*.96,.31,.61]],black);
 box(group,0,.665,front+.014,w*.38,.14,.024,black);
 for(let k=-3;k<=3;k++)box(group,k*.085,.665,front+.032,.018,.105,.012,'#87949f',.55);
 for(const side of [-1,1]){
  const lamp=box(group,side*w*.315,.745,front-.035,.47,.15,.055,'#d5e5ed',.4);lamp.rotation.y=side*.12;
  for(const dx of [-.105,.105]){const lens=piece(group,cylinderGeo,side*w*.315+dx,.75,front+.005,.052,.023,.052,'#f2f6e9',.2);lens.rotation.x=Math.PI/2;}
  box(group,side*w*.315,.645,front+.012,.39,.018,.025,'#a9bfcc');
  box(group,side*w*.32,.46,front+.05,.17,.055,.025,'#d0d9e2');
  const light=box(group,side*w*.32,.79,back-.013,.42,.14,.04,'#b72c31');light.userData.keep=true;rearLights.push(light);
  box(group,side*w*.32,.75,back-.039,.35,.025,.015,'#f3c7a7');
 }
 for(const z of [front+.04,back-.07])box(group,0,.48,z,.40,.12,.016,'#e8eae5');
 box(group,-.58,.32,back-.09,.16,.10,.15,'#99a3ab',.7);
 for(const x of [-.45,.45]){box(group,x,.49,-.18,.56,.13,.61,'#303943');const seat=box(group,x,.75,-.46,.54,.52,.13,'#303943');seat.rotation.x=-.12;box(group,x,1.05,-.50,.27,.19,.12,'#303943');}
 box(group,0,.91,.52,w*.79,.15,.25,'#252e37');
 const steeringWheel=new T.Group();steeringWheel.position.set(.46,.88,.38);steeringWheel.rotation.x=-.45;group.add(steeringWheel);
 const ring=new T.Mesh(new T.TorusGeometry(.17,.022,5,18),mat('#171c21'));ring.userData.fountainSurface=true;steeringWheel.add(ring);bar(steeringWheel,V(-.15,0,0),V(.15,0,0),.025,chrome);
 if(suv){for(const side of [-1,1])box(group,side*.68,roof+.07,-.48,.045,.045,1.90,black);for(const z of [-1.1,.25])box(group,0,roof+.09,z,1.48,.04,.05,'#a4b0b9',.5);}
 if(sport){for(const side of [-1,1])box(group,side*.61,1.00,back+.18,.045,.22,.08,black);const wing=box(group,0,1.115,back+.16,w*.92,.045,.29,color,.3);wing.rotation.x=-.07;}
 if(type==='van'){for(const side of [-1,1])box(group,side*.37,roof+.18,-.38,.045,.07,2.8,'#d9b14d',.5);for(let z=-1.65;z<=.9;z+=.24)box(group,0,roof+.18,z,.74,.055,.045,'#d0c8af',.6);}
 batch(group);
 group.scale.setScalar(1.5);
 group.userData={wheels,steering,doors,rearLights,steeringWheel,width:(w+.38)*1.5,length:(l+.23)*1.5,wheelRadius:.39*1.5,driver:V(.46*1.5,0,-.12*1.5),front:front*1.5,roof:roof*1.5};return group;
}
export function animateCar(group,distance,steer=0,braking=false){
 const d=group.userData;
 for(const wheel of d.wheels)wheel.rotation.x=(wheel.rotation.x+distance/(d.wheelRadius||.39))%(Math.PI*2);
 for(const p of d.steering)p.rotation.y=steer;
 d.steeringWheel.rotation.z=-steer*2.4;
 for(const light of d.rearLights)light.material=mat(braking?'#ff4840':'#b72c31');
}
export function makeTree(parent,x,z,height=6,variant=0){
 const g=new T.Group(),crown=new T.Group();g.position.set(x,0,z);parent.add(g);
 const trunkHeight=height*.76,crownY=height*.85;crown.position.y=crownY;g.add(crown);
 const seed=Math.abs(x*73+z*17+variant*13)+1;let state=seed;
 const random=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296};
 const bark=['#634832','#795b3d','#896847'];
 const trunk=piece(g,new T.CylinderGeometry(.17,.34,trunkHeight,9),0,trunkHeight/2,0,1,1,1,bark[0]);
 for(let i=0;i<5;i++){
  const a=i*2.399+variant,px=Math.sin(a),pz=Math.cos(a);
  bar(g,V(px*.06,trunkHeight*.48,pz*.06),V(px*1.15,crownY+.25,pz*1.15),.16,bark[i%3]);
  bar(g,V(px*.12,.14,pz*.12),V(px*.48,.025,pz*.48),.13,bark[0]);
 }
 for(let i=0;i<16;i++){
  const a=i*2.4,rad=.26;
  const strip=box(g,Math.sin(a)*rad,trunkHeight*(.16+.68*random()),Math.cos(a)*rad,.035,trunkHeight*(.09+.14*random()),.045,bark[1+i%2]);
  strip.rotation.y=a;
 }
 const palette=variant%3===1?['#486b32','#648643','#839f50','#9eae66']:['#345b35','#4c7842','#69904c','#8ca75c'];
 // Layered voxel leaf clusters keep the Minecraft silhouette with finer edges.
 for(let i=0;i<64;i++){
  const a=i*2.399963,r=Math.sqrt(random())*height*.31;
  const y=(random()-.5)*height*.25+.20*(1-r/(height*.31));
  const size=.40+random()*.42;
  box(crown,Math.sin(a)*r,y,Math.cos(a)*r,size*(1+random()),size*.70,size*(1+random()),palette[(i+variant)%4]);
  if(i%3===0)bar(crown,V(0,-.28,0),V(Math.sin(a)*r,y-.12,Math.cos(a)*r),.065,bark[1]);
 }
 for(let i=0;i<18;i++){
  const a=i*2.4,r=height*.28*(.55+random()*.5);
  box(crown,Math.cos(a)*r,-.35+random()*.65,Math.sin(a)*r,.22,.16,.27,palette[i%4]);
 }
 batch(g);batch(crown);
 return {g,crown,x,z,h:height,phase:x*.73+z*.19};
}