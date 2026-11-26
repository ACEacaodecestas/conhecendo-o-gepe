// Sala infantil do DIJ — animação e personagens originais no estilo voxel.
export function createDIJRoom({T,scene,box,person,portrait,obstacle,room,getPlayer=()=>null}){
 const r=room;
 const eva=['#f3b8b1','#f1d78a','#b9ddbb','#aecfed','#ceb7e7','#f6c5a0','#a9d9d8','#eee09e'];
 // Todo o piso recebe placas coloridas de EVA, com pequenas juntas.
 const cols=6,rows=6,tw=(r.w-.44)/cols,td=(r.d-.34)/rows;
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const x=-r.w/2+.22+(i+.5)*tw;
   const z=-.17-(j+.5)*td;
   const tile=box(x,.072,z,tw-.046,.09,td-.046,eva[(i*3+j*5)%eva.length]);
   tile.name='Placa de EVA do DIJ';
   tile.userData.floor=true;
 }
 // Retrato na parede do fundo, ao lado da televisão.
 const pictureHeight=2.28,pictureWidth=pictureHeight*1122/1402;
 const pictureX=r.w/2-1.92,pictureZ=-r.d+.23;
 box(pictureX,1.99,pictureZ,pictureWidth+.045,pictureHeight+.045,.085,'#845926');
 const pictureMap=new T.TextureLoader().load('./images/talita-dij.webp',()=>{picture.visible=true;});
 pictureMap.colorSpace=T.SRGBColorSpace;
 const picture=new T.Mesh(new T.PlaneGeometry(pictureWidth,pictureHeight),
   new T.MeshBasicMaterial({map:pictureMap,toneMapped:false}));
 picture.visible=false;picture.name='Homenagem a Talita';picture.position.set(pictureX,1.99,pictureZ+.048);
 scene.add(picture);
 box(0,2.00,-r.d+.19,4.52,2.56,.19,'#283541');
 box(0,2.00,-r.d+.305,4.20,2.30,.07,'#394b54');
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=288;
 const ctx=canvas.getContext('2d');
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 const tv=new T.Mesh(new T.PlaneGeometry(4.04,2.16),
     new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,depthWrite:true}));
 tv.position.set(0,2.00,-r.d+.365);tv.name='TV com desenho animado infantil original';
 scene.add(tv);
 // Prateleira baixa para brinquedos; não há cadeiras nem mesa de adultos.
 box(-4.76,.44,-r.d+1.08,1.65,.82,.68,'#dbb88d');
 box(-4.76,.88,-r.d+1.08,1.82,.11,.76,'#f3d4a1');
 for(let i=0;i<4;i++){
   box(-5.32+i*.36,1.10,-r.d+1.1,.27,.36,.25,
     eva[i]); // caixinhas coloridas
 }
 // Brinquedos perto das crianças: blocos, carrinhos e ursinho estilizado.
 const toyParts=[];
 function cube(x,y,z,w,h,d,color){
   const mesh=box(x,y,z,w,h,d,color);toyParts.push(mesh);return mesh;
 }
 function playBlocks(x,z,variant=0){
   const palette=['#db7971','#68afcf','#eccd65','#80b88b','#b197d0'];
   for(let i=0;i<5;i++){
     const xx=x+Math.sin(i*2.5+variant)*.31,zz=z+Math.cos(i*2.3+variant)*.30;
     cube(xx,.18+(i%2)*.10,zz,.22,.22,.23,palette[(i+variant)%5]);
   }
 }
 function toyCar(x,z,color){
   cube(x,.21,z,.56,.22,.31,color);
   cube(x-.06,.37,z,.30,.13,.26,'#f1d8a4');
   for(const xx of [-.19,.19])for(const zz of [-.18,.18])
     cube(x+xx,.13,z+zz,.13,.14,.10,'#34404a');
 }
 function stuffedBear(x,z){
   cube(x,.30,z,.30,.34,.27,'#b9946e');
   cube(x,.56,z+.035,.35,.30,.30,'#c5a179');
   for(const side of [-1,1]){
     cube(x+side*.16,.72,z,.13,.15,.12,'#b9946e');
     cube(x+side*.085,.59,z+.19,.055,.06,.025,'#2b302c');
   }
   cube(x,.53,z+.2,.06,.07,.035,'#704f42');
 }
 playBlocks(.1,-5.65,1);playBlocks(2.10,-7.8,2);
 toyCar(-2.7,-7.8,'#e18570');toyCar(3.5,-4.25,'#68b1c0');
 stuffedBear(-3.78,-8.0);
 const people=[];
 const hairSets=[
   ['#504039','#685347','#776457'],
   ['#292c34','#41444d','#5d5f6b'],
   ['#765033','#936744','#a77d53'],
   ['#494037','#625348','#766456'],
   ['#342a28','#54413b','#66544c'],
   ['#735c43','#92795e','#a78d6e']
 ];
 const skins=['#d6a681','#a87960','#efc19a','#b88a68','#d3a27d','#8e674f'];
 const shirts=['#78b0dd','#eaa49e','#accb91','#e6bb6c','#bda2e6','#7bc8b7'];
 // Um sorriso CONTÍNUO, sem os dois cubinhos/pontos que apareciam
 // nas laterais da boca. Exclusivo dos rostos do DIJ.
 const smileCanvas=document.createElement('canvas');
 smileCanvas.width=256;smileCanvas.height=128;
 const smileCtx=smileCanvas.getContext('2d');
 smileCtx.strokeStyle='#874b3e';smileCtx.lineWidth=20;
 smileCtx.lineCap='round';smileCtx.lineJoin='round';
 smileCtx.beginPath();smileCtx.moveTo(29,36);
 smileCtx.quadraticCurveTo(128,121,227,36);smileCtx.stroke();
 const smileTexture=new T.CanvasTexture(smileCanvas);
 smileTexture.colorSpace=T.SRGBColorSpace;
 function fixDIJFace(g){
   if(!g?.expressionParts||!g.portraitMouth)return;
   const {corners,closed,open}=g.expressionParts;
   corners.visible=false;
   corners.parent?.remove(corners); // não podem reaparecer em nenhuma animação
   closed.visible=false;open.visible=false;
   const smile=new T.Mesh(new T.PlaneGeometry(.30,.15),
     new T.MeshBasicMaterial({map:smileTexture,transparent:true,
       depthWrite:false,side:T.DoubleSide}));
   smile.position.set(0,-.015,.046);
   smile.name='Sorriso contínuo sem pontinhos do DIJ';
   g.portraitMouth.add(smile);
   g.dijSmile=smile;
 }
 function teacherPortrait(g){
  const head=g.portraitHead,eyes=g.portraitEyes,mouth=g.portraitMouth;
  for(const child of head.children)child.visible=child===eyes||child===mouth;
  eyes.clear();mouth.clear();eyes.visible=mouth.visible=true;
  const skin='#dfac88',sideSkin='#d39d7c',hair='#573b30',mid='#78513b',honey='#a7754b';
  const part=(x,y,z,w,h,d,c,parent=head)=>box(x,y,z,w,h,d,c,parent);
  part(0,1.60,-.01,.265,.24,.23,skin);
  part(0,2.046,-.014,.681,.49,.568,skin);
  part(0,1.859,.005,.634,.225,.521,skin);
  part(0,1.748,.013,.529,.143,.462,skin);
  part(0,1.687,.021,.403,.080,.377,skin);
  for(const s of [-1,1]){
   part(s*.346,1.952,-.025,.076,.161,.106,sideSkin);
   part(s*.357,1.874,.008,.042,.046,.037,'#e6ddc3');
   const eyeX=s*.151;
   part(eyeX,0,.28,.165,.073,.018,'#f5e8d9',eyes).rotation.z=s*.035;
   part(eyeX+s*.002,-.002,.294,.074,.072,.015,'#684735',eyes);
   part(eyeX,-.001,.304,.042,.055,.011,'#312323',eyes);
   part(eyeX-.012,.014,.312,.017,.017,.009,'#ffedde',eyes);
   part(eyeX+s*.006,.038,.293,.166,.014,.021,'#614036',eyes).rotation.z=s*.04;
   part(eyeX+s*.085,.033,.292,.032,.012,.015,'#69463a',eyes).rotation.z=s*.26;
   part(s*.119,2.132,.28,.142,.032,.024,'#50372d').rotation.z=s*.14;
   part(s*.224,2.131,.275,.084,.024,.021,'#624338').rotation.z=-s*.19;
  }
  part(0,1.976,.288,.069,.137,.056,skin);
  part(.004,1.931,.321,.106,.058,.043,'#d8a17f');
  // Side part, swept crown and tapered shoulder-length locks with caramel ends.
  part(0,2.32,-.03,.716,.13,.58,hair);
  part(0,2.02,-.28,.688,.59,.18,hair);
  for(let j=0;j<7;j++){
   const x=(j-3)*.097;
   const lock=part(x,2.361+.045*Math.cos((j-3)*.54),-.012,.124,.115,.54,j%3===0?mid:hair);
   lock.rotation.z=.11;
  }
  for(const s of [-1,1])for(let j=0;j<4;j++){
   const x=s*(.313+.018*(j%2)),z=-.21+j*.107;
   const count=s===1?7:6;
   for(let k=0;k<count;k++){
    const strand=part(x+s*.012*Math.sin(k*.76+j),2.25-k*.137,z+.014*k,
      .113-.006*Math.max(0,k-3),.160,.135,k>=count-2?(j%2?honey:'#946745'):(j===1?mid:hair));
    strand.rotation.z=s*.045;
   }
  }
  for(let j=0;j<5;j++){
   const strand=part(-.215+j*.094,2.292+.075*Math.sin(j*.75),.238,.126,.098,.11,j===2?honey:mid);
   strand.rotation.z=.30-j*.12;
  }
  mouth.position.set(0,1.826,.284);
  const makeSmile=opened=>{
   const canvas=document.createElement('canvas');canvas.width=180;canvas.height=84;
   const ctx=canvas.getContext('2d'),path=(top,bottom,color)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(8,21);ctx.quadraticCurveTo(90,top,172,18);
    ctx.quadraticCurveTo(94,bottom,8,21);ctx.fill();
   };
   path(33,opened?109:91,'#ae675f');path(38,opened?94:76,'#754a43');
   path(39,opened?65:65,'#f4dfd0');
   ctx.strokeStyle='#ae9b91';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(36,33);ctx.quadraticCurveTo(94,49,146,32);ctx.stroke();
   for(let j=0;j<7;j++){const t=j/6;ctx.fillStyle='#c7b6a9';ctx.fillRect(37+t*105,31+7*Math.sin(Math.PI*t),3,3);}
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(.344,opened?.151:.133),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}));
   mouth.add(m);return m;
  };
  g.dijSmile=makeSmile(false);g.expressionParts.open=makeSmile(true);
  g.expressionParts.open.visible=false;
 }
 function actor(u,v,{index=0,teacher=false,seated=false}={}){
   const x=u,z=-v,color=teacher?'#226da6':shirts[index%shirts.length];
   const g=person(x,z,color,teacher?'#dfac88':skins[index%skins.length]);
   portrait(g,'dij',{female:teacher||index%2===1,beard:false,
     hair:hairSets[index%hairSets.length]});
   fixDIJFace(g);
   if(teacher)teacherPortrait(g);
   const scale=teacher?.84:.60+(index%3)*.045;
   g.scale.setScalar(scale);
   g.name=teacher?'Professora do DIJ':'Criança do DIJ '+(index+1);
   if(seated){
     // A roda fica no tapete: coxas abertas e canelas dobradas para dentro.
     const down=new T.Vector3(0,-1,0);
     for(const [i,leg] of g.legs.entries()){
       const side=i?1:-1;
       const thigh=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(side*.61,.12,.78).normalize());
       const shin=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(-side*.69,-.23,.685).normalize());
       leg.quaternion.copy(thigh);
       leg.knee.quaternion.copy(thigh).invert().multiply(shin);
       const shoe=leg.knee.children[1];
       shoe.position.set(0,-.36,0);
       const flat=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-side*.42);
       shoe.quaternion.copy(shin).invert().multiply(flat);
       // Alinhar a sola com a base da canela dobrada.
       g.updateMatrixWorld(true);
       const shinBase=new T.Box3().setFromObject(leg.knee.children[0],true).min.y;
       const shoeBase=new T.Box3().setFromObject(shoe,true).min.y;
       shoe.position.add(new T.Vector3(0,(shinBase-shoeBase)/scale,0).applyQuaternion(shin.clone().invert()));
     }
     g.updateMatrixWorld(true);
     const legBounds=new T.Box3();
     for(const leg of g.legs)legBounds.expandByObject(leg,true);
     const bottom=(legBounds.min.y-g.position.y)/scale;
     const lap=box(0,(bottom+.98)/2,-.015,.55,.98-bottom,.33,'#426f9c',g);
     lap.name='Quadril sentado';
     g.position.y=.117-bottom*scale;
     for(const [i,a] of g.arms.entries()){
       a.rotation.x=-.75;
       a.rotation.z=(i===0?-.15:.15);
     }
   }
   if(teacher||seated)g.rotation.y=Math.atan2(-u,-5.8-z);
   obstacle(x,z,teacher?.80:.58,teacher?.82:.6,'person',{room:r.id});
   people.push({host:g,index,teacher,seated});
   return g;
 }
 // Roda no chão: professora e quatro crianças pequenas brincando juntas.
 const teacher=actor(-1.72,5.45,{teacher:true,seated:true,index:1});
 const sitting=[
  actor(.10,3.9,{seated:true,index:0}),
  actor(2.10,5.40,{seated:true,index:2}),
  actor(.9,7.48,{seated:true,index:3}),
  actor(-1.40,7.45,{seated:true,index:4})
 ];
 // Duas crianças da referência: próximas, uma olhando para a outra,
 // com espaço para os brinquedos e passagem livre ao redor.
 const standing=[
  // Corredor livre da roda: separadas entre si e dos pequenos sentados.
  actor(3.95,3.60,{index:5}),
  actor(3.95,6.38,{index:1})
 ];
 // O modelo olha para o eixo +Z; girar os dois para que se encarem.
 standing[0].rotation.y=Math.PI;
 standing[1].rotation.y=0;
 const talkingKids=standing;
 for(const [i,kid] of standing.entries()){
   const hand=kid.arms[i%2];
   hand.rotation.x=-1.05;
   const toy=box(0,-.67,.23,.20,.16,.22,i?'#dd9fae':'#7daacc',hand);
   toy.name='Brinquedo segurado pela criança';
 }
 // Criança brincando de avião, braços abertos, movimentando-se pela sala.
 const flyer=person(-4.05,-4.55,'#e5b467',skins[2]);
 portrait(flyer,'dij',{female:false,beard:false,hair:hairSets[2]});
 fixDIJFace(flyer);
 flyer.scale.setScalar(.67);
 flyer.name='Criança correndo e brincando de avião';
 flyer.arms[0].rotation.z=-1.48;
 flyer.arms[1].rotation.z=1.48;
 const plane=box(0,-.61,.08,.28,.04,.28,'#f8f7e7',flyer.arms[1]);
 plane.rotation.y=.38;plane.name='Avião de papel da criança';
 const flightCollider=obstacle(-4.05,-4.55,.60,.62,'person',{room:r.id});
 people.push({host:flyer,index:6,flyer:true});
 let lastVideo=-Infinity,flightTime=0,lastFlightY=0;
 function cartoon(t){
   const w=canvas.width,h=canvas.height,loop=t%12;
   const grad=ctx.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,'#83c6f1');grad.addColorStop(.78,'#deeff7');
   grad.addColorStop(1,'#f4f2c9');
   ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
   // Sol sorridente.
   const sx=408+Math.sin(loop*.55)*10,sy=53+Math.cos(loop*.8)*5;
   ctx.fillStyle='#ffda67';ctx.beginPath();ctx.arc(sx,sy,34,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#263e48';
   for(const side of [-1,1]){ctx.beginPath();ctx.arc(sx+side*11,sy-4,3.8,0,7);ctx.fill();}
   ctx.beginPath();ctx.arc(sx,sy+6,13,.1,Math.PI-.1);ctx.strokeStyle='#aa6845';ctx.lineWidth=4;ctx.stroke();
   // Nuvens em movimento.
   function cloud(x,y){
     ctx.fillStyle='rgba(255,255,255,.94)';
     for(const [dx,dy,rad] of [[0,0,22],[24,-8,29],[50,2,22],[24,12,22]]){
       ctx.beginPath();ctx.arc(x+dx,y+dy,rad,0,7);ctx.fill();
     }
   }
   cloud(48+loop*3,63);cloud(280-loop*2,98);
   ctx.fillStyle='#87be89';ctx.beginPath();ctx.moveTo(0,198);
   ctx.quadraticCurveTo(120,110,250,202);ctx.quadraticCurveTo(355,140,512,195);
   ctx.lineTo(512,288);ctx.lineTo(0,288);ctx.fill();
   ctx.fillStyle='#4c9f73';ctx.fillRect(0,220,w,68);
   // Flores que balançam e borboleta que voa.
   for(let i=0;i<9;i++){
     const px=i*62+21,py=224+(i%3)*13;
     const wobble=Math.sin(t*2+i)*4;
     ctx.strokeStyle='#2f8b63';ctx.lineWidth=3;ctx.beginPath();
     ctx.moveTo(px,py+28);ctx.lineTo(px+wobble,py);ctx.stroke();
     ctx.fillStyle=['#f8b3b2','#ffe69a','#c6a9f2'][i%3];
     for(let k=0;k<5;k++){
       const ang=k*Math.PI*2/5;ctx.beginPath();
       ctx.arc(px+wobble+Math.cos(ang)*9,py+Math.sin(ang)*9,7,0,7);ctx.fill();
     }
     ctx.fillStyle='#efc96f';ctx.beginPath();ctx.arc(px+wobble,py,6,0,7);ctx.fill();
   }
   const butterflyX=245+Math.sin(t*.65)*115,butterflyY=115+Math.sin(t*3)*17;
   ctx.fillStyle='#d99fe0';
   for(const side of [-1,1]){
     ctx.beginPath();ctx.ellipse(butterflyX+side*13,butterflyY,16,
       17+6*Math.sin(t*13),side*.22,0,7);ctx.fill();
   }
   ctx.fillStyle='#3b6576';ctx.fillRect(butterflyX-2,butterflyY-10,4,23);
   // Coelhinho simpático dando pequenos pulos.
   const bunnyX=85+loop*26,hop=Math.max(0,Math.sin(loop*2.65))*16,bunnyY=216-hop;
   ctx.fillStyle='#f4eee7';
   ctx.beginPath();ctx.ellipse(bunnyX,bunnyY,34,36,0,0,7);ctx.fill();
   for(const side of [-1,1]){
     ctx.fillStyle='#f4eee7';ctx.beginPath();
     ctx.ellipse(bunnyX+side*15,bunnyY-45,11,32,side*.2,0,7);ctx.fill();
     ctx.fillStyle='#eeb7bc';ctx.beginPath();
     ctx.ellipse(bunnyX+side*15,bunnyY-45,5,22,side*.2,0,7);ctx.fill();
     ctx.fillStyle='#283e45';ctx.beginPath();ctx.arc(bunnyX+side*12,bunnyY-6,4,0,7);ctx.fill();
   }
   ctx.fillStyle='#dd8998';ctx.beginPath();ctx.arc(bunnyX,bunnyY+9,5,0,7);ctx.fill();
   ctx.strokeStyle='#687b70';ctx.lineWidth=2;ctx.beginPath();
   ctx.arc(bunnyX,bunnyY+13,8,.1,Math.PI-.1);ctx.stroke();
   ctx.fillStyle='#244a5c';ctx.font='bold 20px sans-serif';ctx.textAlign='center';
   ctx.fillText('O JARDIM DAS CORES',256,33);
   texture.needsUpdate=true;
 }
 cartoon(0);
 function update(t,dt){
   if(t-lastVideo>.095){lastVideo=t;cartoon(t);}
   const pos=getPlayer();
   // Percurso exclusivo da criança-avião, sem cruzar a roda ou os demais.
   const nx=-4.05+.30*Math.cos(t*.57),nv=4.55+1.70*Math.sin(t*.57);
   const target=r.toWorld(nx,nv);
   if(!pos||Math.hypot(pos.x-target.x,pos.z-target.z)>1.22){
     const previous=flyer.position.clone();
     flyer.position.x=target.x;flyer.position.z=target.z;
     flightCollider.x=target.x;flightCollider.z=target.z;
     const dx=target.x-previous.x,dz=target.z-previous.z;
     if(Math.hypot(dx,dz)>.004)flyer.rotation.y=Math.atan2(dx,dz);
     flightTime+=dt;
   }
   flyer.position.y=Math.sin(t*8)*.024;
   flyer.arms[0].rotation.x=Math.sin(t*6)*.10;
   flyer.arms[1].rotation.x=-Math.sin(t*6)*.10;
   flyer.legs.forEach((l,i)=>{l.rotation.x=Math.sin(flightTime*8+i*Math.PI)*.45;});
   const seatedPeople=people.filter(p=>p.seated);
   const activeSpeaker=Math.floor(t/2.65)%seatedPeople.length;
   const otherSpeaker=(activeSpeaker+2)%seatedPeople.length;
   for(const [i,item] of people.entries()){
     const g=item.host;
     if(g.portraitEyes)g.portraitEyes.scale.y=(t+i*1.6)%5.1<.14?.10:1;
     if(g.expressionParts){
       const {closed,open}=g.expressionParts;
       const seatIndex=seatedPeople.indexOf(item);
       // Na roda, duas crianças conversam em alguns momentos, enquanto
       // as demais sorriem. A professora também participa da conversa.
       const talking=seatIndex>=0&&(seatIndex===activeSpeaker||
         (seatIndex===otherSpeaker&&Math.floor(t/4.6)%2===0));
       open.visible=talking;
       closed.visible=false;
       if(g.dijSmile)g.dijSmile.visible=!talking;
       if(talking)open.scale.y=.45+.44*Math.abs(Math.sin(t*8.8+i));
     }
     if(item.seated){
       g.arms[0].rotation.x=-.51+Math.sin(t*2.2+i)*.055;
       g.arms[1].rotation.x=-.51+Math.cos(t*2.3+i)*.055;
     }
   }
   // Conversa natural: alternar quem fala, pequeno gesto e movimento da boca.
   // Sem afastar, girar nem atravessar uma criança pela outra.
   talkingKids.forEach((kid,i)=>{
     const speaker=(Math.floor(t/3.15)%2)===i;
     const mouth=kid.expressionParts;
     if(mouth){
       const speaking=speaker&&Math.sin(t*8)>-.12;
       mouth.open.visible=speaking;
       mouth.closed.visible=false;
       if(kid.dijSmile)kid.dijSmile.visible=!speaking;
     }
     // O braço que gesticula é o livre; o outro segura o brinquedo.
     const rest=i===0?1:0;
     kid.arms[rest].rotation.x=-.43+(speaker?-.25*Math.sin(t*3.4):-.06);
     kid.arms[rest].rotation.z=(i===0?1:-1)*(.10+(speaker?.10*Math.sin(t*2.3):0));
     kid.portraitHead.rotation.z=(i===0?-.02:.02)+.028*Math.sin(t*1.5+i);
     // Preservar a rotação da sala após a conversão para coordenadas globais.
     kid.rotation.y=r.theta+(i===0?Math.PI:0)+.022*Math.sin(t*.7+i);
   });
 }
 return {update,people,teacher,sitting,standing,flyer,screen:tv,cartoon,texture,
         flightCollider,toys:toyParts};
}