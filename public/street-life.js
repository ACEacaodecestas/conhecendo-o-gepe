import {vehicleOverlap} from './vehicle-collision.js?v=123';
import {roadLoop,buildRoadSurface} from './road-layout.js?v=123';
import {makeCar,animateCar,makeTree} from './scene-models.js?v=120';
import * as T from './three.module.js';

// Decorações e trânsito são visuais; não entram na malha de navegação do GEPE.
// Materiais e geometrias compartilhados reduzem o custo para WebGL.
export function createStreetLife({scene,box,compat=false,rooms=[],solids=[],isBlocked=()=>false,getTrafficObstacles=()=>[]}){
 const root=new T.Group();
 root.name='GEPE · Jardins floridos e ruas externas';
 scene.add(root);
 const shared=new Map(),colored=new Map();
 const material=(hex,emissive=false)=>{
   const key=hex+(emissive?'_glow':'');
   if(!shared.has(key))shared.set(key,new T.MeshStandardMaterial({
     color:hex,roughness:emissive?.45:.86,metalness:emissive?.05:0,
     emissive:emissive?hex:'#000000',emissiveIntensity:emissive?.55:0
   }));
   return shared.get(key);
 };
 const geom=new Map();
 function cube(parent,x,y,z,w,h,d,color,cast=false){
   const key=[w,h,d].join(':');
   if(!geom.has(key))geom.set(key,new T.BoxGeometry(w,h,d));
   const mesh=new T.Mesh(geom.get(key),material(color));
   mesh.position.set(x,y,z);mesh.castShadow=cast&&!compat;mesh.receiveShadow=false;
   parent.add(mesh);return mesh;
 }
 function block(x,y,z,w,h,d,color,parent=root,cast=false){return cube(parent,x,y,z,w,h,d,color,cast);}
 // Rua perimetral dupla, inteiramente fora do limite do jogador (x +/-34, z -29..40).
 // O piso não é obstáculo; nenhum objeto pode alterar portas, colisões ou A*.
 buildRoadSurface(root);
 // Piso urbano nos quatro lados das ruas, meio-fio e canteiros de calçada.
 const curb='#bac1bc',sidewalk='#d6d6ce';
 for(const z of [-62.8,40.8]){
   block(0,-.025,z,75,.14,2.1,sidewalk);
   block(0,.048,z+(z>0?1:-1)*1.0,75,.15,.16,curb);
 }
 for(const x of [-35.8,35.8]){
   block(x,-.025,-11,2.1,.14,107,sidewalk);
   block(x+(x>0?1:-1)*1,.048,-11,.16,.15,107,curb);
 }
 // Linhas amarelas dividindo as faixas e pontilhados brancos no sentido do fluxo.
 const yellow='#e8c85d',white='#e6ecec';
 // Faixa de pedestres na frente e perto da ala leste.
 for(let i=-3;i<=3;i++){
   block(23+i*.83,.014,49.0,.52,.021,8.1,white);
   block(44.2,.014,5+i*.83,8.1,.021,.52,white);
 }
 // Bordas claras de pista; protegidas de cruzar o pátio.


 // Iluminação de semáforo em cruzamentos. Só emissiveIntensity alterna:
 // sem atualizações de materiais ou texturas pesadas por quadro.
 const signals=[];
 function signal(x,z,yaw=0,offset=0){
   const group=new T.Group();group.position.set(x,0,z);group.rotation.y=yaw;root.add(group);
   cube(group,0,1.7,0,.18,3.4,.18,'#3c4b51',true);
   cube(group,0,3.1,.0,.57,1.52,.47,'#253139',true);
   cube(group,0,3.1,.265,.51,1.41,.06,'#52636e');
   const leds=[];
   for(const [i,color] of ['#e94c42','#f2bc37','#4dde73'].entries()){
     const b=cube(group,0,3.54-i*.44,.34,.37,.31,.07,color);
     b.material=material('#263137').clone();
     b.material.color.set(color);
     leds.push({mesh:b,color});
   }
   signals.push({leds,offset});
 }
 signal(-35,40,.15,0);signal(35,-62,-.15,0);
 signal(-35,-62,.15,1);signal(35,40,-.15,1);
 // Placa da faixa de pedestres e listras nos passeios.
 for(const [x,z] of [[26,42.7],[40.4,10]]){
   block(x,1.12,z,.12,2.24,.12,'#667b82');
   block(x,2.33,z,.78,.7,.09,'#175d99');
   block(x,2.33,z+.054,.5,.075,.06,'#ffffff');
   block(x,2.16,z+.054,.19,.09,.06,'#ffffff');
 }

 // Vasos ornamentais: rosas multicoloridas em canteiros compactos.
 // Nunca colocar vasos dentro da área construída de QUALQUER sala.
 const insideAnyRoom=(x,z,padding=.75)=>rooms.some(r=>{
   const dx=x-r.doorX,dz=z-r.doorZ,cs=Math.cos(r.theta),sn=Math.sin(r.theta);
   const u=dx*cs-dz*sn,v=-dx*sn-dz*cs;
   return Math.abs(u)<r.w/2+padding&&v>-padding&&v<r.d+padding;
 });
 const pots=[
   [-27,-18,1.12],[-19,-18,.9],[-9,-18,1.04],[4,-18,.94],[13,-18,1.16],
   [28,-9,1.10],[28,3,.98],[28,16,1.03],
   [14,31,1.18],[7,31,.94],[-4,31,1.08],[-18,31,1.04],
   [-27,11,1.08],[-27,23,.93],
   [-1,7,.86],[11,8,.91],[21,33,.84],[29,33,.96]
 ];
 // Complementos distribuídos pelo pátio, e pares floridos nas entradas
 // selecionadas. A verificação espacial impede sobreposição com móveis/portas.
 const patioCandidates=[
   [-24,3,.94],[-24,17,.91],[-21,27,.98],[-15,18,.90],
   [-6,19,.94],[-2,23,.92],
   [25,24,.90],[25,9,.92],
   [22,2,.88],[17,-3,.88],[10,-5,.92],[4,-10,.90],
   [-17,-2,.87],[-22,-8,.87],
   [-15,35,.90],[11,2,.88],[-3,12,.84]
 ];
 const keepDistance=(x,z,radius=.62)=>{
   if(!Number.isFinite(x)||!Number.isFinite(z))return false;
   if(insideAnyRoom(x,z,.7))return false;
   if(x< -32||x>32||z< -27||z>38)return false;
   if(Math.hypot(x-5,z-10)<5.6)return false; // fonte e bancos
   if(Math.hypot(x-2.8,z+3.4)<2.4)return false; // jardinagem
   if(Math.hypot(x+1,z+6)<3.2)return false; // canteiro central
   if(Math.hypot(x-24,z-35)<3.2)return false; // entrada principal de AISLAN
   for(const room of rooms)if(Math.hypot(x-room.doorX,z-room.doorZ)<2.55)return false;
   if(isBlocked(x,z,solids,radius))return false;
   return !pots.some(([px,pz,ps])=>Math.hypot(px-x,pz-z)<(ps+radius*.7+1.0));
 };
 let patioAdded=0,doorsAdded=0;
 for(const [x,z,size] of patioCandidates){
   if(keepDistance(x,z,size*.66)){
     pots.push([x,z,size]);patioAdded++;
   }
 }
 // Guardar as floreiras na porta do ESDE 3 para os beija-flores.
 const esdeDoorPots=[];
 const flowerDoors=['ESDE 3','Livraria','Salão de prece','Atendimento fraterno','APS','EAD','DIJ','EDE'];
 for(const name of flowerDoors){
   const room=rooms.find(r=>r.name===name);
   if(!room||typeof room.toWorld!=='function')continue;
   for(const side of [-1,1]){
     // 2,5m lateralmente e 1,5m antes da entrada preservam o corredor central.
     const sizes=[.91,1.04],size=sizes[(doorsAdded+1)%sizes.length];
     const candidates=[room.toWorld(side*2.60,-1.35),room.toWorld(side*3.05,-1.78)];
     for(const q of candidates){
       if(!keepDistance(q.x,q.z,size*.66))continue;
       const placed=[q.x,q.z,size];pots.push(placed);doorsAdded++;
       if(name==='ESDE 3')esdeDoorPots.push({pot:placed,side});
       break;
     }
   }
 }
 // Se alguma lateral do ESDE 3 estiver sem jarro, tentar posições livres próximas,
 // sem bloquear a porta ou invadir as salas.
 const esde=rooms.find(r=>r.name==='ESDE 3');
 if(esde){for(const side of [-1,1]){
   if(esdeDoorPots.some(p=>p.side===side))continue;
   for(const [u,v] of [[3.35,-1.65],[3.8,-1.9],[4.15,-2.2],[2.9,-2.4]]){
     const q=esde.toWorld(side*u,v),size=.86;
     if(!keepDistance(q.x,q.z,size*.66))continue;
     const placed=[q.x,q.z,size];pots.push(placed);doorsAdded++;
     esdeDoorPots.push({pot:placed,side});break;
   }
 }}
 // Manter plantas apenas na área externa: filtrar também a lista original,
 // não apenas os vasos candidatos adicionados nas atualizações anteriores.
 for(let i=pots.length-1;i>=0;i--){
   if(insideAnyRoom(pots[i][0],pots[i][1],.65))pots.splice(i,1);
 }
 // Vasos excedentes indicados nas fotos: atrás da ala norte,
 // ao lado da lixeira/banco na fonte, no corredor do GEM e na calçada da rua.
 // Remover ANTES de criar flores, colisores, abelhas ou beija-flores:
 // insetos e aves são automaticamente realocados aos vasos restantes.
 const originalPotPalette=new Map(pots.map((pot,i)=>[pot,i]));
 const excessPots=[[21,33],[29,33],[-15,35],[-3,12],[11,8],[-27,-18]];
 for(let i=pots.length-1;i>=0;i--){
   if(excessPots.some(([x,z])=>Math.hypot(pots[i][0]-x,pots[i][1]-z)<.35))
     pots.splice(i,1);
 }
 // Reserva exclusiva: vasos do ESDE 3 e mais oito espalhados pelo pátio.
 const birdPots=esdeDoorPots.filter(p=>pots.includes(p.pot)).map(p=>p.pot);
 for(const [gx,gz] of [[21,33],[-19,-18],[28,16],[-27,23],[7,31],[28,-9],[14,31],[-27,-18]]){
   const choice=pots.filter(p=>!birdPots.includes(p))
     .sort((a,b)=>Math.hypot(a[0]-gx,a[1]-gz)-Math.hypot(b[0]-gx,b[1]-gz))[0];
   if(choice)birdPots.push(choice);
 }
 // Vasos possuem colisão real; a navegação dos visitantes será construída
 // depois, portanto as rotas já contornam os vasos ao caminhar e levantar.
 let potColliders=0;
 for(const [x,z,size] of pots){
   if(!isBlocked(x,z,solids,.53*size)){
     solids.push({x,z,w:1.14*size,d:1.14*size,kind:'flowerpot'});
     potColliders++;
   }
 }
 // Todas as pétalas e folhas usam instancing quando WebGL está disponível.
 const petals=[],leaves=[],stems=[];
 const dummy=new T.Object3D();
 const seeded=i=>{const v=Math.sin(i*127.1+31.4)*43758.5453;return v-Math.floor(v);};
 const roseColors=['#bb283c','#f1c94d','#f9f4e8','#e8504f','#ffd86a','#ffffff'];
 function blossom(groupX,groupZ,x,y,z,scale,color,seed){
   const cx=groupX+x,cz=groupZ+z;
   stems.push([cx,y-.20*scale,cz,.055*scale,.48*scale,.055*scale,'#507842']);
   for(let j=0;j<4;j++){
     const a=j*Math.PI/2+seed;
     leaves.push([cx+Math.cos(a)*.22*scale,y-.30*scale,cz+Math.sin(a)*.22*scale,.35*scale,.12*scale,.19*scale,j%2?'#4f8e50':'#76a85b',a]);
   }
   for(let j=0;j<6;j++){
     const a=j*Math.PI*2/6;
     petals.push([cx+Math.cos(a)*.145*scale,y+.015*scale,cz+Math.sin(a)*.145*scale,.20*scale,.105*scale,.20*scale,color,a]);
   }
   petals.push([cx,y+.065*scale,cz,.18*scale,.12*scale,.18*scale,color,0]);
 }
 for(const [order,potData] of pots.entries()){
   const [x,z,size]=potData;
   const idx=originalPotPalette.get(potData)??order;
   const pot=new T.Group();pot.position.set(x,0,z);root.add(pot);
   const body=['#b87355','#a8b4b8','#a08d76','#c99e73'][idx%4];
   cube(pot,0,.41*size,0,1.04*size,.74*size,1.02*size,body,idx%4===0);
   cube(pot,0,.81*size,0,1.18*size,.14*size,1.15*size,'#d6c4a2');
   cube(pot,0,.885*size,0,.91*size,.06*size,.90*size,'#493b31');
   for(let k=0;k<5;k++){
     const angle=k*Math.PI*2/5+.15*idx;
     const r=.28*size;
     const fx=Math.cos(angle)*r,fz=Math.sin(angle)*r;
     const tall=(k%2?1.03:.84)*size;
     blossom(x,z,fx,.90*size+tall*.50,fz,.85*size,roseColors[(idx+k)%roseColors.length],seeded(idx*4+k));
   }
   for(let k=0;k<7;k++){
     const a=k*2.399+idx,rr=.22+(k%2)*.1;
     leaves.push([x+Math.cos(a)*rr*size,1.01*size,z+Math.sin(a)*rr*size,.34*size,.20*size,.19*size,'#3d784a',a]);
   }
 }
 function addInstances(items,name){
   if(!items.length)return;
   if(compat){
     for(const [x,y,z,w,h,d,color] of items){cube(root,x,y,z,w,h,d,color);}
     return;
   }
   const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
     new T.MeshStandardMaterial({color:'#ffffff',roughness:.84,side:T.DoubleSide}),items.length);
   mesh.name=name;mesh.castShadow=false;mesh.receiveShadow=false;
   for(let i=0;i<items.length;i++){
     const [x,y,z,w,h,d,color,a=0]=items[i];
     dummy.position.set(x,y,z);dummy.rotation.set(0,a,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
     mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(color));
   }
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   root.add(mesh);
 }
 addInstances(stems,'Cabos de flores');addInstances(leaves,'Folhagens');addInstances(petals,'Pétalas de rosas');
 // Abelhas pequenas, com ferrão pontiagudo, distribuídas em vasos diferentes
 // daqueles visitados pelos beija-flores do ESDE 3 e do pátio.
 const bees=[];
 const beeTargets=[
   [11,8],[-1,7],[-24,17],[28,-9],[-27,-18],[28,3],
   [-27,23],[25,24],[13,-18],[-4,31],[4,-18],[28,16]
 ];
 const wingMat=new T.MeshStandardMaterial({
   color:'#edf8fc',transparent:true,opacity:.73,depthWrite:false,
   roughness:.32,side:T.DoubleSide
 });
 const beeShape=new T.SphereGeometry(1,10,8);
 const stingerShape=new T.ConeGeometry(.035,.16,7);
 const beePots=[];
 for(const [tx,tz] of beeTargets){
   const pot=pots.filter(p=>!birdPots.includes(p)&&!beePots.includes(p))
     .sort((a,b)=>Math.hypot(a[0]-tx,a[1]-tz)-Math.hypot(b[0]-tx,b[1]-tz))[0];
   if(pot)beePots.push(pot);
 }
 const beeOval=(parent,x,y,z,w,h,d,color)=>{
   const mesh=new T.Mesh(beeShape,material(color));
   mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
 };
 for(let i=0;i<beePots.length;i++){
   const pot=beePots[i],group=new T.Group();
   group.name='Abelha com ferrão · vaso '+(i+1);
   group.scale.setScalar(.90);
   root.add(group);
   // Anatomia: abdômen oval, faixas, cabeça, olhos, antenas, seis pernas.
   beeOval(group,0,0,-.025,.145,.117,.235,'#e6b931');
   for(const z of [-.12,.005])beeOval(group,0,.005,z,.149,.121,.031,'#272a26');
   beeOval(group,0,.022,.224,.106,.100,.112,'#ecc443');
   for(const side of [-1,1]){
     beeOval(group,side*.073,.058,.291,.022,.025,.023,'#1d272b');
     cube(group,side*.084,.147,.27,.024,.085,.024,'#34332a');
     for(const z of [-.125,-.025,.075]){
       const leg=cube(group,side*.125,-.116,z,.022,.13,.026,'#40382d');
       leg.rotation.z=side*.26;
     }
   }
   const sting=new T.Mesh(stingerShape,material('#241d18'));
   sting.rotation.x=-Math.PI/2; // ponta do ferrão para trás, em direção a -Z
   sting.position.set(0,-.017,-.278);
   sting.name='Ferrão';group.add(sting);
   const wings=[];
   for(const side of [-1,1]){
     const hinge=new T.Group();hinge.position.set(side*.083,.113,-.035);
     group.add(hinge);
     const wing=new T.Mesh(beeShape,wingMat);
     wing.scale.set(.118,.024,.184);
     wing.position.set(side*.120,.039,-.085);
     wing.rotation.y=side*.24;
     hinge.add(wing);wings.push({hinge,side});
   }
   const [x,z,size]=pot,y=1.46*size+.22;
   group.position.set(x,y,z);
   bees.push({group,wings,anchorX:x,anchorZ:z,centerY:y,
     x,z,y,targetX:x,targetZ:z,targetY:y,next:0,
     phase:i*1.73,lastX:x,lastZ:z});
 }
 function animateBees(dt,seconds){
   for(const bee of bees){
     if(seconds>=bee.next){
       // Voo ao redor das flores. A floreira é um obstáculo para pedestres,
       // mas não bloqueia o inseto que voa acima dela.
       const a=Math.random()*Math.PI*2,r=.14+Math.random()*.35;
       bee.targetX=bee.anchorX+Math.cos(a)*r;
       bee.targetZ=bee.anchorZ+Math.sin(a)*r;
       bee.targetY=bee.centerY+(Math.random()-.5)*.32;
       bee.next=seconds+1.2+Math.random()*2.1;
     }
     const f=1-Math.exp(-dt*1.45);
     bee.x+=(bee.targetX-bee.x)*f;
     bee.z+=(bee.targetZ-bee.z)*f;
     bee.y+=(bee.targetY-bee.y)*f;
     const px=bee.x+.027*Math.sin(seconds*2.7+bee.phase);
     const pz=bee.z+.027*Math.cos(seconds*2.2+bee.phase);
     bee.group.position.set(px,bee.y+.034*Math.sin(seconds*7.2+bee.phase),pz);
     const dx=px-bee.lastX,dz=pz-bee.lastZ;
     if(Math.hypot(dx,dz)>.00002){
       const facing=Math.atan2(dx,dz);
       const diff=Math.atan2(Math.sin(facing-bee.group.rotation.y),
         Math.cos(facing-bee.group.rotation.y));
       bee.group.rotation.y+=diff*(1-Math.exp(-5*dt));
     }
     bee.lastX=px;bee.lastZ=pz;
     bee.group.rotation.z=Math.sin(seconds*2.5+bee.phase)*.045;
     for(const {hinge,side} of bee.wings){
       hinge.rotation.z=side*(.27+.47*Math.sin(seconds*46+bee.phase));
       hinge.rotation.x=.10*Math.cos(seconds*46+bee.phase);
     }
   }
 }
 // Beija-flores nos jarros da porta do ESDE 3 e em diversos vasos do pátio,
 // sempre separados dos vasos visitados pelas abelhas.
 const hummingbirds=[];
 const nectarPots=birdPots.filter(p=>!bees.some(b=>Math.hypot(p[0]-b.anchorX,p[1]-b.anchorZ)<.2));
 for(let i=0;i<nectarPots.length;i++){
   const pot=nectarPots[i],group=new T.Group(),body=new T.Group();
   group.name=i<esdeDoorPots.length
     ?'Beija-flor sugando néctar na porta do ESDE 3 '+(i+1)
     :'Beija-flor sugando néctar no pátio '+(i+1);
   group.add(body);root.add(group);
   group.scale.setScalar(.54);
   const variant=i%2===0;
   const oval=(x,y,z,rx,ry,rz,color)=>{
     const shape=new T.Mesh(new T.SphereGeometry(1,10,8),material(color));
     shape.position.set(x,y,z);shape.scale.set(rx,ry,rz);body.add(shape);return shape;
   };
   oval(0,0,0,.145,.135,.245,variant?'#087e62':'#267caa');
   oval(0,-.075,.085,.105,.075,.15,'#e5e8d0');
   oval(0,.085,.18,.125,.117,.125,variant?'#138e70':'#269ab4');
   oval(0,.035,.272,.078,.045,.045,variant?'#a83765':'#bf4880');
   for(const side of [-1,1]){
     oval(side*.10,.123,.235,.018,.021,.023,'#111b22');
     const tail=oval(side*.055,-.042,-.29,.042,.027,.15,variant?'#15594d':'#215a77');
     tail.rotation.y=side*.25;
   }
   // Bico fino, que se dirige ao centro da flor durante a alimentação.
   const beak=new T.Mesh(new T.ConeGeometry(.022,.34,7),material('#293238'));
   beak.rotation.x=Math.PI/2;beak.position.set(0,.038,.45);body.add(beak);
   const wings=[];
   for(const side of [-1,1]){
     const hinge=new T.Group();hinge.position.set(side*.115,.052,-.085);body.add(hinge);
     const blade=new T.Mesh(new T.ConeGeometry(.063,.28,5),material('#25444b'));
     blade.rotation.z=side*-1.15;blade.rotation.y=side*.20;
     blade.position.set(side*.12,.075,-.10);
     hinge.add(blade);wings.push({hinge,side});
   }
   // Usar a localização REAL dos centros das cinco flores criadas em blossom().
   const idx=originalPotPalette.get(pot)??pots.indexOf(pot),flowers=[];
   for(let k=0;k<5;k++){
     const a=k*Math.PI*2/5+.15*idx,r=.28*pot[2];
     const tall=(k%2?1.03:.84)*pot[2];
     flowers.push({x:pot[0]+Math.cos(a)*r,
       z:pot[1]+Math.sin(a)*r,y:.90*pot[2]+tall*.50,
       dx:Math.cos(a),dz:Math.sin(a)});
   }
   const initialY=1.84*pot[2];
   group.position.set(pot[0]+.54,initialY,pot[1]+.16);
   hummingbirds.push({group,body,wings,flowers,flowerIndex:i%5,
     anchorX:pot[0],anchorZ:pot[1],size:pot[2],
     x:pot[0]+.54,z:pot[1]+.16,y:initialY,
     targetX:pot[0]+.54,targetZ:pot[1]+.16,targetY:initialY,
     state:'patrol',next:1.4+i*.28,phase:i*1.83});
 }
 function animateHummingbirds(dt,seconds){
   for(const bird of hummingbirds){
     // Ciclo: sobrevoar -> chegar à flor -> tocar com o bico e beber -> levantar.
     const flower=bird.flowers[bird.flowerIndex];
     if(seconds>=bird.next){
       if(bird.state==='patrol'){
         bird.state='approach';bird.next=seconds+1.5;
       }else if(bird.state==='approach'){
         bird.state='sip';bird.next=seconds+2+Math.random()*.9;
       }else if(bird.state==='sip'){
         bird.state='lift';bird.next=seconds+1.4;
       }else{
         bird.state='patrol';
         bird.flowerIndex=(bird.flowerIndex+1+Math.floor(Math.random()*2))%bird.flowers.length;
         bird.next=seconds+1.6+Math.random()*.9;
       }
     }
     const nectar=bird.flowers[bird.flowerIndex];
     // Corpo fica a cerca de 32 cm da flor; bico (escala .54) alcança seu centro.
     if(bird.state==='approach'||bird.state==='sip'){
       const offset=bird.state==='sip'?.32:.43;
       bird.targetX=nectar.x+nectar.dx*offset;
       bird.targetZ=nectar.z+nectar.dz*offset;
       bird.targetY=nectar.y+(bird.state==='sip'?-.01:.16);
     }else if(bird.state==='lift'){
       bird.targetX=nectar.x+nectar.dx*.52;
       bird.targetZ=nectar.z+nectar.dz*.52;
       bird.targetY=nectar.y+.51;
     }else{
       const orbit=seconds*.75+bird.phase,rr=.50;
       bird.targetX=bird.anchorX+Math.cos(orbit)*rr;
       bird.targetZ=bird.anchorZ+Math.sin(orbit)*rr;
       bird.targetY=nectar.y+.55+.065*Math.sin(seconds*1.8+bird.phase);
     }
     const f=1-Math.exp(-dt*(bird.state==='sip'?4.3:2.4));
     bird.x+=(bird.targetX-bird.x)*f;
     bird.z+=(bird.targetZ-bird.z)*f;
     bird.y+=(bird.targetY-bird.y)*f;
     const drinking=bird.state==='sip';
     const bob=drinking?.006:.023;
     bird.group.position.set(
       bird.x+bob*Math.sin(seconds*3.1+bird.phase),
       bird.y+bob*Math.sin(seconds*5.1+bird.phase),
       bird.z+bob*Math.cos(seconds*2.8+bird.phase));
     const facing=Math.atan2(nectar.x-bird.x,nectar.z-bird.z);
     const turn=Math.atan2(Math.sin(facing-bird.group.rotation.y),
       Math.cos(facing-bird.group.rotation.y));
     bird.group.rotation.y+=turn*(1-Math.exp(-dt*6));
     // Pequena inclinação para abaixar o bico até o néctar, sem pousar.
     bird.body.rotation.x=drinking?.12+Math.sin(seconds*6+bird.phase)*.016:
       -.055+.05*Math.sin(seconds*2.7+bird.phase);
     bird.body.rotation.z=.025*Math.sin(seconds*2.7+bird.phase);
     for(const {hinge,side} of bird.wings){
       hinge.rotation.z=side*(.17+.39*Math.sin(seconds*54+bird.phase));
       hinge.rotation.x=.16*Math.cos(seconds*54+bird.phase);
     }
   }
 }
 // Conjunto de árvores pequenas na área externa da calçada, sem tocar no pátio.
 for(const [x,z] of [[-34.7,-27],[35,-25],[-35,34],[35,34]]){
   makeTree(root,x,z,4.4,Math.round(x+z));
   solids.push({x,z,w:1.05,d:1.05,kind:'tree'});

 }

 // Circulação de veículos: carros populares, sedãs, SUVs e vans, sem colisores
 // na área interna. Curva arredondada evita trancos nas esquinas.
 const vehicles=[];
 function vehicle(type,color,index){const g=makeCar(type,color,index);root.add(g);return g;}
 const colorList=['#d74743','#e7b448','#3f79a0','#f6f3e6','#6d8e65','#a777a9','#d6d8d8','#2d7c78','#8d939b','#c47b4c'];
 const types=['compact','sedan','suv','van','compact','sedan','suv','compact','sedan','van'];
 const loops=[roadLoop(9),roadLoop(15,true)];
 const loopLengths=loops.map(c=>c.getLength());
 function nearestPhase(curve,x,z){
   let best=Infinity,result=0;
   for(let i=0;i<=1800;i++){
     const t=i/1800,p=curve.getPointAt(t);
     const d=(p.x-x)*(p.x-x)+(p.z-z)*(p.z-z);
     if(d<best){best=d;result=t;}
   }
   return result;
 }
 // Linhas reais de parada, antes dos cruzamentos e das faixas.
 const stops=[
   [nearestPhase(loops[0],31,-69.7),nearestPhase(loops[0],-31,47.4)].sort((a,b)=>a-b),
   [nearestPhase(loops[1],-31,50.7),nearestPhase(loops[1],31,-73.2)].sort((a,b)=>a-b)
 ];
 const trafficState=(lane,seconds)=>{
   const t=((seconds%30)+30)%30;
   if(lane===0)return t<12?'green':t<15?'yellow':'red';
   return t<15?'red':t<27?'green':'yellow';
 };
 // Dez veículos: 5 por sentido, espaçados para não se encostarem.
 for(let i=0;i<10;i++){
   const group=vehicle(types[i],colorList[i],i);
   const lane=i%2,k=Math.floor(i/2);
   vehicles.push({
     group,type:types[i],lane,phase:(k*.193+(lane?.08:.04))%1,
     speed:[6.7,6.8,6.4,5.6,7,6.4,6.6,7,6.5,5.7][i],
     brake:0,seed:i,heading:null,stoppedForLight:false
   });
 }
 const tempV=new T.Vector3(),tempV2=new T.Vector3();
 function update(delta,seconds){
   const dt=Math.max(0,Math.min(delta,.05));
   if(dt>0){animateBees(dt,seconds);animateHummingbirds(dt,seconds);}
   const phaseState=(((seconds%30)+30)%30);
   for(const s of signals){
     const state=trafficState(s.offset,seconds);
     const index=state==='red'?0:state==='yellow'?1:2;
     for(let i=0;i<s.leds.length;i++){
       const led=s.leds[i],active=i===index;
       led.mesh.material.color.set(active?led.color:'#27333a');
       led.mesh.material.emissive.set(active?led.color:'#000000');
       led.mesh.material.emissiveIntensity=active?1.9:0;
     }
   }
   for(const car of vehicles){
     const curve=loops[car.lane],length=loopLengths[car.lane];
     let pace=car.speed;
     const state=trafficState(car.lane,seconds);
     // Distância, em metros da pista, até a próxima faixa.
     let lightDistance=Infinity;
     for(const stop of stops[car.lane]){
       const gap=(stop-car.phase+1)%1*length;
       if(gap<lightDistance)lightDistance=gap;
     }
     // Pare completamente no vermelho. No amarelo não iniciar a travessia
     // quando ainda houver espaço para frear em segurança.
     const mustStop=state==='red'||(state==='yellow'&&lightDistance>2.2);
     if(mustStop&&lightDistance<17){
       const safeDistance=Math.max(0,lightDistance-.9);
       const brakingSpeed=Math.sqrt(2*3.8*safeDistance);
       pace=Math.min(pace,brakingSpeed);
       if(safeDistance<.16)pace=0;
     }
     const blockers=getTrafficObstacles();
     const ahead=curve.getPointAt((car.phase+6/length)%1),tangent=curve.getTangentAt((car.phase+6/length)%1);
     if(blockers.some(o=>vehicleOverlap(ahead.x,ahead.z,Math.atan2(tangent.x,tangent.z),car.group.userData.width,car.group.userData.length,o,.5)))pace=0;
     // Manter distância dos outros carros da mesma faixa, inclusive na fila.
     for(const other of vehicles){
       if(other===car||other.lane!==car.lane)continue;
       const gap=(other.phase-car.phase+1)%1*length;
       if(gap>.02&&gap<19){
         const clearance=Math.max(0,gap-11.5);
         pace=Math.min(pace,Math.sqrt(2*3.8*clearance));
       }
     }
     car.brake=T.MathUtils.damp(car.brake,pace,pace<car.brake?8:2.8,dt);
     if(pace===0&&car.brake<.18)car.brake=0;
     const oldX=car.group.position.x,oldZ=car.group.position.z;
     let step=car.brake*dt/length;
     if(mustStop&&lightDistance<17){
       const clearance=Math.max(0,lightDistance-.9);
       step=Math.min(step,clearance/length);
     }
     const next=(car.phase+step)%1,np=curve.getPointAt(next),nt=curve.getTangentAt(next);
     if(blockers.some(o=>vehicleOverlap(np.x,np.z,Math.atan2(nt.x,nt.z),car.group.userData.width,car.group.userData.length,o,.35))){step=0;car.brake=0;}
     car.phase=(car.phase+step)%1;
     curve.getPointAt(car.phase,tempV);
     curve.getTangentAt(car.phase,tempV2);
     car.group.position.set(tempV.x,-.055,tempV.z);
     const motionX=tempV.x-oldX,motionZ=tempV.z-oldZ;
     const distance=Math.hypot(motionX,motionZ);
     const desired=distance>.001&&distance<2?
       Math.atan2(motionX,motionZ):Math.atan2(tempV2.x,tempV2.z);
     if(car.heading===null)car.heading=desired;
     else{
       const d=Math.atan2(Math.sin(desired-car.heading),Math.cos(desired-car.heading));
       car.heading+=d*(1-Math.exp(-12*dt));
     }
     car.group.rotation.y=car.heading;
     animateCar(car.group,dt>0&&distance<2?distance:0,0,pace<car.speed*.6);
     car.stoppedForLight=mustStop&&lightDistance<1.25&&car.brake<.12;
   }
 }
 update(0,0);
 root.userData.decorations={potsCount:pots.length,patioAdded,doorsAdded,potColliders};
 return {update,vehicles,signals,bees,hummingbirds,potsCount:pots.length,patioAdded,doorsAdded,flowerCount:petals.length/7,root};
}