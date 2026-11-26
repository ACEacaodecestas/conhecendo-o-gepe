import {loadEnelCar} from './imported-car.js?v=120';
import {makeCar,makeTree} from './scene-models.js?v=120';
import * as T from './three.module.js';
import {isBlocked} from './core.mjs?v=115';
// Architecture interpreted from the owner's photographs; original room routes are retained.
export function createRealGepe({scene,box,obstacle,rooms,wallVisuals,solids,avatar,getPaused,status,compat=false}){
 const parked=[],trees=[];
 const white='#f0efea',blue='#17358d',stone='#c4c4bf',doors=[];
 const root=new T.Group();root.name='GEPE Água Fria · fachada e avenida';scene.add(root);
 function block(x,y,z,w,h,d,c){return box(x,y,z,w,h,d,c,root);}
 function solidWall(x,z,w,h,d){const m=block(x,(h+1.24)/2,z,w,h-1.24,d,white);const stripe=block(x,.62,z,w,1.24,d,blue);wallVisuals.push({mesh:m,room:-1},{mesh:stripe,room:-1});obstacle(x,z,w,d,'wall');}
 function text(label,x,y,z,w,h,size=90,color=blue,bg=white){
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(160*w);canvas.height=Math.ceil(160*h);
  const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  let fs=H*.89;ctx.font='bold '+fs+'px Arial';fs*=Math.min(1,W*.96/ctx.measureText(label).width);
  ctx.font='bold '+fs+'px Arial';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,W/2,H*.52);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);root.add(m);return m;
 }
 // Two lower wings and a raised, shaped central front.
 solidWall(-22.5,37,21,3.5,.38);solidWall(5,37,20,3.5,.38);
 // Continuous enclosure with two 7 m vehicle openings. Short panels render correctly at oblique angles.
 for(const x of [-33,33])for(let i=0;i<14;i++)solidWall(x,33.5-i*7,.38,3.1,7);
 for(const [a,b] of [[-33,16.5],[23.5,33]]){const n=Math.ceil((b-a)/7);for(let i=0;i<n;i++)solidWall(a+(i+.5)*(b-a)/n,-61,(b-a)/n,3.1,.38);}
 function paving(x,z,w,d,color){const m=block(x,-.068,z,w,.08,d,color);m.userData.floor=true;m.userData.floorLayer=-1;}
 paving(0,-42,65.6,37.6,'#bbbcb8');paving(-18.75,34.85,27.5,3.7,stone);paving(-29,6,7.4,61,'#bebfba');
 for(const x of [-23,-18,-13,-8,-3,2,7,12,17]){const m=block(x,-.018,-29,.10,.012,5,'#e0be62');m.userData.floor=true;}
 for(const [i,x,type,c] of [[0,-20.5,'suv','#e9ebe6'],[1,-15.5,'sedan','#225ea7'],[2,9.5,'compact','#c9352c']]){
  const group=makeCar(type,c,i);group.position.set(x,0,-29);group.rotation.y=Math.PI;root.add(group);
  const col=obstacle(x,-29,group.userData.width,group.userData.length,'vehicle');
  col.yaw=Math.PI;col.halfWidth=group.userData.width/2;col.halfLength=group.userData.length/2;
  parked.push({group,col,speed:0,steer:0,name:group.name});
 }
 // Imported car uses the same driving and collision system as the existing fleet.
 loadEnelCar(compat).then(group=>{
  group.position.set(-10.5,0,-29);group.rotation.y=Math.PI;root.add(group);
  const col=obstacle(-10.5,-29,group.userData.width,group.userData.length,'vehicle');
  Object.assign(col,{yaw:Math.PI,halfWidth:group.userData.width/2,halfLength:group.userData.length/2});
  parked.push({group,col,speed:0,steer:0,name:group.name});
 }).catch(error=>{console.error('Falha ao carregar carro Enel',error);status('Não foi possível carregar o carro da Enel. Reabra o jogo para tentar novamente.');});
 for(const x of [-20,-9,2,13]){block(x,2.0,-23.18,1.55,.98,.09,'#244983');for(const dy of [-.25,0,.25])block(x,2+dy,-23.24,1.5,.05,.03,'#abbfc7');}
 solidWall(32,37,2,3.5,.38);
 solidWall(18.2,37,6.4,5.1,.38);solidWall(27.8,37,6.4,5.1,.38);
 const top=new T.Shape();top.moveTo(15,3.2);top.lineTo(21.4,3.2);top.lineTo(21.4,3.35);top.lineTo(23,4.25);top.lineTo(24.6,3.35);top.lineTo(24.6,3.2);top.lineTo(31,3.2);top.lineTo(31,5.1);top.bezierCurveTo(28,5.1,27.1,5.3,25.9,5.85);top.quadraticCurveTo(23,7.6,20.2,5.9);top.bezierCurveTo(18.6,5.35,17,5.1,15,5.1);top.closePath();
 if(compat){
  for(let i=0;i<40;i++){const x=15+(i+.5)*.4;const yTop=5.1+1.7*Math.exp(-Math.pow((x-23)/2.7,2));const yBottom=Math.abs(x-23)<1.6?4.25-Math.abs(x-23)*.56:3.2;block(x,(yTop+yBottom)/2,37,.403,yTop-yBottom,.38,white);}
 }
 const mesh=new T.Mesh(new T.ExtrudeGeometry(top,{depth:.38,bevelEnabled:false,curveSegments:14}),new T.MeshStandardMaterial({color:white,roughness:.95}));mesh.position.z=36.81;root.add(mesh);wallVisuals.push({mesh,room:-1});
 // Triangular iron grille above the passage, without invisible ground collision.
 for(let i=0;i<13;i++){const x=21.5+i*.25,yTop=4.1-Math.abs(x-23)*.54;block(x,(3.15+yTop)/2,37.04,.045,Math.max(.04,yTop-3.15),.07,blue);}
 for(const [x,y,r] of [[23,5.9,.61],[16.3,4.58,.28],[29.8,4.58,.28]]){
  if(compat){for(let i=0;i<12;i++){const a=i*Math.PI*2/12;block(x+Math.cos(a)*r,y+Math.sin(a)*r,37.24,r*.48,r*.48,.065,blue);}block(x,y,37.25,r*1.35,r*1.35,.07,'#bbd6ef');}
  const disc=new T.Mesh(new T.CircleGeometry(r,32),new T.MeshBasicMaterial({color:'#bbd6ef'}));disc.position.set(x,y,37.21);root.add(disc);
  const ring=new T.Mesh(new T.TorusGeometry(r,.065,6,32),new T.MeshStandardMaterial({color:blue}));ring.position.set(x,y,37.23);root.add(ring);
 }
 text('GEPE',28.1,3.55,37.22,4.1,1.15,210);
 text('GRUPO ESPÍRITA PAULO E ESTÊVÃO',28.1,2.92,37.23,4.25,.34,48);
 text('743',29.5,1.85,37.23,1.35,.7,165);
 text('GRUPO ESPÍRITA PAULO E ESTÊVÃO',13.05,2.68,37.24,14.5,.98,120);
 text('Sede Água Fria',17.8,1.75,37.24,5,.72,98);
 function gate({name,x,z,width=1.6,height=3.16,side=1,theta=0,room=null}){
  const hinge=new T.Group();hinge.position.set(x,0,z);hinge.rotation.y=theta;root.add(hinge);
  box(side*width/2,height/2,0,width,height,.12,blue,hinge);
  for(let i=1;i<8;i++)box(side*width*i/8,height/2,.071,.022,height-.12,.025,'#254ca7',hinge);
  for(const face of [-1,1])box(side*(width-.17),1.2,face*.11,.12,.1,.12,'#575960',hinge);
  const col=obstacle(x+side*width/2,z,width,.2,'door');
  const d={name,hinge,col,width,side,theta,angle:0,target:0,room};doors.push(d);sync(d);return d;
 }
 function shape(d,angle){
  const a=d.theta+angle,bx=d.hinge.position.x+d.side*Math.cos(a)*d.width,bz=d.hinge.position.z-d.side*Math.sin(a)*d.width;
  return {doorAx:d.hinge.position.x,doorAz:d.hinge.position.z,doorBx:bx,doorBz:bz,doorHalfThickness:.1,x:(d.hinge.position.x+bx)/2,z:(d.hinge.position.z+bz)/2,w:Math.abs(bx-d.hinge.position.x)+.2,d:Math.abs(bz-d.hinge.position.z)+.2,kind:'door'};
 }
 function sync(d){d.hinge.rotation.y=d.theta+d.angle;Object.assign(d.col,shape(d,d.angle));}
 const left=gate({name:'Portão principal',x:21.4,z:37,side:1}),right=gate({name:'Portão principal',x:24.6,z:37,side:-1});
 for(const [name,mid,z] of [['Entrada do estacionamento',-8.5,37],['Saída do estacionamento',20,-61]]){
  for(const side of [1,-1])gate({name,x:mid-side*3.5,z,width:3.5,height:3.05,side});
 }
 // Start open; both leaves can be closed by the visitor.
 left.angle=left.target=Math.PI/2;right.angle=right.target=-Math.PI/2;sync(left);sync(right);
 // Covered gallery in front of the classroom doors, inspired by the interior video.
 for(let i=0;i<43;i++)for(let j=0;j<3;j++)block(-24.5+i,.042,-12.5+j, .982,.018,.982,(i+j)%2?'#e0dfd8':'#e9e7df');
 const gallery=block(-3.5,3.62,-11.5,44,.16,3.3,white);wallVisuals.push({mesh:gallery,room:-1});
 for(const x of [-3.5,7.5]){const m=block(x,1.8,-9.95,.18,3.6,.18,white);wallVisuals.push({mesh:m,room:-1});obstacle(x,-9.95,.18,.18,'wall');}
 for(const x of [-20,-9,2,13])block(x,3.5,-11.4,1.15,.08,.25,'#fffbe8');
 // Trees pruned at the front, with whitewashed bases as in the photograph.
 for(const [x,z] of [[16.9,40.7],[30.5,40.5]]){
  block(x,.35,z,1,.7,.9,'#eeeeea');trees.push(makeTree(root,x,z,5.7,trees.length));
  obstacle(x,z,1.05,1.05,'tree');

 }
 // Additional carriageway and planted central divider in front of the existing street.
 block(0,-.04,64.2,96,.18,3.4,'#b6b6ad');block(0,.06,64.2,94,.16,2.8,'#77925a');
 block(0,-.10,74.5,96,.17,11.5,'#343c45');
 for(let x=-42;x<45;x+=7){block(x,.006,74.5,3,.016,.13,'#e8c85d');block(x,.02,68.5,1.7,.04,.2,'#d2d3c8');}
 for(let x=-36;x<=36;x+=12){trees.push(makeTree(root,x,64.2,6.4,trees.length));obstacle(x,64.2,1.05,1.05,'tree');}
 block(0,.015,41.8,67,.09,5.4,'#c4c4bf');
 // Explicit touch/keyboard control, active only near an architectural gate.
 const button=document.createElement('button');button.className='real-gepe-gate';button.hidden=true;button.style.cssText='position:fixed;bottom:110px;left:50%;transform:translateX(-50%);z-index:12;padding:12px 18px;border:2px solid white;border-radius:12px;background:#183b8e;color:white;font:bold 15px Arial;max-width:85vw';document.body.append(button);
 let focused=null;
 function toggle(){if(!focused||getPaused())return;const group=doors.filter(d=>d.name===focused.name);const open=Math.abs(group[0].target)<.1;for(const d of group)d.target=open?d.side*Math.PI/2:0;status(open?'Abrindo '+focused.name.toLowerCase()+'.':'Fechando '+focused.name.toLowerCase()+'.');}
 button.onclick=toggle;
 window.addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&focused&&!parked.some(c=>c.occupied)&&!getPaused()){toggle();}});
 return {doors,root,parked,trees,update(dt){
  if(getPaused()){button.hidden=true;return;}
  const car=parked.find(c=>c.occupied);
  if(car){for(const d of doors)if(d.width>3&&Math.hypot(car.group.position.x-(d.hinge.position.x+d.side*d.width/2),car.group.position.z-d.hinge.position.z)<8)d.target=d.side*Math.PI/2;}
  focused=doors.find(d=>Math.hypot(avatar.position.x-(d.hinge.position.x+d.side*d.width/2),avatar.position.z-d.hinge.position.z)<(d.width>3?3.6:2.4))||null;
  button.hidden=!focused||!!car;if(focused)button.textContent='E · '+(Math.abs(focused.target)>.1?'Fechar ':'Abrir ')+focused.name.toLowerCase();
  for(const d of doors){const next=T.MathUtils.damp(d.angle,d.target,5,dt);const leaf=shape(d,next);
   // Never swing a leaf through the visitor: stop until its sweep clears.
   if(!parked.some(c=>isBlocked(c.group.position.x,c.group.position.z,[leaf],Math.max(c.col.halfWidth,c.col.halfLength)))&&!isBlocked(avatar.position.x,avatar.position.z,[leaf],.65)){d.angle=next;sync(d);}
  }
 }};
}