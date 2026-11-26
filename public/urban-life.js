import {avoidTreePath,segmentDistance} from './path-clearance.js?v=115';
import {finishBlock,finishRunner,runnerFeatures,helmetDetails} from './voxel-finish.js?v=106';
import * as T from './three.module.js';
import {runningPose} from './running-gait.mjs';
import {createNavigator} from './navigation.mjs';

// Cena urbana externa: aviões, animais e corredores. Sem colisões com o GEPE.
export function createUrbanLife({scene,compat=false,solids=[],isBlocked=()=>false,getPeoplePositions=()=>[],isOutsideRooms=()=>true}){
 const root=new T.Group();
 root.name='Vida externa · corredores, animais e aviões';
 scene.add(root);
 const mats=new Map(),geos=new Map();
 function block(parent,x,y,z,w,h,d,color){
   const key=[w,h,d].join(',');
   if(!geos.has(key))geos.set(key,new T.BoxGeometry(w,h,d));
   if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.83}));
   const mesh=new T.Mesh(geos.get(key),mats.get(color));
   mesh.position.set(x,y,z);mesh.castShadow=false;mesh.receiveShadow=false;
   parent.add(mesh);return mesh;
 }
 // Rota de corrida pelo lado INTERNO da calçada, com curvas controladas
 // e sem cortar esquinas ou cruzar a pista.
 let sidewalk=new T.CurvePath();const P=(x,z)=>new T.Vector3(x,0,z);
 const x1=-36.65,x2=36.65,z1=-64.35,z2=41.80,r=.65;
 sidewalk.add(new T.LineCurve3(P(x1+r,z1),P(x2-r,z1)));
 sidewalk.add(new T.CubicBezierCurve3(P(x2-r,z1),P(x2-r*.45,z1),P(x2,z1+r*.45),P(x2,z1+r)));
 sidewalk.add(new T.LineCurve3(P(x2,z1+r),P(x2,z2-r)));
 sidewalk.add(new T.CubicBezierCurve3(P(x2,z2-r),P(x2,z2-r*.45),P(x2-r*.45,z2),P(x2-r,z2)));
 sidewalk.add(new T.LineCurve3(P(x2-r,z2),P(x1+r,z2)));
 sidewalk.add(new T.CubicBezierCurve3(P(x1+r,z2),P(x1+r*.45,z2),P(x1,z2-r*.45),P(x1,z2-r)));
 sidewalk.add(new T.LineCurve3(P(x1,z2-r),P(x1,z1+r)));
 sidewalk.add(new T.CubicBezierCurve3(P(x1,z1+r),P(x1,z1+r*.45),P(x1+r*.45,z1),P(x1+r,z1)));
 sidewalk=avoidTreePath(sidewalk,solids,.63);
 const sidewalkLength=sidewalk.getLength();
 const life=[];
 function runner(index){
   const group=new T.Group();root.add(group);
   group.name='Corredor de academia '+(index+1);
   const outfits=['#30a2bc','#da6a5a','#6859ae','#76a45a','#f1a451'];
   const top=outfits[index%outfits.length];
   const skin=['#c99170','#d9aa83','#9c694e','#e7bc92'][index%4];
   const shorts='#313b57',sneaker=index%2?'#ffffff':'#e4eff4';
   // O quadril é a origem: tronco com leve inclinação, sem inclinar o piso.
   const torso=new T.Group();torso.position.y=.9;group.add(torso);
   block(torso,0,.40,0,.58,.68,.37,top);
   block(torso,0,1.00,0,.46,.48,.45,skin);
   block(torso,0,1.29,-.065,.48,.13,.50,['#40332d','#6a5143','#272c32'][index%3]);
   // Olhos, sobrancelhas de concentração, respiração e suor discreto.
   const eyes=[],brows=[];
   for(const side of [-1,1]){
     block(torso,side*.13,1.02,.235,.090,.065,.029,'#f9fbf5');
     const eye=block(torso,side*.13,1.02,.255,.047,.052,.024,'#20333a');
     eyes.push(eye);
     const brow=block(torso,side*.13,1.135,.24,.15,.034,.034,'#594338');
     brow.rotation.z=side*.18;brows.push(brow);
   }
   const breathing=block(torso,0,.825,.252,.145,.080,.035,'#613f3c');
   block(torso,-.24,.915,.24,.075,.030,.016,'#c48777');
   const sweat=block(torso,.258,1.11,.25,.050,.070,.031,'#a7e2ed');
   block(torso,0,.02,0,.59,.16,.38,shorts);
   const legs=[],arms=[];
   for(const side of [-1,1]){
     const arm=new T.Group();arm.position.set(side*.39,.66,0);torso.add(arm);
     block(arm,0,-.16,0,.19,.32,.22,top);
     const elbow=new T.Group();elbow.position.y=-.32;arm.add(elbow);
     block(elbow,0,-.15,.03,.17,.30,.19,skin);
     block(elbow,0,-.32,.085,.15,.09,.17,skin);
     arms.push({arm,elbow});
     const leg=new T.Group();leg.position.set(side*.16,.86,0);group.add(leg);
     block(leg,0,-.21,0,.23,.41,.27,shorts);
     const knee=new T.Group();knee.position.y=-.41;leg.add(knee);
     block(knee,0,-.19,0,.21,.37,.24,skin);
     const ankle=new T.Group();ankle.position.y=-.31;knee.add(ankle);
     block(ankle,0,-.07,.10,.29,.16,.47,sneaker);
     block(ankle,0,-.15,.10,.30,.052,.48,'#84929c');
     block(ankle,0,-.07,-.13,.29,.16,.12,'#dee3e4'); // calcanhar alto e visível
     block(ankle,0,-.025,.32,.24,.055,.10,'#b3c0c9'); // biqueira
     legs.push({hip:leg,knee,ankle});
   }
   finishRunner(torso,arms,legs);runnerFeatures(torso,index);
   group.scale.setScalar(.91);
   life.push({
     group,kind:'runner',phase:(index*.20+.035)%1,
     speed:4.45+index*.13,reverse:false,arms,legs,torso,eyes,brows,
     breathing,sweat,step:index*1.5,currentSpeed:0
   });
 }
 function animal(species,index){
   const group=new T.Group();root.add(group);
   const dog=species==='dog';
   group.name=(dog?'Cachorro':'Gato')+' passeando '+(index+1);
   const fur=dog?['#af8a67','#d2ab78','#625046'][index%3]:
     ['#9b9d9a','#b88f60','#363e45'][index%3];
   const light=dog?['#e2c29e','#ecd7b7','#b49c8a'][index%3]:
     ['#d3d3cb','#efe0cc','#9aa0a3'][index%3];
   const dark='#272a2d',eye='#d8bf70';
   const bodyW=dog?.38:.26,bodyH=dog?.39:.28,bodyL=dog?.91:.72,centerY=dog?.55:.43;
   function animalLink(parent,y1,z1,y2,z2,width,depth,color){
     const dy=y2-y1,dz=z2-z1;
     const piece=block(parent,0,(y1+y2)/2,(z1+z2)/2,
       width,Math.hypot(dy,dz)+.085,depth,color);
     piece.rotation.x=Math.atan2(dz,dy);return piece;
   }
   const coat=new T.Color(fur),shade='#'+coat.clone().multiplyScalar(.62).getHexString(),glint='#'+coat.clone().lerp(new T.Color(light),.37).getHexString();
   const patch=(x,y,z,w,h,d,color,parent=group)=>block(parent,x,y,z,w,h,d,color);
   const flank=patch(0,centerY,0,bodyW,bodyH*.85,bodyL*.86,fur);
   patch(0,centerY+.015,-bodyL*.32,bodyW*.98,bodyH*.94,bodyL*.37,fur);
   patch(0,centerY+.016,bodyL*.30,bodyW*1.06,bodyH,bodyL*.39,glint);
   patch(0,centerY-.09,bodyL*.10,bodyW*.90,bodyH*.42,bodyL*.65,light);
   const headY=dog?.91:.755,faceZ=dog?.49:.395,hw=dog?.36:.29,hh=dog?.295:.24,hd=dog?.32:.255;
   animalLink(group,centerY+.02,bodyL*.29,headY-.05,faceZ-.03,hw*.82,hd*.92,fur);
   patch(0,headY,faceZ,hw,hh,hd,fur);
   const front=faceZ+hd*.5;
   patch(0,headY-.114,faceZ+.02,hw*.83,hh*.38,hd*.80,light);
   for(const side of [-1,1]){
    // A stepped cheek silhouette and separate eye sockets read from either side.
    patch(side*hw*.44,headY-.033,faceZ+.065,hw*.24,hh*.50,.12,glint);
    patch(side*hw*.45,headY-.07,faceZ+.07,hw*.19,hh*.28,.11,light);
    patch(side*hw*.254,headY+.028,front+.005,hw*.175,hh*.202,.025,shade);
    patch(side*hw*.254,headY+.03,front+.021,hw*.128,hh*.153,.015,dog?'#614536':index===1?'#94b696':'#c2ae6b');
    patch(side*hw*.246,headY+.028,front+.029,hw*(dog?.083:.050),hh*.141,.009,dark);
    patch(side*hw*.265,headY+.044,front+.035,.012,.013,.007,'#fff1cd');
    const brow=patch(side*hw*.27,headY+.074,front-.003,hw*.21,.032,.047,glint);brow.rotation.z=side*.12;
    const ear=new T.Group();group.add(ear);ear.position.set(side*hw*.36,headY+hh*.4,faceZ-.045);ear.rotation.z=side*(dog&&index===2?-.55:-.13);
    for(let j=0;j<4;j++){
     const k=1-j*.19,ey=j*(dog?.043:.034);
     patch(0,ey,0,hw*.41*k,dog?.055:.044,hd*.38*k,fur,ear);
     if(j<3)patch(0,ey+.009,hd*.19*k,.060*k,.033,.009,dog?'#a67e68':'#cb9590',ear);
    }
    for(let j=0;j<3;j++){
     const z=(-.25+j*.18)*bodyL;
     const mark=patch(side*bodyW*.50,centerY+bodyH*(.17-j*.03),z,.018,bodyH*(dog?.25:.42),dog?.12:.041,dog?glint:shade);
     mark.rotation.x=dog?.16:-.33;
    }
   }
   if(dog){
    patch(0,headY-.049,front+.041,.207,.142,.19,light);
    patch(0,headY-.060,front+.124,.161,.102,.105,glint);
    patch(0,headY-.031,front+.183,.130,.065,.045,'#302824');
    patch(0,headY-.107,front+.139,.139,.016,.060,'#62483d');
    patch(0,headY-.128,front+.109,.139,.031,.113,light);
    patch(0,headY-.002,front-.002,.081,.084,.036,light);
   }else{
    for(const side of [-1,1]){
     patch(side*.041,headY-.039,front+.035,.095,.079,.079,light);
     for(let j=0;j<2;j++){
      const whisker=patch(side*.126,headY-.043+j*.018,front+.064,.103,.005,.006,'#ddd3bf');
      whisker.rotation.z=side*(j?.12:-.11);
     }
    }
    patch(0,headY-.026,front+.082,.045,.029,.021,'#ad7972');
    patch(0,headY-.058,front+.075,.012,.027,.010,shade);
   }
   const legs=[];
   for(const side of [-1,1])for(const z of [bodyL*-.35,bodyL*.35]){
     const pivot=new T.Group();pivot.position.set(side*bodyW*.37,centerY-.16,z);group.add(pivot);
     const legHeight=dog?.29:.24;
     block(pivot,0,-legHeight*.51,0,dog?.085:.063,legHeight,dog?.105:.082,fur);
     block(pivot,0,-legHeight+.015,.069,dog?.12:.090,.064,dog?.14:.105,light);
     legs.push(pivot);
   }
   const tail=new T.Group();
   tail.position.set(0,centerY+.055,-bodyL*.52);group.add(tail);
   if(dog){
     // Cauda arredondada por segmentos curtos e progressivamente finos,
     // formando uma curva para trás, com ponta animada de modo independente.
     animalLink(tail,0,0,.075,-.13,.155,.15,fur);
     animalLink(tail,.065,-.12,.135,-.23,.127,.123,fur);
     const tip=new T.Group();tip.position.set(0,.13,-.23);tail.add(tip);
     animalLink(tip,0,0,.05,-.075,.10,.102,fur);
     animalLink(tip,.045,-.065,.083,-.135,.079,.078,light);
     tail.userData.wagTip=tip;
   }else{
     // Cauda longa arqueada para cima e com ponta fina.
     const rootTail=block(tail,0,.19,-.11,.066,.41,.068,fur);rootTail.rotation.x=-.26;
     const upper=block(tail,0,.48,-.21,.058,.34,.060,fur);upper.rotation.x=-.12;
     block(tail,0,.64,-.26,.064,.12,.069,light);
   }
   if(!compat)group.traverse(m=>{
    if(!m.isMesh||m.geometry.type!=='BoxGeometry')return;
    const p=m.geometry.parameters;
    if(Math.min(p.width,p.height,p.depth)>.035)finishBlock(m,'hair');
   });
   group.scale.setScalar(dog?1.0:.97);
   // Metade dos animais passeia na calçada externa, longe dos vasos do pátio.
   const outside=(dog&&index===0)||(!dog&&index>0);
   life.push({group,kind:species,phase:0,speed:dog?1.44+index*.14:1.14+index*.13,
     reverse:false,legs,tail,step:1.8*index,restOffset:index*4.3,
     outside,anchorIndex:dog?index:index+3,tx:0,tz:0,nextDecision:0,
     stuck:0,walkSpeed:0,route:[],destination:null});
 }
 function sideTint(index){return index===0?-.115:.115;}
 for(let i=0;i<5;i++)runner(i);
 for(let i=0;i<3;i++){animal('dog',i);animal('cat',i);}
 // Ciclistas na calçada perimetral, especialmente na lateral da rua por onde Aislan caminha.
 // Mesmo estilo voxel dos outros visitantes, mas bicicletas com aro, raios,
 // quadro triangular, guidão, selim, corrente e movimento real de pernas.
 const cyclists=[];
 const bicyclePath=new T.CurvePath(),B=(x,z)=>new T.Vector3(x,0,z);
 const bx1=-36.12,bx2=36.12,bz1=-63.75,bz2=41.15,br=1.15;
 bicyclePath.add(new T.LineCurve3(B(bx1+br,bz1),B(bx2-br,bz1)));
 bicyclePath.add(new T.CubicBezierCurve3(B(bx2-br,bz1),B(bx2-br*.35,bz1),B(bx2,bz1+br*.35),B(bx2,bz1+br)));
 bicyclePath.add(new T.LineCurve3(B(bx2,bz1+br),B(bx2,bz2-br)));
 bicyclePath.add(new T.CubicBezierCurve3(B(bx2,bz2-br),B(bx2,bz2-br*.35),B(bx2-br*.35,bz2),B(bx2-br,bz2)));
 bicyclePath.add(new T.LineCurve3(B(bx2-br,bz2),B(bx1+br,bz2)));
 bicyclePath.add(new T.CubicBezierCurve3(B(bx1+br,bz2),B(bx1+br*.35,bz2),B(bx1,bz2-br*.35),B(bx1,bz2-br)));
 bicyclePath.add(new T.LineCurve3(B(bx1,bz2-br),B(bx1,bz1+br)));
 bicyclePath.add(new T.CubicBezierCurve3(B(bx1,bz1+br),B(bx1,bz1+br*.35),B(bx1+br*.35,bz1),B(bx1+br,bz1)));
 const bikePathLength=bicyclePath.getLength();
 function cyclist(index){
   const group=new T.Group();root.add(group);group.name='Ciclista no passeio '+(index+1);
   const paint=['#227d8d','#a64b49','#459269'][index%3],
     shirt=['#d7893b','#598ec4','#bc624e'][index%3],
     skin=['#b98260','#d3a281','#855d49'][index%3],
     pants=['#344a65','#354154','#465267'][index%3],
     hair=['#3e302a','#262a2d','#64503c'][index%3];
   // Traçar um tubo no plano da bicicleta (YZ), mantendo geometria compatível.
   function tube(parent,x,y1,z1,y2,z2,thickness,color){
     const dy=y2-y1,dz=z2-z1,dist=Math.hypot(dy,dz);
     const mesh=block(parent,x,(y1+y2)/2,(z1+z2)/2,thickness,dist,thickness,color);
     mesh.rotation.x=Math.atan2(dz,dy);return mesh;
   }
   const wheels=[];
   for(const z of [-.73,.78]){
     const wheel=new T.Group();wheel.position.set(0,.53,z);group.add(wheel);
     // Pneus circulares com 16 seções, raios metálicos e cubos com rolamentos.
     const radius=.44,n=16;
     for(let j=0;j<n;j++){
       const a=j*Math.PI*2/n,b=(j+1)*Math.PI*2/n;
       tube(wheel,0,Math.sin(a)*radius,Math.cos(a)*radius,
         Math.sin(b)*radius,Math.cos(b)*radius,.055,'#252b2e');
     }
     for(let j=0;j<8;j++){
       const a=j*Math.PI*2/8;
       tube(wheel,.008,0,0,Math.sin(a)*.40,Math.cos(a)*.40,.018,'#c3cfd1');
     }
     block(wheel,0,0,0,.17,.105,.105,'#a5b2b6');
     wheels.push(wheel);
   }
   // Quadro triangular, garfo da roda dianteira e corrente.
   tube(group,0,.53,-.73,1.30,-.32,.070,paint); // canote
   tube(group,0,.53,-.73,.67,-.07,.060,paint);
   tube(group,0,.67,-.07,1.30,-.32,.073,paint);
   tube(group,0,1.30,-.32,1.28,.55,.065,paint);
   tube(group,0,.67,-.07,1.28,.55,.070,paint);
   tube(group,0,1.28,.55,.53,.78,.073,'#a1aeb2'); // garfo
   tube(group,0,1.20,.47,1.48,.57,.060,'#313d47');
   block(group,0,1.47,.57,.75,.055,.08,'#283943'); // guidão
   for(const side of [-1,1])block(group,side*.33,1.47,.62,.16,.08,.15,'#363e44');
   block(group,0,1.39,-.33,.38,.09,.25,'#2d3439'); // selim
   tube(group,0,.67,-.07,.69,-.68,.025,'#616d71'); // corrente baixa
   tube(group,0,.72,-.10,.70,-.60,.024,'#707c82'); // corrente alta
   const crank=new T.Group();crank.position.set(0,.70,-.09);group.add(crank);
   for(const side of [-1,1]){
     tube(crank,side*.12,0,0,0,side*.20,.055,'#c0cbd0');
     block(crank,side*.23,0,side*.20,.19,.034,.11,'#444d54');
   }
   const riderStart=group.children.length;
   // Personagem com as mesmas proporções e rosto dos demais visitantes.
   const torso=new T.Group();torso.position.set(0,1.57,-.25);group.add(torso);
   block(torso,0,.26,.055,.47,.58,.31,shirt).rotation.x=.18;
   block(group,0,1.51,-.26,.42,.18,.34,pants);
   // Rosto expressivo como os outros personagens do GEPE, com olhos grandes,
   // sobrancelhas, nariz, boca, orelhas e cabelo em camadas voxel.
   block(group,0,2.18,.16,.19,.19,.18,skin); // pescoço
   block(group,0,2.38,.16,.48,.47,.43,skin);
   for(const side of [-1,1]){
     block(group,side*.269,2.36,.15,.065,.14,.13,skin); // orelhas
     block(group,side*.12,2.42,.387,.153,.113,.022,'#fffaf3'); // olhos
     block(group,side*.113,2.414,.411,.062,.087,.024,'#293533');
     block(group,side*.098,2.437,.427,.021,.028,.014,'#ffffff');
     const brow=block(group,side*.12,2.515,.410,.17,.031,.037,hair);
     brow.rotation.z=-side*.06;
   }
   block(group,0,2.345,.41,.091,.107,.093,skin); // nariz
   block(group,0,2.306,.465,.052,.021,.018,'#ae7b66');
   block(group,0,2.244,.414,.187,.026,.026,'#86564b'); // boca
   block(group,0,2.252,.400,.085,.028,.015,'#e2b39a'); // lábio
   block(group,0,2.655,.13,.53,.14,.46,hair);
   block(group,0,2.57,-.085,.48,.21,.13,hair);
   for(let row=0;row<4;row++){
     block(group,(row-1.5)*.125,2.682+(row%2)*.018,.35,.135,.096,.14,hair);
   }
   for(const side of [-1,1]){
     block(group,side*.235,2.52,-.01,.075,.24,.23,hair);
     // Ombro -> cotovelo -> pulso -> manopla. Ambos os braços estendidos
     // à frente com mãos firmes no guidão, sem cotovelos soltos para trás.
     tube(group,side*.28,2.06,-.08,1.74,.23,.195,shirt);
     tube(group,side*.34,1.74,.23,1.49,.62,.145,skin);
     block(group,side*.33,1.49,.62,.145,.11,.145,skin);
   }
   // Capacete encaixado na cabeça, sem cobrir os olhos.
   const helmet=['#e3c66c','#68c8bc','#e8e2cd'][index%3];
   block(group,0,2.73,.115,.55,.11,.49,helmet);
   block(group,0,2.685,.30,.55,.045,.16,helmet); // aba curta
   block(group,0,1.94,-.19,.34,.32,.14,'#45515d');
   const legs=[];
   for(const side of [-1,1]){
     const thigh=block(group,side*.13,1.20,-.17,.19,1,.21,pants);
     const shin=block(group,side*.14,.92,-.09,.14,1,.16,skin);
     const shoe=block(group,side*.14,.70,.03,.21,.13,.36,'#f4f3ed');
     legs.push({side,thigh,shin,shoe});
   }
   // Animação da perna pela cinemática do pedal: coxa, joelho, canela, pé.
   function poseLegs(angle){
     for(const leg of legs){
       // Vista lateral: o pedal da frente DESCE durante o avanço (+Z),
       // acompanhando o mesmo sentido da rotação das rodas.
       const a=-angle+(leg.side===1?Math.PI:0);
       const footY=.70+Math.sin(a)*.205,footZ=-.09+Math.cos(a)*.205;
       const hipY=1.51,hipZ=-.26;
       const kneeY=1.16+.055*Math.sin(a+.8),kneeZ=.07+.21*Math.cos(a-.48);
       const segments=[
         [leg.thigh,hipY,hipZ,kneeY,kneeZ],
         [leg.shin,kneeY,kneeZ,footY,footZ]
       ];
       for(const [mesh,y1,z1,y2,z2] of segments){
         const dy=y2-y1,dz=z2-z1;
         mesh.position.set(leg.side*.14,(y1+y2)/2,(z1+z2)/2);
         mesh.scale.y=Math.hypot(dy,dz);
         mesh.rotation.x=Math.atan2(dz,dy);
       }
       leg.shoe.position.set(leg.side*.15,footY-.025,footZ+.075);
       leg.shoe.rotation.x=-.08+Math.sin(a)*.06;
     }
   }
   const riderMaterials=new Map([[shirt,'shirt'],[skin,'skin'],[pants,'jeans'],[hair,'hair'],[helmet,'shoe'],['#f4f3ed','shoe']]);
   for(const part of group.children.slice(riderStart)){
    part.traverse(m=>{
     if(!m.isMesh)return;
     const kind=riderMaterials.get('#'+m.material.color.getHexString());
     if(kind)finishBlock(m,kind);
    });
   }
   helmetDetails(group,helmet);
   poseLegs(0);
   const c={group,wheels,crank,poseLegs,phase:[.77,.84,.91][index],
     speed:[3.55,3.35,3.50][index],currentSpeed:0,
     pedalAngle:index*.8,stoppedForPedestrian:false,stoppedForCyclist:false,
     distanceTraveled:0};
   bicyclePath.getPointAt(c.phase,group.position);
   cyclists.push(c);
 }
 for(let i=0;i<3;i++)cyclist(i);
 function updateCyclists(dt){
   const people=[...getPeoplePositions(),...runners.map(a=>a.group.position)];
   const point=new T.Vector3(),tangent=new T.Vector3();
   for(const c of cyclists){
     bicyclePath.getTangentAt(c.phase,tangent);
     const current=c.group.position;
     let clearance=bikePathLength,blockedByCyclist=false,blockedByPedestrian=false;
     // Nunca entrar no espaço de outro ciclista, inclusive nas curvas.
     for(const other of cyclists){
       if(other===c)continue;
       const gap=((other.phase-c.phase+1)%1)*bikePathLength;
       if(gap>.001&&gap<clearance){clearance=gap;blockedByCyclist=gap<5.0;}
     }
     let available=Math.max(0,clearance-3.8);
     for(const pedestrian of people){
       if(!pedestrian||!Number.isFinite(pedestrian.x)||!Number.isFinite(pedestrian.z))continue;
       const dx=pedestrian.x-current.x,dz=pedestrian.z-current.z;
       const forward=dx*tangent.x+dz*tangent.z;
       const side=Math.abs(dx*tangent.z-dz*tangent.x);
       if(forward>-.4&&forward<5.1&&side<1.15){
         available=Math.min(available,Math.max(0,forward-1.65));
         if(forward<4.0)blockedByPedestrian=true;
       }
     }
     // Frear gradualmente e retomar apenas quando o corredor estiver livre.
     let desired=Math.min(c.speed,Math.sqrt(2*3.3*available));
     if(available<.12)desired=0;
     c.currentSpeed=T.MathUtils.damp(c.currentSpeed,desired,
       desired<c.currentSpeed?11:2.3,dt);
     if(desired===0&&c.currentSpeed<.12)c.currentSpeed=0;
     const travel=Math.min(available,c.currentSpeed*dt);
     c.phase=(c.phase+travel/bikePathLength)%1;
     bicyclePath.getPointAt(c.phase,point);bicyclePath.getTangentAt(c.phase,tangent);
     c.group.position.copy(point);
     const target=Math.atan2(tangent.x,tangent.z);
     const diff=Math.atan2(Math.sin(target-c.group.rotation.y),Math.cos(target-c.group.rotation.y));
     c.group.rotation.y+=diff*(1-Math.exp(-9*dt));
     // O pedivela, as duas pernas e as rodas só giram quando há avanço real.
     // Giro direto proporcional ao deslocamento, sem pedalada para trás.
     c.pedalAngle+=travel/.44*.55;
     c.crank.rotation.x=c.pedalAngle;
     c.poseLegs(c.pedalAngle);
     for(const wheel of c.wheels)wheel.rotation.x+=travel/.44;
     c.distanceTraveled+=travel;
     c.stoppedForPedestrian=blockedByPedestrian&&available<1.9;
     c.stoppedForCyclist=blockedByCyclist&&available<2.8;
   }
 }
 const airplanes=[];
 function airplane(i){
   const g=new T.Group();root.add(g);
   g.name='Avião no céu '+(i+1);
   const white=i%2?'#e0e9f1':'#eef1eb',trim=i%2?'#4d8daa':'#6286ac';
   block(g,0,0,0,.78,.72,5.3,white);
   block(g,0,.02,1.85,.84,.56,1.15,'#9cc6d9');
   block(g,0,.05,.05,8,.15,1.26,white); // asas
   block(g,0,.60,-2.08,.18,1.48,1.04,trim);
   block(g,0,.07,-2.0,3.1,.13,.87,white);
   for(const side of [-1,1]){
     block(g,side*2.0,-.35,.30,.55,.68,.85,'#667d8a');
     block(g,side*3.8,.12,.04,.15,.30,.32,trim);
   }
   block(g,0,-.13,2.67,.33,.17,.18,'#506a7c');
   g.scale.setScalar(.88+i*.10);
   airplanes.push({group:g,active:false,progress:0,dirX:1,dirZ:0,
     startX:-95,startZ:-40,alt:32+i*7,speed:9+i*3,next:10+i*15,seed:i});
 }
 for(let i=0;i<3;i++)airplane(i);
 function launchPlane(plane,t){
   const a=Math.random()*Math.PI*2,rad=94+Math.random()*23;
   plane.startX=Math.cos(a)*rad;plane.startZ=5+Math.sin(a)*rad;
   const destinationA=a+Math.PI+(Math.random()-.5)*.62;
   const tx=Math.cos(destinationA)*rad,tz=5+Math.sin(destinationA)*rad;
   const dx=tx-plane.startX,dz=tz-plane.startZ,len=Math.hypot(dx,dz);
   plane.dirX=dx/len;plane.dirZ=dz/len;plane.distance=len;plane.progress=0;
   plane.alt=31+Math.random()*20;plane.speed=12+Math.random()*9;
   plane.group.rotation.y=Math.atan2(plane.dirX,plane.dirZ);
   plane.group.position.set(plane.startX,plane.alt,plane.startZ);
   plane.active=true;plane.group.visible=true;
 }
 // Animais no PÁTIO, em pequenos circuitos livres de obstáculos.
 // Corredores na calçada interna: todos no mesmo sentido, com distância mínima.
 const runners=life.filter(a=>a.kind==='runner');
 const animals=life.filter(a=>a.kind!=='runner');
 // Locais espalhados em TODAS as laterais do pátio, não só perto da entrada.
 const homes=[
   [-25,29],[-25,-17],[21,-16],[26,19],[-23,9],[12,32]
 ];
 const districts=[
   [-25,32],[-25,18],[-26,5],[-25,-10],[-20,-19],
   [-7,-18],[4,-20],[18,-16],[26,-7],[26,9],[25,23],
   [19,33],[4,34],[-12,32],[-21,26],[-12,13],[13,21]
 ];
 const staticSolids=solids.filter(o=>o.kind!=='person');
 // As floreiras têm folhas que ultrapassam os colisores visíveis. Os animais
 // precisam enxergar um perímetro maior já no A*, não só quando encostam.
 const petObstacles=staticSolids.map(o=>o.kind==='flowerpot'?
   {...o,w:o.w+1.9,d:o.d+1.9}:o);
 const petRadius=.64;
 const pathFinder=createNavigator(petObstacles,{
   radius:petRadius,minX:-30,maxX:30,minZ:-25,maxZ:37,step:.5,
   walkable:(x,z)=>x>=-29&&x<=29&&z>=-24&&z<=36&&isOutsideRooms(x,z)
 });
 const pos=new T.Vector3(),tan=new T.Vector3();
 const minPetDistance=(a,b)=>a.kind==='dog'||b.kind==='dog'?1.70:1.30;
 // Territórios independentes para os animais do pátio:
 // cachorro 2 na ala oeste, cachorro 3 na ala leste e gato 1 no norte.
 // Sem rotas que se cruzem, elimina encontros frontais e travas recíprocas.
 // O primeiro cachorro e os demais gatos continuam no passeio externo.
 function animalTerritory(a,x,z){
   if(a.outside)return true;
   if(a.kind==='dog'&&a.anchorIndex===1)return x<=-10.0;
   if(a.kind==='dog'&&a.anchorIndex===2)return x>=10.0&&z<=15.0;
   if(a.kind==='cat'&&a.anchorIndex===3)return x>=0&&z>=21.0;
   return true;
 }
 const staticFree=(x,z)=>{
   if(x< -29||x>29||z< -24||z>36)return false;
   if(!isOutsideRooms(x,z))return false;
   return !isBlocked(x,z,petObstacles,petRadius);
 };
 function safeAnimalPoint(a,x,z,ignorePeople=false,escaping=false){
   if(!animalTerritory(a,x,z)||!staticFree(x,z))return false;
   if(!ignorePeople){
     for(const guest of getPeoplePositions()){
       if(!guest||!Number.isFinite(guest.x)||!Number.isFinite(guest.z))continue;
       if(Math.hypot(x-guest.x,z-guest.z)<1.25)return false;
     }
   }
   for(const b of animals){
     if(b===a||!b.spawned)continue;
     const next=Math.hypot(x-b.group.position.x,z-b.group.position.z);
     if(next<minPetDistance(a,b)){
       // Quando já encostaram, permitir SOMENTE passos que aumentem a distância.
       // Antes, o bloqueio rígido impedia qualquer manobra de saída.
       const previous=Math.hypot(a.group.position.x-b.group.position.x,
         a.group.position.z-b.group.position.z);
       // Uma vez encostados, toda saída que AUMENTE a distância é válida.
       if(next<previous+.001)return false;
     }
   }
   return true;
 }
 function findFreeAround(a,home,range=3.8){
   for(let i=0;i<120;i++){
     const radius=i===0?0:.29*Math.sqrt(i),angle=i*2.399963;
     if(radius>range)break;
     const x=home[0]+Math.cos(angle)*radius,z=home[1]+Math.sin(angle)*radius;
     if(safeAnimalPoint(a,x,z))return {x,z};
   }
   return null;
 }
 // Faixa exclusiva de animais, mais para dentro da calçada que a pista
 // de corrida; não conflita com os 5 atletas nem com o trânsito.
 let petPath=new T.CurvePath();const Q=(x,z)=>new T.Vector3(x,0,z);
 const lx=-35.08,rx=35.08,bz=-62.7,tz=40.45,cr=1.4;
 petPath.add(new T.LineCurve3(Q(lx+cr,bz),Q(rx-cr,bz)));
 petPath.add(new T.CubicBezierCurve3(Q(rx-cr,bz),Q(rx-.35*cr,bz),Q(rx,bz+.35*cr),Q(rx,bz+cr)));
 petPath.add(new T.LineCurve3(Q(rx,bz+cr),Q(rx,tz-cr)));
 petPath.add(new T.CubicBezierCurve3(Q(rx,tz-cr),Q(rx,tz-.35*cr),Q(rx-.35*cr,tz),Q(rx-cr,tz)));
 petPath.add(new T.LineCurve3(Q(rx-cr,tz),Q(lx+cr,tz)));
 petPath.add(new T.CubicBezierCurve3(Q(lx+cr,tz),Q(lx+.35*cr,tz),Q(lx,tz-.35*cr),Q(lx,tz-cr)));
 petPath.add(new T.LineCurve3(Q(lx,tz-cr),Q(lx,bz+cr)));
 petPath.add(new T.CubicBezierCurve3(Q(lx,bz+cr),Q(lx,bz+.35*cr),Q(lx+.35*cr,bz),Q(lx+cr,bz)));
 petPath=avoidTreePath(petPath,solids,.70);
 const petPathLength=petPath.getLength();
 function spawnAnimals(){
   let externalCount=0;
   for(const a of animals){
     if(a.outside){
       a.phase=(.12+externalCount*.30)%1;externalCount++;
       petPath.getPointAt(a.phase,a.group.position);
       a.group.visible=true;a.spawned=true;a.anchorX=a.group.position.x;a.anchorZ=a.group.position.z;
       a.tx=a.anchorX;a.tz=a.anchorZ;
       continue;
     }
     const home=homes[a.anchorIndex];
     let found=findFreeAround(a,home,5.5);
     if(!found){
       for(const fallback of districts){
         found=findFreeAround(a,fallback,3);
         if(found)break;
       }
     }
     if(found){
       a.group.position.set(found.x,0,found.z);
       a.anchorX=found.x;a.anchorZ=found.z;a.tx=found.x;a.tz=found.z;
       a.spawned=true;a.group.visible=true;
     }else{
       a.spawned=false;a.group.visible=false;
     }
   }
 }
 spawnAnimals();
 function pickAnimalTarget(a,t){
   const here=a.group.position;
   // Preferir bairros DISTANTES, forçando circulação pelo perímetro inteiro.
   const sector=Math.floor(t/25+a.anchorIndex*1.7);
   for(let n=0;n<districts.length*2;n++){
     const zone=districts[(sector*3+a.anchorIndex*5+n*7)%districts.length];
     const angle=Math.random()*Math.PI*2,r=Math.random()*2.2;
     const x=zone[0]+Math.cos(angle)*r,z=zone[1]+Math.sin(angle)*r;
     if(Math.hypot(x-here.x,z-here.z)<(n<15?6.5:2.2)||!safeAnimalPoint(a,x,z))continue;
     const points=pathFinder.path({x:here.x,z:here.z},{x,z});
     if(points.length<3)continue;
     // Toda a rota, e não só o destino, deve ficar na zona exclusiva.
     if(points.some(q=>!animalTerritory(a,q.x,q.z)||!staticFree(q.x,q.z)))continue;
     a.route=points;
     a.destination={x,z};
     a.tx=points[0].x;a.tz=points[0].z;
     a.nextDecision=t+95;
     a.stuck=0;
     return;
   }
   // Plano alternativo local quando uma ala está temporariamente fechada.
   for(const zone of districts){
     const spot=findFreeAround(a,zone,2.5);
     if(!spot||Math.hypot(spot.x-here.x,spot.z-here.z)<2.5)continue;
     const points=pathFinder.path({x:here.x,z:here.z},spot);
     if(!points.length||points.some(q=>!animalTerritory(a,q.x,q.z)||!staticFree(q.x,q.z)))continue;
     a.route=points;a.destination=spot;
     a.tx=points[0].x;a.tz=points[0].z;a.nextDecision=t+75;
     return;
   }
   // Passeio local de emergência enquanto o caminho distante estiver bloqueado.
   for(let i=0;i<32;i++){
     const a0=Math.random()*Math.PI*2,r=1.6+Math.random()*4.6;
     const goal={x:here.x+Math.cos(a0)*r,z:here.z+Math.sin(a0)*r};
     if(!safeAnimalPoint(a,goal.x,goal.z))continue;
     const points=pathFinder.path({x:here.x,z:here.z},goal);
     if(!points.length||points.some(q=>!animalTerritory(a,q.x,q.z)||!staticFree(q.x,q.z)))continue;
     a.route=points;a.destination=goal;
     a.tx=points[0].x;a.tz=points[0].z;a.nextDecision=t+30;return;
   }
   // Se todo o perímetro estiver temporariamente inacessível, avance
   // para uma célula vizinha realmente livre em vez de ficar parado.
   for(let i=0;i<24;i++){
     const theta=i*Math.PI/12+Math.sin(t+a.anchorIndex);
     const x=here.x+Math.sin(theta)*1.05,z=here.z+Math.cos(theta)*1.05;
     if(!safeAnimalPoint(a,x,z))continue;
     const points=pathFinder.path({x:here.x,z:here.z},{x,z});
     if(!points.length||points.some(q=>!animalTerritory(a,q.x,q.z)||!staticFree(q.x,q.z)))continue;
     a.route=points;a.destination={x,z};a.nextDecision=t+7;return;
   }
   a.route=[];a.nextDecision=t+.45;
 }
 // Destravamento ativo: quando uma rota encontra outro animal ou um vaso,
 // o animal faz uma curta manobra de saída e recebe nova rota, sem atravessar
 // objetos nem precisar saltar magicamente de lugar.
 function escapeAnimal(a,t){
   const here=a.group.position;
   let best=null,bestScore=-Infinity;
   for(let i=0;i<32;i++){
     const theta=i*Math.PI/16+t*.093+a.anchorIndex*.43;
     const r=1.05+(i%3)*.24;
     const x=here.x+Math.sin(theta)*r,z=here.z+Math.cos(theta)*r;
     if(!safeAnimalPoint(a,x,z,false,true))continue;
     let safe=true;
     for(let k=1;k<=10;k++){
       const f=k/10;
       if(!safeAnimalPoint(a,here.x+(x-here.x)*f,here.z+(z-here.z)*f,false,true)){
         safe=false;break;
       }
     }
     if(!safe)continue;
     let clearance=4;
     for(const o of petObstacles){
       const dx=Math.max(0,Math.abs(x-o.x)-o.w/2),
             dz=Math.max(0,Math.abs(z-o.z)-o.d/2);
       clearance=Math.min(clearance,Math.hypot(dx,dz));
     }
     const score=clearance+.02*i+Math.random()*.06;
     if(score>bestScore){bestScore=score;best={x,z};}
   }
   if(!best)return false;
   a.route=[best];a.destination=best;
   a.nextDecision=t+5.5;a.stuck=0;
   a.escapeCount=(a.escapeCount||0)+1;
   return true;
 }
 function safeOutsideStep(a,path,length,travel,radius){
  const old=a.group.position,candidate=path.getPointAt((a.phase+travel/length)%1);
  const obstacles=solids.filter(o=>o.kind!=='boundary'&&o.kind!=='person');
  const count=Math.max(1,Math.ceil(travel/.07));
  for(let i=1;i<=count;i++){
   const q=path.getPointAt((a.phase+travel*i/count/length)%1);
   if(isBlocked(q.x,q.z,obstacles,radius))return 0;
  }
  const others=[...getPeoplePositions(),...life.filter(b=>b!==a&&(b.kind==='runner'||b.spawned)).map(b=>b.group.position)];
  for(const p of others){
   const previous=Math.hypot(old.x-p.x,old.z-p.z),next=Math.hypot(candidate.x-p.x,candidate.z-p.z);
   if(segmentDistance(old,candidate,p)<radius+.56&&next<=previous+.0001)return 0;
  }
  return travel;
 }
 function updateRunners(dt,t){
   for(const a of runners){
     let clearance=sidewalkLength;
     for(const other of runners){
       if(a===other)continue;
       const gap=((other.phase-a.phase+1)%1)*sidewalkLength;
       if(gap>.001&&gap<clearance)clearance=gap;
     }
     // Guardar 2,1 m de distância entre corredores, inclusive nas curvas.
     const clear=Math.max(0,clearance-2.1);
     let pace=Math.min(a.speed,Math.sqrt(2*5.2*clear));
     a.currentSpeed=T.MathUtils.damp(a.currentSpeed,pace,pace<a.currentSpeed?8:3,dt);
     const travel=safeOutsideStep(a,sidewalk,sidewalkLength,Math.min(a.currentSpeed*dt,clear),.63);
     if(!travel)a.currentSpeed=0;
     a.phase=(a.phase+travel/sidewalkLength)%1;
     sidewalk.getPointAt(a.phase,pos);
     sidewalk.getTangentAt(a.phase,tan);
     a.group.position.set(pos.x,0,pos.z);
     const desired=Math.atan2(tan.x,tan.z);
     const delta=Math.atan2(Math.sin(desired-a.group.rotation.y),Math.cos(desired-a.group.rotation.y));
     a.group.rotation.y+=delta*(1-Math.exp(-10*dt));
     const activity=Math.min(1,a.currentSpeed/2);
     a.step+=travel*3.05;
     a.legs.forEach(({hip,knee,ankle},i)=>{
       const pose=runningPose(a.step,i);
       hip.position.y=.86;
       hip.rotation.x=pose.hip*activity;
       knee.rotation.x=pose.knee*activity;
       ankle.rotation.x=pose.ankle*activity;
     });
     a.arms.forEach(({arm,elbow},i)=>{
       const phase=a.step+i*Math.PI;
       arm.rotation.x=Math.cos(phase)*.47*activity;
       elbow.rotation.x=(-.94-.09*Math.max(0,Math.cos(phase)))*activity;
       arm.rotation.z=(i?1:-1)*.08*activity;
     });
     // Inclinação e respiração sincronizadas com o esforço.
     a.torso.rotation.x=.065*activity;
     a.torso.rotation.z=Math.sin(a.step)*.025*activity;
     a.group.position.y=0;
     a.breathing.scale.y=.73+.28*Math.abs(Math.sin(a.step*.44));
     a.eyes.forEach((eye,i)=>eye.scale.y=.78+.12*Math.sin(t*1.8+i));
     a.brows.forEach((brow,i)=>brow.rotation.z=(i?1:-1)*(.15+.06*activity));
     a.sweat.visible=activity>.30;
   }
 }
 function updateAnimals(dt,t){
   for(const a of animals){
     if(!a.spawned)continue;
     if(a.outside){
       let forwardGap=petPathLength;
       for(const b of animals){
         if(b===a||!b.outside||!b.spawned)continue;
         forwardGap=Math.min(forwardGap,(b.phase-a.phase+1)%1*petPathLength);
       }
       const pace=Math.min(a.speed,Math.sqrt(4*Math.max(0,forwardGap-2.8)));
       const step=safeOutsideStep(a,petPath,petPathLength,pace*dt,.70);
       a.phase=(a.phase+step/petPathLength)%1;
       petPath.getPointAt(a.phase,pos);
       petPath.getTangentAt(a.phase,tan);
       a.group.position.copy(pos);
       const targetHeading=Math.atan2(tan.x,tan.z);
       const delta=Math.atan2(Math.sin(targetHeading-a.group.rotation.y),Math.cos(targetHeading-a.group.rotation.y));
       a.group.rotation.y+=delta*(1-Math.exp(-6*dt));
       a.step+=step*7;
       a.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(a.step+i*Math.PI/2)*.30*(step>0?1:0));
       a.tail.rotation.z=Math.sin(t*2.8+a.restOffset)*.18;
       if(a.tail.userData.wagTip)a.tail.userData.wagTip.rotation.y=Math.sin(t*3+a.restOffset+.8)*.18;
       continue;
     }
     const rest=Math.sin(t*.32+a.restOffset)>.98;
     if(t>=a.nextDecision)pickAnimalTarget(a,t);
     let moved=0;
     if(!rest&&dt>0&&a.route.length){
       // Consumir pontos curtos do caminho até o próximo destino distante.
       let next=a.route[0];
       let dx=next.x-a.group.position.x,dz=next.z-a.group.position.z;
       let distance=Math.hypot(dx,dz);
       for(let skip=0;skip<3&&distance<.20&&a.route.length;skip++){
         a.route.shift();
         if(!a.route.length){a.nextDecision=t+.25;break;}
         next=a.route[0];dx=next.x-a.group.position.x;
         dz=next.z-a.group.position.z;distance=Math.hypot(dx,dz);
       }
       if(a.route.length&&distance>.001){
         const pace=a.speed*(.85+.15*Math.sin(t*.9+a.restOffset)**2);
         const step=Math.min(distance,pace*dt);
         const heading=Math.atan2(dx,dz);
         // Desviar de animais e pessoas sem atravessar nenhum corpo.
         for(const turn of [0,-.35,.35,-.7,.7,-1.05,1.05,-1.55,1.55,Math.PI]){
           const direction=heading+turn;
           const nx=a.group.position.x+Math.sin(direction)*step;
           const nz=a.group.position.z+Math.cos(direction)*step;
           if(!safeAnimalPoint(a,nx,nz))continue;
           a.group.position.set(nx,0,nz);
           const delta=Math.atan2(Math.sin(direction-a.group.rotation.y),Math.cos(direction-a.group.rotation.y));
           a.group.rotation.y+=delta*(1-Math.exp(-9*dt));
           moved=step;break;
         }
       }
     }
     if(moved<.001&&!rest){
       a.stuck+=dt;
       if(a.stuck>0.72){
         if(!escapeAnimal(a,t)){
           // Sem saída direta, replanejar em outra região. Nunca continuar
           // empurrando o corpo contra a floreira.
           a.route=[];a.nextDecision=t+.05;a.stuck=0;
           a.replanCount=(a.replanCount||0)+1;
         }
       }
     }else if(moved>.001)a.stuck=0;
     a.step+=moved*8;
     const activity=Math.min(1,moved/Math.max(.001,dt*.6));
     a.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(a.step+i*Math.PI/2)*.32*activity);
     a.tail.rotation.z=Math.sin(t*3.1+a.restOffset)*.22;
     if(a.tail.userData.wagTip)a.tail.userData.wagTip.rotation.y=Math.sin(t*3.1+a.restOffset+.8)*.20;
   }
 }
 // Separar delicadamente animais que se aproximaram demais, sem teleporte
 // e sem atravessar vasos, paredes ou pedestres. Evita o travamento recíproco.
 function untangleAnimals(dt,t){
   const patio=animals.filter(a=>a.spawned&&!a.outside);
   const people=getPeoplePositions();
   function separate(a,b,distance){
     const here=a.group.position,other=b.group.position;
     const base=Math.atan2(here.x-other.x,here.z-other.z)+
       (distance<.01?(a.anchorIndex-b.anchorIndex)*.42:0);
     const gap=Math.max(.03,minPetDistance(a,b)-distance);
     const step=Math.min(.12,Math.max(.045,gap*.32));
     for(const offset of [0,-.35,.35,-.75,.75,-1.2,1.2]){
       const direction=base+offset,nx=here.x+Math.sin(direction)*step,
         nz=here.z+Math.cos(direction)*step;
       if(!staticFree(nx,nz)||!animalTerritory(a,nx,nz))continue;
       const next=Math.hypot(nx-other.x,nz-other.z);
       if(next<distance+.015)continue;
       if(people.some(p=>p&&Math.hypot(nx-p.x,nz-p.z)<1.15))continue;
       if(patio.some(c=>c!==a&&c!==b&&Math.hypot(nx-c.group.position.x,
         nz-c.group.position.z)<minPetDistance(a,c)*.95))continue;
       here.set(nx,0,nz);
       const turn=Math.atan2(Math.sin(direction-a.group.rotation.y),
         Math.cos(direction-a.group.rotation.y));
       a.group.rotation.y+=turn*(1-Math.exp(-8*dt));
       a.route=[];a.nextDecision=t+.17+(a.anchorIndex%3)*.10;
       a.stuck=0;a.unstuckCount=(a.unstuckCount||0)+1;
       return true;
     }
     return false;
   }
   for(let i=0;i<patio.length;i++)for(let j=i+1;j<patio.length;j++){
     const a=patio[i],b=patio[j],
       distance=Math.hypot(a.group.position.x-b.group.position.x,
         a.group.position.z-b.group.position.z);
     if(distance>=minPetDistance(a,b)-.09)continue;
     // Manobra corretiva apenas se a distância mínima tiver sido rompida.
   // Territórios exclusivos evitam que os cães se cruzem no movimento normal.
   // Desempatar por ordem alternada evita dois bichos empurrando um ao outro.
     if((Math.floor(t/2)+i+j)%2){
       if(!separate(a,b,distance))separate(b,a,distance);
     }else if(!separate(b,a,distance))separate(a,b,distance);
   }
 }
 // Mover os corredores primeiro e animais depois, sempre com checagem espacial.
 function update(dt,t){
   dt=Math.max(0,Math.min(.06,dt));
   updateRunners(dt,t);
   updateCyclists(dt);
   updateAnimals(dt,t);
   untangleAnimals(dt,t);
   for(const a of airplanes){
     if(!a.active&&t>=a.next)launchPlane(a,t);
     if(!a.active){a.group.visible=false;continue;}
     a.progress+=a.speed*dt;
     a.group.position.set(a.startX+a.dirX*a.progress,
       a.alt+Math.sin(t*.38+a.seed)*1.0,a.startZ+a.dirZ*a.progress);
     a.group.rotation.z=Math.sin(t*.23+a.seed)*.035;
     if(a.progress>=a.distance){
       a.active=false;a.group.visible=false;
       a.next=t+12+Math.random()*18;
     }
   }
 }
 for(const plane of airplanes)plane.group.visible=false;
 for(const a of runners)sidewalk.getPointAt(a.phase,a.group.position);
 update(0,0);
 return {root,life,cyclists,airplanes,update,
 get colliders(){return [...life.filter(a=>a.kind==='runner'||a.spawned),...cyclists].map(a=>({x:a.group.position.x,z:a.group.position.z,w:a.kind==='runner'?.85:1.0,d:a.kind==='runner'?.85:1.0,kind:'person'}));}};

}