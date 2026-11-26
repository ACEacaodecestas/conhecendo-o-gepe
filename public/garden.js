import {makeTree as detailedTree} from './scene-models.js?v=115';
import * as T from './three.module.js';
export function createGarden({scene,box,avatar,solids,isBlocked,status,openDialog,bins,camera,compat=false,getMode=()=>null,onFruitEaten=()=>{},isOutdoorDrop=()=>true,getWalkers=()=>[avatar],onFruitCrushed=()=>{},random=Math.random}){
 const items=[],fruitColliders=[],walkerLast=new WeakMap(),trees=[],station={x:2.8,z:-3.4,name:'Cantinho de jardinagem'};let tool=null,fruit=false,load=0,time=0,nextFall=3,nextFruitFall=4,busy=null,insideView=false;
 // Fruta arredondada, com caule e folhinha, em vez de bloco vermelho.
 function makeFruit(parent,x,y,z,r=.17,variant=0){
   const colors=['#c83e35','#db4f32','#c34428','#d85a35'];
   const color=colors[Math.floor(variant)%colors.length];
   const fruit=new T.Group();fruit.position.set(x,y,z);parent.add(fruit);
   if(compat){
     // O renderizador leve só desenha BoxGeometry. Camadas com cantos
     // progressivamente menores criam fruta roliça, em vez de um cubo.
     const sections=[
       {y:-.65,w:1.00,d:1.00,h:.45},
       {y:-.12,w:1.72,d:1.64,h:.53},
       {y:.40,w:1.60,d:1.57,h:.49},
       {y:.83,w:.97,d:1.02,h:.36}
     ];
     for(const part of sections){
       box(0,part.y*r,0,part.w*r,part.h*r,part.d*r,color,fruit);
     }
     box(0,1.12*r,0,.11*r,.45*r,.11*r,'#786040',fruit);
     const l=box(.47*r,1.18*r,.04*r,.63*r,.11*r,.28*r,'#508b42',fruit);
     l.rotation.z=-.26;
   }else{
     const surface=new T.Mesh(new T.SphereGeometry(r,12,9),
       new T.MeshStandardMaterial({color,roughness:.77}));
     surface.scale.set(.98,1.11,.96);fruit.add(surface);
     const stem=new T.Mesh(new T.CylinderGeometry(.009,.015,r*.52,6),
       new T.MeshStandardMaterial({color:'#6b6240',roughness:1}));
     stem.position.set(0,r*1.13,0);stem.rotation.z=.20;fruit.add(stem);
     const leaf=new T.Mesh(new T.SphereGeometry(1,7,5),
       new T.MeshStandardMaterial({color:'#4c8d43',side:T.DoubleSide,roughness:1}));
     leaf.scale.set(r*.57,r*.14,r*.25);
     leaf.position.set(r*.34,r*1.21,0);leaf.rotation.z=-.35;fruit.add(leaf);
   }
   return fruit;
 }
 // Folha desenhada por curvas e pontas, com nervura visível, maior e natural.
 function makeLeaf(parent,x,y,z,variation=0){
   const colors=['#80954b','#a29a4e','#78954e','#b3a15b','#738d47'];
   const color=colors[Math.floor(variation)%colors.length];
   const mesh=new T.Group();mesh.position.set(x,y,z);parent.add(mesh);
   if(compat){
     // Folha alongada de contorno irregular, também visível no modo leve.
     box(-.16,0,0,.28,.019,.24,color,mesh);
     box(.04,0,0,.34,.019,.33,color,mesh);
     box(.27,0,0,.22,.019,.17,color,mesh);
     box(.02,.014,0,.56,.012,.016,'#bdaf68',mesh);
   }else{
     const outline=new T.Shape();
     outline.moveTo(-.34,0);
     outline.quadraticCurveTo(-.08,.22,.37,0);
     outline.quadraticCurveTo(-.08,-.21,-.34,0);
     const surface=new T.Mesh(new T.ShapeGeometry(outline,8),
       new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.96}));
     surface.rotation.x=-Math.PI/2;mesh.add(surface);
     box(0,.012,0,.54,.012,.012,'#c6b56e',mesh);
   }
   return mesh;
 }
 function makeTree(x,z,h=6){
  const tree=detailedTree(scene,x,z,h,trees.length);
  for(let i=0;i<9;i++){const a=i*2.4;makeFruit(tree.crown,Math.sin(a)*1.7,-.45+(i%3)*.35,Math.cos(a)*1.7,.17,i);}
  trees.push(tree);solids.push({x,z,w:1.05,d:1.05,kind:'tree'});return tree;
 }
 makeTree(-1,-6,6.1);for(const [i,x,z] of [[1,31,-17],[2,31,10],[3,-29,30]]){makeTree(x,z,7+i*.3);}
 const rack=new T.Group();scene.add(rack);rack.position.set(station.x,0,station.z);solids.push({x:station.x,z:station.z,w:.8,d:.4,kind:'furniture'});box(0,.75,0,.7,1.5,.18,'#8a7354',rack);
 function equipment(parent,kind){
  const g=new T.Group();parent.add(g);
  // O cabo passa na altura da mão; a parte funcional desce até o piso.
  box(0,-.79,0,.062,1.30,.062,'#a9804d',g);
  box(0,-.17,0,.085,.10,.085,'#b99a67',g);
  if(kind==='broom'){
   box(0,-1.43,.06,.46,.13,.22,'#aa7645',g);
   for(const x of [-.18,-.09,0,.09,.18])box(x,-1.54,.065,.071,.16,.20,'#d9bb72',g);
  }else{
   box(0,-1.48,.17,.46,.055,.43,'#638995',g);
   box(0,-1.37,-.04,.46,.22,.06,'#527684',g);
   for(const x of [-.21,.21])box(x,-1.39,.17,.04,.15,.43,'#527684',g);
  }
  return g;
 }
 const broom=equipment(avatar.arms[1],'broom'),pan=equipment(avatar.arms[1],'pan');broom.visible=pan.visible=false;const carriedLeaves=box(0,-1.41,.19,.32,.07,.3,'#a99953',pan);carriedLeaves.visible=false;const handFruit=makeFruit(avatar.arms[1],0,-.66,.13,.165,0);handFruit.visible=false;
 const viewBroom=camera?equipment(camera,'broom'):null,viewPan=camera?equipment(camera,'pan'):null;
 if(viewBroom){viewBroom.scale.setScalar(.48);viewBroom.position.set(.36,.18,-.72);viewBroom.rotation.x=.52;viewBroom.visible=false;viewPan.scale.setScalar(.48);viewPan.position.set(.35,.18,-.72);viewPan.rotation.x=.52;viewPan.visible=false;}
 const rackBroom=equipment(rack,'broom');rackBroom.position.set(-.24,1.45,.2);const rackPan=equipment(rack,'pan');rackPan.position.set(.25,1.45,.2);
 function spawn(kind,tree=trees[0],point=null){
   if(kind==='leaf'
     ?(load+items.reduce((sum,i)=>sum+(['leaf','pile'].includes(i.kind)?i.count:0),0)>=36)
     :(items.filter(i=>i.kind==='fruit'&&i.crushedAt===undefined).length>=6))return null;
   let p=point;
   for(let attempt=0;!p&&attempt<30;attempt++){
     const a=random()*Math.PI*2,r=2.5+random()*1.4;
     const q={x:tree.x+Math.cos(a)*r,z:tree.z+Math.sin(a)*r};
     if(isOutdoorDrop(q.x,q.z)&&!isBlocked(q.x,q.z,solids,.45))p=q;
   }
   if(!p||!isOutdoorDrop(p.x,p.z))return null;
   const seed=random()*6;
   const mesh=kind==='leaf'?makeLeaf(scene,p.x,tree.h-.5,p.z,Math.floor(random()*5)):
     makeFruit(scene,p.x,tree.h-.5,p.z,.17,Math.floor(random()*4));
   if(kind==='leaf'){
     mesh.rotation.x=(random()-.5)*.40;
     mesh.rotation.y=random()*Math.PI*2;
   }
   mesh.visible=!insideView;
   const item={kind,mesh,landed:false,vy:0,seed,claimed:false,count:1,born:time,collider:null};
   if(kind==='fruit'){
     // Obstáculo pequeno, somente quando a fruta chegar ao chão.
     // Não adicionar a sólidos: preservar caminhos e tarefas dos visitantes.
     item.collider={x:p.x,z:p.z,w:.38,d:.38,kind:'fruit',enabled:false};
     fruitColliders.push(item.collider);
   }
   items.push(item);return item;
 }
 function crushFruit(item){
   if(item.kind!=='fruit'||!item.landed||item.crushedAt!==undefined)return;
   item.crushedAt=time;item.claimed=true;
   if(item.collider){item.collider.enabled=false;
     const ci=fruitColliders.indexOf(item.collider);
     if(ci>=0)fruitColliders.splice(ci,1);
   }
   // A fruta afunda e espalha pouco suco vermelho sobre o piso.
   item.mesh.scale.set(1.18,.24,1.20);
   item.mesh.position.y=.075;
   const splash=new T.Group();
   splash.position.set(item.mesh.position.x,.033,item.mesh.position.z);
   scene.add(splash);
   const shades=['#a93230','#bc413a','#cd5750','#9d332e','#c74843'];
   const shapes=[
     [0,0,.38,.30,0],[-.17,.10,.20,.11,.25],
     [.19,-.09,.17,.13,-.32],[-.06,-.19,.10,.11,.50],
     [.09,.22,.10,.09,-.38]
   ];
   shapes.forEach(([x,z,w,d,angle],i)=>{
     const patch=box(x,i*.001,z,w,.012,d,shades[i],splash);
     patch.rotation.y=angle;
   });
   item.splatter=splash;
   onFruitCrushed({x:item.mesh.position.x,z:item.mesh.position.z});
 }
 function walkerCrushes(){
   const walkers=[...new Set(getWalkers().filter(Boolean))];
   for(const walker of walkers){
     const pos=walker.position;
     if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.z))continue;
     const last=walkerLast.get(walker);
     walkerLast.set(walker,{x:pos.x,z:pos.z,y:pos.y});
     if(!last||!Number.isFinite(last.x))continue;
     const dx=pos.x-last.x,dz=pos.z-last.z,travel=Math.hypot(dx,dz);
     // Só passos reais; saltos de teleporte e personagens parados não esmagam frutas.
     if(travel<.03||travel>1.2||Math.abs(pos.y)>.7)continue;
     for(const item of items){
       if(item.kind!=='fruit'||!item.landed||item.claimed||item.crushedAt!==undefined)continue;
       const fruitPos=item.mesh.position;
       const t=Math.max(0,Math.min(1,((fruitPos.x-last.x)*dx+(fruitPos.z-last.z)*dz)/(travel*travel)));
       const nearestX=last.x+dx*t,nearestZ=last.z+dz*t;
       if(Math.hypot(fruitPos.x-nearestX,fruitPos.z-nearestZ)<.34)
         crushFruit(item);
     }
   }
 }
 function remove(item){const index=items.indexOf(item);if(index<0)return;items.splice(index,1);
   if(item.collider){const ci=fruitColliders.indexOf(item.collider);if(ci>=0)fruitColliders.splice(ci,1);}
   scene.remove(item.mesh);item.mesh.traverse(node=>{if(node.geometry)node.geometry.dispose();});
   if(item.splatter){scene.remove(item.splatter);item.splatter.traverse(node=>{if(node.geometry)node.geometry.dispose();});}}
 function sweep(item){if(!items.includes(item)||item.kind!=='leaf')return;const near=items.filter(i=>i.kind==='leaf'&&i.landed&&i.mesh.position.distanceTo(item.mesh.position)<2);const position=item.mesh.position.clone();for(const i of near)remove(i);const mesh=box(position.x,.08,position.z,.48,.13,.4,'#a99953');const pile={kind:'pile',mesh,landed:true,count:near.length,claimed:false};items.push(pile);return pile;}
 function equip(kind){if(load&&kind!=='pan'){status('Leve primeiro as folhas da pá à lixeira.');return;}tool=kind;fruit=false;sync();}
 function giveFruit(){if(!fruit||busy)return false;fruit=false;sync();return true;}
 function sync(){carriedLeaves.visible=load>0;broom.visible=tool==='broom';pan.visible=tool==='pan';handFruit.visible=fruit;rackBroom.visible=tool!=='broom';rackPan.visible=tool!=='pan';}
 function nearby(a,b,r){return Math.hypot(a.x-b.x,a.z-b.z)<r;}
 function action(){if(busy)return {name:'Jardim',label:busy.kind==='eat'?'Comendo a fruta…':busy.kind==='scoop'?'Recolhendo com a pá…':'Varrendo…',run(){}};
 if(fruit)return {name:'Fruta',label:'E · Comer fruta',run(){busy={kind:'eat',until:time+1.5};}};
 if(load&&bins.some(b=>nearby(avatar.position,b,1.8)))return {name:'Lixeira',label:'E · Descartar folhas da pá',run(){load=0;sync();status('Folhas na lixeira. Obrigado por cuidar da casa!');}};
 if(nearby(avatar.position,station,1.8))return {name:station.name,label:'E · Escolher vassoura ou pá',run(){openDialog(station,'Jardinagem','Varra as folhas, recolha o montinho com a pá e leve à lixeira.',[['Pegar vassoura',()=>equip('broom')],['Pegar pá',()=>equip('pan')],['Guardar ferramentas',()=>equip(null)]]);}};
 const item=items.find(i=>i.landed&&!i.claimed&&!i.crushedAt&&nearby(avatar.position,i.mesh.position,1.8)&&((i.kind==='fruit'&&!tool)||(i.kind==='leaf'&&tool==='broom')||(i.kind==='pile'&&tool==='pan')));if(!item)return null;
 return {name:item.kind==='fruit'?'Fruta caída':'Folhas no chão',label:item.kind==='fruit'?'E · Pegar fruta':item.kind==='pile'?'E · Recolher com a pá':'E · Varrer folhas',run(){if(!items.includes(item))return;if(item.kind==='fruit'&&!item.crushedAt){remove(item);fruit=true;sync();}else if(item.kind==='pile'){item.claimed=true;busy={kind:'scoop',item,until:time+.85};}else{item.claimed=true;busy={kind:'sweep',item,until:time+1.4};}}};}
 function update(dt,indoors=false){time+=dt;insideView=indoors;
 // Mesmo que o renderizador não oculte o jardim atrás das paredes,
 // folhas e frutas externas jamais aparecem sobrepostas às salas.
 for(const item of [...items])if(!isOutdoorDrop(item.mesh.position.x,item.mesh.position.z))remove(item);
 for(const item of items){item.mesh.visible=!indoors;if(item.splatter)item.splatter.visible=!indoors;}
 for(const t of trees){t.crown.rotation.z=Math.sin(time*.9+t.phase)*.038;t.crown.rotation.x=Math.cos(time*1.2+t.phase)*.02;}for(const item of items){if(item.landed)continue;item.vy+=dt*(item.kind==='leaf'?.5:3);item.mesh.position.y-=item.vy*dt;if(item.kind==='leaf'){item.mesh.rotation.x=Math.sin(time*2.5+item.seed)*.27;item.mesh.rotation.z=Math.sin(time*3+item.seed)*.28;item.mesh.rotation.y+=dt*.72;}const y=item.kind==='leaf'?.038:.17;if(item.mesh.position.y<=y){item.mesh.position.y=y;item.mesh.rotation.z=0;if(item.kind==='leaf')item.mesh.rotation.x=.02;item.landed=true;}
   // Se a fruta aterrissou sob o jogador, deixar que ele se afaste
   // antes de ativar a colisão. Depois, ela não poderá ser atravessada.
   // A fruta pisada agora deve esmagar: não ativar colisão física.
 }
 // Pisadas de Aislan e visitantes: achata a fruta e retira o respingo após 4 s.
 walkerCrushes();
 for(const item of [...items])if(item.crushedAt!==undefined&&time-item.crushedAt>=4)remove(item);
 // Fruta visível cai logo no início e depois a cada 9–13 segundos.
 // Retirar apenas frutas antigas, não selecionadas, para nunca bloquear novas quedas.
 if(time>=nextFruitFall){
   const existing=items.filter(item=>item.kind==='fruit'&&item.crushedAt===undefined);
   if(existing.length>=6){
     const older=existing.filter(item=>item.landed&&!item.claimed&&!item.crushedAt)
       .sort((a,b)=>a.born-b.born)[0];
     if(older)remove(older);
   }
   spawn('fruit',random()<.78?trees[0]:trees[Math.floor(random()*trees.length)]);
   nextFruitFall=time+9+random()*4;
 }
 if(time>=nextFall){
   spawn('leaf',random()<.64?trees[0]:trees[Math.floor(random()*trees.length)]);
   nextFall=time+3+random()*4;
 }
 if(['sweep','scoop'].includes(busy?.kind)&&avatar.position.distanceTo(busy.item.mesh.position)>2.5){busy.item.claimed=false;busy=null;}
 if(busy&&time>=busy.until){if(busy.kind==='eat'){fruit=false;onFruitEaten();}else if(busy.kind==='sweep')sweep(busy.item);else if(busy.kind==='scoop'&&items.includes(busy.item)){load+=busy.item.count;remove(busy.item);status('Folhas recolhidas. Leve a pá até uma lixeira.');}busy=null;sync();}}
 function animate(){
  if(fruit){if(busy?.kind==='eat')animateEating(avatar,handFruit,(time-(busy.until-1.5))/1.5,time);
   else{avatar.arms[1].rotation.set(-.8,0,0);handFruit.position.set(0,-.66,.13);}
  }else if(tool){
   const sweep=busy?.kind==='sweep',scoop=busy?.kind==='scoop';
   // Movimento horizontal de varrer: a escova permanece encostada no chão.
   avatar.arms[1].rotation.x=tool==='broom'?(sweep?-.12+Math.sin(time*10)*.045:-.11):(scoop?-.16:-.10);
   avatar.arms[1].rotation.z=tool==='broom'?(sweep?Math.sin(time*9)*.14:-.04):(scoop?-.07:-.02);
   broom.rotation.x=sweep?Math.sin(time*9)*.035:0;
   pan.rotation.x=scoop?-.1:0;
  }
  if(viewBroom){const first=getMode()==='first';
   viewBroom.visible=first&&tool==='broom';
   viewPan.visible=first&&tool==='pan';
   viewBroom.rotation.z=busy?.kind==='sweep'?Math.sin(time*9)*.09:0;
   viewPan.rotation.x=busy?.kind==='scoop'?.5:.22;
  }
 }
 return {items,fruitColliders,trees,station,spawn,remove,sweep,action,update,animate,equipment,equip,giveFruit,get tool(){return tool;},get fruit(){return fruit;},get load(){return load;},get busy(){return !!busy;}};
}

export function animateEating(actor,fruit,progress,time){const arm=actor.arms[1],raise=T.MathUtils.smoothstep(progress,0,.32);const target=new T.Vector3(.43,.95,.22).lerp(new T.Vector3(0,1.76,.58),raise);const delta=target.clone().sub(arm.position);arm.quaternion.setFromUnitVectors(new T.Vector3(0,-.66,.13).normalize(),delta.normalize());arm.updateMatrix();fruit.position.copy(target).applyMatrix4(arm.matrix.clone().invert());if(actor.expressionParts&&raise>.9){const {closed,open,corners}=actor.expressionParts;open.visible=true;closed.visible=false;corners.visible=false;open.scale.y=.25+.6*Math.abs(Math.sin(time*11));actor.expression='chewing';}}