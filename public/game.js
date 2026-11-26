import {createDriving} from './driving.js?v=123';
import {DRIVE_BOUNDS} from './road-layout.js?v=123';
let driving=null,urbanActors=null,trafficActors=null;
import {stairPose,approachGap,landingGap,walkingPace} from './memorial-motion.js?v=112';
import {stockWarehouse} from './warehouse-stock.js?v=109';
import {descendingStars} from './tribute-stars.js?v=109';
import {finishBlock,finishPortrait,tailor} from './voxel-finish.js?v=106';
import {createRealGepe} from './real-gepe.js?v=123';
import {replaceTributeFigure} from './memorial-model.js?v=126';
import {directAscent,straightWalk} from './tribute-ascent.js?v=114';
import {createGarden,animateEating} from './garden.js?v=115';
import {createDIJRoom} from './dij-room.js?v=111';
import {createCourtyardFountain} from './courtyard-fountain.js?v=108';
import {createStreetLife} from './street-life.js?v=123';
import {createUrbanLife} from './urban-life.js?v=115';
import {runningPose} from './running-gait.mjs';
import {placeNpcBubble} from './npc-dialogue-position.mjs';
import {createGroundShadows} from './ground-shadows.js';
import {createAtmosphere} from './atmosphere.js';
import {configureVisuals} from './visual-quality.mjs';
import {createNavigator} from './navigation.mjs?v=68';
import {ENTRY_CLEARANCE,clearOfDoorSwing} from './door-policy.mjs';
import {createSoundtrack} from './soundtrack.js?v=109';
import * as T from './three.module.js';
import {isBlocked,moveWithCollisions,TourState} from './core.mjs?v=115';
import {SoftwareRenderer} from './software.js?v=120';
import {descriptions,questionFor} from './content.js?v=65';
import {createNarration} from './narration.js?v=59';
import {layout,localToWorld,worldToLocal,roomContains,floorHeight} from './layout.mjs?v=77';
const $=id=>document.getElementById(id),scene=new T.Scene();scene.background=new T.Color('#dce7df');scene.fog=new T.Fog('#dce7df',85,150);
let renderer,compat=false;try{const probe=document.createElement('canvas');if(!probe.getContext('webgl2'))throw Error('compat');renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true});}catch{renderer=new SoftwareRenderer($('world'));compat=true;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;
const roomLamp=new T.PointLight('#fff0d5',0,16,2);scene.add(roomLamp);
const camera=new T.PerspectiveCamera(58,innerWidth/innerHeight,.1,160);const ambient=new T.HemisphereLight('#fff9ef','#a4b5a0',2.2);scene.add(ambient);const sun=new T.DirectionalLight('#fff5dc',2);sun.position.set(-22,45,20);sun.castShadow=false;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:120});sun.shadow.normalBias=.035;scene.add(sun);
const visualQuality=configureVisuals({T,scene,renderer,sun,ambient,compat});
const soundtrack=createSoundtrack($('musicToggle'),$('musicVolume'));
const narration=createNarration($('audioToggle'),$('captions'),text=>status(text));
const solids=[],wallVisuals=[],npcs=[],doorWidth=1.85,materials={},tour=new TourState();
try{JSON.parse(localStorage.getItem('gepe-tour-v3')||'[]').forEach(id=>tour.completed.add(id));}catch{}
const mat=color=>materials[color]||(materials[color]=new T.MeshStandardMaterial({color,roughness:.95}));
let shadowBudget=0;
function box(x,y,z,w,h,d,color,parent=scene){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color));mesh.position.set(x,y,z);mesh.castShadow=!compat && h>.3 && w>.25 && d>.15 && (shadowBudget++%4===0);mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function obstacle(x,z,w,d,kind='furniture',extra={}){const o={x,z,w,d,kind,...extra};solids.push(o);return o;}
function furniture(x,y,z,w,h,d,color){const mesh=box(x,y,z,w,h,d,color);obstacle(x,z,w,d,'furniture');return mesh;}
function floor(x,z,w,d,color){const mesh=box(x,.005,z,w,.08,d,color);mesh.userData.floor=true;mesh.castShadow=false;return mesh;}
const wallPalette=Array(14).fill('#f0efea');
const roomFloorPalette=['#d0ddd7','#d6dee8','#e6dcca','#d9e2da','#dce4e6','#e5ded4','#d1e3da','#e4d9c9','#d5dfd3','#e6dfd2','#d2e1e6','#e7dce4','#cbdcd8'];
function wall(x,z,w,d,room){
 obstacle(x,z,w,d,'wall',{room});
 const len=Math.max(w,d),n=Math.ceil(len/1.8);
 const color=wallPalette[room%wallPalette.length];
 for(let i=0;i<n;i++){
  const xx=w>d?x-w/2+(i+.5)*w/n:x,zz=d>=w?z-d/2+(i+.5)*d/n:z;
  const mesh=box(xx,2.32,zz,w>d?w/n:w,2.16,d>=w?d/n:d,color);
  mesh.material=mesh.material.clone();wallVisuals.push({mesh,room});
  const stripe=box(xx,.62,zz,w>d?w/n+.005:w+.012,1.24,d>=w?d/n+.005:d+.012,'#17358d');wallVisuals.push({mesh:stripe,room});
 }
}
function plaque(text,x,y,z,width=3.7,s=1){const cv=document.createElement('canvas');cv.width=960;cv.height=160;const ctx=cv.getContext('2d');ctx.fillStyle='#155b9c';ctx.fillRect(0,0,960,160);ctx.strokeStyle='#5390bd';ctx.lineWidth=7;ctx.strokeRect(7,7,946,146);ctx.fillStyle='#ffffff';ctx.font=text==='JARDINAGEM'?'900 105px Arial, sans-serif':'600 46px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,480,80,910);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const gardening=text==='JARDINAGEM';
const mesh=new T.Mesh(new T.PlaneGeometry(width,.62),new T.MeshBasicMaterial({map:tex,side:gardening?T.FrontSide:T.DoubleSide}));
mesh.position.set(x,y,z);mesh.rotation.y=s===1?0:Math.PI;scene.add(mesh);
if(gardening){
 // No verso só uma chapa azul lisa; nada de letras espelhadas.
 const back=new T.Mesh(new T.PlaneGeometry(width,.62),new T.MeshBasicMaterial({color:'#155b9c',side:T.FrontSide}));
 back.position.set(x,y,z-(s===1?.009:-.009));
 back.rotation.y=mesh.rotation.y+Math.PI;
 back.name='Jardinagem · verso azul sem escrita';
 scene.add(back);
}
return mesh;}
function person(x,z,color,skin='#c99675',facing=1){const g=new T.Group();box(0,1.26,0,.64,.72,.38,color,g);box(0,1.9,0,.53,.53,.5,skin,g);box(0,2.18,-.04,.57,.16,.53,'#4a3b34',g);box(-.12,1.93,.257,.065,.065,.02,'#25382e',g);box(.12,1.93,.257,.065,.065,.02,'#25382e',g);g.arms=[];g.legs=[];for(const side of [-1,1]){const arm=new T.Group();arm.position.set(side*.43,1.57,0);g.add(arm);box(0,-.18,0,.21,.36,.3,color,arm);box(0,-.49,0,.19,.32,.26,skin,arm);g.arms.push(arm);const leg=new T.Group();leg.position.set(side*.18,.91,0);g.add(leg);box(0,-.23,0,.25,.46,.3,'#426f9c',leg);const knee=new T.Group();knee.position.y=-.46;leg.add(knee);box(0,-.19,0,.25,.38,.3,'#426f9c',knee);box(0,-.36,.06,.28,.13,.4,'#faf9f0',knee);leg.knee=knee;g.legs.push(leg);}if(color==='#226da6'){const cv=document.createElement('canvas');cv.width=256;cv.height=96;const ctx=cv.getContext('2d');ctx.fillStyle='#226da6';ctx.fillRect(0,0,256,96);ctx.fillStyle='white';ctx.font='bold 70px sans-serif';ctx.textAlign='center';ctx.fillText('GEPE',128,76);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const badge=new T.Mesh(new T.PlaneGeometry(.54,.2),new T.MeshBasicMaterial({map:tex}));badge.position.set(0,1.34,.196);g.add(badge);}g.scale.setScalar(.88);g.position.set(x,0,z);g.rotation.y=facing===1?0:Math.PI;scene.add(g);return g;}
function chair(x,z,face,room,reserved=false){box(x,.62,z,.85,.14,.85,reserved?'#d9aa56':'#b6926d');box(x,1.08,z-face*.36,.85,.85,.12,reserved?'#d9aa56':'#b6926d');for(const a of [-.32,.32])for(const b of [-.3,.3])box(x+a,.3,z+b,.1,.6,.1,'#6b604f');obstacle(x,z,.88,.9,'chair',{room,reserved});return {x,z,face,stand:{x:x+1.05,z}};}
function table(x,z,w,d,color='#b69973'){box(x,1.03,z,w,.16,d,color);for(const dx of [-w/2+.18,w/2-.18])for(const dz of [-d/2+.18,d/2-.18])box(x+dx,.5,z+dz,.15,1,.15,'#8f795e');obstacle(x,z,w,d,'table');}

function basicPortrait(g,style){const hair=style==='vania'?'#b9b6b6':style==='visitor'?'#525052':'#382d29';g.children[2].material=mat(hair);box(0,1.79,.27,.14,.035,.025,'#a56d60',g);if(style==='vania'){box(-.27,1.77,-.1,.18,.7,.49,hair,g);box(.27,1.91,-.1,.14,.48,.47,hair,g);box(-.29,1.72,.12,.06,.1,.07,'#7356aa',g);}else{box(0,1.69,.24,.43,.14,.1,hair,g);box(0,1.79,.27,.27,.055,.035,hair,g);for(const x of [-.23,.23])box(x,1.79,.23,.09,.27,.07,hair,g);if(style==='visitor'){for(const x of [-.135,.135]){for(const y of [1.86,2])box(x,y,.282,.24,.025,.03,'#73777c',g);for(const dx of [-.12,.12])box(x+dx,1.93,.282,.025,.15,.03,'#73777c',g);}box(0,1.95,.29,.06,.025,.03,'#73777c',g);}}}
// Expressive voxel portraits use the existing arm/leg rig and collision envelope.
function portrait(g,style,options={}){
 if(g.portraitHead)return;
 const female=options.female??(style==='vania'),visitor=style==='visitor';
 const hair=options.hair|| (female?['#b7b7bd','#d0d0d3','#95959f']:visitor?['#565252','#777477','#a9a5a3']:['#30251f','#49352a','#634633']);
 for(const i of [1,2,3,4])g.children[i].visible=false;
 const head=new T.Group();g.add(head);g.portraitHead=head;g.portraitStyle=style;
 const skin=g.children[1].material.color.getHexString();const base='#'+skin;
 box(0,1.97,0,.75,.71,.65,base,head);box(0,1.61,0,.28,.15,.28,base,head);
 for(const side of [-1,1]){box(side*.405,1.94,0,.1,.2,.18,base,head);box(side*.417,1.94,.035,.025,.095,.08,'#bd8675',head);}
 // Eyes, pupils and highlights sit on the face, without texture blur.
 const eyes=new T.Group();head.add(eyes);g.portraitEyes=eyes;eyes.position.y=2.025;
 for(const side of [-1,1]){box(side*.17,0,.334,.205,.16,.022,'#fffdf6',eyes);box(side*.162,-.006,.35,.092,.126,.023,'#293331',eyes);box(side*.158,-.012,.364,.058,.095,.015,'#111b22',eyes);box(side*.158-.019,.032,.375,.026,.035,.012,'#ffffff',eyes);const brow=box(side*.17,2.173,.35,.23,.045,.045,hair[0],head);brow.rotation.z=side*-.07;}
 box(0,1.95,.36,.105,.12,.105,base,head);box(0,1.899,.397,.09,.028,.025,'#b77c64',head);
 // A stepped smile and teeth, framed by a beard only for the two men.
 if(!female&&options.beard!==false){box(0,1.683,.315,.55,.13,.095,hair[0],head);for(const side of [-1,1]){box(side*.29,1.79,.309,.13,.28,.095,hair[0],head);box(side*.33,1.91,.29,.075,.17,.08,hair[1],head);}for(const side of [-1,1])box(side*.115,1.866,.354,.19,.045,.045,hair[0],head);}
 const mouth=new T.Group();mouth.position.set(0,1.79,.365);head.add(mouth);g.portraitMouth=mouth;
 const closed=box(0,0,0,.23,.025,.025,'#855345',mouth);const open=new T.Group();mouth.add(open);open.visible=false;
 box(0,-.015,.012,.28,.16,.035,'#462325',open);box(0,.022,.017,.22,.028,.012,'#fff8e9',open);box(0,-.047,.019,.12,.018,.012,'#bb7472',open);
 const corners=new T.Group();mouth.add(corners);for(const side of [-1,1])box(side*.125,.018,0,.035,.022,.025,'#855345',corners);corners.visible=false;
 g.expressionParts={closed,open,corners};

 if(options.tribute){
 head.scale.set(1.035,.99,1);eyes.scale.set(.94,.78,1);
 box(0,2.29,-.065,.766,.135,.59,hair[1],head);
 for(let i=0;i<8;i++){const strand=box(-.32+i*.09,2.309+.038*Math.sin(i*.48),.054,.105,.082,.47,i%3===0?'#b3abaa':hair[1],head);strand.rotation.y=(i-3.5)*.085;}
 for(const side of [-1,1])box(side*.357,2.14,-.085,.085,.26,.42,hair[0],head);
 for(let i=0;i<15;i++){const a=i*2.4;box(.13+.19*Math.cos(a),2.18-i*.038,-.31+.115*Math.sin(a),.20,.19,.19,hair[i%3===0?0:2],head);}
 closed.scale.set(1.3,2.3,1);box(0,.005,.019,.195,.011,.015,'#fff5df',closed);
 for(const side of [-1,1]){const tip=box(side*.122,.012,0,.035,.017,.03,'#a66060',closed);tip.rotation.z=side*.34;}
 }else if(options.hamilton){
 head.scale.set(.93,1.015,.98);eyes.scale.set(.91,.81,1);
 box(0,2.31,-.02,.76,.12,.68,hair[0],head);
 box(0,2.16,-.31,.72,.29,.10,hair[1],head);
 for(const side of [-1,1]){box(side*.365,2.19,-.04,.054,.20,.52,'#5a4b40',head);
 box(side*.301,1.84,.30,.127,.21,.10,hair[1],head);
 box(side*.245,1.73,.31,.15,.135,.09,hair[0],head);
 const moustache=box(side*.086,1.85,.356,.165,.046,.042,hair[0],head);moustache.rotation.z=-side*.11;}
 box(0,1.679,.30,.47,.125,.12,hair[0],head);box(0,1.615,.27,.33,.085,.14,hair[0],head);
 for(let i=0;i<6;i++){let lock=box(-.275+i*.108,2.375+.042*Math.sin(i*.65),.025,.16,.13,.57,hair[(i+1)%3],head);lock.rotation.z=.13;lock.rotation.y=-.08;}
 }else if(options.daniel){
  head.scale.set(1.045,1,.98);
  box(0,1.66,.035,.62,.14,.53,base,head);
  eyes.scale.set(.94,.84,1);
  closed.scale.set(1.37,1.75,1);
  box(0,.006,.014,.175,.012,.008,'#faf2dd',closed);
  for(const side of [-1,1]){const lip=box(side*.12,.009,.005,.032,.014,.014,'#955b51',closed);lip.rotation.z=side*.24;}
  box(0,2.31,-.025,.755,.12,.665,'#40332d',head);
  box(0,2.126,-.32,.73,.33,.095,'#3d302c',head);
  for(const side of [-1,1])box(side*.365,2.17,-.065,.065,.218,.48,'#58483e',head);
  for(let i=0;i<5;i++){const lock=box(-.268+i*.13,2.362+.043*Math.sin((i+.6)*.66),-.006,.18,.095,.59,['#524139','#5e4b41','#55443b','#493a34','#40332e'][i],head);lock.rotation.z=-.12;lock.rotation.y=.09;}
 }else if(!options.bald){
 // The base hair shell closes every side. Small offset blocks add volume.
 box(0,2.32,-.025,.8,.13,.73,hair[0],head);box(0,2.02,-.35,.78,.53,.12,hair[0],head);
 for(let x=0;x<5;x++)for(let z=0;z<4;z++){const h=.09+((x*7+z*3)%3)*.025;box((x-2)*.155,2.37+h/2,-.28+z*.17,.17,h,.19,hair[(x+z*2)%3],head);}
 for(let x=0;x<5;x++){const h=.12+((x+1)%3)*.045;box((x-2)*.155,2.34-h/2,.32,.17,h,.12,hair[x%3],head);}
 for(const side of [-1,1])for(let row=0;row<(female?6:2);row++)for(let z=0;z<3;z++){if(!female&&z===2&&row===1)continue;box(side*(.365+(row%2)*.035),2.24-row*.15,-.28+z*.19,.16,.18,.2,hair[(row+z)%3],head);}
 if(female){for(let row=0;row<4;row++)for(let col=0;col<5;col++)box((col-2)*.155,1.83-row*.15,-.36,.17,.18,.15,hair[(row+col)%3],head);for(const side of [-1,1])box(side*.43,1.78,.11,.055,.09,.055,'#c0a578',head);}
 }
 if(options.issac){head.scale.set(.94,1.02,.98);closed.scale.x=1.1;}if(visitor||options.issac){for(const side of [-1,1]){const x=side*.17;for(const y of [1.93,2.12])box(x,y,.397,.27,.028,.03,'#424a50',head);for(const dx of [-.135,.135])box(x+dx,2.025,.397,.028,.2,.03,'#424a50',head);box(side*.345,2.065,.17,.025,.025,.45,'#424a50',head);}box(0,2.04,.405,.07,.026,.025,'#424a50',head);}
 // Collar, shirt seams, belt and sneaker details keep the clothes recognizable.
 const shirt='#'+g.children[0].material.color.getHexString(),trim='#'+g.children[0].material.color.clone().multiplyScalar(.73).getHexString();
 box(0,1.57,.203,.15,.1,.025,base,g);for(const side of [-1,1]){const collar=box(side*.12,1.57,.215,.15,.09,.035,shirt,g);collar.rotation.z=side*.3;}
 box(0,1.2,.204,.018,.5,.016,trim,g);for(const y of [1.48,1.31,1.12])box(.015,y,.219,.025,.025,.014,'#ead8b4',g);
 box(0,.91,.02,.65,.07,.4,'#3d3c3b',g);box(0,.91,.23,.09,.06,.025,'#b8b1a0',g);
 g.arms.forEach(a=>{box(0,-.37,.01,.22,.045,.31,trim,a);box(0,-.63,.025,.2,.07,.28,base,a);});
 g.legs.forEach(l=>{box(0,-.395,.07,.29,.045,.41,'#d8dedc',l.knee);for(const y of [-.28,-.32])box(0,y,.267,.15,.025,.012,'#a7b8c8',l.knee);});
 // Collapse static details to one draw call per material; blinking eyes remain separate.
 finishPortrait(g,head,eyes);tailor(g,style);
 if(!compat)mergePortraitDetails(head,eyes);g.portraitBlink=0;
 // Pálpebras fechadas sobre os olhos da médium do GEM, sem pupilas aparentes.
 if(g.gemMedium){
  eyes.visible=false;
  for(const side of [-1,1]){
   for(const half of [-1,1]){
    const lid=box(side*.17+half*.046,2.026,.327,.098,.016,.012,'#65463c',head);
    lid.rotation.z=half*.10;
   }
  }
  open.children[1].position.z=.033;
  open.children[2].position.z=.033;
 }
}
function mergePortraitDetails(group,except){const buckets=new Map();group.updateMatrixWorld(true);for(const child of [...group.children]){if(child===except||!child.isMesh)continue;child.updateMatrix();const geo=child.geometry.toNonIndexed();geo.applyMatrix4(child.matrix);const key=child.material;let bucket=buckets.get(key);if(!bucket){bucket={positions:[],normals:[],uv:[]};buckets.set(key,bucket);}bucket.positions.push(...geo.attributes.position.array);bucket.normals.push(...geo.attributes.normal.array);bucket.uv.push(...geo.attributes.uv.array);group.remove(child);if(!child.geometry.userData.voxelShared)child.geometry.dispose();geo.dispose();}for(const [material,data] of buckets){const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(data.uv,2));const mesh=new T.Mesh(geometry,material);group.add(mesh);}}

function sitNPC(g){
 // Assento a ~0,65 m: quadril nivelado, coxas à frente e pés apoiados no piso.
 g.position.y=-.15;
 g.legs.forEach(l=>{
  l.rotation.x=-1.35;
  l.knee.rotation.x=1.35;
  l.knee.scale.y=1.52;
 });
 g.arms.forEach((a,i)=>{a.rotation.x=-.54;a.rotation.z=i?.10:-.10;});
 npcs.push(g);
}
function buildMemorialFigure(g){
 const unit=new T.SphereGeometry(1,compat?12:28,compat?10:22);
 const oval=(parent,x,y,z,rx,ry,rz,c)=>{const o=new T.Mesh(unit,mat(c));o.scale.set(rx,ry,rz);o.position.set(x,y,z);o.userData.memorialRound=true;parent.add(o);return o;};
 g.traverse(o=>{if(o.isMesh)o.visible=false;});g.memorialRound=true;
 const skin='#dea88a',jeans='#45627c',shirt='#f0dbd0';
 const maps={};function dress(o,name){if(!maps[name]){const m=new T.MeshStandardMaterial({color:o.material.color.clone(),roughness:.92});maps[name]=m;new T.TextureLoader().load('turma-'+name+'.jpg',t=>{t.colorSpace=T.SRGBColorSpace;m.map=t;m.color.set('#ffffff');m.needsUpdate=true;});}o.material=maps[name];return o;}
 // Broaden the blouse at its hem, keeping its side profile and shoulder slope.
 function blouse(){const o=oval(g,0,1.225,0,.34,.44,.22,shirt);o.geometry=unit.clone();const v=o.geometry.attributes.position;for(let i=0;i<v.count;i++){const y=v.getY(i),f=1+.30*(1-y)/2;v.setXYZ(i,v.getX(i)*f,y<-.66?-.66+(y+.66)*.28:y,v.getZ(i)*f);}o.geometry.computeVertexNormals();dress(o,'shirt');}
 blouse();dress(oval(g,0,.93,.012,.34,.17,.20,jeans),'jeans');
 oval(g,0,1.61,.005,.133,.16,.128,skin);
 const head=new T.Group();g.add(head);g.portraitHead=head;
 const face=oval(head,0,1.849,.018,.224,.256,.204,skin);
 face.geometry=new T.SphereGeometry(1,compat?24:56,compat?18:44);
 dress(face,'face');
 for(const side of [-1,1])oval(head,side*.211,1.85,.006,.027,.044,.026,skin);
 dress(oval(head,0,1.90,-.14,.17,.156,.095,'#6d6160'),'hair');
 oval(head,.083,1.833,-.22,.058,.052,.06,'#49384a');
 for(let i=0;i<9;i++){let t=i/8;const w=.085+.015*Math.sin(Math.PI*t)-.044*t;dress(oval(head,.09+.194*Math.sin(t*1.65),1.81-.61*t,-.225+.37*t*t,w,.102-.035*t,w,'#584b46'),'hair');}
 g.expressionParts={closed:{},open:{},corners:{}};
 for(let side=0;side<2;side++){let arm=g.arms[side],leg=g.legs[side];
 dress(oval(arm,0,-.17,0,.128,.24,.13,shirt),'shirt');oval(arm,0,-.409,.008,.101,.205,.103,skin);oval(arm,0,-.60,.037,.088,.12,.099,skin);
 dress(oval(leg,0,-.20,0,.156,.294,.165,jeans),'jeans');dress(oval(leg.knee,0,-.178,0,.12,.25,.123,jeans),'jeans');dress(oval(leg.knee,0,-.353,.066,.13,.092,.191,'#eee9e1'),'shoe');oval(leg.knee,0,-.399,.071,.128,.043,.196,'#c9c4bb');}

}
function occupiedChair(x,z,yaw,room,i){const start=scene.children.length;const esde=layout[room]?.name==='ESDE 3';const chairHeight=esde&&i===6?.615:.74;chair(0,0,1,room);for(const o of scene.children.slice(start)){if(esde){o.position.y*=chairHeight;o.scale.y*=chairHeight;}o.position.applyAxisAngle(new T.Vector3(0,1,0),yaw);o.position.x+=x;o.position.z+=z;o.rotation.y+=yaw;}Object.assign(solids[solids.length-1],{x,z});const tribute=esde&&i===6;const g=person(x,z,tribute?'#73498a':['#226da6','#a66662','#678a70','#c69b54','#78678d'][i%5],tribute?'#dbab91':['#d3a481','#95684e','#e2bba1','#ad795b'][i%4]);g.rotation.y=yaw;g.children[2].material=mat(['#46382f','#c3bfb6','#1f2527'][i%3]);sitNPC(g);if(esde){
 const seatTop=.69*chairHeight;g.position.y=seatTop-(.91-.15)*g.scale.y+.004;
 g.translateZ(.18);
 for(const l of g.legs){l.rotation.x=-Math.PI/2;l.knee.rotation.x=Math.PI/2;l.knee.scale.y=1.55;}
 }if(tribute){
 g.scale.set(.94,.95,.94);
 // Não criar mais a antiga mulher de esferas texturizadas: economiza
 // geometria, memória e impede qualquer sobreposição com o GLB do Tripo.
 g.memorialRound=true;
 g.portraitHead=new T.Group();g.add(g.portraitHead);
 g.expressionParts={closed:{},open:{},corners:{}};
 g.keepsakes=[]; // caneta e bloquinho já estão no GLB original.
 void replaceTributeFigure(g);
 }
 return g;}

const rooms=layout.map(r=>({...r,x:0,front:0,z:-r.d/2,s:1,doorAngle:0,doorTarget:0}));
const birds=[],receptionLabels=[],benches=[],paperRolls=[],bins=[],socials=[],droppedPapers=[];let benchSeated=null;const roofs=[];const ground=floor(0,-11,76,116,'#abbeb5');ground.position.y=-.14;ground.userData.floorLayer=-3;
const courtyard=floor(1,5,57,56,'#babbb7');courtyard.userData.floorLayer=-2;courtyard.position.y=-.085;
// Smooth, unstriped floor. The planting beds are confined to the courtyard.
rooms.forEach(r=>{
 const newChildren=scene.children.length,newSolids=solids.length;
 r.toWorld=(u,v)=>({x:r.x+u,z:r.front-r.s*v});
 floor(r.x,r.z,r.w-.25,r.d-.25,r.name==='GEM'?'#302b42':r.bath?'#768689':'#e5e2d9');
 // Cerâmica acetinada com rejunte fino, exclusiva dos dois banheiros.
 if(r.bath){
   const cols=7,rows=8,tileW=(r.w-.35)/cols,tileD=(r.d-.35)/rows;
   const palettes=['#a0acac','#aab5b6','#929fa1','#a6b1b2'];
   for(let cx=0;cx<cols;cx++)for(let cz=0;cz<rows;cz++){
     const tile=box(r.x-r.w/2+.175+(cx+.5)*tileW,.051,
       r.z-r.d/2+.175+(cz+.5)*tileD,
       tileW-.027,.014,tileD-.027,palettes[(cx+cz*3)%4]);
     tile.userData.floor=true;tile.castShadow=false;
   }
 }
 wall(r.x,r.front-r.s*r.d,r.w,.28,r.id);wall(r.x-r.w/2,r.z,.28,r.d,r.id);wall(r.x+r.w/2,r.z,.28,r.d,r.id);
 const side=(r.w-doorWidth)/2;
 const warehouse=r.name==='Galpão de alimentos',doorU=warehouse?3:0;
 if(warehouse){
  for(const [a,b] of [[-r.w/2,doorU-doorWidth/2],[doorU+doorWidth/2,r.w/2]])wall((a+b)/2,r.front,b-a,.3,r.id);
  // Fixed leaf mounted against the continuous wall, beside the boundary.
  for(const z of [-.17,.17]){box(-3.85,1.405,z,1.55,2.81,.07,'#17358d');box(-3.27,1.15,z*1.3,.08,.19,.05,'#bec4cd');
   box(.48,1.90,z,1.44,1.44,.09,'#414c59');box(.48,1.90,z*1.33,1.29,1.28,.035,'#709bb7');box(.48,1.90,z*1.5,.042,1.28,.028,'#374959');box(.48,1.17,z*1.25,1.59,.09,.23,'#c5c7c2');}
 }else{wall(r.x-doorWidth/2-side/2,r.front,side,.3,r.id);wall(r.x+doorWidth/2+side/2,r.front,side,.3,r.id);}
 // Arremate em cor de ala e rodapé contínuo, sem acrescentar colisores.
 const accent='#17358d';
 if(!warehouse)for(const sign of [-1,1]){
   box(r.x+sign*(doorWidth/2+side/2),.20,r.front+r.s*.01,side,.26,.055,'#a5b8b2');
   box(r.x+sign*(doorWidth/2+side/2),2.94,r.front+r.s*.03,side,.16,.065,accent);
   box(r.x+sign*(doorWidth/2+.13),1.38,r.front+r.s*.10,.16,2.62,.095,accent);
 }
 box(r.x+doorU,3.08,r.front,doorWidth,.64,.3,'#f0efea');
 // Inward swinging door, hinged on the left as seen from the corridor.
 r.hinge=new T.Group();r.hinge.position.set(r.x+doorU-doorWidth/2,0,r.front);scene.add(r.hinge);
 // Porta com altura completa: sobrepõe ligeiramente a verga (sem fresta superior).
 r.door=box(doorWidth/2,1.405,0,doorWidth,2.81,.12,'#17358d',r.hinge);
 box(doorWidth/2,1.50,r.s*.067,1.32,.95,.022,'#214aa6',r.hinge);
 for(const face of [-1,1])box(doorWidth-.18,1.12,face*.105,.10,.10,.13,'#e9d6a1',r.hinge);
 // Placa externa com fonte maior e textura em alta resolução.
 // Tamanho físico proporcional à porta de 1,85 m; sem letras espremidas.
 const nameCanvas=document.createElement('canvas');
 nameCanvas.width=2048;nameCanvas.height=512;
 const labelCtx=nameCanvas.getContext('2d');
 const plateX=70,plateY=45,plateW=1908,plateH=425;
 labelCtx.fillStyle='rgba(21,49,67,.93)';
 labelCtx.beginPath();
 labelCtx.roundRect(plateX,plateY,plateW,plateH,42);
 labelCtx.fill();
 labelCtx.strokeStyle='#a8cad7';labelCtx.lineWidth=13;labelCtx.stroke();
 labelCtx.textAlign='center';labelCtx.textBaseline='middle';
 const raw=r.name.toLocaleUpperCase('pt-BR');
 const tokens=raw.split(/\s+/);
 let lines=[raw];
 if(raw.length>16&&tokens.length>1){
   let best=1,bestDiff=Infinity;
   for(let j=1;j<tokens.length;j++){
     const left=tokens.slice(0,j).join(' '),right=tokens.slice(j).join(' ');
     const diff=Math.abs(left.length-right.length);
     if(diff<bestDiff){best=j;bestDiff=diff;}
   }
   lines=[tokens.slice(0,best).join(' '),tokens.slice(best).join(' ')];
 }
 let fontSize=lines.length===1?246:182;
 while(fontSize>118){
   labelCtx.font='900 '+fontSize+'px Arial, Helvetica, sans-serif';
   if(lines.every(line=>labelCtx.measureText(line).width<1810))break;
   fontSize-=5;
 }
 labelCtx.fillStyle='#ffffff';
 labelCtx.strokeStyle='#102b3b';labelCtx.lineWidth=13;
 labelCtx.lineJoin='round';
 labelCtx.shadowColor='rgba(0,0,0,.46)';labelCtx.shadowBlur=9;
 labelCtx.shadowOffsetY=3;
 lines.forEach((line,i)=>{
   const y=lines.length===1?255:165+i*182;
   labelCtx.strokeText(line,1024,y,1815);
   labelCtx.fillText(line,1024,y,1815);
 });
 const labelTexture=new T.CanvasTexture(nameCanvas);
 labelTexture.colorSpace=T.SRGBColorSpace;
 labelTexture.anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||4);
 // Exterior da folha apenas; a placa não ultrapassa as bordas da porta.
 const label=new T.Mesh(new T.PlaneGeometry(doorWidth-.21,.76),
   new T.MeshBasicMaterial({
     map:labelTexture,transparent:true,depthWrite:false,
     side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
   }));
 label.position.set(doorWidth/2,2.19,.095);
 label.rotation.y=0;label.renderOrder=5;
 r.hinge.add(label);r.doorLabel=label;
 r.doorCollider=obstacle(r.x+doorU,r.front,doorWidth,.12,'door',{room:r.id});
 if(r.name==='ESDE 3'){r.hosts=[];for(const [u,name,style] of [[2.05,'Hamilton','hamilton'],[4.05,'Vânia','vania']]){const z=-r.d+1.55,start=scene.children.length;chair(u,z,1,r.id);for(const part of scene.children.slice(start)){part.position.y=.4+.74*part.position.y;part.scale.y*=.74;}const host=person(u,z+.16,'#226da6',style==='vania'?'#dfb6a0':'#c69a81');portrait(host,style,style==='hamilton'?{hamilton:true,beard:false,hair:['#28231f','#372f29','#443a32']}:{});npcs.push(host);host.position.y=.4+.69*.74-.76*host.scale.y+.004;r.hosts.push(host);const label=document.createElement('div');label.className='npcName';label.textContent=name;label.hidden=true;document.body.append(label);receptionLabels.push({host,label,r,name});}r.host=r.hosts[0];}
 const p=(u,v)=>r.toWorld(u,v);
 if(r.bath){r.toilets=[];for(let i=0;i<1;i++){const q=p(0,5.7);
 // Open bowl: pedestal, recessed water and four separate rim pieces.
 box(q.x,.25,q.z,.5,.5,.65,'#e2e7e4');box(q.x,.48,q.z,.62,.1,.85,'#a9bdc0');box(q.x,.54,q.z,.42,.035,.62,'#79aabb');
 for(const dx of [-.34,.34]){box(q.x+dx,.63,q.z,.18,.44,1.05,'#f6f8ef');box(q.x+dx,.87,q.z,.21,.1,1.12,'#ffffff');}
 for(const dz of [-.46,.46]){box(q.x,.63,q.z+dz,.52,.44,.17,'#f6f8ef');box(q.x,.87,q.z+dz,.52,.1,.2,'#ffffff');}
 box(q.x,1.05,q.z-.68,.85,.85,.3,'#fafbf4');box(q.x+.24,1.48,q.z-.68,.15,.035,.09,'#9baeb3');obstacle(q.x,q.z,.9,1.6,'toilet');
 const roll=box(q.x+.8,1.05,q.z,.36,.38,.32,'#fafaf2');box(q.x+.8,1.05,q.z+.165,.12,.12,.02,'#9f8762');box(q.x+.8,.76,q.z+.14,.3,.28,.03,'#fffdf5');paperRolls.push({name:'Papel higiênico',mesh:roll});
 r.toilets.push({occupant:null,room:r,name:'Vaso sanitário',x:q.x,z:q.z,yaw:0,seatY:.03,stand:{x:q.x,z:q.z+1.45}});}
 const q=p(-2.4,2.6);box(q.x,.55,q.z,.35,1.1,.35,'#e6e8e1');box(q.x,.95,q.z,1.3,.12,.85,'#b8cbd0');
 for(const dx of [-.62,.62])box(q.x+dx,1.11,q.z,.16,.3,.95,'#fffef3');for(const dz of [-.4,.4])box(q.x,1.11,q.z+dz,1.1,.3,.15,'#fffef3');box(q.x,.99,q.z,.08,.025,.08,'#637b85');obstacle(q.x,q.z,1.5,1.05,'sink');
 box(q.x,1.38,q.z-.34,.1,.48,.1,'#a7b8c2');box(q.x,1.6,q.z-.15,.1,.09,.46,'#c6d3d9');box(q.x,1.52,q.z+.05,.1,.15,.1,'#c6d3d9');box(q.x+.18,1.31,q.z-.34,.22,.06,.09,'#a7b8c2');const water=box(q.x,1.29,q.z+.05,.045,.45,.045,'#8cd9eb');water.visible=false;r.sink={name:'Torneira',water,stand:{x:q.x+1.35,z:q.z},room:r,until:0};}
 if(!r.bath){
 if(r.name==='ESDE 3'){
 let i=0;r.audience=[];for(const u of [-2.6,2.6])r.audience.push(occupiedChair(u,-1.1,Math.PI,r.id,i++));for(const u of [-r.w/2+1,r.w/2-1])for(const v of [3.5,5.15,6.8,8.45,10.1])r.audience.push(occupiedChair(u,-v,u<0?Math.PI/2:-Math.PI/2,r.id,i++));
 furniture(0,.2,-r.d+1.4,r.w-1,.4,2.5,'#82644e');box(0,1.9,-r.d+.2,5.12,5*1070/1912+.12,.12,'#182b3d');r.screenButton=presentationScreen(0,1.9,-r.d+.27);r.presentationPoint={x:0,z:-r.d+3.2};
 }else if(r.name==='GEM'){
 for(const w of wallVisuals.filter(w=>w.room===r.id))w.mesh.material=mat('#27232e').clone();
 for(let i=-8;i<=8;i++){const z=i*.18;box(0,1.05,-5.5+z,2*Math.sqrt(Math.max(0,2.3-z*z)),.16,.19,'#62516d');}box(0,.5,-5.5,.55,1,.55,'#46344d');obstacle(0,-5.5,3.2,3.2,'table');
 const central=occupiedChair(0,-8,0,r.id,0);central.gemMedium=true;r.facilitator=central;occupiedChair(-2.5,-5.5,Math.PI/2,r.id,1);occupiedChair(2.5,-5.5,-Math.PI/2,r.id,2);
 const ghost=new T.Group();scene.add(ghost);box(0,1.6,-8.95,.7,1.6,.3,'#eef1ff',ghost);box(0,2.55,-8.95,.45,.45,.4,'#eef1ff',ghost);for(const side of [-1,1]){const from=new T.Vector3(side*.39,2.18,-8.95),to=new T.Vector3(side*.19,2.14,-7.98),mid=from.clone().add(to).multiplyScalar(.5);const arm=box(mid.x,mid.y,mid.z,.2,.2,from.distanceTo(to),'#eef1ff',ghost);arm.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),to.clone().sub(from).normalize());box(to.x,to.y,to.z,.24,.12,.27,'#eef1ff',ghost);}r.spirit=ghost;ghost.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.24;o.material.depthWrite=false;}});
 box(0,3.25,-5.5,1,.12,1,'#a960eb');const light=new T.PointLight('#a56aff',7,12);light.position.set(0,2.9,-5.5);scene.add(light);
 const apparition=new T.Group();scene.add(apparition);box(0,1.92,-5.5,.5,1.25,.32,'#ecedff',apparition);box(0,2.73,-5.5,.45,.45,.4,'#ecedff',apparition);for(const side of [-1,1])box(side*.36,2.13,-5.5,.18,.75,.22,'#ecedff',apparition);apparition.traverse(o=>{if(o.isMesh){finishBlock(o,o.position.y>2.5?'skin':'shirt');o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.45;o.material.depthWrite=false;}});apparition.visible=false;r.apparition=apparition;r.enteredAt=null;
 }else if(r.name==='Salão de prece'){
 for(let row=0;row<4;row++)for(const col of [-6.2,-4.5,-2.8,2.8,4.5,6.2]){const q=p(col,3.5+row*1.5);chair(q.x,q.z,-r.s,r.id);}const q=p(-1.1,r.d-5);r.seat=chair(q.x,q.z,-r.s,r.id,true);
 }else if(r.name==='Livraria'){r.books=[];
 for(let i=0;i<4;i++){const q=p(-3.3+i*2.2,r.d-1.2);furniture(q.x,1.3,q.z,2.1,2.6,.6,'#947957');for(let row=0;row<3;row++)for(let b=0;b<5;b++){const book=box(q.x-.8+b*.36,.5+row*.7,q.z+r.s*.34,.27,.49,.2,['#b68d6c','#93ad9f','#7b9cae','#c3b16c'][b%4]);if(i===1&&row===1&&b<3)r.books.push(book);}}const q=p(-3,5.7);table(q.x,q.z,3,1.3);const sit=p(-3,4.35);r.readingBook=box(q.x,1.16,q.z,.75,.07,.55,'#f3e8c5');r.readingBook.visible=false;r.seat=chair(sit.x,sit.z,-r.s,r.id,true);
 }else if(r.name==='Atendimento fraterno'){
 const q=p(-2.4,5.7);furniture(q.x,.65,q.z,2.7,1.2,1,'#a5b7a2');const t=p(-2.4,3.6);table(t.x,t.z,1.7,.9);const sit=p(.1,4.7);r.seat=chair(sit.x,sit.z,-r.s,r.id,true);
 }else if(r.name==='Galpão de alimentos'){
 // Keep the central aisle and both door approaches free.
 const stock=stockWarehouse(scene,compat);
 // Long runs against each wall: cubby openings face the central worktable.
 for(const side of [-1,1]){
  const x=side*4.28;
  for(let i=0;i<7;i++){
   if(side===1&&i===3)continue;
   const v=3.1+i*1.43,z=-v,ivory='#edece4';
   box(x+side*.50,1.12,z,.08,2.24,1.43,ivory);
   box(x,1.12,z+.69,1.05,2.24,.06,ivory);
   if(i===6||(side===1&&i===2))box(x,1.12,z-.69,1.05,2.24,.06,ivory);
   for(const y of [.10,.80,1.50,2.20])box(x,y,z,1.05,.075,1.43,ivory);
   obstacle(x,z,1.09,1.43,'shelf');
   for(let row=0;row<4;row++){
    const y=.1375+.70*row,id=(i+row*3+(side>0?2:0))%8;
    for(let j=0;j<3;j++){
     const yaw=-side*Math.PI/2+(j-1)*.055;
     stock.place(id,x-side*.24,y,z+(j-1)*.412,yaw,.95);
    }
   }
  }
 }
 const q=p(0,7);table(q.x,q.z,1.8,5.4,'#eeeee5');
 box(q.x,1.117,q.z,.032,.012,5.36,'#24468b');
 for(const dz of [-1.62,-.54,.54,1.62])box(q.x,1.119,q.z+dz,1.77,.012,.032,'#24468b');
 box(0,4.1,.01,r.w,1.5,.25,'#f0efea');
 for(let station=0;station<4;station++){
  const z=q.z+(station-1.5)*1.08;
  stock.place(station*2,q.x-.48,1.11,z-.09,-Math.PI/2+.08);
  stock.place(station*2+1,q.x+.50,1.11,z+.13,Math.PI/2-.06);
 }
 stock.finish();
 for(const x of [-3.5,0,3.5]){box(x,4.2,.16,.95,1.15,.1,'#17358d');box(x,3.58,.21,1.2,.09,.35,'#bbbcb6');}
 // Identificação na própria porta.
 }else if(r.name==='DIJ'){
  // Sala lúdica: sem cadeiras, mesa ou quadro. EVA, TV animada e crianças.
  r.dij=createDIJRoom({T,scene,box,person,portrait,obstacle,room:r,
    getPlayer:()=>avatar.position});
  r.facilitator=r.dij.teacher;
 }else{
 const q=p(0,r.d-3);table(q.x,q.z,Math.min(3.7,r.w/2),1.2);box(q.x,1.17,q.z,.65,.1,.5,r.color);
 const rows=r.name==='DIJ'?2:1;for(let j=0;j<rows;j++)for(const u of [-3.2,2.9]){const c=p(u,3.7+j*1.8);chair(c.x,c.z,-r.s,r.id);}
 const sit=p(-.65,Math.min(5.5,r.d-4.2));r.seat=chair(sit.x,sit.z,-r.s,r.id,true);
 if(r.name==='DIJ'){const shelf=p(-5,10);furniture(shelf.x,.7,shelf.z,1.5,1.3,1,'#caab7d');for(let j=0;j<3;j++)box(shelf.x-.45+j*.45,1.55,shelf.z,.35,.4,.4,['#94b8aa','#d6a66c','#8cabc8'][j]);}
 }
 if(!['GEM','ESDE 3','DIJ'].includes(r.name)){const facil=p(0,r.d-1.6);r.facilitator=person(facil.x,facil.z,'#226da6','#d6ab85',r.s);npcs.push(r.facilitator);obstacle(facil.x,facil.z,.8,.7,'person');
 const board=p(0,r.d-.2);box(board.x,2.05,board.z,Math.min(5,r.w-2),1.6,.06,r.color);/* nome da sala agora na porta, sem placa adicional */}
 }
 // Subdivided ceilings and roof slopes retain correct depth in the CPU renderer.
 const roof=new T.Group();scene.add(roof);r.roof=roof;roofs.push(roof);
 const nx=Math.ceil(r.w/1.5),nz=Math.ceil(r.d/1.5);
 for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){const x=-r.w/2+(ix+.5)*r.w/nx,z=-r.d+(iz+.5)*r.d/nz;box(x,3.38,z,r.w/nx+.01,.12,r.d/nz+.01,r.name==='GEM'?'#30263e':'#e9e1d1');const h=1.15*(1-Math.abs(z+r.d/2)/(r.d/2));const tile=box(x,3.52+h,z,r.w/nx+.02,.15,r.d/nz*1.04,'#b87450',roof);tile.rotation.x=(z>-r.d/2?1:-1)*Math.atan2(1.15,r.d/2);}
 for(let i=0;i<16;i++){const zz=-r.d+(i+.5)*r.d/16,h=1.15*(1-Math.abs(zz+r.d/2)/(r.d/2));for(const xx of [-r.w/2,r.w/2])box(xx,3.4+h/2,zz,.25,h,r.d/16,'#e9e1d1',roof);}
 if(r.name!=='GEM'){r.ceilingLamps=[];for(const z of [-r.d*.32,-r.d*.7]){box(0,3.23,z,1.5,.1,.75,'#a9aaa5');const lamp=box(0,3.16,z,1.3,.06,.58,'#fff2ce');lamp.material=new T.MeshStandardMaterial({color:'#fff2ce',emissive:'#ffe6b1',emissiveIntensity:1.1});r.ceilingLamps.push(lamp);}}
 // Match the original covered gallery on each additional room frontage.
 if(!['EDE','ATE','EAD','ESOB','Galpão de alimentos'].includes(r.name)){
  const depth=2.8,width=r.w-.12;
  const slab=box(0,3.62,depth/2,width,.16,depth,'#f0efea');wallVisuals.push({mesh:slab,room:r.id});
  box(0,3.49,depth-.06,width,.15,.13,'#dddcd3');
  for(const side of [-1,1]){const x=side*(width/2-.45);const post=box(x,1.8,depth-.2,.18,3.6,.18,'#f0efea');wallVisuals.push({mesh:post,room:r.id});obstacle(x,depth-.2,.18,.18,'wall');}
  box(0,3.5,1.42,1.15,.08,.25,'#fffbe8');
  const n=Math.ceil(width);
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){const tile=box(-width/2+(i+.5)*width/n,.042,(j+.5)*depth/3,width/n-.025,.018,depth/3-.025,(i+j)%2?'#e0dfd8':'#e9e7df');tile.userData.floor=true;}
 }
 // Transform the room, furniture, NPCs and collision boxes as one authored unit.
 const cs=Math.cos(r.theta),sn=Math.sin(r.theta),convert=p=>({x:r.doorX+p.x*cs+p.z*sn,z:r.doorZ-p.x*sn+p.z*cs});
 for(const obj of scene.children.slice(newChildren)){const p=convert(obj.position);obj.position.x=p.x;obj.position.z=p.z;obj.rotation.y+=r.theta;}
 for(const o of solids.slice(newSolids)){const p=convert(o),w=o.w,d=o.d;o.x=p.x;o.z=p.z;o.w=Math.abs(cs)*w+Math.abs(sn)*d;o.d=Math.abs(sn)*w+Math.abs(cs)*d;}
 if(r.toilets)for(const seat of r.toilets){const p=convert(seat),stand=convert(seat.stand);Object.assign(seat,{x:p.x,z:p.z,stand,yaw:r.theta});}
 if(r.sink)r.sink.stand=convert(r.sink.stand);if(r.presentationPoint)r.presentationPoint=convert(r.presentationPoint);
 if(r.seat){const p=convert(r.seat),stand=convert(r.seat.stand);r.seat.x=p.x;r.seat.z=p.z;r.seat.stand=stand;}
 r.center=localToWorld(r,0,r.d/2);r.doorOffset=doorU;r.doorX+=doorU*Math.cos(r.theta);r.doorZ-=doorU*Math.sin(r.theta);r.toWorld=(u,v)=>localToWorld(r,u,v);
});
// Pale stone pavers: below interior floors, above the courtyard base; no collision or coplanar overlay.
for(let ix=0;ix<23;ix++)for(let iz=0;iz<23;iz++){const x=-26.5+ix*2.45,z=-22+iz*2.4;const tile=box(x,-.035,z,2.42,.025,2.37,['#c5c5c1','#c9cac4','#babdb9','#ccccc6','#bfc1bd','#c4c6c1'][(ix*7+iz*3)%6]);tile.userData.floor=true;tile.userData.floorLayer=-1;}
// Central courtyard.
function planter(x,z,w,d){furniture(x,.28,z,w,.5,d,'#c5b799');box(x,.57,z,w-.25,.12,d-.25,'#96af7d');}
planter(-1,-6,4,3.5);

// Large voxel fountain, park benches and birds.
const animateFountain=createCourtyardFountain(scene,compat);
for(let i=-10;i<=10;i++){const z=i*.4,w=2*Math.sqrt(Math.max(0,17.64-z*z));obstacle(5,10+z,w,.42,'furniture');}
for(const [x,z,yaw] of [[-1,10,Math.PI/2],[11,10,-Math.PI/2],[5,16,Math.PI]]){const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=yaw;for(let j=0;j<4;j++)box(0,.65,-.36+j*.22,3.2,.12,.16,'#967354',g);for(let j=0;j<3;j++)box(0,.95+j*.22,-.48,3.2,.16,.12,'#967354',g);for(const dx of [-1.2,1.2])box(dx,.3,0,.16,.6,.8,'#404b4c',g);obstacle(x,z,yaw===Math.PI?3.4:1,yaw===Math.PI?1:3.4);benches.push({name:'Banco da fonte',x,z,yaw,stand:{x:x+Math.sin(yaw)*1.35,z:z+Math.cos(yaw)*1.35}});}
// Pequenos pássaros canoros: cabeça leve, bico fino, asas com penas e cauda.
for(let i=0;i<3;i++){
 const g=new T.Group();scene.add(g);
 g.name='Pássaro canoro da fonte '+(i+1);
 const feathers=['#87745b','#647e83','#a18b68'][i];
 const chest=['#d9c5a1','#d8dad1','#e2cfb2'][i];
 const dark='#292c2e';
 // Corpo mais estreito e afilado, sem peito largo de pato.
 box(0,.18,-.015,.19,.18,.36,feathers,g);
 box(0,.11,.095,.132,.11,.15,chest,g);
 const head=new T.Group();head.position.set(0,.28,.125);g.add(head);
 box(0,0,.045,.165,.161,.15,feathers,head);
 // Bico fino apontado à frente, não achatado como bico de pato.
 box(0,-.025,.183,.063,.037,.108,'#a59c73',head);
 box(0,-.031,.243,.025,.020,.070,'#b2a47b',head);
 for(const side of [-1,1]){
   box(side*.083,.023,.121,.026,.031,.022,dark,head);
   box(side*.083,.031,.136,.009,.010,.009,'#ffffff',head);
 }
 // Duas asas visíveis que se dobram ao pousar.
 const wings=[];
 for(const side of [-1,1]){
   const wing=new T.Group();wing.position.set(side*.10,.21,-.035);g.add(wing);
   const feather=box(side*.11,0,-.065,.23,.032,.26,feathers,wing);
   feather.rotation.y=side*.15;
   for(let j=0;j<3;j++){
     const tip=box(side*(.12+j*.032),-.016,-.16-j*.038,.062,.02,.11,chest,wing);
     tip.rotation.y=side*.07;
   }
   wings.push(wing);
 }
 // Cauda afilada, destacada do corpo.
 for(const side of [-1,1]){
   const tail=box(side*.046,.18,-.31,.07,.043,.25,feathers,g);
   tail.rotation.y=side*.14;
 }
 for(const side of [-1,1])for(const z of [-.035,.055]){
   const leg=box(side*.056,.027,z,.021,.13,.021,dark,g);leg.rotation.x=.12;
 }
 g.scale.setScalar(.82);
 birds.push({g,head,wings,i,state:'away',elapsed:0,duration:3+i*6,angle:i*2.1});
}
function birdTrip(b){const a=Math.random()*Math.PI*2,out=a+1+Math.random()*4.2;b.land=new T.Vector3(5+Math.cos(b.i*2.1)*3.15,.62,10+Math.sin(b.i*2.1)*3.15);b.start=new T.Vector3(5+Math.cos(a)*95,13+Math.random()*10,10+Math.sin(a)*95);b.end=new T.Vector3(5+Math.cos(out)*95,13+Math.random()*10,10+Math.sin(out)*95);b.pass=Math.random()<.2;}
function updateBirds(dt){if(menuActive||slidesOpen)return;for(const b of birds){b.elapsed+=dt;const t=Math.min(1,b.elapsed/b.duration);if(!b.start)birdTrip(b);b.g.visible=b.state!=='away';const old=b.g.position.clone();
 if(b.state==='arrive'){const target=b.pass?new T.Vector3(5,12,10):b.land;b.g.position.lerpVectors(b.start,target,t);b.g.position.y+=Math.sin(t*Math.PI)*5;b.g.position.x+=Math.sin(t*Math.PI)*8;}
 else if(b.state==='drink'){b.g.position.copy(b.land);b.head.rotation.x=Math.max(0,Math.sin(b.elapsed*2.3))*1.1;}
 else if(b.state==='leave'){const from=b.pass?new T.Vector3(5,12,10):b.land;b.g.position.lerpVectors(from,b.end,t);b.g.position.y+=Math.sin(t*Math.PI)*7;b.g.position.z+=Math.sin(t*Math.PI)*8;}
 if(b.state==='drink')b.g.rotation.y=Math.atan2(5-b.g.position.x,10-b.g.position.z);else if(b.g.position.distanceTo(old)>.001)b.g.rotation.y=Math.atan2(b.g.position.x-old.x,b.g.position.z-old.z);
 b.wings.forEach((w,j)=>w.rotation.z=b.state==='drink'?0:Math.sin(b.elapsed*18)*(j?1:-1)*1.1);if(b.state!=='drink')b.head.rotation.x=0;
 if(t>=1){b.elapsed=0;if(b.state==='away'){birdTrip(b);b.state='arrive';b.duration=12+Math.random()*5;}else if(b.state==='arrive'){b.state=b.pass?'leave':'drink';b.duration=b.pass?14:4+Math.random()*6;}else if(b.state==='drink'){b.state='leave';b.duration=12+Math.random()*5;}else{b.state='away';b.duration=5+Math.random()*15;b.g.visible=false;}}}}

// The photographic entrance is authored below, with an operable gate.
// Keep the visitor within the modeled grounds.
const [driveMinX,driveMaxX,driveMinZ,driveMaxZ]=DRIVE_BOUNDS;
const boundaryThickness=.3,boundaryOffset=boundaryThickness/2+.06;
for(const x of [driveMinX-boundaryOffset,driveMaxX+boundaryOffset])obstacle(x,(driveMinZ+driveMaxZ)/2,boundaryThickness,driveMaxZ-driveMinZ+4*boundaryOffset,'boundary');
for(const z of [driveMinZ-boundaryOffset,driveMaxZ+boundaryOffset])obstacle((driveMinX+driveMaxX)/2,z,driveMaxX-driveMinX+4*boundaryOffset,boundaryThickness,'boundary');
const avatar=person(23,42,'#ffffff','#d5a17a',-1);let menuActive=true,slidesOpen=false;let angle=.25,pitch=-.04,mode='near',walk=0,drag=false,lastX=0,lastY=0,pressX=0,pressY=0,currentRoom=null,nearest=null,activeDialog=null,autoWalk=null,roofEnabled=true;portrait(avatar,'visitor');
// Expressão de corrida e braços articulados, ativados apenas com W + Shift.
const sprintDetails=new T.Group();avatar.portraitHead.add(sprintDetails);
for(const side of [-1,1]){
 const brow=box(side*.16,2.20,.424,.19,.042,.04,'#374047',sprintDetails);
 brow.rotation.z=side*.20;
}
box(0,1.79,.443,.18,.095,.032,'#6d3437',sprintDetails);
box(0,1.831,.467,.13,.022,.014,'#f8ede2',sprintDetails);
const sprintSweat=box(.303,2.125,.421,.049,.082,.030,'#a4dbe8',sprintDetails);
sprintDetails.visible=false;
avatar.sprintDetails=sprintDetails;
avatar.sprintFeet=avatar.legs.map(leg=>{
 // O tornozelo controla a inclinação do tênis, independente da canela.
 const ankle=new T.Group();ankle.position.set(0,-.31,0);
 for(const mesh of [...leg.knee.children]){
  if(!mesh.isMesh)continue;
  const shoePart=mesh.position.y<-.34||(mesh.position.z>.22&&mesh.position.y<-.23);
  if(!shoePart)continue;
  leg.knee.remove(mesh);
  mesh.position.y+=.31;
  ankle.add(mesh);
 }
 // Destaque para sola e calcanhar na aterrissagem, sem apagar o tênis original.
 box(0,-.077,-.09,.29,.15,.16,'#e2e7e5',ankle);
 box(0,-.15,.065,.29,.055,.43,'#a0adb4',ankle);
 leg.knee.add(ankle);
 return ankle;
});
avatar.sprintElbows=avatar.arms.map(arm=>{
 const original=arm.children.filter(c=>c.isMesh&&c.position.y<-.40);
 const elbow=new T.Group();elbow.position.y=-.34;arm.add(elbow);
 box(0,-.16,.025,.19,.31,.22,'#d5a17a',elbow);
 box(0,-.34,.085,.19,.12,.23,'#d5a17a',elbow);
 elbow.children.forEach(part=>finishBlock(part,'skin'));
 elbow.visible=false;
 return {elbow,original};
});
// Braços na perspectiva dos olhos: aparecem nas bordas da tela SOMENTE
// quando Aislan anda ou corre olhando para a frente. Ao olhar para baixo,
// ficam visíveis os braços reais junto do tronco, das pernas e dos tênis.
// Não substituem o corpo do jogador nem aparecem na terceira pessoa.
const fpArms=new T.Group();fpArms.name='Braços de Aislan em primeira pessoa';
scene.add(fpArms);fpArms.visible=false;
const fpArmPivots=[];
for(const side of [-1,1]){
 const pivot=new T.Group();
 pivot.position.set(side*.59,-.87,-.36);
 fpArms.add(pivot);
 box(0,.10,-.23,.24,.32,.29,'#ffffff',pivot); // manga branca
 box(0,.11,-.50,.198,.31,.245,'#d5a17a',pivot); // antebraço
 box(0,.135,-.69,.21,.17,.25,'#d5a17a',pivot); // mão
 box(0,-.065,-.32,.247,.045,.305,'#e2e2de',pivot); // barra da manga
 pivot.children.forEach((part,i)=>finishBlock(part,i===0||i===3?'sleeve':'skin'));
 fpArmPivots.push(pivot);
}
function updateFirstPersonArms(dt,moving,sprinting,doorReach=0){
 const show=mode==='first'&&tour.seated===null&&!menuActive&&!slidesOpen&&
   ((moving&&pitch>-.61)||doorReach>.01);
 fpArms.visible=show;
 if(!show)return;
 // Posição e rotação no referencial da câmera: o corpo continua renderizado
 // na posição real, sem aquele peito branco cobrindo o cenário.
 fpArms.position.copy(camera.position);
 fpArms.quaternion.copy(camera.quaternion);
 fpArmPivots.forEach((arm,i)=>{
   const sign=i===0?1:-1;
   const phase=walk+i*Math.PI;
   const swing=Math.sin(phase)*(sprinting?.25:.13);
   arm.position.set((i===0?-1:1)*.58,
     -.86+Math.abs(swing)*.06,
     -.38+swing*.25);
   arm.rotation.x=swing*.85;
   arm.rotation.z=(i===0?-.06:.06)+(sprinting?sign*.055:0);
   // A mão direita alcança a maçaneta, mesmo parado em primeira pessoa.
   if(i===1&&doorReach>.01){
     arm.position.x=.40;arm.position.y=-.63+.12*doorReach;
     arm.position.z=-.47-.13*doorReach;
     arm.rotation.x=-.72*doorReach;
     arm.rotation.z=-.11*doorReach;
   }
 });
}
// Retrato 3D frontal acompanha a expressão real do AISLAN durante a corrida.
// A câmera principal continua olhando o caminho; a janela fica pequena no canto.
const sprintFaceFrame=document.createElement('div');
sprintFaceFrame.id='sprintFaceFrame';
sprintFaceFrame.hidden=true;
const sprintFaceTitle=document.createElement('span');
sprintFaceTitle.textContent='AISLAN · CORRENDO';
sprintFaceFrame.append(sprintFaceTitle);
document.body.append(sprintFaceFrame);
const sprintFaceScene=new T.Scene();
sprintFaceScene.background=new T.Color('#cedfe8');
const sprintFaceCopy=avatar.portraitHead.clone(true);
sprintFaceScene.add(sprintFaceCopy);
sprintFaceScene.add(new T.HemisphereLight('#ffffff','#809ca5',3.5));
const sprintFaceLamp=new T.DirectionalLight('#fff7e3',2);
sprintFaceLamp.position.set(-2,4,5);sprintFaceScene.add(sprintFaceLamp);
const sprintShirt=new T.Mesh(new T.BoxGeometry(.84,.45,.46),new T.MeshStandardMaterial({color:'#ffffff',roughness:.82}));
sprintShirt.position.set(0,1.34,0);sprintFaceScene.add(sprintShirt);
const sprintFaceCamera=new T.PerspectiveCamera(33,1,.1,20);
sprintFaceCamera.position.set(.34,2.07,2.15);
sprintFaceCamera.lookAt(0,1.94,0);
const originalFaceNodes=[],portraitFaceNodes=[];
avatar.portraitHead.traverse(node=>originalFaceNodes.push(node));
sprintFaceCopy.traverse(node=>portraitFaceNodes.push(node));
function drawSprintFace(){
 sprintFaceFrame.hidden=!avatar.sprinting||menuActive||slidesOpen||!!compat;
 if(sprintFaceFrame.hidden)return;
 for(let i=0;i<originalFaceNodes.length;i++){
  const source=originalFaceNodes[i],target=portraitFaceNodes[i];
  target.visible=source.visible;
  target.rotation.copy(source.rotation);
  target.scale.copy(source.scale);
 }
 // Canvas WebGL com recorte: o próprio rosto 3D é mostrado de frente.
 const rect=sprintFaceFrame.getBoundingClientRect();
 if(rect.width<2||rect.height<2)return;
 const top=innerHeight-rect.bottom;
 renderer.setScissorTest(true);
 renderer.setViewport(rect.left,top,rect.width,rect.height);
 renderer.setScissor(rect.left,top,rect.width,rect.height);
 renderer.clearDepth();
 renderer.render(sprintFaceScene,sprintFaceCamera);
 renderer.setScissorTest(false);
 renderer.setViewport(0,0,innerWidth,innerHeight);
}
const playerLabel=document.createElement('div');playerLabel.className='npcName';playerLabel.textContent='AISLAN';document.body.append(playerLabel);const playerName={host:avatar,label:playerLabel};const keys={};const clock=new T.Clock();
// Balão exclusivo de Aislan: aparece acima da cabeça após saborear a fruta.
let playerFruitUntil=0;
const playerFruitBubble=document.createElement('div');
playerFruitBubble.className='npcSpeech npc-world-bubble';
playerFruitBubble.setAttribute('role','status');
playerFruitBubble.hidden=true;document.body.append(playerFruitBubble);
function showPlayerFruitSpeech(message){
 playerFruitBubble.replaceChildren();
 const name=document.createElement('strong');name.className='npc-bubble-name';name.textContent='Aislan';
 const text=document.createElement('div');text.className='npc-bubble-message';text.textContent=message;
 playerFruitBubble.append(name,text);
 playerFruitUntil=playTime+4.3;
 $('objective').hidden=true;clearTimeout(statusTimer);
}
function updatePlayerFruitSpeech(){
 const visible=playTime<playerFruitUntil&&!menuActive&&!slidesOpen&&
 !$('welcome').open&&!$('conversation').open&&!$('mapDialog').open;
 if(!visible){playerFruitBubble.hidden=true;return;}
 playerFruitBubble.hidden=false;playerLabel.hidden=true;
 if(mode==='first'){
   // O próprio rosto não aparece em primeira pessoa; manter o mesmo estilo
   // no alto do campo de visão, sem virar aviso inferior.
   const x=innerWidth/2,y=Math.max(120,innerHeight*.29);
   placeNpcBubble(playerFruitBubble,x,y,innerWidth,innerHeight,
      {gap:15,avoidRects:[]});
 }else{
   const v=avatar.position.clone().add(new T.Vector3(0,2.54,0)).project(camera);
   if(v.z<=-1||v.z>=1||Math.abs(v.x)>1.15||Math.abs(v.y)>1.15){
     playerFruitBubble.hidden=true;return;
   }
   const x=(v.x*.5+.5)*innerWidth,y=(-v.y*.5+.5)*innerHeight;
   const people=npcScreenAvoidRects();
   placeNpcBubble(playerFruitBubble,x,y,innerWidth,innerHeight,{
      gap:18,topMargin:12,bottomMargin:18,avoidRects:people,
      speakerRect:people.find(r=>r.host===avatar)
   });
 }
}
function allObstacles(){
 // Portas NUNCA são excluídas da colisão: segurar E apenas as abre.
 // Atravessar a folha da porta é sempre proibido, inclusive quando aberta.
 return [...solids.filter(o=>o.minY===undefined||avatar.position.y>=o.minY),...(urbanActors?.colliders||[]),...trafficColliders()];
}
function insideRoom(pos){return rooms.find(r=>roomContains(r,pos))||null;}
function clearKeys(){for(const k in keys)keys[k]=false;}
function saveProgress(){try{localStorage.setItem('gepe-tour-v3',JSON.stringify([...tour.completed]));}catch{}}
function progress(){const n=rooms.filter(r=>!r.bath&&tour.completed.has(r.id)).length;$('count').textContent=`${n} / ${rooms.filter(r=>!r.bath).length}`;rooms.forEach(r=>r.btn.querySelector('em').textContent=tour.completed.has(r.id)?'✓':'↗');saveProgress();}
let playTime=0,toiletTransition=null,heldBook=null;let receptionDone=false;try{receptionDone=sessionStorage.getItem('gepe-handshake')==='done';}catch{}
let statusTimer,hudActions=null;
let holdingPaper=false,handshakeUntil=0,handshakeFacing=null,hamiltonNear=false,paperNear=null,receptionFruitAction=null,npcSpeechState=null;
// Todas as mensagens de interação ficam no aviso AZUL inferior. Não existe
// mais modal central: escolhas permanecem acionáveis pelo mouse, toque ou 1–9.
function status(text,duration=5000){
 const hud=$('objective');clearTimeout(statusTimer);hudActions=null;
 // Banheiros ficam SEM janelas azuis: etapas são controladas por E/Q.
 // Checar tanto entrada/saída quanto uso do vaso, para não piscar avisos.
 if(toiletTransition||benchSeated?.name==='Vaso sanitário'||currentRoom?.bath||insideRoom(avatar.position)?.bath){
   hud.hidden=true;hud.replaceChildren();hud.classList.remove('hud-choices');return;
 }
 hud.classList.remove('hud-choices');hud.textContent=text;hud.hidden=false;
 statusTimer=setTimeout(()=>{if(!hudActions)hud.hidden=true;},duration);
}
function runHudAction(index){
 const action=hudActions?.[index];
 if(!action)return false;
 hudActions=null;clearTimeout(statusTimer);
 $('objective').hidden=true;$('objective').replaceChildren();
 narration.stop();action[1]();return true;
}
function bottomMessage(text,actions=[],notice=''){
 const hud=$('objective');clearTimeout(statusTimer);
 if(toiletTransition||benchSeated?.name==='Vaso sanitário'||currentRoom?.bath||insideRoom(avatar.position)?.bath){
   hud.hidden=true;hudActions=null;return;
 }
 hud.replaceChildren();hud.hidden=false;
 const msg=document.createElement('span');msg.className='hud-message';
 msg.textContent=text+(notice?' · '+notice:'');
 hud.append(msg);
 const valid=actions.filter(a=>a&&typeof a[1]==='function');
 hudActions=valid.length?valid:null;
 hud.classList.toggle('hud-choices',valid.length>0);
 if(valid.length){
  const choices=document.createElement('span');choices.className='hud-buttons';
  valid.forEach(([label,fn],i)=>{
   const button=document.createElement('button');button.type='button';
   button.textContent=(i+1)+' · '+label;
   button.onclick=()=>runHudAction(i);
   choices.append(button);
  });
  hud.append(choices);
  statusTimer=setTimeout(()=>{if(hudActions===valid){
   hudActions=null;hud.hidden=true;hud.classList.remove('hud-choices');
  }},18000);
 }else statusTimer=setTimeout(()=>hud.hidden=true,9000);
}
function openDialog(r,speaker,text,actions=[],notice=''){
 if($('conversation').open)$('conversation').close();
 activeDialog=null;
 // Sem janela sobre o cenário; conteúdo e alternativas na mesma mensagem azul.
 bottomMessage(text,actions,notice);
 if(speaker&&text)narration.speak(speaker+'. '+text);
}
// Todas as portas são livres: segurar E abre a folha sem mover o jogador.
let heldDoor=null,doorHeldFor=0;
function doorInReach(){if(driving?.active||tributeActive())return null;
 if(tour.seated!==null||autoWalk||menuActive||slidesOpen)return null;
 const a=avatar.position;let best=null,bestDist=2.75;
 for(const r of rooms){
   if(currentRoom&&currentRoom!==r)continue;
   const q=worldToLocal(r,a),d=Math.hypot(a.x-r.doorX,a.z-r.doorZ);
   if(d>=bestDist||Math.abs(q.u)>1.8||q.v< -2.9||q.v>2.9)continue;
   best=r;bestDist=d;
 }
 return best;
}
function holdDoorOpen(dt){if(tributeActive())return;
 if(!keys.e||$('conversation').open||$('mapDialog').open||$('welcome').open||menuActive||slidesOpen){
   heldDoor=null;doorHeldFor=0;return;
 }
 const r=doorInReach();
 if(!r){heldDoor=null;doorHeldFor=0;return;}
 if(r!==heldDoor){heldDoor=r;doorHeldFor=0;}
 doorHeldFor+=dt;
 if(doorHeldFor>=.22){
   tour.accept(r.id);
   // Todas as portas abrem somente PARA DENTRO da sala,
   // independentemente de Aislan estar entrando ou saindo.
   r.doorTarget=Math.PI/2;
   r.playerHoldOpenUntil=playTime+3.7;
   r.lastDoorBusy=playTime;
 }
}
function greet(r){status('Aproxime-se da porta e segure E para abrir. A entrada é opcional.');}
function sitBench(b){if(b.name==='Vaso sanitário'){if(b.occupant&&b.occupant!==avatar){status('Este vaso está ocupado. Aguarde.');return;}b.occupant=avatar;avatar.pantsTarget=1;avatar.hygiene=holdingPaper?'ready':'paper';}clearKeys();autoWalk=null;benchSeated=b;tour.seated=-1;avatar.position.set(b.x,(b.seatY??-.19)+.11,b.z);avatar.rotation.y=b.yaw;angle=b.yaw-Math.PI;pitch=-.04;$('stand').hidden=false;status(b.name==='Vaso sanitário'?'Pegue o papel e faça a higiene antes de levantar. Use E ou o botão na tela.':'Você está sentado junto à fonte. Use Q ou Levantar para continuar.');}
function stand(){if(benchSeated){const b=benchSeated;if(b.name==='Vaso sanitário'&&avatar.hygiene!=='done'){status(hygieneHint());return;}const candidates=[b.stand,{x:b.x+Math.cos(b.yaw)*2.65,z:b.z-Math.sin(b.yaw)*2.65},{x:b.x-Math.cos(b.yaw)*2.65,z:b.z+Math.sin(b.yaw)*2.65}];const spot=candidates.find(p=>!isBlocked(p.x,p.z,allObstacles(),.6));if(!spot){status('Não há espaço livre para levantar neste momento.');return;}avatar.position.set(spot.x,0,spot.z);if(b.name==='Vaso sanitário'){b.occupant=null;avatar.pantsTarget=0;avatar.hygiene=null;}benchSeated=null;tour.stand();clearKeys();$('stand').hidden=true;avatar.legs.forEach(l=>{l.rotation.x=0;l.knee.rotation.x=0;});status('Você se levantou. Continue seu passeio.');return;}if(tour.seated===null)return;narration.stop();const r=rooms[tour.seated],spots=[r.seat.stand];if(r.readingBook)r.readingBook.visible=false;const spot=spots.find(p=>!isBlocked(p.x,p.z,allObstacles(),.6));if(!spot){status('Aguarde: não há espaço livre ao lado da cadeira.');return;}avatar.position.set(spot.x,0,spot.z);tour.stand();$('lesson').hidden=true;$('stand').hidden=true;document.body.classList.remove('seated');avatar.legs.forEach(l=>{l.rotation.x=0;l.knee.rotation.x=0;});status('Você se levantou. Vá até a porta e segure E para abrir e sair.');}
function seat(r){if(!tour.sit(r.id))return;clearKeys();autoWalk=null;avatar.position.set(r.seat.x,-.11,r.seat.z);avatar.rotation.y=r.theta+Math.PI;angle=r.theta;pitch=-.02;$('stand').hidden=false;document.body.classList.add('seated');$('lesson').hidden=true;lesson(r,'intro');}
function lesson(r,part){
 $('lesson').hidden=true; // nunca usar painel grande sobre os personagens
 const title=part==='intro'?'Vamos conhecer este espaço?':
  part==='participate'?'Como participar':
  part==='finish'?'Obrigado pela visita!':'O que acontece aqui?';
 const text=part==='intro'?'Seja bem-vindo! Conheça as atividades desta sala e escolha o que deseja saber.':
  part==='participate'?(descriptions[r.name].participate||'Consulte a equipe do GEPE para conhecer a programação atual.'):
  part==='finish'?'Você concluiu a apresentação. Pode se levantar e continuar o passeio.':
  descriptions[r.name].detail;
 const actions=part==='finish'?[['Levantar e continuar',stand]]:
  [['O que acontece aqui?',()=>lesson(r,'detail')],
   ['Como participar?',()=>lesson(r,'participate')],
   ['Pergunta da sala',()=>quiz(r)],
   ['Levantar',stand]];
 bottomMessage(r.name+' · '+title+' '+text,actions);
}
function quiz(r){
 $('lesson').hidden=true;
 const q=questionFor(r.name);
 const ask=prefix=>{
  bottomMessage((prefix||'')+q.prompt,
   q.answers.map((answer,i)=>[answer,()=>{
    if(i!==q.correct){ask('Vamos tentar novamente. ');return;}
    tour.finish();progress();
    bottomMessage('Muito bem! '+q.feedback,
      [['Levantar e continuar',stand]]);
   }]).concat([['Sair da pergunta',()=>lesson(r,'intro')]]));
 };
 ask('');
}
function beginDoorWalk(r,enter){clearKeys();r.insideClose=false;r.pendingClose=false;pitch=-.04;const stage=r.toWorld(.1,enter?-.85:.85);const path=createNavigator(solids.filter(o=>o.kind!=='person'),{radius:.58}).path(avatar.position,stage);if(!path.length){status('Afaste-se um pouco da porta e tente novamente.');return;}autoWalk={r,enter,phase:'stage',waitDoor:false,target:path.shift(),waypoints:path};status('Aproximando-se da maçaneta…');for(const n of socials){if(['seated','toiletUse','toiletPaper','toiletClean','toiletReady','toiletLower','washing'].includes(n.state)||Math.hypot(n.host.position.x-r.doorX,n.host.position.z-r.doorZ)>4.2)continue;const local=worldToLocal(r,n.host.position),v=local.v>0?4:-3.8;const candidates=[r.toWorld(2,v),r.toWorld(-2,v)];const spot=candidates.find(q=>!isBlocked(q.x,q.z,solids.filter(o=>o!==n.collider&&o.kind!=='person'),.58));if(spot){n.yieldResume={state:n.state,goal:n.goal};n.yieldRoom=r;socialRoute(n,spot,'yield');}}}
function faceDoor(g,r){const q=r.toWorld(.55,0);g.rotation.y=Math.atan2(q.x-g.position.x,q.z-g.position.z);if(g===avatar){const desired=g.rotation.y-Math.PI;angle+=Math.atan2(Math.sin(desired-angle),Math.cos(desired-angle))*.2;}}
function doorHand(g,amount){g.arms[1].rotation.x=-1.28*amount;g.arms[1].rotation.z=-.12*amount;}
function advanceWalk(dt){if(!autoWalk)return;const trip=autoWalk,r=trip.r;
 if(trip.phase==='reach'){faceDoor(avatar,r);trip.elapsed+=dt;trip.reach=Math.sin(Math.min(1,trip.elapsed/.55)*Math.PI/2);doorHand(avatar,trip.reach);if(trip.elapsed>=.55){trip.reach=0;if(trip.enter){trip.phase='cross';trip.target=r.toWorld(0,ENTRY_CLEARANCE);trip.waitDoor=true;r.doorTarget=Math.PI/2;}else{trip.phase='retreat';trip.target=r.toWorld(0,ENTRY_CLEARANCE);}}return;}
 if(trip.waitDoor&&r.doorAngle<1.54){faceDoor(avatar,r);return;}trip.waitDoor=false;
 const goal=trip.target,dx=goal.x-avatar.position.x,dz=goal.z-avatar.position.z,len=Math.hypot(dx,dz);
 if(len<.09){if(trip.waypoints?.length)trip.target=trip.waypoints.shift();else if(trip.phase==='stage'){trip.phase='reach';trip.elapsed=0;faceDoor(avatar,r);}else if(trip.phase==='retreat'){trip.phase='cross';trip.target=r.toWorld(0,-ENTRY_CLEARANCE);trip.waitDoor=true;r.doorTarget=Math.PI/2;}else{autoWalk=null;status('Passagem concluída. Continue sua visita.');}return;}
 const speed=Math.min(3.2*dt,len);movePlayer(dx/len*speed,dz/len*speed,allObstacles());if(trip.phase==='retreat')faceDoor(avatar,r);else{avatar.rotation.y=Math.atan2(dx,dz);const desired=avatar.rotation.y-Math.PI;angle+=Math.atan2(Math.sin(desired-angle),Math.cos(desired-angle))*.22;}}

function interact(){if(driving?.active){driving.exit();return;}if(tributeActive())return;if(slidesOpen)return;if($('welcome').open||$('conversation').open)return;if(benchSeated?.name==='Vaso sanitário'){toiletAction();return;}if(tour.seated!==null){stand();return;}if(!nearest)return;const {r,type}=nearest;if(type==='drive'){driving.enter(r);return;}if(type==='garden'){r.run();return;}if(type==='offer-fruit'){offerFruit(r);return;}if(type==='paper')askPaper(r);if(type==='trash')disposePaper();if(type==='pickup')takeDropped(r);if(type==='handshake')greetHamilton(r);if(type==='sink')washHands(r,avatar);if(type==='books')bookShelf(r);if(type==='read')readBook(r);if(type==='bench'){if(r.name==='Vaso sanitário')toiletDialog(r);else sitBench(r);}if(type==='door'||type==='host'||type==='enter'||type==='exit'||type==='bath')return;if(type==='presentation')startPresentation(r);if(type==='seat')seat(r);if(type==='info'){tour.completed.add(r.id);progress();openDialog(r,'Orientação',descriptions[r.name].detail,[['Continuar',()=>{},true]]);}}
rooms.forEach(r=>{const btn=document.createElement('button');btn.innerHTML=`<span class="dot" style="background:${r.color}"></span><b>${r.name}</b><em>↗</em>`;btn.onclick=()=>{if(driving?.active){status('Saia do carro para escolher uma sala.');return;}if(currentRoom||tour.seated!==null||autoWalk){status('Saia da sala pela porta antes de escolher outro espaço.');return;}const p=r.toWorld(0,-2.5);avatar.position.set(p.x,0,p.z);angle=r.theta;avatar.rotation.y=r.theta+Math.PI;clearKeys();$('mapDialog').close();status('Aproxime-se da porta e segure E para abrir. Você decide se entra.');};r.btn=btn;$('rooms').append(btn);});progress();
function selectCamera(value){
 mode=value;$('cameraMode').value=value;$('crosshair').hidden=mode!=='first';
 // Em primeira pessoa, mostrar o corpo real do Aislan (incluindo os braços
 // articulados e pernas), mas ocultar apenas a cabeça para a câmera não ficar
 // dentro do cabelo/rosto. Ao voltar a terceira pessoa, restaurar tudo.
 avatar.visible=true;
 if(avatar.portraitHead)avatar.portraitHead.visible=mode!=='first';
 if(mode==='first'&&avatar.portraitHead)avatar.portraitHead.visible=false;
 camera.fov=mode==='first'?79:mode==='overview'?48:58;
 camera.updateProjectionMatrix();
}
$('cameraMode').onchange=e=>selectCamera(e.target.value);$('settingsToggle').onclick=()=>{$('cameraControls').hidden=!$('cameraControls').hidden;};$('walkSeat').onclick=()=>{if(currentRoom?.presentationPoint){autoWalk={r:currentRoom,target:{...currentRoom.presentationPoint}};clearKeys();return;}if(!currentRoom?.seat||tour.seated!==null)return;const nearDoor=Math.hypot(avatar.position.x-currentRoom.doorX,avatar.position.z-currentRoom.doorZ)<3;autoWalk={r:currentRoom,target:nearDoor?{...currentRoom.seat.stand}:currentRoom.toWorld(0,1.8)};clearKeys();status(nearDoor?'Caminhando até a cadeira. Use as setas para cancelar.':'Caminhando até a porta. Use as setas para cancelar.');};$('interact').onpointerdown=()=>{if(doorInReach())keys.e=true;};
$('interact').onpointerup=$('interact').onpointercancel=()=>{keys.e=false;};
$('interact').onclick=()=>{if(!doorInReach())interact();};$('stand').onclick=stand;$('start').onclick=()=>{menuActive=false;document.body.classList.remove('menu-open');$('welcome').close();status('Aproxime-se da porta e segure E para abrir. Depois, entre se desejar.');};$('help').onclick=showMenu;$('home').onclick=()=>{if(driving?.active){status('Saia do carro para voltar à recepção.');return;}if(currentRoom||tour.seated!==null){status('Levante-se e saia pela porta antes de voltar à recepção.');return;}avatar.position.set(23,0,42);angle=.25;$('mapDialog').close();clearKeys();};$('conversation').addEventListener('cancel',()=>{activeDialog=null;narration.stop();clearKeys();});
function keydown(e){if(slidesOpen)return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if($('welcome').open||$('conversation').open)return;if(driving?.active){if(k==='e'&&!e.repeat)driving.exit();else keys[k]=true;e.preventDefault();return;}if(k==='m'&&!e.repeat){toggleMap();return;}if($('mapDialog').open)return;
 if(!e.repeat&&hudActions){
   if(k==='e'||/^[1-9]$/.test(k)){
     if(runHudAction(k==='e'?0:Number(k)-1)){e.preventDefault();return;}
   }
   if(k==='escape'){status('Opção cancelada. Continue o passeio.');return;}
 }
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&hudActions){
   hudActions=null;$('objective').hidden=true;
 }
 if(!e.repeat){if(k==='e'&&!doorInReach())interact();if(k==='q')stand();if(k==='r')dropPaper();if(k==='c')selectCamera(['near','first','overview'][(['near','first','overview'].indexOf(mode)+1)%3]);}if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))autoWalk=null;keys[k]=true;}
addEventListener('keydown',keydown);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',clearKeys);
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true;};b.onpointerup=b.onpointercancel=()=>keys[b.dataset.key]=false;}
renderer.domElement.onpointerdown=e=>{drag=true;pressX=e.clientX;pressY=e.clientY;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);};renderer.domElement.onpointermove=e=>{if(!drag)return;if(driving?.active){driving.orbit(-(e.clientX-lastX)*.006,(e.clientY-lastY)*.004);lastX=e.clientX;lastY=e.clientY;return;}if(tributeActive()&&(e.buttons===2||e.shiftKey)){const scale=.009*memorial.zoom;memorial.pan.x-=Math.cos(angle)*(e.clientX-lastX)*scale;memorial.pan.z+=Math.sin(angle)*(e.clientX-lastX)*scale;memorial.pan.x-=Math.sin(angle)*(e.clientY-lastY)*scale;memorial.pan.z-=Math.cos(angle)*(e.clientY-lastY)*scale;lastX=e.clientX;lastY=e.clientY;return;}angle-=(e.clientX-lastX)*.006;pitch=T.MathUtils.clamp(pitch-(e.clientY-lastY)*.004,-1.47,.67);lastX=e.clientX;lastY=e.clientY;};renderer.domElement.onpointerup=e=>{drag=false;if(currentRoom?.screenButton&&Math.hypot(e.clientX-pressX,e.clientY-pressY)<8){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);if(ray.intersectObject(currentRoom.screenButton).length)startPresentation(currentRoom);}};renderer.domElement.onpointercancel=()=>drag=false;
renderer.domElement.oncontextmenu=e=>e.preventDefault();let pinchSpan=0;renderer.domElement.addEventListener('touchmove',e=>{if((!tributeActive()&&!driving?.active)||e.touches.length!==2){pinchSpan=0;return;}const [a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(driving?.active){if(pinchSpan&&d>0)driving.zoom((pinchSpan-d)*.025);pinchSpan=d;e.preventDefault();return;}if(pinchSpan&&d>0)memorial.zoom=T.MathUtils.clamp(memorial.zoom*pinchSpan/d,1.1,11);pinchSpan=d;e.preventDefault();},{passive:false});renderer.domElement.addEventListener('touchend',()=>pinchSpan=0);renderer.domElement.onwheel=e=>{e.preventDefault();if(driving?.active){driving.zoom(e.deltaY*.008);return;}if(tributeActive()){memorial.zoom=T.MathUtils.clamp(memorial.zoom+e.deltaY*.006,1.1,11);return;}pitch=T.MathUtils.clamp(pitch-e.deltaY*.001,-1.47,.67);};
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();selectCamera('first');
// A geometria da folha gira com a porta; a colisão usa o segmento
// físico da dobradiça até a extremidade (e não uma caixa aproximada).
function doorLeafShape(r,angle){
 const ax=r.hinge.position.x,az=r.hinge.position.z;
 const bx=ax+Math.cos(r.theta+angle)*doorWidth;
 const bz=az-Math.sin(r.theta+angle)*doorWidth;
 return {kind:'door',doorAx:ax,doorAz:az,doorBx:bx,doorBz:bz,
  doorHalfThickness:.11,
  x:(ax+bx)/2,z:(az+bz)/2,w:Math.abs(bx-ax)+.22,
  d:Math.abs(bz-az)+.22};
}
function distanceToDoorLeaf(pos,leaf){
 const vx=leaf.doorBx-leaf.doorAx,vz=leaf.doorBz-leaf.doorAz;
 const t=T.MathUtils.clamp(((pos.x-leaf.doorAx)*vx+(pos.z-leaf.doorAz)*vz)/
   Math.max(1e-8,vx*vx+vz*vz),0,1);
 return Math.hypot(pos.x-leaf.doorAx-vx*t,pos.z-leaf.doorAz-vz*t);
}
function syncDoorCollision(r){Object.assign(r.doorCollider,doorLeafShape(r,r.doorAngle));}
rooms.forEach(syncDoorCollision);
function updateDoors(dt){rooms.forEach(r=>{
 const local=worldToLocal(r,avatar.position);
 if(autoWalk?.r!==r&&r.insideClose&&clearOfDoorSwing(local)&&!(keys.e&&heldDoor===r)&&playTime>=(r.playerHoldOpenUntil||0)){r.doorTarget=0;r.insideClose=false;}
 if(autoWalk?.r!==r&&r.pendingClose&&local.v< -1.2){tour.leave(r.id);if(playTime>=(r.playerHoldOpenUntil||0))r.doorTarget=0;r.pendingClose=false;}
 const npcPassing=!!r.npcDoorOwner||socials.some(n=>n.travelRoom===r&&['enter','exit'].includes(n.state)&&Math.hypot(n.host.position.x-r.doorX,n.host.position.z-r.doorZ)<2.6);
 const crossing=autoWalk?.r===r&&autoWalk.phase==='cross';
 const nearSweep=pos=>{const q=worldToLocal(r,pos);return Math.abs(q.u)<1.5&&q.v>-.8&&q.v<2.35;};
 const occupied=nearSweep(avatar.position)||socials.some(n=>nearSweep(n.host.position));
 if(npcPassing||crossing||occupied)r.lastDoorBusy=playTime;
 const playerDoorHold=playTime<(r.playerHoldOpenUntil||0);
 // A abertura solicitada pelo jogador tem prioridade; NPCs aguardam
 // a passagem terminar antes de assumir a porta.
 let target=(playerDoorHold||npcPassing||crossing)?Math.PI/2:r.doorTarget;
 // Só fecha quando ninguém está atravessando e o arco da porta está livre.
 if(!npcPassing&&!crossing&&!occupied&&!playerDoorHold&&Math.abs(target)>.03&&playTime-(r.lastDoorBusy??-10)>.65){r.doorTarget=0;target=0;}
 if(target===0&&occupied&&Math.abs(r.doorAngle)>.03)target=r.doorAngle;
 const previous=r.doorAngle;let proposed=T.MathUtils.damp(previous,target,8,dt);
 // Não girar a folha PARA DENTRO de qualquer personagem, mesmo segurando E.
   // Uma aproximação que afaste a folha é permitida, mas nunca atravessá-la.
   const beforeLeaf=doorLeafShape(r,previous);
   const people=[avatar.position,...socials.map(n=>n.host.position)];
   // Testar a varredura inteira, não só a posição final: um único frame
   // nunca pode atravessar o corpo durante o giro rápido da porta.
   const collides=people.some((pos,i)=>{
     const prev=distanceToDoorLeaf(pos,beforeLeaf);
     const radius=i===0?.68:.61;
     let last=prev;
     const slices=Math.max(2,Math.ceil(Math.abs(proposed-previous)/.10));
     for(let step=1;step<=slices;step++){
       const angle=previous+(proposed-previous)*step/slices;
       const next=distanceToDoorLeaf(pos,doorLeafShape(r,angle));
       if(next<radius&&next<last-.0002)return true;
       last=next;
     }
     return false;
   });
   if(collides){
     // Manter o último ângulo livre; orientar Aislan a dar espaço ao giro.
     if(playerDoorHold&&playTime-(r.lastBlockedNotice??-10)>3.5){
       const localPlayer=worldToLocal(r,avatar.position);
       if(Math.abs(localPlayer.u)<2.15&&Math.abs(localPlayer.v)<2.2){
         status('Afaste-se um pouco da folha da porta e segure E novamente.');
         r.lastBlockedNotice=playTime;
       }
     }
     proposed=previous;
   }
 r.doorAngle=proposed;r.hinge.rotation.y=r.theta+r.doorAngle;
 syncDoorCollision(r);
});}
function availableAction(){if(driving?.active)return {r:driving.active,type:'drive-exit',label:'E · Sair do carro'};
 if(driving&&!currentRoom&&tour.seated===null&&!autoWalk&&!holdingPaper&&!heldBook&&!garden.tool&&!garden.fruit){const car=driving.nearby();if(car)return {r:car,type:'drive',label:'E · Dirigir '+car.name};}
 if(tributeActive())return null;if(benchSeated?.name==='Vaso sanitário')return {r:benchSeated,type:'hygiene',label:avatar.hygiene==='done'?'E · Levantar':avatar.hygiene==='cleaning'?'Fazendo a higiene…':holdingPaper?'E · Limpar-se':'E · Pegar papel'};if(tour.seated!==null||autoWalk)return null;const a=avatar.position;if((!currentRoom||currentRoom.name==='ESDE 3')&&!holdingPaper&&!heldBook){if(garden.fruit&&!garden.busy){const near=receptionLabels.filter(n=>n===esdeSpeaker&&n.rise>.72).sort((x,y)=>Math.hypot(a.x-x.host.position.x,a.z-x.host.position.z)-Math.hypot(a.x-y.host.position.x,a.z-y.host.position.z))[0];if(near)return {r:near,type:'offer-fruit',label:'E · Oferecer fruta a '+near.name};}const ga=!currentRoom&&garden.action();if(ga)return {r:ga,type:'garden',label:ga.label};}if(currentRoom?.name==='Livraria'){const local=worldToLocal(currentRoom,a);if(local.v>7.1)return {r:currentRoom,type:'books',label:heldBook?'E · Devolver livro':'E · Escolher livro'};if(heldBook&&Math.hypot(a.x-currentRoom.seat.x,a.z-currentRoom.seat.z)<2)return {r:currentRoom,type:'read',label:'E · Sentar e ler'};}if(currentRoom?.sink&&Math.hypot(a.x-currentRoom.sink.stand.x,a.z-currentRoom.sink.stand.z)<1.2)return {r:currentRoom.sink,type:'sink',label:'E · Abrir torneira / lavar mãos'};for(const b of bins)if(holdingPaper&&Math.hypot(a.x-b.x,a.z-b.z)<2)return {r:b,type:'trash',label:'E · Jogar papel na lixeira'};for(const d of droppedPapers)if(!holdingPaper&&a.distanceTo(d.mesh.position)<2)return {r:d,type:'pickup',label:'E · Recolher papel'};for(const n of receptionLabels)if(n===esdeSpeaker&&n.name==='Hamilton'&&n.rise>.72&&Math.abs(worldToLocal(n.r,a).u)>1.6)return {r:n,type:'handshake',label:'E · Cumprimentar Hamilton'};for(const roll of paperRolls)if(!holdingPaper&&a.distanceTo(roll.mesh.position)<1.75)return {r:roll,type:'paper',label:'E · Pegar papel'};if(currentRoom){const r=currentRoom;for(const seat of r.toilets||[]){if(Math.hypot(a.x-seat.x,a.z-seat.z)<1.9)return {r:seat,type:'bench',label:seat.occupant?'Vaso ocupado':'E · Usar vaso sanitário'};}const distDoor=Math.hypot(a.x-r.doorX,a.z-r.doorZ);if(distDoor<2.7)return {r,type:'door',label:'Segure E · Abrir porta'};if(r.presentationPoint&&Math.hypot(a.x-r.presentationPoint.x,a.z-r.presentationPoint.z)<4)return {r,type:'presentation',label:'E · Iniciar apresentação'};if(r.seat&&Math.hypot(a.x-r.seat.x,a.z-r.seat.z)<2.1)return {r,type:'seat',label:'E · Sentar e conversar'};if(!r.seat&&!r.presentationPoint)return {r,type:'info',label:'E · Conhecer o espaço'};return null;}for(const b of benches){if(Math.hypot(a.x-b.x,a.z-b.z)<2.4)return {r:b,type:'bench',label:'E · Sentar no banco'};}let best=null,dist=3.5;for(const r of rooms){const p=r.toWorld(0,-1.2),d=Math.hypot(a.x-p.x,a.z-p.z);if(d<dist&&worldToLocal(r,a).v<=.1){dist=d;best={r,type:'door',label:'Segure E · Abrir porta'};}}return best;}
function updateRoom(){const next=insideRoom(avatar.position);if(currentRoom&&(!next||next.id!==currentRoom.id)){if(currentRoom.apparition){currentRoom.apparition.visible=false;currentRoom.enteredAt=null;}currentRoom.pendingClose=true;currentRoom.insideClose=false;pitch=-.04;status('Você saiu da sala. Continue pelo corredor.');}if(next&&(!currentRoom||next.id!==currentRoom.id)){next.insideClose=true;if(next.apparition)next.enteredAt=playTime;status(next.presentationPoint?'Caminhe até o telão para iniciar a apresentação.':next.seat?'Encontre a cadeira dourada. Aproxime-se e pressione E para sentar.':'Explore o espaço e pressione E para ler a orientação.');}currentRoom=next;for(const room of rooms)if(room.doorLabel)room.doorLabel.visible=room!==currentRoom;// Banheiros tinham luz adicional excessiva (28) e o branco estourava.
 // Luz difusa suave, sem alterar os ambientes vizinhos quando sair.
 const inBath=!!next?.bath;
 roomLamp.intensity=inBath?2.2:next&&next.name!=='GEM'?28:0;
 ambient.intensity=inBath?1.15:2.2;
 sun.intensity=inBath?.95:2;
 if(next)roomLamp.position.set(next.center.x,2.72,next.center.z);
 soundtrack.setRoom(next?.name);}
const raycaster=new T.Raycaster();
// Obstáculos visuais que NÃO podem ser atravessados pela câmera.
// Inclui todas as portas, inclusive a mais próxima do jogador.
const cameraBlockers=[...wallVisuals.map(w=>w.mesh),...rooms.map(r=>r.door),...roofs];
function keepCameraInClearSpace(target,wanted){
 const v=wanted.clone().sub(target),len=v.length();
 if(len<.001)return wanted;
 v.normalize();
 raycaster.set(target,v);raycaster.far=len;
 const hits=raycaster.intersectObjects(cameraBlockers,true);
 if(hits.length){
   const safe=Math.max(.15,Math.min(len,hits[0].distance-.22));
   wanted.copy(target).addScaledVector(v,safe);
 }
 return wanted;
}
function updateCamera(dt){if(driving?.active){driving.view(dt);return;}const pos=avatar.position;const eye=pos.clone().add(new T.Vector3(0,tour.seated===null?1.78:1.51,0));
 if(mode==='first'){
   // PONTO DE VISTA DOS OLHOS, À FRENTE DA CAMISA E DO ROSTO.
   // Em vista de cima, a blusa branca aparece ABAIXO da câmera,
   // seguida por braços, pernas e tênis, sem enxergar as costas.
   // Frente do avatar = (-sin(angle), -cos(angle)).
   const preferredFront=tour.seated===null?.42:.36;
   // Deslocamento curto e progressivo: nenhuma parte da câmera atravessa
   // a parede nem a folha da porta ao girar em primeira pessoa.
   const walls=solids.filter(o=>o.kind==='wall'||o.kind==='door');
   let front=0;
   for(let d=.045;d<=preferredFront+.001;d+=.045){
     const advance=Math.min(d,preferredFront);
     if(isBlocked(pos.x-Math.sin(angle)*advance,
       pos.z-Math.cos(angle)*advance,walls,.17))break;
     front=advance;
   }
   eye.x-=Math.sin(angle)*front;
   eye.z-=Math.cos(angle)*front;
   if(tour.seated===null)eye.y+=Math.sin(walk*2)*(avatar.sprinting?.012:.005);
   camera.position.copy(eye);
   // Pitch real: multiplicar o deslocamento horizontal por cos(pitch),
   // senão o ângulo máximo de olhar para baixo fica limitado a 45 graus.
   const horizontal=Math.cos(pitch)*10;
   camera.lookAt(eye.x-Math.sin(angle)*horizontal,
     eye.y+Math.sin(pitch)*10,
     eye.z-Math.cos(angle)*horizontal);
 }
 else if(mode==='overview'){const dist=48,target=new T.Vector3(1,0,5);camera.position.lerp(new T.Vector3(target.x+Math.sin(angle)*dist,target.y+56,target.z+Math.cos(angle)*dist),1-Math.exp(-8*dt));camera.lookAt(target);}
 else{
   const seated=tour.seated!==null;
   const dist=currentRoom?2:seated?5:6;
   const target=pos.clone().add(new T.Vector3(0,1.3,0));
   const wanted=new T.Vector3(
     target.x+Math.sin(angle)*dist,
     Math.min(2.75,target.y+.8-pitch*.4),
     target.z+Math.cos(angle)*dist);
   // A câmera não pode atravessar parede/porta ao girar ou interpolar.
   keepCameraInClearSpace(target,wanted);
   camera.position.lerp(wanted,1-Math.exp(-14*dt));
   keepCameraInClearSpace(target,camera.position);
   camera.lookAt(target);
 }
 // In overview only, lower visual opacity of the current room's walls; collisions remain intact.
 // Paredes e telhados já estão configurados na criação: não modificar centenas de materiais a cada quadro.
}
const memorial={phase:'waiting',t:0};
function tributeActive(){return !['waiting','done'].includes(memorial.phase);}
function tributeApplause(r,g,dt){
 const m=memorial;
 if(!m.audience){m.audience=[...r.audience.filter(o=>o!==g),...r.hosts,avatar].map(o=>({o,p:o.position.clone(),yaw:o.rotation.y,legs:o.legs.map(l=>[l.rotation.x,l.knee.rotation.x,l.knee.scale.y]),arms:o.arms.map(a=>a.rotation.clone())}));m.clapTime=0;}
 m.clapTime+=dt;if(m.phase==='wave'&&!m.applauseStarted){soundtrack.applaud();m.applauseStarted=true;}const k=Math.min(1,m.clapTime/.75);
 m.audience.forEach(({o,p,yaw,legs},idx)=>{const host=r.hosts.includes(o),player=o===avatar;
 if(!player){o.position.set(p.x+Math.sin(yaw)*.43*k,p.y*(1-k)+(host?.4:0)*k,p.z+Math.cos(yaw)*.43*k);}
 o.rotation.y=Math.atan2(g.position.x-o.position.x,g.position.z-o.position.z);
 o.legs.forEach((l,i)=>{l.rotation.x=legs[i][0]*(1-k);l.knee.rotation.x=legs[i][1]*(1-k);l.knee.scale.y=1+(legs[i][2]-1)*(1-k);});
 const beat=(1+Math.cos(m.clapTime*(9.5+idx*.13)+idx*.65))/2;
 o.arms.forEach((arm,i)=>{arm.rotation.set(-1.06,0,(i?-1:1)*(.09+.44*(1-beat))*k);});
 const e=o.expressionParts;if(e){e.open.visible=false;e.closed.visible=true;e.corners.visible=true;}
 });}
function endApplause(){soundtrack.stopApplause();memorial.applauseStarted=false;for(const v of memorial.audience||[]){const o=v.o;o.position.copy(v.p);o.rotation.y=v.yaw;o.legs.forEach((l,i)=>{[l.rotation.x,l.knee.rotation.x,l.knee.scale.y]=v.legs[i]});o.arms.forEach((a,i)=>a.rotation.copy(v.arms[i]));}memorial.audience=null;}
function updateTribute(dt){
 const m=memorial;if(m.phase==='done'||menuActive||slidesOpen)return;
 const r=currentRoom;if(r?.name!=='ESDE 3')return;
 const g=r.audience[6],p=g.position,a=avatar.position,point=(u,v,h)=>{const q=r.toWorld(u,v);return new T.Vector3(q.x,h,q.z);};
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
 // Mover o GLB por fase preservando abraço, caminhada, aceno e despedida.
 let stair=null;
 const face=(obj,target)=>{obj.rotation.y=Math.atan2(target.x-obj.position.x,target.z-obj.position.z);};
 const next=phase=>{m.phase=phase;m.t=0;m.from=p.clone();m.route=null;};
 if(m.phase==='waiting'){
  g.arms.forEach((arm,i)=>{arm.rotation.x=i?-.80:-.96;});
  if(autoWalk||tour.seated!==null||Math.hypot(p.x-a.x,p.z-a.z)>1.75||$('mapDialog').open){g.memorialPose?.('waiting',0,dt);return;}
  m.mode=mode;m.angle=angle;m.pitch=pitch;m.home=p.clone();m.seatYaw=g.rotation.y;
  const delta=a.clone().sub(p);delta.y=0;if(delta.lengthSq()<.01)return;delta.normalize();
  m.hug=a.clone().addScaledVector(delta,-.49);m.hug.y=0;clearKeys();selectCamera('near');angle=Math.atan2(delta.x,delta.z)+Math.PI*.73;pitch=.15;m.zoom=3.7;m.pan=new T.Vector3();soundtrack.setTributeQuiet(true);next('rise');
 }
 m.t+=dt;const t=m.t;
 if(m.phase==='rise'){
   // Primeiro levantar da cadeira, sem deslizar pelo chão.
   const k=ease((t-.23)/1.39),advance=g.memorialAdvance?.(k)??(.58*k);
   p.set(m.home.x+Math.sin(m.seatYaw)*advance,m.home.y*(1-k),m.home.z+Math.cos(m.seatYaw)*advance);
   face(avatar,p);
   for(const leg of g.legs){leg.rotation.x=-(1-k)*Math.PI/2;leg.knee.rotation.x=-leg.rotation.x;leg.knee.scale.y=1+.55*(1-k);}
   if(t>=1.65){
    const direction=a.clone().sub(p);direction.y=0;
    if(direction.lengthSq()<.0001)direction.set(Math.sin(m.seatYaw),0,Math.cos(m.seatYaw));
    direction.normalize();
    const chairs=solids.filter(o=>o.room===r.id&&o.kind==='chair');
    const seated=r.audience.filter(o=>o!==g);
    const blocked=(x,z)=>isBlocked(x,z,chairs,.24)||seated.some(o=>Math.hypot(o.position.x-x,o.position.z-z)<.62);
    const plan=directAscent(p,a,direction,r.d-2.65-approachGap,r.w/2-.94,
      q=>worldToLocal(r,q),point,blocked);
    m.hug.copy(plan.hug);m.hugYaw=plan.yaw;m.stairLane=plan.lane;g.memorialHugSide=plan.side;
    next('approach');
   }
  }
  else if(m.phase==='approach'){
   // Só agora caminha até Aislan com passada e joelhos articulados.
   const k=ease(t/1.35);p.lerpVectors(m.from,m.hug,k);const yaw=m.hugYaw;g.rotation.y=m.seatYaw+Math.atan2(Math.sin(yaw-m.seatYaw),Math.cos(yaw-m.seatYaw))*ease(t/.65);
   if(t>=1.35){p.copy(m.hug);next('hug');}
  }
 else if(m.phase==='hug'){
   // Abraço mútuo: acessórios já ocultos no memorialPose('hug').
   g.rotation.y=m.hugYaw;avatar.rotation.y=m.hugYaw+Math.PI;
   avatar.arms.forEach((arm,i)=>{
     arm.rotation.x=-1.13;
     arm.rotation.z=(i?1:-1)*.38;
   });
   g.arms.forEach((arm,i)=>{
     arm.rotation.x=-.62;
     arm.rotation.z=(i?1:-1)*.32;
   });
   if(t>=3.35)next('aisle');
 }
 else if(m.phase==='step'){
  const edge=r.d-2.65;
  const start=point(m.stairLane,edge-approachGap,0),end=point(m.stairLane,edge+landingGap,.4);
  const yaw=Math.atan2(end.x-start.x,end.z-start.z);
  g.rotation.y=m.stepYaw+Math.atan2(Math.sin(yaw-m.stepYaw),Math.cos(yaw-m.stepYaw))*ease(t/.48);
  const u=Math.min(1,Math.max(0,(t-.50)/2.1));stair=stairPose(u);
  p.lerpVectors(start,end,stair.body/(approachGap+landingGap));p.y=stair.height;
  if(u>=1){p.copy(end);next('center');}
 }
 else if(['aisle','center'].includes(m.phase)){
 const dest=m.phase==='aisle'?point(m.stairLane,r.d-2.65-approachGap,0):point(0,12.65,.4);
 if(!m.route){
  m.route=straightWalk(m.from,dest);
  m.pace=walkingPace(m.route.length);
  m.initialYaw=g.rotation.y;
  const first=m.route.at(Math.min(1,.18/Math.max(.001,m.route.length)),new T.Vector3());
  const direction=m.route.length>.015?Math.atan2(first.x-p.x,first.z-p.z):g.rotation.y;
  m.turn=Math.atan2(Math.sin(direction-m.initialYaw),Math.cos(direction-m.initialYaw));
  m.turnTime=.16+Math.abs(m.turn)/2.6;
  m.walkDuration=m.turnTime+m.pace.duration;
 }
 const u=m.pace.progress(t-m.turnTime);m.route.at(u,p);
 const look=m.route.at(Math.min(1,u+.025),new T.Vector3());
 if(t<=m.turnTime){g.rotation.y=m.initialYaw+m.turn*ease(t/m.turnTime);}
 else if(Math.hypot(look.x-p.x,look.z-p.z)>.001){
  const yaw=Math.atan2(look.x-p.x,look.z-p.z);g.rotation.y+=Math.atan2(Math.sin(yaw-g.rotation.y),Math.cos(yaw-g.rotation.y))*(1-Math.exp(-6*dt));
 }
 for(let i=0;i<2;i++){g.legs[i].rotation.x=Math.sin(t*8+i*Math.PI)*.32;g.legs[i].knee.rotation.x=Math.max(0,-g.legs[i].rotation.x);g.arms[i].rotation.x=-g.legs[i].rotation.x*.7;}
 if(t>=m.walkDuration){m.route.at(1,p);m.stepYaw=g.rotation.y;next(m.phase==='aisle'?'step':'wave');}}
 else{
   // No palco, girar de frente para a turma, sem prender a câmera.
   const viewers=r.audience.filter(o=>o!==g);
   const targetView=new T.Vector3();for(const o of viewers)targetView.add(o.position);
   if(viewers.length){targetView.multiplyScalar(1/viewers.length);
     const desired=Math.atan2(targetView.x-p.x,targetView.z-p.z);
     g.rotation.y+=Math.atan2(Math.sin(desired-g.rotation.y),Math.cos(desired-g.rotation.y))*Math.min(1,dt*4.5);
   }
   g.legs.forEach(l=>{l.rotation.x=l.knee.rotation.x=0;});
 g.arms.forEach((arm,i)=>{arm.rotation.x=i?-.70:-.06;arm.rotation.z=i?.12+.06*Math.sin(t*4.5):0;});
 g.expressionParts.closed.visible=true;g.expressionParts.open.visible=false;g.expressionParts.corners.visible=true;
 if(m.phase==='wave'&&t>=5){m.materials=[];const clones=new Map();g.traverse(o=>{if(!o.isMesh)return;let mat=clones.get(o.material);if(!mat){mat=o.material.clone();mat.transparent=true;clones.set(o.material,mat);m.materials.push(mat);}o.material=mat;});
 const beam=new T.Mesh(new T.CylinderGeometry(.23,.87,2.94,20,1,true),new T.MeshBasicMaterial({color:'#ffe5a3',transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));beam.position.copy(p);beam.position.y=1.91;scene.add(beam);m.beam=beam;beam.scale.y=.002;beam.position.y=3.38;m.stars=descendingStars(scene,p);m.starTime=0;if(compat){for(let j=0;j<9;j++){let w=.47+(8-j)*.15;const band=box(0,-1.31+j*.328,0,w,.328,w,'#ffe5a3',beam);band.material=beam.material;}}
 m.light=new T.PointLight('#ffdc91',0,5);m.light.position.copy(p);m.light.position.y=3.04;scene.add(m.light);
 const glow=box(p.x,.413,p.z,1.2,.012,1.2,'#ffda90');glow.material=beam.material.clone();m.glow=glow;next('light');}
 else if(['light','fade','after'].includes(m.phase)){const descentTime=2.4,u=Math.min(1,t/descentTime);
 const arrival=u*u*u*(10+u*(-15+6*u));
 const strength=m.phase==='light'?ease(u):m.phase==='fade'?1:1-ease(t/1.55);
 const reveal=m.phase==='light'?Math.max(.002,arrival):1;
 m.beam.scale.y=reveal;m.beam.position.y=3.38-1.47*reveal;
 m.starTime+=dt*.66;m.stars.update(m.starTime,reveal,strength,camera);
 m.light.intensity=4*strength;m.beam.material.opacity=.13*strength;m.glow.material.opacity=.30*strength;
 if(m.phase==='light'&&t>=descentTime)next('fade');else if(m.phase==='fade'){m.materials.forEach(mat=>mat.opacity=1-ease(t/2.8));if(t>=2.8){g.visible=false;next('after');}}
 else if(m.phase==='after'&&t>=1.55){m.stars.dispose();m.stars=null;for(const obj of [m.light,m.beam,m.glow]){scene.remove(obj);obj.geometry?.dispose();obj.material?.dispose();}endApplause();m.phase='done';selectCamera(m.mode);angle=m.angle;pitch=m.pitch;clearKeys();return;}}
 }
 g.memorialPose?.(m.phase,m.t||0,dt,stair);
 const near=['rise','hug'].includes(m.phase),focus=near?p.clone().lerp(a,.5):p.clone();focus.y=p.y+1.22;
 if(['wave','light','fade','after'].includes(m.phase))tributeApplause(r,g,dt);
 focus.add(m.pan);const q=worldToLocal(r,focus);const target=point(T.MathUtils.clamp(q.u,-r.w/2+.6,r.w/2-.6),T.MathUtils.clamp(q.v,.7,r.d-.7),focus.y);
 const cam=target.clone().add(new T.Vector3(Math.sin(angle)*m.zoom,Math.sin(pitch)*m.zoom+.25,Math.cos(angle)*m.zoom));cam.y=T.MathUtils.clamp(cam.y,.48,2.97);keepCameraInClearSpace(target,cam);camera.position.copy(cam);camera.lookAt(target);
}
let uiTime=0,mapUpdateTime=-1;function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.1),now=clock.elapsedTime;realGepe.update(dt);if(!menuActive&&!slidesOpen)playTime+=dt;atmosphere.update(playTime);for(const tree of realGepe.trees){tree.crown.rotation.z=Math.sin(playTime*.8+tree.phase)*.012;}updateAmenities(dt);holdDoorOpen(dt);updateDoors(dt);const before=avatar.position.clone();driving?.update(dt);
 if(!driving?.active&&!tributeActive()&&!slidesOpen&&!menuActive&&!toiletTransition&&now>=handshakeUntil&&tour.seated===null&&!$('welcome').open&&!$('conversation').open&&!$('mapDialog').open){if(autoWalk){advanceWalk(dt);}else{let dx=Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft)),dz=Number(!!(keys.s||keys.arrowdown))-Number(!!(keys.w||keys.arrowup));if(dx||dz){
 const n=Math.hypot(dx,dz);dx/=n;dz/=n;
 const running=!!keys.shift&&(!!keys.w||!!keys.arrowup);
 const speed=running?7.5:4.2;
 movePlayer((dx*Math.cos(angle)+dz*Math.sin(angle))*dt*speed,(-dx*Math.sin(angle)+dz*Math.cos(angle))*dt*speed,allObstacles());
}}}
 const dx=avatar.position.x-before.x,dz=avatar.position.z-before.z,moving=!driving?.active&&Math.hypot(dx,dz)>.0001;
 const sprinting=!!(moving&&!autoWalk&&tour.seated===null&&keys.shift&&(keys.w||keys.arrowup));
 avatar.sprinting=sprinting;
 if(moving){
  if(!autoWalk)avatar.rotation.y=Math.atan2(dx,dz);
  walk+=Math.hypot(dx,dz)*(sprinting?2.0:2.4);
 }
 if(mode==='first'&&!autoWalk)avatar.rotation.y=angle+Math.PI;
 avatar.arms.forEach((a,i)=>{
  const phase=walk+i*Math.PI;
  const angle=sprinting?Math.cos(phase)*.48:
    moving?Math.sin(phase)*.65:tour.seated!==null?-.25:Math.sin(now*1.8+i)*.035;
  a.rotation.x=T.MathUtils.damp(a.rotation.x,angle,12,dt);
  a.rotation.z=T.MathUtils.damp(a.rotation.z,sprinting?(i?.08:-.08):0,10,dt);
  const rig=avatar.sprintElbows?.[i];
  if(rig){
   rig.elbow.visible=sprinting;
   rig.elbow.rotation.x=sprinting?-.94-.09*Math.max(0,Math.cos(phase)):0;
   for(const part of rig.original)part.visible=!sprinting;
  }
 });
 avatar.legs.forEach((l,i)=>{
  const pose=runningPose(walk,i);
  l.position.y=T.MathUtils.damp(l.position.y,sprinting?.91:.91,13,dt);
  const hip=tour.seated!==null?-Math.PI/2:
    sprinting?pose.hip:
    moving?Math.sin(walk+(i+1)*Math.PI)*.5:0;
  l.rotation.x=T.MathUtils.damp(l.rotation.x,hip,sprinting?17:12,dt);
  const knee=tour.seated!==null?Math.PI/2:sprinting?pose.knee:0;
  l.knee.rotation.x=T.MathUtils.damp(l.knee.rotation.x,knee,16,dt);
  avatar.sprintFeet[i].rotation.x=T.MathUtils.damp(avatar.sprintFeet[i].rotation.x,sprinting?pose.ankle:0,16,dt);
 });
 // Movimento de corpo suave, sem levantar os pés exageradamente.
 // Não alterar altura física do personagem: preserva escadas e colisões.
 avatar.sprintDetails.visible=sprinting;
 sprintSweat.visible=sprinting;
 avatar.portraitHead.position.z=T.MathUtils.damp(avatar.portraitHead.position.z,sprinting?.055:0,8,dt);
 npcs.forEach((p,i)=>{p.arms[0].rotation.x=Math.sin(now*2+i)*.15;p.arms[1].rotation.z=Math.sin(now*1.4+i)*.12-.16;if(activeDialog?.host===p||currentRoom?.facilitator===p&&tour.seated!==null){p.arms[1].rotation.x=-.65+Math.sin(now*3)*.25;}else p.arms[1].rotation.x=Math.sin(now*1.7+i)*.1;});
 updateRoom();
 // Atualizar o desenho animado da TV e as brincadeiras do DIJ sem afetar outras salas.
 if(!menuActive&&!slidesOpen){const dij=rooms.find(r=>r.name==='DIJ')?.dij;
   if(dij)dij.update(playTime,dt);
 }
 nearest=availableAction();if(now-uiTime>.1){uiTime=now;const nearDoor=currentRoom&&Math.hypot(avatar.position.x-currentRoom.doorX,avatar.position.z-currentRoom.doorZ)<3;const nearSeat=currentRoom?.seat&&Math.hypot(avatar.position.x-currentRoom.seat.stand.x,avatar.position.z-currentRoom.seat.stand.z)<1.2;$('walkSeat').textContent=currentRoom?.presentationPoint?'Ir até o telão →':nearDoor?'Ir até a cadeira →':'Ir até a porta →';$('walkSeat').hidden=!((currentRoom?.presentationPoint||currentRoom?.seat&&(nearDoor||nearSeat))&&tour.seated===null&&!autoWalk);if(currentRoom?.bath||benchSeated?.name==='Vaso sanitário'||toiletTransition){$('objective').hidden=true;}
 $('prompt').hidden=!nearest||!!hudActions;if(nearest){$('promptText').textContent=nearest.type==='hygiene'?hygieneHint():nearest.r.name;$('interact').textContent=nearest.label;}$('location').textContent='⌖ '+(currentRoom?currentRoom.name:avatar.position.y>1?'Escada / mezanino':'Pátio e circulação · GEPE');rooms.forEach(r=>{r.btn.classList.toggle('active',currentRoom?.id===r.id);r.btn.disabled=!!currentRoom||tour.seated!==null||!!autoWalk;});}
 animateFountain(now);updateBirds(dt);if(!menuActive&&!slidesOpen){garden.update(dt,!!currentRoom);streetLife.update(dt,playTime);urbanLife.update(dt,playTime);soundtrack.update({listener:avatar.position,pets:urbanLife.life,vehicles:streetLife.vehicles,planes:urbanLife.airplanes,now:playTime,indoors:!!currentRoom,allowKidsVoices:!narration.speaking,birdsAtFountain:birds.some(b=>b.state==='drink'&&b.g.visible&&Math.hypot(b.g.position.x-5,b.g.position.z-10)<4.5)});}
 if(autoWalk?.phase==='reach')doorHand(avatar,autoWalk.reach||0);
 updateSocials(now,dt);updateEsdeHosts(dt);if(!tributeActive())updateCamera(dt);
 const doorReach=heldDoor&&keys.e&&!autoWalk&&tour.seated===null?
   Math.min(1,doorHeldFor/.35):0;
 updateFirstPersonArms(dt,moving,sprinting,doorReach);
 updatePortraits(playTime,dt);updateProps(now);if(driving?.active){driving.pose();firstHand.visible=false;}
 if(doorReach>.01){
   // Aislan estende o braço real em direção à maçaneta ao segurar E.
   doorHand(avatar,doorReach);
   if(mode!=='first'){
     const handle=heldDoor.toWorld(.60,0);
     const targetYaw=Math.atan2(handle.x-avatar.position.x,handle.z-avatar.position.z);
     avatar.rotation.y+=Math.atan2(Math.sin(targetYaw-avatar.rotation.y),
       Math.cos(targetYaw-avatar.rotation.y))*Math.min(1,dt*7);
   }
 }
 updateTribute(dt);garden.animate();camera.updateMatrixWorld();updateReception();updateSpeechBubbles();updatePlayerFruitSpeech();if(now-mapUpdateTime>.20){mapUpdateTime=now;drawMaps();}dynamicShadows.update(dt);visualQuality.update(dt);renderer.render(scene,camera);drawSprintFace();
}
function movePlayer(dx,dz,obstacles){const length=Math.hypot(dx,dz);if(length>.00001){for(const n of socials){if(['seated','toiletUse','toiletPaper','toiletClean','toiletReady','toiletLower','washing','gardenWork'].includes(n.state))continue;const rx=n.host.position.x-avatar.position.x,rz=n.host.position.z-avatar.position.z;if(Math.hypot(rx,rz)>1.7||rx*dx+rz*dz<0)continue;const step=Math.min(.09,length),side=n.i%2?1:-1,blockers=solids.filter(o=>o!==n.collider);blockers.push({x:avatar.position.x,z:avatar.position.z,w:.7,d:.7,kind:'person'});moveWithCollisions(n.host.position,-dz/length*step*side,dx/length*step*side,blockers,.56);Object.assign(n.collider,{x:n.host.position.x,z:n.host.position.z});}}
const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));for(let i=0;i<steps;i++){const old=avatar.position.clone();moveWithCollisions(avatar.position,dx/steps,dz/steps,obstacles,.56);const y=floorHeight(avatar.position.x,avatar.position.z);if(Math.abs(y-old.y)>.23)avatar.position.copy(old);else avatar.position.y=y;}}
function toggleMap(){clearKeys();if($('mapDialog').open)$('mapDialog').close();else{$('mapDialog').showModal();drawMaps();}}
$('mapButton').onclick=toggleMap;$('closeMap').onclick=()=>$('mapDialog').close();
function drawMaps(){for(const id of ['minimap','bigmap']){const cv=$(id),ctx=cv.getContext('2d'),S=cv.width,k=S/170,px=x=>(x+85)*k,pz=z=>(z+85)*k;ctx.clearRect(0,0,S,S);ctx.fillStyle='#f2eee3';ctx.fillRect(0,0,S,S);ctx.fillStyle='#d6e2c7';ctx.fillRect(px(-24),pz(-11),30*k,10*k);ctx.font=`${Math.max(8,S/48)}px sans-serif`;ctx.textAlign='center';rooms.forEach(r=>{const corners=[r.toWorld(-r.w/2-r.doorOffset,0),r.toWorld(r.w/2-r.doorOffset,0),r.toWorld(r.w/2-r.doorOffset,r.d),r.toWorld(-r.w/2-r.doorOffset,r.d)];ctx.beginPath();corners.forEach((p,i)=>i?ctx.lineTo(px(p.x),pz(p.z)):ctx.moveTo(px(p.x),pz(p.z)));ctx.closePath();ctx.fillStyle=currentRoom?.id===r.id?'#f1c277':r.bath?'#d6dce0':tour.completed.has(r.id)?'#b2cdbb':'#bdd0df';ctx.fill();ctx.strokeStyle='#7792a1';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#28516c';const label=id==='bigmap'?r.name:(r.id+1).toString();ctx.fillText(label,px(r.center.x),pz(r.center.z),r.w*k-2);const door=r.toWorld(0,0);ctx.fillStyle='#fffdf2';ctx.fillRect(px(door.x)-3,pz(door.z)-3,6,6);});ctx.fillStyle='#69b7cd';ctx.beginPath();ctx.arc(px(5),pz(10),4.2*k,0,Math.PI*2);ctx.fill();if(id==='bigmap'){ctx.fillStyle='#648260';ctx.fillText('PÁTIO / JARDIM',px(-10),pz(-6));ctx.fillStyle='#967440';ctx.fillText('FONTE',px(5),pz(10));ctx.fillStyle='#6f8795';ctx.fillText('ENTRADA',px(24),pz(42));ctx.fillText('ESTACIONAMENTO',px(0),pz(-34));ctx.fillText('SAÍDA',px(20),pz(-61));}const x=px(avatar.position.x),z=pz(avatar.position.z);ctx.fillStyle='#e39036';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,z,id==='bigmap'?6:4,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#bc762b';ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x-Math.sin(angle)*10,z-Math.cos(angle)*10);ctx.stroke();}}
// Initialization runs after the extra interactions below.


// Os nomes dos personagens são interface 2D; sem teste de oclusão,
// apareciam até mesmo ATRÁS da parede ou sobre uma porta fechada.
function wallBlocksView(from,to,w){
 let lo=.035,hi=.975;
 const dx=to.x-from.x,dz=to.z-from.z;
 const xmin=w.x-w.w/2-.025,xmax=w.x+w.w/2+.025;
 const zmin=w.z-w.d/2-.025,zmax=w.z+w.d/2+.025;
 if(Math.abs(dx)<1e-8){if(from.x<xmin||from.x>xmax)return false;}
 else{const a=(xmin-from.x)/dx,b=(xmax-from.x)/dx;
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
 if(lo>hi)return false;
 if(Math.abs(dz)<1e-8){if(from.z<zmin||from.z>zmax)return false;}
 else{const a=(zmin-from.z)/dz,b=(zmax-from.z)/dz;
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
 return lo<=hi;
}
function viewBlockedByWalls(point){
 const eye=camera.position;
 if(Math.hypot(eye.x-point.x,eye.z-point.z)<.5)return false;
 for(const o of solids){
   if(o.kind==='wall'){
     if(wallBlocksView(eye,point,o))return true;
   }else if(o.kind==='door'&&Number.isFinite(o.doorAx)){
     const vx=point.x-eye.x,vz=point.z-eye.z;
     const wx=o.doorBx-o.doorAx,wz=o.doorBz-o.doorAz;
     const den=vx*wz-vz*wx;
     if(Math.abs(den)<1e-7)continue;
     const dx=o.doorAx-eye.x,dz=o.doorAz-eye.z;
     const t=(dx*wz-dz*wx)/den,u=(dx*vz-dz*vx)/den;
     if(t>.035&&t<.975&&u>=0&&u<=1)return true;
   }
 }
 return false;
}
function projectName(n,visible){
 const head=n.host.position.clone().add(new T.Vector3(0,2.33,0));
 const v=head.clone().project(camera);
 const onScreen=v.z>-1&&v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1;
 n.label.hidden=!(visible&&onScreen&&
   camera.position.distanceTo(head)<24&&
   !viewBlockedByWalls(head)&&
   !$('welcome').open&&!$('mapDialog').open&&!slidesOpen);
 if(n.label.hidden)return;
 n.label.style.left=(v.x*.5+.5)*innerWidth+'px';
 n.label.style.top=(-v.y*.5+.5)*innerHeight+'px';
}
// Retângulos projetados das pessoas: nenhum balão deve tampar rosto, corpo ou pernas.
function npcScreenAvoidRects(){
 const people=[
  ...(mode==='first'?[]:[{host:avatar}]),
  ...receptionLabels,
  ...socials,
 ];
 const right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(.65);
 const out=[];
 for(const actor of people){
  if(!actor.host.visible)continue;
  const at=actor.host.position;
  const head=at.clone().add(new T.Vector3(0,2.50,0)).project(camera);
  const foot=at.clone().add(new T.Vector3(0,.04,0)).project(camera);
  if(head.z<=-1||head.z>=1||Math.abs(head.x)>1.35||Math.abs(head.y)>1.5)continue;
  const sx=(head.x*.5+.5)*innerWidth,sy=(-head.y*.5+.5)*innerHeight;
  const side=at.clone().add(new T.Vector3(0,1.2,0)).add(right).project(camera);
  const center=at.clone().add(new T.Vector3(0,1.2,0)).project(camera);
  const halfWidth=Math.min(120,Math.max(30,Math.abs(side.x-center.x)*innerWidth*.64));
  const bottom=(-foot.y*.5+.5)*innerHeight;
  out.push({host:actor.host,left:sx-halfWidth,right:sx+halfWidth,top:sy-13,
    bottom:Math.max(sy+32,bottom+8)});
 }
 return out;
}
let esdeSpeaker=null;
function updateEsdeHosts(dt){
 const dist=n=>Math.hypot(avatar.position.x-n.home.x-.75*Math.sin(n.r.theta),avatar.position.z-n.home.z-.75*Math.cos(n.r.theta));
 for(const n of receptionLabels)if(!n.home){n.home=n.host.position.clone();n.rise=0;}
 const previous=esdeSpeaker;
 const candidates=receptionLabels.filter(n=>n.r===currentRoom&&dist(n)<(n===previous?1.78:1.48)).sort((a,b)=>dist(a)-dist(b));
 esdeSpeaker=candidates[0]||null;
 if(previous&&candidates.includes(previous)&&dist(previous)<dist(esdeSpeaker)+.12)esdeSpeaker=previous;
 if(previous&&previous!==esdeSpeaker&&npcSpeechState?.npc===previous)npcSpeechState=null;
 for(const n of receptionLabels){const g=n.host,up=n===esdeSpeaker;n.rise+=((up?1:0)-n.rise)*(1-Math.exp(-7*dt));const t=n.rise;
 g.position.copy(n.home);g.position.y+=(.4-n.home.y)*t;
 g.position.x+=Math.sin(n.r.theta)*.75*t;g.position.z+=Math.cos(n.r.theta)*.75*t;
 for(const l of g.legs){l.rotation.x=-(1-t)*Math.PI/2;l.knee.rotation.x=-l.rotation.x;l.knee.scale.y=1+.55*(1-t);}
 if(up)turnTo(g,avatar.position,dt);else g.rotation.y+=Math.atan2(Math.sin(n.r.theta-g.rotation.y),Math.cos(n.r.theta-g.rotation.y))*Math.min(1,7*dt);
 }}
function updateReception(){
 const bubble=$('receptionBubble');
 bubble.classList.remove('dock-npc-bubble');
 if(slidesOpen){
  for(const n of [...receptionLabels,...socials,playerName])n.label.hidden=true;
  bubble.hidden=true;return;
 }
 projectName(playerName,mode!=='first');
 for(const n of receptionLabels)projectName(n,n.r===currentRoom);
 for(const n of socials)projectName(n,insideRoom(n.host.position)===currentRoom);
 let renderedBubble=false;
 const blocked=menuActive||$('welcome').open||$('conversation').open||$('mapDialog').open;
 if(npcSpeechState&&(playTime>=npcSpeechState.until||
    npcSpeechState.npc.host.position.distanceTo(avatar.position)>5.3))npcSpeechState=null;
 const showAboveNpc=(npc)=>{
  const projected=npc.host.position.clone().add(new T.Vector3(0,2.68,0)).project(camera);
  const visible=!blocked&&currentRoom===npc.r&&npc.host.position.distanceTo(avatar.position)<5.3;
  if(!visible){bubble.hidden=true;return false;}
  bubble.hidden=false;
  const front=projected.z>-1&&projected.z<1;
  const hx=front?Math.max(20,Math.min(innerWidth-20,(projected.x*.5+.5)*innerWidth)):innerWidth/2;
  const hy=front?Math.max(45,Math.min(innerHeight-25,(-projected.y*.5+.5)*innerHeight)):innerHeight*.32;
  bubble.style.setProperty('transform','none','important');
  const people=npcScreenAvoidRects();
  placeNpcBubble(bubble,hx,hy,innerWidth,innerHeight,{
    gap:20,topMargin:12,bottomMargin:15,
    avoidRects:people,speakerRect:people.find(r=>r.host===npc.host)
  });
  // Nome já aparece dentro do balão, sem dois títulos sobrepostos.
  npc.label.hidden=true;
  return true;
 };
 if(npcSpeechState){
  renderedBubble=showAboveNpc(npcSpeechState.npc);
 }else if(!blocked&&esdeSpeaker?.name==='Vânia'){
  const vania=receptionLabels.find(n=>n.name==='Vânia');
  if(vania&&vania.rise>.72){
   bubble.classList.remove('interactive-npc-bubble','welcome-npc-bubble');
   bubble.classList.add('npc-auto-bubble');
   if(bubble.dataset.autoSpeaker!=='Vânia'){
    bubble.replaceChildren();
    const name=document.createElement('strong');
    name.className='npc-bubble-name';name.textContent='Vânia';
    const message=document.createElement('div');
    message.className='npc-bubble-message';
    message.textContent='Aqui estudamos juntos. Quando quiser começar, aproxime-se do telão.';
    bubble.append(name,message);
    bubble.dataset.autoSpeaker='Vânia';
   }
   renderedBubble=showAboveNpc(vania);
  }
 }
 if(!renderedBubble)bubble.hidden=true;
 const h=receptionLabels.find(n=>n.name==='Hamilton');
 const close=h&&esdeSpeaker===h&&h.rise>.72;
 if(!close)hamiltonNear=false;
 if(close&&!garden.fruit&&!npcSpeechState&&!hamiltonNear&&!blocked){
  hamiltonNear=true;greetHamilton(h);
 }
 const roll=paperRolls.find(r=>r.mesh.position.distanceTo(avatar.position)<1.75);
 if(!roll)paperNear=null;
 if(roll&&paperNear!==roll&&benchSeated?.name!=='Vaso sanitário'&&!heldBook&&!holdingPaper&&
   !npcSpeechState&&!blocked){
  paperNear=roll;askPaper(roll);
 }
}
const SLIDES_URL='/slides-esde3-atualizados.html?v=16-gepe128';
function startPresentation(){if(tributeActive())return;
 // Cópia local da apresentação atualizada: integra telão, tela cheia e
 // botão Voltar ao jogo sem violar a política frame-ancestors do site externo.
 clearKeys();autoWalk=null;
 slidesOpen=true;
 soundtrack.pause();narration.stop();
 const viewer=$('slidesViewer');
 viewer.hidden=false;
 $('slidesFrame').src=SLIDES_URL;
 document.body.classList.add('slides-open');
 $('slidesFullscreen').hidden=true;
 // Chamado diretamente pelo clique no telão ou tecla E, um gesto do jogador.
 if(!document.fullscreenElement&&viewer.requestFullscreen){
   viewer.requestFullscreen().catch(()=>{
     $('slidesFullscreen').hidden=false; // fallback para navegador restritivo
   });
 }else if(document.fullscreenElement!==viewer){
   $('slidesFullscreen').hidden=false;
 }
}
function closePresentation(){slidesOpen=false;$('slidesViewer').hidden=true;$('slidesFrame').src='about:blank';document.body.classList.remove('slides-open');clearKeys();if(document.fullscreenElement===$('slidesViewer'))document.exitFullscreen().catch(()=>{});soundtrack.start();}
function presentationScreen(x,y,z){const picture=document.createElement('img');const texture=new T.Texture(picture);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.anisotropy=renderer.capabilities?.getMaxAnisotropy?.()||1;picture.onload=()=>{texture.needsUpdate=true;};picture.src='apresentacao-acao-reacao.png';const screen=new T.Mesh(new T.PlaneGeometry(5,5*1070/1912),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));screen.position.set(x,y,z);scene.add(screen);return screen;}

// Courtyard conversations: two people on each bench, with a free middle seat.
for(const [i,name] of ['ISSAC','PATRÍCIA','DANIEL','FERNANDO','ANA CAROLINE','ARTHUR'].entries()){
 const b=benches[Math.floor(i/2)],offset=i%2?1.05:-1.05;
 const base={x:b.x+Math.cos(b.yaw)*offset,z:b.z-Math.sin(b.yaw)*offset};
 const host=person(base.x,base.z,['#783d52','#42a7a0','#7a9262','#bb7850','#d26349','#667da6'][i],['#d6a68d','#dfb296','#d6a38a','#d5a583','#ad795d','#c28f6f'][i]);host.rotation.y=b.yaw;
 host.portraitOptions={issac:i===0,daniel:name==='DANIEL',bald:name==='FERNANDO',female:i===1||i===4,beard:i===3,hair:i===0?['#211d1d','#302827','#282220']:i===1?['#dfbb62','#f1d58a','#b79742']:i===4?['#49352e','#6b4b39','#392c27']:undefined};if(i===1)host.children[2].material=mat('#dfbb62');
 const label=document.createElement('div');label.className='npcName';label.textContent=name;document.body.append(label);
 const collider=obstacle(base.x,base.z,1.1,1.1,'person');socials.push({name,host,label,base,b,collider,i});
}
function openDoorObstacle(r){const a=r.theta+Math.PI/2,co=Math.cos(a),si=Math.sin(a);return {x:r.hinge.position.x+co*doorWidth/2,z:r.hinge.position.z-si*doorWidth/2,w:Math.abs(co)*doorWidth+.12*Math.abs(si),d:Math.abs(si)*doorWidth+.12*Math.abs(co)};}
let navigator;
for(const n of socials){
 n.state='seated';n.wait=4+n.i*4;n.cycle=0;n.route=[];
 const side=n.i%2?1:-1,yaw=n.b.yaw;
 const forward={x:Math.sin(yaw),z:Math.cos(yaw)};
 const lateral={x:Math.cos(yaw),z:-Math.sin(yaw)};
 // Primeiro levanta PARA A FRENTE do banco, depois contorna sua lateral.
 n.approach={x:n.base.x+forward.x*1.22,z:n.base.z+forward.z*1.22};
 n.edge={x:n.approach.x+lateral.x*side*2.65,z:n.approach.z+lateral.z*side*2.65};
 n.benchCollider=solids.find(o=>o.x===n.b.x&&o.z===n.b.z&&o.kind==='furniture');
 n.seatExitReady=false;
}
function socialRoute(n,target,state){
 if(n.doorCrossing?.r?.npcDoorOwner===n)n.doorCrossing.r.npcDoorOwner=null;
 n.doorCrossing=null;n.doorCrossed=null;
 n.route=navigator.path(n.host.position,target);n.state=state;n.doorReady=null;n.doorGesture=null;
 n.goal={...target};n.progressTime=0;n.stuck=0;return n.route.length>0;
}
function npcDoorAction(n,dt){
 const r=n.travelRoom;
 if(!r||!['enter','exit'].includes(n.state)){
  if(n.doorCrossing?.r?.npcDoorOwner===n)n.doorCrossing.r.npcDoorOwner=null;
  n.doorCrossing=null;return false;
 }
 const entering=n.state==='enter',q=worldToLocal(r,n.host.position);
 const distance=Math.hypot(n.host.position.x-r.doorX,n.host.position.z-r.doorZ);
 const passed=entering?q.v>2.7:q.v< -2.7;
 if(n.doorCrossed===r)return false;
 if(passed&&!n.doorCrossing){n.doorCrossed=r;return false;}
 if(!n.doorCrossing&&distance>4.25){
  // Não considerar uma sala visitada só porque o A* ainda não achou caminho.
  if(!n.route.length&&playTime>(n.doorRetryAt||0)){
   n.doorRetryAt=playTime+1.8;
   n.route=navigator.path(n.host.position,r.toWorld(0,entering?-2.2:2.2));
  }
  return false;
 }
 if(r.npcDoorOwner&&r.npcDoorOwner!==n){
  // Esperar ao lado da entrada, fora do eixo da folha da porta.
  if(distance<3.3&&Math.abs(q.u)<1.55&&Math.abs(q.v)<2.8){
   const side=n.i%2?1:-1;
   const waiting=r.toWorld(side*1.55,entering?-2.05:2.05);
   const dx=waiting.x-n.host.position.x,dz=waiting.z-n.host.position.z,len=Math.hypot(dx,dz);
   if(len>.10){
    const step=Math.min(len,dt*1.25);
    moveWithCollisions(n.host.position,dx/len*step,dz/len*step,
      solids.filter(o=>o!==n.collider&&o.kind!=='person'),.48);
    Object.assign(n.collider,{x:n.host.position.x,z:n.host.position.z});
   }
  }
  n.stuck=0;n.progressTime=0;return true;
 }
 if(!n.doorCrossing){
  r.npcDoorOwner=n;
  n.route=[];
  n.doorCrossing={r,entering,phase:entering&&Math.abs(q.v)<1.30&&Math.abs(q.u)<.35?'open':'align',
    elapsed:0,stuck:0,started:playTime,targetIndex:0};
 }
 const task=n.doorCrossing;
 if(r.npcDoorOwner!==n){n.doorCrossing=null;return true;}
 task.elapsed+=dt;
 r.doorTarget=Math.PI/2;n.doorReady=r;
 const finish=()=>{
  if(r.npcDoorOwner===n)r.npcDoorOwner=null;
  n.doorCrossing=null;n.doorCrossed=r;n.doorReady=null;n.doorGesture=null;
  n.stuck=0;n.progressTime=0;
  n.route=navigator.path(n.host.position,n.goal);
  Object.assign(n.collider,{x:n.host.position.x,z:n.host.position.z});
 };
 if(task.phase==='align'){
  // Na saída, esperar do lado DIREITO da porta para deixá-la
   // girar para dentro sem bater no corpo. Só depois cruzar pelo vão.
   const t=r.toWorld(entering?0:1.88,entering?-1.18:1.45);
  if(Math.hypot(n.host.position.x-t.x,n.host.position.z-t.z)<.20)task.phase='open';
  else {
   const dx=t.x-n.host.position.x,dz=t.z-n.host.position.z,l=Math.hypot(dx,dz);
   const step=Math.min(l,dt*1.62);
   const before=n.host.position.clone();
   moveWithCollisions(n.host.position,dx/l*step,dz/l*step,
    solids.filter(o=>o!==n.collider&&o.kind!=='person'),.49);
   task.stuck=n.host.position.distanceTo(before)<.004?task.stuck+dt:0;
   n.host.rotation.y=Math.atan2(dx,dz);
  }
 }
 if(task.phase==='open'){
  const handle=r.toWorld(.55,0);
  n.host.rotation.y=Math.atan2(handle.x-n.host.position.x,handle.z-n.host.position.z);
  doorHand(n.host,Math.min(1,task.elapsed/.4));
  if(r.doorAngle>=1.50){task.phase='cross';task.targetIndex=0;task.stuck=0;}
 }
 if(task.phase==='cross'){
  const goals=entering
     ?[r.toWorld(0,.85),r.toWorld(0,3.35)]
     :[r.toWorld(0,1.05),r.toWorld(0,-.80),r.toWorld(0,-3.35)];
  const target=goals[task.targetIndex];
  const dx=target.x-n.host.position.x,dz=target.z-n.host.position.z,l=Math.hypot(dx,dz);
  if(l<.14){if(task.targetIndex<goals.length-1)task.targetIndex++;else {finish();return true;}}
  else{
   const step=Math.min(l,dt*1.62),nx=n.host.position.x+dx/l*step,nz=n.host.position.z+dz/l*step;
   const playerNear=Math.hypot(nx-avatar.position.x,nz-avatar.position.z)<1;
   if(!playerNear){
    const old=n.host.position.clone();
    moveWithCollisions(n.host.position,dx/l*step,dz/l*step,
     solids.filter(o=>o!==n.collider&&o.kind!=='person'),.49);
    const moved=n.host.position.distanceTo(old);
    task.stuck=moved<.004?task.stuck+dt:0;
    if(moved>.004){n.host.rotation.y=Math.atan2(dx,dz);
      const swing=Math.sin(playTime*9)*.33;
      n.host.legs.forEach((leg,i)=>leg.rotation.x=swing*(i?1:-1));
    }
   }else task.stuck+=dt;
  }
 }
 // Recuperação excepcional: só usa o destino livre depois de vários segundos sem avanço.
 if(task.stuck>5.5||playTime-task.started>20){
  const clear=r.toWorld(0,entering?3.35:-3.35);
  const blockers=solids.filter(o=>o.kind!=='person'&&o!==r.doorCollider);
  if(!isBlocked(clear.x,clear.z,blockers,.49)&&Math.hypot(clear.x-avatar.position.x,clear.z-avatar.position.z)>1.2){
   // Nunca teletransportar o visitante através da porta. Se travar,
   // retornar ao ponto seguro do MESMO lado e tentar abrir de novo.
   const actualSide=worldToLocal(r,n.host.position).v>=0?1:-1;
   const safeSide=r.toWorld(0,actualSide*1.35);
   if(!isBlocked(safeSide.x,safeSide.z,blockers,.45)&&
      Math.hypot(safeSide.x-avatar.position.x,safeSide.z-avatar.position.z)>1.15){
     n.host.position.set(safeSide.x,0,safeSide.z);
   }
   n.doorCrossing=null;
   if(r.npcDoorOwner===n)r.npcDoorOwner=null;
   n.route=[];n.doorReady=null;n.doorRetryAt=playTime+2;
   Object.assign(n.collider,{x:n.host.position.x,z:n.host.position.z});
   return true;
  }
  // Se o destino estiver ocupado, volta ao lado de origem e tenta mais tarde.
  const waiting=r.toWorld(n.i%2?1.55:-1.55,entering?-2.45:2.45);
  if(!isBlocked(waiting.x,waiting.z,blockers,.45)){
   // Reposicionamento de segurança somente junto à porta do lado atual.
   const prior=worldToLocal(r,n.host.position);
   if((entering&&prior.v<-.45)||(!entering&&prior.v>.45))
     n.host.position.set(waiting.x,0,waiting.z);
  }
  if(r.npcDoorOwner===n)r.npcDoorOwner=null;
  n.doorCrossing=null;n.doorReady=null;n.route=[];
  n.doorRetryAt=playTime+2.0;
 }
 Object.assign(n.collider,{x:n.host.position.x,z:n.host.position.z});
 return true;
}
function updateEncounters(now){const eligible=n=>['stroll','return','chat'].includes(n.state)&&now>=(n.encounterCooldown||0)&&!insideRoom(n.host.position)&&rooms.every(r=>Math.hypot(n.host.position.x-r.doorX,n.host.position.z-r.doorZ)>3.3)&&n.host.position.distanceTo(avatar.position)>3.5;for(const n of socials){if(!eligible(n))continue;const other=socials.find(p=>p!==n&&eligible(p)&&p.host.position.distanceTo(n.host.position)>1.15&&p.host.position.distanceTo(n.host.position)<3);if(!other)continue;for(const [a,b] of [[n,other],[other,n]]){a.resumeState=a.state;a.state='encounter';a.encounterPartner=b;a.encounterUntil=now+8;a.walkBlend=0;}}}
// Os seis integrantes podem notar folhas e frutas caídas e colaborar espontaneamente.
function updateGardenHelper(n,now,dt){
 const job=n.gardenJob;
 function disposeHeld(mesh){if(!mesh)return;mesh.parent?.remove(mesh);mesh.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}
 function finishJob(){
  if(job?.item&&garden.items.includes(job.item))job.item.claimed=false;
  disposeHeld(job?.mesh);
  n.gardenJob=null;
  n.gardenCooldown=now+22+Math.random()*23+n.i*3;
  n.route=[];
  if(job?.resumeGoal&&job.resumeState==='return'&&socialRoute(n,job.resumeGoal,'return'))return;
  n.state='chat';n.wait=3+n.i*.35;
 }
 if(job){
  if(job.phase==='approach'){
   const available=garden.items.includes(job.item),distance=available?Math.hypot(n.host.position.x-job.item.mesh.position.x,n.host.position.z-job.item.mesh.position.z):Infinity;
   if(!available||now-job.started>24){finishJob();return true;}
   if(n.route.length&&distance>1.7)return false; // Caminhada natural até o objeto.
   if(distance>2.4){finishJob();return true;}
   n.route=[];n.state='gardenWork';n.host.rotation.y=Math.atan2(job.item.mesh.position.x-n.host.position.x,job.item.mesh.position.z-n.host.position.z);
   const fruit=job.item.kind==='fruit';
   job.mesh=fruit?box(0,-.65,.12,.24,.27,.24,'#c52c35',n.host.arms[1]):garden.equipment(n.host.arms[1],'broom');
   job.phase=fruit?'eat':'sweep';job.until=now+(fruit?2.2:1.65);
   if(fruit)garden.remove(job.item);
   return true;
  }
  if(job.phase==='walk'){
   if(n.route.length)return false;
   job.phase='discard';job.until=now+.9;n.state='gardenWork';
  }
  if(now<job.until){
   if(job.phase==='sweep'||job.phase==='collect'){
    const a=n.host.arms[1];
    a.rotation.x=-.18+Math.sin(now*9)*.12;
    a.rotation.z=Math.sin(now*8)*.13;
   }else if(job.phase==='discard')n.host.arms[1].rotation.x=-.48;
   n.host.legs.forEach(l=>{l.rotation.x=0;l.knee.rotation.x=0;});
   return true;
  }
  if(job.phase==='sweep'){
   job.pile=garden.sweep(job.item);
   disposeHeld(job.mesh);
   job.mesh=garden.equipment(n.host.arms[1],'pan');
   job.phase='collect';job.until=now+1.15;return true;
  }
  if(job.phase==='collect'){
   const candidates=bins.flatMap(b=>[1,-1].map(k=>({x:b.x+k*1.17,z:b.z})).concat([{x:b.x,z:b.z+1.17},{x:b.x,z:b.z-1.17}]));
   const choice=candidates.map(p=>({p,path:navigator.path(n.host.position,p)}))
    .filter(o=>o.path.length&&Math.hypot(o.p.x-n.host.position.x,o.p.z-n.host.position.z)<29)
    .sort((a,b)=>a.path.length-b.path.length)[0];
   if(job.pile&&choice){
    garden.remove(job.pile);job.pile=null;
    box(0,-1.41,.19,.30,.07,.28,'#a99953',job.mesh);
    socialRoute(n,choice.p,'gardenCarry');job.phase='walk';return false;
   }
  }
  finishJob();return true;
 }
 // Fazer buscas poucas vezes por minuto evita custo extra de navegação.
 if(!['stroll','chat','return'].includes(n.state)||insideRoom(n.host.position)||n.travelRoom||
    n.host.position.distanceTo(avatar.position)<1.7)return false;
 if(now<(n.nextGardenCheck??(n.nextGardenCheck=9+n.i*2)))return false;
 n.nextGardenCheck=now+2.8+Math.random()*2.4;
 if(now<(n.gardenCooldown||0))return false;
 const items=garden.items.filter(item=>item.landed&&!item.claimed&&['leaf','fruit'].includes(item.kind))
  .map(item=>({item,d:Math.hypot(item.mesh.position.x-n.host.position.x,item.mesh.position.z-n.host.position.z)}))
  .filter(o=>o.d<16).sort((a,b)=>a.d-b.d);
 for(const {item,d} of items.slice(0,4)){
  const vx=n.host.position.x-item.mesh.position.x,vz=n.host.position.z-item.mesh.position.z,dist=Math.max(.01,Math.hypot(vx,vz));
  const target={x:item.mesh.position.x+vx/dist*1.1,z:item.mesh.position.z+vz/dist*1.1};
  if(isBlocked(target.x,target.z,solids.filter(o=>o!==n.collider),.57))continue;
  const prior={state:n.state,goal:n.goal};
  if(d>1.65&&!socialRoute(n,target,'gardenApproach'))continue;
  item.claimed=true;
  n.gardenJob={phase:'approach',item,mesh:null,started:now,resumeState:prior.state,resumeGoal:prior.goal,until:Infinity};
  if(d<=1.65){n.route=[];n.state='gardenWork';}
  return true;
 }
 return false;
}
function visitorSpot(room,n){
 const d=room.d,base=Math.min(d-1.4,5.25+(n.i%3)*.45);
 const side=n.i%2?1:-1;
 const positions=[[side*1.5,base],[-side*1.15,base+.25],[side*.65,Math.min(d-1.3,6.4)],[0,Math.min(d-1.4,5.5)],[0,3.8]];
 const blockers=solids.filter(o=>o.kind!=='person'&&o.kind!=='door');
 for(const [u,v] of positions){
  const p=room.toWorld(u,v);
  if(!isBlocked(p.x,p.z,blockers,.56)&&navigator.path(n.host.position,p).length)return p;
 }
 return room.toWorld(0,Math.min(d-1.25,4.6));
}
function updateSocials(now,dt){
 if(menuActive||slidesOpen)return;
 updateEncounters(now);
 for(const n of socials){
  const {host,b,i}=n;
  let moving=false;
  // Em conversa os dois personagens PARAM: não avançam pela rota, não se teletransportam.
  // A rota original continua guardada para quando as falas terminarem.
  if(n.walkChat){
   const target=n.walkChat.partner.host.position;
   turnTo(host,target,dt);
   host.position.y=T.MathUtils.damp(host.position.y,0,9,dt);
   host.legs.forEach(l=>{
    l.rotation.x=T.MathUtils.damp(l.rotation.x,0,9,dt);
    l.knee.rotation.x=T.MathUtils.damp(l.knee.rotation.x,0,9,dt);
    l.knee.scale.y=T.MathUtils.damp(l.knee.scale.y,1,9,dt);
   });
   host.arms.forEach((a,j)=>{
    a.rotation.x=T.MathUtils.damp(a.rotation.x,j?-.16:-.14,8,dt);
    a.rotation.z=T.MathUtils.damp(a.rotation.z,(j?.06:-.06),8,dt);
   });
   n.walkBlend=T.MathUtils.damp(n.walkBlend||0,0,9,dt);
   Object.assign(n.collider,{x:host.position.x,z:host.position.z});
   continue;
  }
  if(updateGardenHelper(n,now,dt))continue;
  if(npcDoorAction(n,dt))continue;
 if(n.state==='encounter'){if(now>=n.encounterUntil||n.host.position.distanceTo(avatar.position)<2.5){n.state=n.resumeState;n.resumeState=null;n.encounterPartner=null;n.encounterCooldown=now+20;}}
 else if(n.state==='seated'){n.wait-=dt;if(n.wait<=0){n.state='rise';n.route=[n.approach,n.edge];n.goal=n.edge;n.progressTime=0;n.stuck=0;}}
 else if(n.state==='chat'||n.state==='visit'){n.wait-=dt;if(n.wait<=0){if(n.state==='chat'){const destinations=['EDE','EAD','APS','Livraria'];const name=n.cycle%2===1?(i===1||i===4?'Banheiro feminino':'Banheiro masculino'):destinations[(i+n.cycle)%destinations.length];n.travelRoom=rooms.find(r=>r.name===name);if(n.travelRoom.bath&&n.travelRoom.bathVisitor&&n.travelRoom.bathVisitor!==n){n.wait=3;}else{if(n.travelRoom.bath)n.travelRoom.bathVisitor=n;socialRoute(n,n.travelRoom.toWorld(0,3.5),'enter');}}else socialRoute(n,n.travelRoom.toWorld(0,-3.5),'exit');}}
 else if(updateNpcBathroom(n,dt)){}
 else if(n.route.length){const target=n.route[0],dx=target.x-host.position.x,dz=target.z-host.position.z,length=Math.hypot(dx,dz);if(length<.08){n.route.shift();n.progressTime=0;}else{
 const r=n.travelRoom,doorWait=r&&['enter','exit'].includes(n.state)&&n.doorReady===r&&r.doorAngle<1.50;
 if(!doorWait){n.progressTime=(n.progressTime||0)+dt;const ownBench=n.state==='sit'||(n.state==='rise'&&Math.hypot(host.position.x-n.base.x,host.position.z-n.base.z)<1.25);const blockers=solids.filter(o=>o!==n.collider&&(!ownBench||o!==n.benchCollider));blockers.push({x:avatar.position.x,z:avatar.position.z,w:.7,d:.7});
 if(n.progressTime>2.5+i*.2&&(n.stuck||0)>1.1){const alternative=createNavigator([...blockers.filter(o=>o.kind!=='door'),...rooms.map(openDoorObstacle)],{radius:.58}).path(host.position,n.goal);if(alternative.length)n.route=alternative;n.progressTime=0;}const old=host.position.clone(),distance=Math.min(length,dt*(1.35+i*.07));moveWithCollisions(host.position,dx/length*distance,dz/length*distance,blockers,.56);
 moving=host.position.distanceTo(old)>.001;if(moving){host.rotation.y=Math.atan2(host.position.x-old.x,host.position.z-old.z);n.stuck=0;}else{n.stuck=(n.stuck||0)+dt;if(n.stuck>1.5){const side=i%2?1:-1;moveWithCollisions(host.position,-dz/length*dt*.5*side,dx/length*dt*.5*side,blockers,.56);}}}}
 }else if(n.state==='yield'){if(autoWalk?.r!==n.yieldRoom){const resume=n.yieldResume;n.yieldRoom=null;if(resume?.goal)socialRoute(n,resume.goal,resume.state);else{n.state='chat';n.wait=3;}}}
 else if(n.state==='rise'){const spots=[{x:-4,z:3},{x:9,z:-5},{x:13,z:1},{x:13,z:19},{x:0,z:20},{x:-6,z:18}];socialRoute(n,spots[(i+n.cycle)%spots.length],'stroll');}
 else if(n.state==='stroll'){n.state='chat';n.wait=4+i*.6;}
 else if(n.state==='enter'){
 const room=n.travelRoom;
 if(!room) {n.state='chat';n.wait=3;}
 else if(n.doorCrossed!==room){
  // Não inicia a visita enquanto ainda está do lado de fora.
  if(playTime>(n.doorRetryAt||0)){
   n.doorRetryAt=playTime+1.5;
   n.route=navigator.path(n.host.position,room.toWorld(0,-2.4));
  }
 }else if(room.bath){
  const b=room.toilets[0];
  if(b.occupant)socialRoute(n,room.toWorld(1.8,4.3),'bathWaitApproach');
  else{b.occupant=n;n.toilet=b;socialRoute(n,b.stand,'toiletApproach');}
 }else{
  // Depois da passagem, afastar-se da porta para liberar o próximo visitante.
  const target=visitorSpot(room,n);
  if(!socialRoute(n,target,'visitApproach')){n.state='visit';n.wait=8+i;}
 }
}
else if(n.state==='visitApproach'){n.state='visit';n.wait=8+i;n.route=[];}
 else if(n.state==='exit'){if(n.travelRoom?.bathVisitor===n)n.travelRoom.bathVisitor=null;n.travelRoom=null;socialRoute(n,n.approach,'return');}
 else if(n.state==='return'){n.state='sit';n.route=[n.base];n.goal=n.base;n.progressTime=0;}
 else if(n.state==='sit'){
  n.state='seated';n.wait=9+i*2;n.cycle++;
  host.position.x=n.base.x;host.position.z=n.base.z;
  host.rotation.y=b.yaw;
  n.walkBlend=0;n.walkPhase=0;
}
 const onToilet=['toiletUse','toiletPaper','toiletClean','toiletReady'].includes(n.state);
 const onBench=n.state==='seated';
 const sitting=onBench||onToilet;
 host.position.y=T.MathUtils.damp(host.position.y,onToilet?.14:onBench?-.15:0,9,dt);
 host.legs.forEach((l,j)=>{
   const hipAngle=sitting?-1.35:moving?Math.sin(now*8+j*Math.PI)*.55:0;
   l.rotation.x=T.MathUtils.damp(l.rotation.x,hipAngle,12,dt);
   l.knee.rotation.x=T.MathUtils.damp(l.knee.rotation.x,sitting?1.35:0,12,dt);
   l.knee.scale.y=T.MathUtils.damp(l.knee.scale.y,sitting?1.52:1,11,dt);
 });
 n.walkBlend=T.MathUtils.damp(n.walkBlend||0,moving&&!sitting?1:0,7,dt);
 n.walkPhase=(n.walkPhase||0)+dt*8*n.walkBlend;
 host.arms.forEach((a,j)=>{
  const swing=Math.sin(n.walkPhase+(j+1)*Math.PI)*.55*n.walkBlend;
  const rest=onBench?-.54:(-.12+Math.sin(now*1.5+i+j)*.06)*(1-n.walkBlend);
  a.rotation.x=T.MathUtils.damp(a.rotation.x,swing+rest,12,dt);
  a.rotation.z=T.MathUtils.damp(a.rotation.z,onBench?(j?.10:-.10):(j?1:-1)*.07*(1-n.walkBlend),10,dt);
 });
 Object.assign(n.collider,{x:host.position.x,z:host.position.z});}}
// Clearly visible bins with a recessed opening and collision around the body.
// Remover somente as duas lixeiras que apareciam perto da entrada:
// uma em primeiro plano (22,33) e outra mais ao fundo (14,21).
// Outras lixeiras permanecem disponíveis para as tarefas de jardinagem.
for(const [x,z] of [[-3,14],[13,15],[8,-8]])makeBin(x,z);
for(const r of rooms.filter(r=>r.bath)){const q=r.toWorld(2.5,2.5);makeBin(q.x,q.z);}
function makeBin(x,z){const g=new T.Group();scene.add(g);g.position.set(x,0,z);box(0,.48,0,.65,.92,.65,'#486b62',g);box(0,.96,0,.7,.08,.7,'#1c3032',g);for(const dx of [-.35,.35])box(dx,1.04,0,.1,.16,.75,'#769184',g);for(const dz of [-.35,.35])box(0,1.04,dz,.6,.16,.1,'#769184',g);box(0,.56,.33,.3,.32,.015,'#dbe8d8',g);obstacle(x,z,.8,.8,'bin');bins.push({name:'Lixeira',x,z});}
const handPaper=box(0,-.65,.1,.28,.38,.035,'#fffdf4',avatar.arms[1]);handPaper.visible=false;
scene.add(camera);const firstHand=new T.Group();camera.add(firstHand);firstHand.position.set(.32,-.31,-.6);box(0,0,0,.14,.14,.28,'#d5a17a',firstHand);const firstPaper=box(0,.1,-.12,.24,.29,.018,'#fffdf4',firstHand);firstHand.visible=false;
function askPaper(roll){if(garden.tool||garden.fruit){status("Guarde as ferramentas ou termine a fruta primeiro.");return;}if(holdingPaper)return;if(benchSeated?.name==='Vaso sanitário'){holdingPaper=true;avatar.hygiene='ready';status('Papel na mão. Pressione E para limpar-se, ainda sentado.');return;}if(heldBook){status('Devolva o livro antes de pegar outro objeto.');return;}
 holdingPaper=true;
 status('Papel na mão! Pressione R para soltar ou use E perto da lixeira para descartar.');}
function dropPaper(){if(!holdingPaper||$('welcome').open||$('conversation').open||avatar.hygiene==='cleaning')return;holdingPaper=false;if(benchSeated?.name==='Vaso sanitário'&&avatar.hygiene!=='done')avatar.hygiene='paper';const forward={x:avatar.position.x-Math.sin(angle)*.65,z:avatar.position.z-Math.cos(angle)*.65};const q=isBlocked(forward.x,forward.z,allObstacles(),.05)?avatar.position:forward;const mesh=box(q.x,.105,q.z,.3,.025,.42,'#fffdf4');mesh.rotation.y=angle;droppedPapers.push({name:'Papel no chão',mesh});status('Papel deixado no chão. Você pode recolhê-lo com E.');}
function takeDropped(d){if(holdingPaper)return;scene.remove(d.mesh);d.mesh.geometry.dispose();droppedPapers.splice(droppedPapers.indexOf(d),1);holdingPaper=true;status('Papel recolhido. Leve-o a uma lixeira.');}
function disposePaper(){if(!holdingPaper)return;holdingPaper=false;status('Obrigado por cuidar da nossa casa! Papel descartado na lixeira.');}
$('dropPaper').onclick=dropPaper;
// Balão 3D acompanha o personagem sem bloquear a visão do pátio.
function showFruitSpeech(n,text,actions=[],duration=6.4,kind='fruit'){
 const bubble=$('receptionBubble');
 bubble.classList.remove('npc-auto-bubble');
 bubble.classList.add('interactive-npc-bubble');
 delete bubble.dataset.autoSpeaker;
 bubble.classList.toggle('welcome-npc-bubble',kind==='welcome');
 bubble.replaceChildren();
 const title=document.createElement('strong');
 title.className='npc-bubble-name';title.textContent=n.name;
 const body=document.createElement('div');
 body.className='npc-bubble-message';body.textContent=text;
 bubble.append(title,body);
 const speech={npc:n,until:playTime+duration,actions,kind};
 npcSpeechState=speech;
 if(actions.length){
  const row=document.createElement('div');
  row.className='npc-bubble-actions';
  for(const [label,callback] of actions){
   const btn=document.createElement('button');
   btn.textContent=label;
   btn.onclick=()=>{
    if(npcSpeechState!==speech)return;
    npcSpeechState=null;
    bubble.hidden=true;
    callback();
   };
   row.append(btn);
  }
  bubble.append(row);
 }
 bubble.hidden=false;
}
function offerFruit(n){
 if(!garden.fruit||garden.busy||npcSpeechState)return;
 if(n.name==='Hamilton')hamiltonNear=true;
 showFruitSpeech(n,'Quer oferecer a fruta para '+n.name+'?',[
  ['Oferecer',()=>{
   if(!garden.fruit)return;
   if(n.name==='Vânia'){
    showFruitSpeech(n,'Muito obrigada pelo carinho! Hoje não vou querer fruta, mas agradeço a gentileza.',[],6.5);
    return;
   }
   if(Math.random()<.5){
    if(!garden.giveFruit())return;
    const fruitMesh=box(0,-.66,.13,.24,.27,.24,'#c52c35',n.host.arms[1]);
    receptionFruitAction={
     host:n.host,mesh:fruitMesh,
     started:clock.elapsedTime,until:clock.elapsedTime+2.5
    };
    showFruitSpeech(n,'Opa, uma frutinha! Muito obrigado! Vou comer agora mesmo.',[],6.8);
   }else{
    showFruitSpeech(n,'Obrigado por lembrar de mim! Dessa vez vou passar. Pode ficar com a fruta.',[],6.7);
   }
  }],
  ['Agora não',()=>{}]
 ],12);
}
function greetHamilton(n){

 if(npcSpeechState?.npc===n&&npcSpeechState?.kind==='welcome')return;
 hamiltonNear=true;
 showFruitSpeech(n,'Que a paz de Jesus nos acompanhe.',[
  ['Apertar a mão',()=>{
   receptionDone=true;
   try{sessionStorage.setItem('gepe-handshake','done');}catch{}
   const h=n.host,px=avatar.position.x-h.position.x,
     pz=avatar.position.z-h.position.z;
   const approach=Math.atan2(px,pz);
   // Posicionar Aislan à frente de Hamilton, sem corpos se atravessarem.
   // Procurar o ponto livre mais próximo da posição atual do jogador.
   const angles=[0,-.35,.35,-.75,.75,-1.20,1.20,-1.65,1.65,Math.PI];
   const options=angles.map(a=>{
     const v=approach+a;
     return {x:h.position.x+Math.sin(v)*1.28,
       z:h.position.z+Math.cos(v)*1.28};
   });
   const spot=options.find(v=>!isBlocked(v.x,v.z,allObstacles(),.42));
   if(spot)avatar.position.set(spot.x,0,spot.z);
   const faceHamilton=Math.atan2(h.position.x-avatar.position.x,
     h.position.z-avatar.position.z);
   const faceAislan=Math.atan2(avatar.position.x-h.position.x,
     avatar.position.z-h.position.z);
   // As rotações são opostas (180°). A câmera acompanha o corpo de Aislan.
   handshakeFacing={host:h,playerYaw:faceHamilton,hostYaw:faceAislan,
     originalHostYaw:h.rotation.y};
   avatar.rotation.y=faceHamilton;
   h.rotation.y=faceAislan;
   // Enquadramento lateral na terceira pessoa: o jogador enxerga ambos
   // e suas mãos, sem a cabeça de Aislan ocultar Hamilton.
   angle=faceHamilton-Math.PI+(mode==='first'?0:.95);
   handshakeUntil=clock.elapsedTime+2.8;clearKeys();
   status('Hamilton: Que bom ter você aqui! A apresentação está no telão.');
  }]
 ],24,'welcome');
}
const chatPairs=[
 ['Vamos começar o estudo?','Sim, a turma já está chegando.'],
 ['O jardim ficou bonito!','Ficou! Vamos cuidar das flores.'],
 ['Vamos ajudar na arrumação?','Claro, juntos fica mais fácil.'],
 ['Hoje temos encontro na ESDE 3.','Ótimo! Vamos participar.'],
 ['A fonte deixa tudo tranquilo.','É um bom lugar para conversar.'],
 ['Você viu as rosas novas?','Vi! As brancas estão lindas.'],
 ['O importante é acolher bem.','Sempre, com atenção e carinho.'],
 ['Trouxe uma boa reflexão.','Quero ouvir depois do estudo.'],
 ['Que tal visitar a livraria?','Boa ideia! Vamos conhecer.'],
 ['A Vânia já está no ESDE 3?','Está sim, com o Hamilton.'],
 ['O Hamilton preparou a sala?','Sim, está tudo organizado.'],
 ['Vamos separar alguns livros?','Vamos! Todos podem ajudar.'],
 ['O GEPE está cheio de vida!','E de gente disposta a ajudar.'],
 ['Cada gesto de carinho conta.','Com certeza, faz a diferença.'],
 ['Vamos deixar o pátio limpo?','Vamos recolher as folhas.'],
 ['Gostei da conversa de hoje.','Eu também! Aprendi bastante.']
];
// Encontros durante o passeio: duas falas curtas, contextualizadas e alternadas.
const walkingChatPairs=[
 ['Bom dia! Vai para o estudo?','Vou sim, até daqui a pouco!'],
 ['O jardim está florido!','Vamos cuidar dele sempre.'],
 ['Vamos à ESDE 3?','Vamos, a equipe nos espera.'],
 ['Precisamos ajudar na recepção.','Eu posso colaborar!'],
 ['Você viu a fonte?','Está linda hoje!'],
 ['As rosas ficaram bonitas!','Principalmente as amarelas.'],
 ['A sala já está preparada?','Sim, podemos entrar.'],
 ['Vamos conferir os livros?','Claro, depois do encontro.'],
 ['Que bom encontrar você!','É sempre bom estar aqui.'],
 ['A caridade começa com gestos.','E se fortalece na união.'],
 ['Vou ajudar na limpeza.','Ótimo! Eu cuido das folhas.'],
 ['Vamos caminhar juntos?','Vamos! Até o jardim.'],
 ['O jardim está mais bonito hoje.','As flores dão vida à nossa casa.'],
 ['Você já conheceu a livraria?','Ainda não, vou passar por lá.'],
 ['Bom encontrar você pelo caminho!','Igualmente! Tenha uma boa visita.'],
 ['Você vai ajudar nas cestas?','Sim, depois do nosso estudo.'],
 ['As crianças já chegaram para a atividade?','Estão chegando com as famílias.'],
 ['Passei pela fonte agora há pouco.','É um cantinho muito agradável.'],
 ['O salão de prece está aberto?','Sim, a porta fica ali adiante.'],
 ['Como foi o encontro de hoje?','Foi uma boa oportunidade de aprender.'],
 ['Vou levar os materiais para a sala.','Posso ajudar você com isso.'],
 ['Já viu as abelhas no jardim?','Vi sim, as flores estão cheias de vida.'],
 ['Tem mais alguém para receber?','Vamos conferir na entrada.'],
 ['Que bom poder ajudar no GEPE!','Cada pequeno gesto faz diferença.'],
 ['Vamos continuar a visita?','Vamos, ainda temos salas para conhecer.'],
 ['A casa está bem movimentada.','É bom ver as pessoas participando.']
];
let lastWalkingChatAt=-99;
function updateWalkingChats(now){
 // Não interrompe rotas, não prende personagens e não cria obstáculos.
 for(const n of socials){
  const talk=n.walkChat;
  if(!talk)continue;
  if(now>=talk.until||rooms.some(r=>Math.hypot(n.host.position.x-r.doorX,n.host.position.z-r.doorZ)<3.4)||n.host.position.distanceTo(talk.partner.host.position)>5.0||
     ['seated','toiletUse','toiletPaper','toiletClean','toiletReady'].includes(n.state)){
    n.walkChat=null;
  }
 }
 if(now-lastWalkingChatAt<4.8||menuActive||slidesOpen)return;
 const walking=n=>
  ['rise','sit','stroll','return','enter','exit','visitApproach','visit','encounter'].includes(n.state)&&
  ((n.route?.length||0)>0||(n.walkBlend||0)>.28)&&
  !n.doorCrossing&&!n.gardenJob&&!n.yieldRoom;
 const nearby=n=>!n.walkChat&&!n.talkPartner&&!insideRoom(n.host.position)&&
  n.host.position.distanceTo(avatar.position)<15&&
  rooms.every(r=>Math.hypot(n.host.position.x-r.doorX,n.host.position.z-r.doorZ)>3.6)&&
  now>=(n.nextWalkChat||0);
 for(const n of socials){
  if(!walking(n)||!nearby(n))continue;
  const other=socials.find(p=>p!==n&&nearby(p)&&walking(p)&&
    p.host.position.distanceTo(n.host.position)>1.25&&p.host.position.distanceTo(n.host.position)<5.6);
  if(!other)continue;
  const pair=walkingChatPairs[Math.floor(now/5.4+n.i*3+other.i*5)%walkingChatPairs.length];
  const shared={started:now,until:now+7.3};
  n.walkChat={...shared,partner:other,line:pair[0],turn:0};
  other.walkChat={...shared,partner:n,line:pair[1],turn:1};
  n.nextWalkChat=now+12+n.i*1.2;
  other.nextWalkChat=now+12+other.i*1.2;
  lastWalkingChatAt=now;
  break;
 }
}
function turnTo(g,target,dt){const desired=Math.atan2(target.x-g.position.x,target.z-g.position.z);const delta=Math.atan2(Math.sin(desired-g.rotation.y),Math.cos(desired-g.rotation.y));g.rotation.y+=delta*(1-Math.exp(-9*dt));return Math.abs(delta)<.18;}
function conversationPairs(dt){for(const n of socials){n.talkPartner=null;n.speaking=false;}const used=new Set();for(const n of socials){if(used.has(n)||!['seated','chat','visit','encounter'].includes(n.state))continue;const partner=socials.filter(p=>p!==n&&!used.has(p)&&(n.state!=='encounter'||p===n.encounterPartner)&&['seated','chat','visit','encounter'].includes(p.state)&&p.host.position.distanceTo(n.host.position)<3.5&&insideRoom(p.host.position)===insideRoom(n.host.position)).sort((a,b)=>a.host.position.distanceTo(n.host.position)-b.host.position.distanceTo(n.host.position))[0];if(!partner)continue;used.add(n);used.add(partner);n.talkPartner=partner;partner.talkPartner=n;// Sentados permanecem alinhados ao banco; somente a cabeça se volta ao colega.
 const face= (who,target)=>{
  if(who.state==='seated'){
   who.host.rotation.y=who.b.yaw;
   const desired=Math.atan2(target.x-who.host.position.x,target.z-who.host.position.z);
   const diff=Math.atan2(Math.sin(desired-who.b.yaw),Math.cos(desired-who.b.yaw));
   if(who.host.portraitHead){
    const yaw=T.MathUtils.clamp(diff,-.42,.42);
    who.host.portraitHead.rotation.y=T.MathUtils.damp(who.host.portraitHead.rotation.y,yaw,4,dt);
   }
   return true;
  }
  return turnTo(who.host,target,dt);
 };
 const a=face(n,partner.host.position),b=face(partner,n.host.position);
 n.facingPartner=partner.facingPartner=a&&b;}}
function updatePortraits(now,dt=.1){conversationPairs(dt);updateWalkingChats(now);const actors=[...new Set([avatar,...npcs,...socials.map(n=>n.host)])];for(const [i,g] of actors.entries()){if(!g.portraitHead||g.memorialRound)continue;
 // Médium na sala GEM: olhos sempre fechados, boca em cadência de manifestação
 // simbólica, sem modificar o rosto dos demais participantes.
 if(g.gemMedium){
   g.portraitEyes.visible=false;
   const {closed,open,corners}=g.expressionParts;
   const phrase=now%3.15;
   const syllable=phrase<2.48?Math.max(0,Math.sin(phrase*13.8+.42*Math.sin(phrase*4.0))):0;
   open.visible=syllable>.09;closed.visible=!open.visible;corners.visible=false;
   open.scale.set(.76+.14*syllable,.12+.54*syllable,1);
   open.position.y=-.013*syllable;
   g.portraitHead.rotation.x=.032+.015*Math.sin(now*.85);
   g.portraitHead.rotation.z=Math.sin(now*.77)*.018;
   g.expression='manifestacao-simbolica';
   continue;
 }
 const phase=(now+i*1.3)%4.7;g.portraitEyes.scale.y=phase<.12?.12:1;g.portraitHead.rotation.z=Math.sin(now*.8+i)*.008;
 const social=socials.find(n=>n.host===g);let speaking=false;
 if(social?.state==='seated'&&!social.talkPartner){
  g.rotation.y=social.b.yaw;
  g.portraitHead.rotation.y=T.MathUtils.damp(g.portraitHead.rotation.y,0,4,dt);
 }
 if(social?.walkChat){
   const speech=social.walkChat,elapsed=now-speech.started;
   speaking=speech.turn===0?(elapsed>=.20&&elapsed<3.0):(elapsed>=3.18&&elapsed<6.65);
   social.speaking=speaking;
   social.line=speech.line;
 }else if(social?.talkPartner&&social.facingPartner){
   const first=Math.min(social.i,social.talkPartner.i);
   const phase=Math.floor(now/3.8)%2;
   const pair=chatPairs[(Math.floor(now/7.6)+first*3)%chatPairs.length];
   speaking=phase===(social.i===first?0:1);
   social.speaking=speaking;
   social.line=pair[phase];
 }
 if(esdeSpeaker?.host===g&&esdeSpeaker.rise>.72){const facing=turnTo(g,avatar.position,dt);speaking=facing&&(Math.floor(now/3)%2)===(g.portraitStyle==='hamilton'?0:1);}if(npcSpeechState?.npc.host===g)speaking=true;
 if(currentRoom?.facilitator===g&&tour.seated!==null)speaking=turnTo(g,avatar.position,dt)&&now%5<3.8;
 if(g===avatar)speaking=playTime<playerFruitUntil;
 const running=g===avatar&&!!avatar.sprinting;
 const smile=!speaking&&!running&&(now+i*2.7)%17>13.7;const {closed,open,corners}=g.expressionParts;
 const syllable=.12+.88*Math.abs(Math.sin(now*(9+i%3)+i));
 closed.visible=!running&&(!speaking||syllable<.2);
 open.visible=running||(speaking&&syllable>=.2);
 corners.visible=smile;
 closed.scale.x=smile?1.12:1;
 open.scale.y=running?.56+.18*Math.abs(Math.sin(now*7)):speaking?syllable:1;
 if(g===avatar){
  g.portraitHead.rotation.z=T.MathUtils.damp(g.portraitHead.rotation.z,running?Math.sin(now*7)*.015:0,8,dt);
 }
 g.expression=running?'running':speaking?'talking':smile?'smile':'neutral';}}
// Conversas dos visitantes aparecem como legenda discreta, não como janela
// na frente dos personagens. Uma fala por vez evita balões sobrepostos na TV.
// One coherent speaker bubble at a time, attached to its own moving character.
let activeSocialBubble=null;
function updateSpeechBubbles(){
 const oldCaption=document.getElementById('socialCaption');
 if(oldCaption)oldCaption.hidden=true;
 const blocked=menuActive||slidesOpen||$('welcome').open||
   $('conversation').open||$('mapDialog').open||
   !$('receptionBubble').hidden||!!npcSpeechState;
 const possible=blocked?[]:socials.filter(n=>
  n.speaking&&n.line&&n.host.position.distanceTo(avatar.position)<15&&
  insideRoom(n.host.position)===currentRoom
 ).map(n=>{
   const p=n.host.position.clone().add(new T.Vector3(0,2.67,0)).project(camera);
   return {n,p,dist:n.host.position.distanceTo(avatar.position)};
 }).filter(o=>o.p.z>-1&&o.p.z<1&&Math.abs(o.p.x)<.95&&Math.abs(o.p.y)<.94);
 const speaker=possible.sort((a,b)=>a.dist-b.dist)[0]||null;
 for(const n of socials){
  if(n.bubble&&n!==speaker?.n)n.bubble.hidden=true;
 }
 if(!speaker){activeSocialBubble=null;return;}
 const n=speaker.n;
 if(!n.bubble){
  n.bubble=document.createElement('div');
  n.bubble.className='npcSpeech npc-world-bubble';
  n.bubble.setAttribute('role','status');
  const name=document.createElement('strong');name.className='npc-bubble-name';
  const message=document.createElement('div');message.className='npc-bubble-message';
  n.bubble.append(name,message);
  document.body.append(n.bubble);
 }
 n.bubble.children[0].textContent=n.name;
 if(n.bubble.children[1].textContent!==n.line)n.bubble.children[1].textContent=n.line;
 n.bubble.hidden=false;
 const hx=(speaker.p.x*.5+.5)*innerWidth;
 const hy=(-speaker.p.y*.5+.5)*innerHeight;
 const people=npcScreenAvoidRects();
 placeNpcBubble(n.bubble,hx,hy,innerWidth,innerHeight,{
   gap:18,topMargin:12,bottomMargin:15,
   avoidRects:people,speakerRect:people.find(r=>r.host===n.host)
 });
 n.label.hidden=true;
 activeSocialBubble=n;
}

function updateProps(now){for(const n of socials)if(n.gardenJob?.phase==='eat'&&n.gardenJob.mesh)animateEating(n.host,n.gardenJob.mesh,(now-(n.gardenJob.until-2))/2,now);if(receptionFruitAction){const f=receptionFruitAction;if(now>=f.until){f.mesh.parent?.remove(f.mesh);f.mesh.geometry.dispose();f.host.arms[1].quaternion.identity();receptionFruitAction=null;}else animateEating(f.host,f.mesh,Math.min(1,(now-f.started)/2.5),now);}const shaking=now<handshakeUntil;handPaper.visible=holdingPaper;firstHand.visible=mode==='first'&&(holdingPaper||shaking);firstPaper.visible=holdingPaper;firstHand.rotation.x=shaking?Math.sin(now*9)*.12:0;firstHand.position.y=shaking?-.25:-.31;if(holdingPaper)avatar.arms[1].rotation.x=-.85;if(shaking&&handshakeFacing){
   const h=handshakeFacing.host;
   avatar.rotation.y=handshakeFacing.playerYaw;
   h.rotation.y=handshakeFacing.hostYaw;
   if(mode==='first')angle=handshakeFacing.playerYaw-Math.PI;
   // Duas mãos DIREITAS à frente do corpo; inclinação para o centro.
   const greeting=-1.22+Math.sin(now*8.4)*.065;
   avatar.arms[1].rotation.x=greeting;
   h.arms[1].rotation.x=greeting;
   avatar.arms[1].rotation.z=-.48;
   h.arms[1].rotation.z=-.48;
 }else if(handshakeFacing){
   handshakeFacing.host.rotation.y=handshakeFacing.originalHostYaw;
   handshakeFacing.host.arms[1].rotation.z=0;
   handshakeFacing=null;
 }$('dropPaper').hidden=!holdingPaper;heldBookMesh.visible=!!heldBook&&tour.seated===null;firstBook.visible=!!heldBook&&tour.seated===null;if(heldBook){firstHand.visible=mode==='first'&&tour.seated===null;avatar.arms[1].rotation.x=-.85;}if(avatar.hygiene==='cleaning'){avatar.arms[1].rotation.x=.4+Math.sin(now*6)*.08;firstHand.visible=false;}for(const n of socials){if(n.state==='toiletPaper')n.host.arms[1].rotation.z=-.75;if(n.state==='toiletClean')n.host.arms[1].rotation.x=.4+Math.sin(now*6)*.08;}for(const actor of [avatar,...socials.map(n=>n.host)])if(actor.washingUntil>playTime)actor.arms.forEach((a,i)=>a.rotation.x=-1.15+Math.sin(now*7+i)*.12);}
function showMenu(){menuActive=true;clearKeys();autoWalk=null;narration.stop();soundtrack.pause();document.body.classList.add('menu-open');if($('welcome').open)$('welcome').close();$('welcome').showModal();}
function keepCoverVisible(){if(menuActive){clearKeys();if($('welcome').open)$('welcome').close();$('welcome').showModal();$('fullscreen').focus?.();}}
async function fullscreen(event){event?.preventDefault();event?.stopPropagation();clearKeys();drag=false;try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw Error('unsupported');keepCoverVisible();resize();}catch{keepCoverVisible();$('menuMessage').textContent='Este navegador não liberou tela cheia. No computador, você também pode usar F11.';}}
document.addEventListener('fullscreenchange',()=>{keepCoverVisible();resize();});
$('fullscreen').onclick=fullscreen;$('fullscreenGame').onclick=fullscreen;
$('returnMenu').onclick=()=>{$('cameraControls').hidden=true;showMenu();};
$('exitGame').onclick=()=>{soundtrack.pause();narration.stop();clearKeys();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});window.close();$('menuMessage').textContent='Jogo encerrado. Você pode fechar esta aba ou clicar em Iniciar para voltar.';};
$('welcome').addEventListener('pointerdown',e=>e.stopPropagation());
$('welcome').addEventListener('cancel',e=>e.preventDefault());
$('start').addEventListener('click',()=>{soundtrack.start(true);});
$('closeSlides').onclick=closePresentation;$('slidesFullscreen').onclick=()=>{$('slidesViewer').requestFullscreen?.().catch(()=>{});};
$('soundQuick').onclick=()=>{$('musicToggle').click();narration.setMasterEnabled(soundtrack.enabled);};
const readingTitles=['Acolher com atenção','Escolhas e responsabilidade','Cuidar da nossa casa'];
const readings=[['Acolher começa com a escuta. Dar atenção a alguém é reservar espaço para sua história, sem interromper ou julgar.','Uma atitude simples pode fazer diferença: apresentar a casa a quem chega, oferecer ajuda e respeitar o tempo de cada pessoa.','Para refletir: como você pode acolher melhor alguém hoje?'],['Nossas escolhas influenciam a convivência. Antes de agir, podemos pensar nas consequências para nós e para os outros.','Reconhecer um erro permite mudar de atitude. Pedir desculpas e reparar o que for possível são passos concretos de responsabilidade.','Para refletir: qual pequena atitude você gostaria de melhorar?'],['Uma casa acolhedora é construída pelo cuidado de todos. Guardar um livro, descartar o papel e deixar o espaço organizado ajudam quem vem depois.','O cuidado também aparece no respeito às pessoas: aguardar a vez, compartilhar os espaços e oferecer ajuda quando necessário.','Para refletir: que cuidado você pode praticar durante esta visita?']];
function bookShelf(r){if(garden.tool||garden.fruit){status("Guarde as ferramentas ou termine a fruta primeiro.");return;}if(heldBook){heldBook.mesh.visible=true;heldBook=null;r.readingBook.visible=false;status('Livro devolvido à estante. Obrigado pelo cuidado!');return;}if(holdingPaper){status('Descarte o papel antes de pegar um livro.');return;}openDialog(r,'Escolha uma leitura','Leve um livro à mesa. São leituras reflexivas originais do jogo, não trechos de obras publicadas.',[...readingTitles.map((name,i)=>[name,()=>{heldBook={i,mesh:r.books[i],room:r};heldBook.mesh.visible=false;status('Livro na mão. Aproxime-se da cadeira junto à mesa e pressione E.');},i===0]),['Agora não',()=>{}]]);}
function readBook(r,page=0){if(!heldBook)return;if(tour.seated===null){tour.accept(r.id);seat(r);$('lesson').hidden=true;}r.readingBook.visible=true;openDialog(r,readingTitles[heldBook.i],readings[heldBook.i][page],[...(page<2?[['Próxima página',()=>readBook(r,page+1),true]]:[['Concluir leitura',()=>{r.readingBook.visible=false;stand();status('Leitura concluída. Leve o livro de volta à estante.');},true]]),['Guardar e levantar',()=>{r.readingBook.visible=false;stand();}]],'Leitura original criada para o jogo · '+(page+1)+' / 3');}
const heldBookMesh=box(0,-.6,.18,.36,.48,.09,'#986442',avatar.arms[1]);heldBookMesh.visible=false;const firstBook=box(0,.12,-.1,.3,.4,.07,'#986442',firstHand);firstBook.visible=false;
function toiletDialog(b){
 if(b.occupant){status('Vaso ocupado. Aguarde sua vez.');return;}
 // Um único E inicia o uso do vaso, sem modal ou confirmação central.
 b.occupant=avatar;avatar.pantsTarget=1;
 clearKeys();autoWalk=null;toiletTransition={seat:b,until:playTime+.7};
 status('Sentando no vaso. Pegue papel e use E para a higiene antes de levantar.');
}
function washHands(sink,actor){const target=sink.water.position;actor.rotation.y=Math.atan2(target.x-actor.position.x,target.z-actor.position.z);if(actor===avatar){angle=actor.rotation.y-Math.PI;pitch=-.2;}sink.until=Math.max(sink.until,playTime+5);actor.washingUntil=playTime+5;if(actor===avatar)status('Torneira aberta. Lavando as mãos… A água fecha automaticamente.');}
function updateClothes(g,dt){const target=g.pantsTarget||0;g.pantsAmount=T.MathUtils.damp(g.pantsAmount||0,target,7,dt);if(!g.clothes&&target){g.clothes=g.legs.map(l=>{const upper=box(0,-.23,0,.245,.46,.295,'#c99675',l);upper.material=g.children[1].material;const band=box(0,-.015,0,.33,.16,.37,'#426f9c',l.knee);return {l,upper,band,denim:l.children[0],shin:l.knee.children[0]};});}if(g.clothes)for(const c of g.clothes){const down=g.pantsAmount>.5;c.upper.visible=down;c.band.visible=down;c.denim.visible=!down;c.shin.material=mat('#426f9c');}}
function hygieneHint(){return 'Banheiro';}
function toiletAction(){if(benchSeated?.name!=='Vaso sanitário')return;if(avatar.hygiene==='done'){stand();return;}if(avatar.hygiene==='cleaning')return;if(!holdingPaper){askPaper();return;}avatar.hygiene='cleaning';avatar.cleanUntil=playTime+2.2;status('Fazendo a higiene… Aguarde um instante.');}
function updateAmenities(dt){if(menuActive||slidesOpen)return;if(avatar.hygiene==='cleaning'&&playTime>=avatar.cleanUntil){holdingPaper=false;avatar.hygiene='done';status('Higiene concluída e papel descartado. Agora você pode levantar.');}const toiletSeated=benchSeated?.name==='Vaso sanitário';$('stand').disabled=toiletSeated&&avatar.hygiene!=='done';$('stand').textContent=toiletSeated&&avatar.hygiene!=='done'?'Levantar após a higiene':'Q · Levantar';if(toiletTransition&&playTime>=toiletTransition.until){const b=toiletTransition.seat;toiletTransition=null;sitBench(b);}for(const r of rooms){if(r.apparition){const age=playTime-(r.enteredAt??Infinity);r.apparition.visible=currentRoom===r&&age>=10&&age<13;}if(r.sink)r.sink.water.visible=playTime<r.sink.until;}for(const actor of [avatar,...socials.map(n=>n.host)])updateClothes(actor,dt);}
function updateNpcBathroom(n,dt){const r=n.travelRoom;if(!r?.bath)return false;const b=r.toilets[0];if(n.state==='bathWaitApproach'&&!n.route.length){n.state='waitToilet';return true;}if(n.state==='waitToilet'){if(!b.occupant){b.occupant=n;n.toilet=b;socialRoute(n,b.stand,'toiletApproach');}return true;}if(n.state==='toiletApproach'&&!n.route.length){n.host.pantsTarget=1;n.state='toiletLower';n.wait=.7;return true;}if(n.state==='toiletLower'){n.wait-=dt;if(n.wait<=0){n.host.position.set(b.x,.14,b.z);n.host.rotation.y=b.yaw;n.state='toiletUse';n.wait=5+n.i*.3;}return true;}if(n.state==='toiletUse'){n.wait-=dt;if(n.wait<=0){n.state='toiletPaper';n.wait=1.2;if(!n.paper)n.paper=box(0,-.64,.12,.2,.28,.025,'#fffdf4',n.host.arms[1]);n.paper.visible=true;}return true;}if(n.state==='toiletPaper'){n.wait-=dt;if(n.wait<=0){n.state='toiletClean';n.wait=2.2;}return true;}if(n.state==='toiletClean'){n.wait-=dt;if(n.wait<=0){n.paper.visible=false;n.state='toiletReady';}return true;}if(n.state==='toiletReady'){if(!isBlocked(b.stand.x,b.stand.z,solids.filter(o=>o!==n.collider),.56)){n.host.position.set(b.stand.x,0,b.stand.z);n.host.pantsTarget=0;b.occupant=null;n.toilet=null;socialRoute(n,r.sink.stand,'washApproach');}return true;}if(n.state==='washApproach'&&!n.route.length){washHands(r.sink,n.host);n.state='washing';n.wait=5;return true;}if(n.state==='washing'){n.wait-=dt;if(n.wait<=0)socialRoute(n,r.toWorld(0,-3.5),'exit');return true;}return false;}
const garden=createGarden({scene,box,avatar,solids,isBlocked,status,openDialog,bins,camera,compat,getMode:()=>mode,onFruitEaten:()=>showPlayerFruitSpeech('Hum, que fruta saborosa!'),
 isOutdoorDrop:(x,z)=>!rooms.some(r=>{const q=worldToLocal(r,{x,z});return Math.abs(q.u+r.doorOffset)<r.w/2+1.1&&q.v>-1.1&&q.v<r.d+1.1;}),
 getWalkers:()=>[avatar,...npcs,...socials.map(n=>n.host)],
 onFruitCrushed:()=>soundtrack.playFruitSquash()});
plaque('JARDINAGEM',garden.station.x,1.8,garden.station.z+.35,2.6,1);
const realGepe=createRealGepe({scene,box,obstacle,rooms,wallVisuals,solids,avatar,getPaused:()=>menuActive||slidesOpen,status,compat});
 cameraBlockers.push(...wallVisuals.filter(w=>w.room===-1).map(w=>w.mesh),...realGepe.doors.map(d=>d.hinge));
 const atmosphere=createAtmosphere({scene,sun,ambient,box,obstacle,isBlocked,solids});
const streetLife=createStreetLife({scene,box,compat,rooms,solids,isBlocked,getTrafficObstacles:()=>realGepe.parked.map(c=>({...c.col,x:c.group.position.x,z:c.group.position.z,yaw:c.group.rotation.y}))});
const urbanLife=createUrbanLife({scene,compat,solids,isBlocked,getPeoplePositions:()=>[avatar.position,...socials.map(n=>n.host.position),...realGepe.parked.flatMap(c=>{
 const p=c.group.position,y=c.group.rotation.y;return [-c.col.halfLength*.75,0,c.col.halfLength*.75].map(d=>({x:p.x+Math.sin(y)*d,z:p.z+Math.cos(y)*d}));
})],isOutsideRooms:(x,z)=>!insideRoom({x,z})});
urbanActors=urbanLife;trafficActors=streetLife;
function trafficColliders(){return (trafficActors?.vehicles||[]).map(c=>({x:c.group.position.x,z:c.group.position.z,yaw:c.group.rotation.y,w:c.group.userData.width,d:c.group.userData.length,halfWidth:c.group.userData.width/2,halfLength:c.group.userData.length/2,kind:'vehicle'}));}
let walkCamera='near';
driving=createDriving({cars:realGepe.parked,avatar,keys,solids,isBlocked,
 getDynamic:()=>[...urbanLife.colliders,...trafficColliders(),...socials.map(n=>n.collider)],
 getPaused:()=>menuActive||slidesOpen||$('mapDialog').open||document.hidden,
 clearKeys,status,camera,keepCamera:keepCameraInClearSpace,
 onEnter:()=>{walkCamera=mode;autoWalk=null;selectCamera('near');},
 onExit:()=>{selectCamera(walkCamera);angle=avatar.rotation.y-Math.PI;pitch=-.04;}
});
const esdeEntry=rooms.find(r=>r.name==='ESDE 3').toWorld(0,-.85);
// Outdoor walkers route around this doorway; it remains open for the player.
navigator=createNavigator([{x:esdeEntry.x,z:esdeEntry.z,w:3.6,d:2.85,kind:'furniture'},...solids.filter(o=>o.kind!=='door'&&!socials.some(n=>n.collider===o)),...rooms.map(openDoorObstacle)],{radius:.58});
for(const [i,g] of scene.children.filter(g=>g.arms&&g.legs).entries()){if(!g.portraitHead){const h='#'+g.children[2].material.color.getHexString();portrait(g,'guest',{female:i%4===1,beard:i%3===0,hair:[h,h,'#'+g.children[2].material.color.clone().multiplyScalar(.8).getHexString()],...g.portraitOptions});}}
// Todas as pessoas recebem silhueta solar simples em vez de centenas de blocos
// individuais no mapa de sombras, preservando a animação e a jogabilidade.
const shadowActors=scene.children.filter(g=>g.arms&&g.legs);
// Personagens são animados a cada frame: a sombra do mapa solar era
// atualizada a 10 fps e dava trancos. A projeção suave de solo substitui
// somente essas sombras (sem alterar as dos cenários, árvores e edifícios).
for(const person of shadowActors){
 person.traverse(obj=>{if(obj.isMesh)obj.castShadow=false;});
}
for(const tree of garden.trees)tree.crown.traverse(obj=>{if(obj.isMesh&&obj.geometry?.parameters?.width>.7)obj.castShadow=!compat;});
const dynamicShadows=createGroundShadows({scene,actors:shadowActors,trees:garden.trees,lamps:atmosphere.lamps,sun,compat});
selectCamera('near');
$('start').disabled=false;$('start').textContent='▶ Iniciar';document.body.classList.remove('booting');status('Aproxime-se de uma porta para conhecer a sala.');showMenu();camera.position.set(30,10,54);frame();
// Read-only diagnostics for verifying architecture and collision clearances.
export function architectureReport(){return {rooms:rooms.map(r=>({name:r.name,door:{x:r.doorX,z:r.doorZ},inside:r.toWorld(0,1.6),outside:r.toWorld(0,-1.6),angle:r.doorAngle})),solids:solids.length,gateLeaves:realGepe.doors.length,actors:shadowActors.length,rendering:compat?'compatibility':'webgl'};}

export function architectureClearanceReport(){
 const results=rooms.map(r=>{
  const obstacles=solids.filter(o=>o!==r.doorCollider&&o.kind!=='person');
  obstacles.push(doorLeafShape(r,Math.PI/2));
  const start=r.toWorld(0,-1.8),end=r.toWorld(0,2.2),p={...start};
  moveWithCollisions(p,end.x-start.x,end.z-start.z,obstacles,.56);
  return {name:r.name,doorOpenPassage:Math.hypot(p.x-end.x,p.z-end.z)<.12};
 });
 const r=rooms.find(r=>r.name==='Galpão de alimentos');
 const aisle=[-1.8,1.8].map(u=>{const p=r.toWorld(u-r.doorOffset,3),end=r.toWorld(u-r.doorOffset,11);moveWithCollisions(p,end.x-p.x,end.z-p.z,solids.filter(o=>o.kind!=='person'),.56);return Math.hypot(p.x-end.x,p.z-end.z)<.12;});
 return {entries:results,warehouseAisles:aisle};
}
export function parkingChecks(){
 const gates=realGepe.doors.filter(d=>d.width===3.5);
 const staticObs=solids.filter(o=>o.kind!=='person'&&!gates.some(d=>d.col===o));
 const leaves=open=>gates.map(d=>{const ax=d.hinge.position.x,az=d.hinge.position.z,bx=ax+(open?0:d.side*d.width),bz=az-(open?d.width:0);return {kind:'door',doorAx:ax,doorAz:az,doorBx:bx,doorBz:bz,doorHalfThickness:.1};});
 const open=[...staticObs,...leaves(true)],closed=[...staticObs,...leaves(false)];
 const nav=createNavigator(open,{radius:.56,step:.75});
 const stops=[[-8.5,40],[-8.5,34.8],[-28.5,34.8],[-28.5,-32],[-27.67,-39],[-20,-58],[20,-58],[20,-64]];
 const routes=stops.slice(1).map(([x,z],i)=>nav.path({x:stops[i][0],z:stops[i][1]},{x,z}).length>0);
 return {routes,closedGates:[[-8.5,37],[20,-61]].map(([x,z])=>isBlocked(x,z,closed,.56)),sideWalls:[-33,33].map(x=>isBlocked(x,0,open,.56))};
}
export function gemChairCheck(){const r=rooms.find(r=>r.name==='GEM'),p=r.toWorld(-3.8,2.8);return {clear:!isBlocked(p.x,p.z,solids,.56),standing:!r.seat,chairs:solids.filter(o=>o.room===r.id&&o.kind==='chair').length};}
export function warehouseDoorsCheck(){const r=rooms.find(r=>r.name==='Galpão de alimentos'),pass=(u,angle)=>{const p=r.toWorld(u,-1.4),end=r.toWorld(u,1.5);moveWithCollisions(p,end.x-p.x,end.z-p.z,[...solids.filter(o=>o!==r.doorCollider&&o.kind!=='person'),doorLeafShape(r,angle)],.56);return Math.hypot(p.x-end.x,p.z-end.z)<.1};return {leftPass:pass(-6.85,Math.PI/2),rightClosedPass:pass(0,0),rightOpenPass:pass(0,Math.PI/2)}}