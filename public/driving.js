import * as T from './three.module.js';
import {animateCar} from './scene-models.js?v=120';
import {moveVehicle,recoverySpot} from './vehicle-collision.js?v=123';
import {DRIVE_BOUNDS} from './road-layout.js?v=123';
export function createDriving({cars,avatar,keys,solids,isBlocked,getDynamic,getPaused,clearKeys,status,camera,keepCamera,onEnter,onExit}){
 let active=null,entryTime=0,orbitYaw=0,orbitPitch=.34,orbitDistance=10.5;const target=new T.Vector3(),wanted=new T.Vector3();
 const panel=document.createElement('div');panel.className='driving-panel';panel.hidden=true;
 const speed=document.createElement('strong'),help=document.createElement('span'),brake=document.createElement('button');
 help.textContent='W / ↑ acelerar · S / ↓ frear e ré · A D / ← → virar · E sair';
 brake.textContent='Espaço · Freio';brake.type='button';
 const cameraBar=document.createElement('div');cameraBar.className='driving-camera';cameraBar.style.cssText='display:flex;align-items:center;gap:5px;flex-wrap:wrap;max-width:260px';
 for(const [label,title,fn] of [['↶','Girar câmera para a esquerda',()=>orbit(-Math.PI/4,0)],['↷','Girar câmera para a direita',()=>orbit(Math.PI/4,0)],['Atrás','Centralizar câmera atrás do carro',()=>{orbitYaw=0;orbitPitch=.34;orbitDistance=10.5;}]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;cameraBar.append(b);}
 const hint=document.createElement('small');hint.textContent='Câmera: arraste a tela · roda do mouse: aproximar';hint.style.cssText='flex-basis:100%;font-size:11px;line-height:1.3';cameraBar.append(hint);
 const rescue=document.createElement('button');rescue.type='button';rescue.textContent='Destravar carro';rescue.onclick=recover;
 panel.append(speed,help,brake,cameraBar,rescue);document.body.append(panel);
 brake.onpointerdown=e=>{e.preventDefault();brake.setPointerCapture(e.pointerId);keys[' ']=true;};
 brake.onpointerup=brake.onpointercancel=()=>{keys[' ']=false;};
 const localPoint=(car,x,y,z)=>new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),car.group.rotation.y).add(car.group.position);
 function recover(){
  if(!active)return;
  if(Math.abs(active.speed)>.3){status('Pare o carro antes de destravar.');return;}
  const obstacles=[...solids,...getDynamic()],spot=recoverySpot(active,obstacles,DRIVE_BOUNDS);
  if(!spot){status('Não há espaço livre para reposicionar o carro agora.');return;}
  clearKeys();active.speed=0;active.steer=0;
  active.group.position.set(spot.x,0,spot.z);active.group.rotation.y=spot.yaw;
  moveVehicle(active,0,obstacles,DRIVE_BOUNDS);animateCar(active.group,0,0,true);pose();
  status('Carro reposicionado em uma área livre do estacionamento.');
 }
 function nearby(){
  let found=null,distance=1.75;
  for(const car of cars)for(const side of [-1,1]){
   const p=localPoint(car,side*(car.col.halfWidth+.40),0,.3),d=Math.hypot(p.x-avatar.position.x,p.z-avatar.position.z);
   if(d<distance){distance=d;found=car;}
  }
  return found;
 }
 function enter(car){
  if(active||!car)return;
  clearKeys();orbitYaw=0;orbitPitch=.34;orbitDistance=10.5;active=car;car.occupied=true;car.speed=0;entryTime=.5;panel.hidden=false;
  onEnter();pose();status('Você entrou no '+car.name+'. Use W/↑ para acelerar, S/↓ para frear ou dar ré e A/D para virar.');
 }
 function exit(){
  if(!active)return false;
  if(Math.abs(active.speed)>.30){status('Freie antes de sair do carro.');return false;}
  const car=active,obstacles=[...solids,...getDynamic()].filter(o=>o!==car.col);
  const choices=[[-1,0],[-1,-1.2],[1,0],[1,-1.2]];
  const spot=choices.map(([s,z])=>localPoint(car,s*(car.col.halfWidth+.75),0,z)).find(p=>!isBlocked(p.x,p.z,obstacles,.56)&&p.x>DRIVE_BOUNDS[0]+.6&&p.x<DRIVE_BOUNDS[1]-.6&&p.z>DRIVE_BOUNDS[2]+.6&&p.z<DRIVE_BOUNDS[3]-.6);
  if(!spot){status('A porta está bloqueada. Estacione em um lugar com espaço ao lado.');return false;}
  clearKeys();car.speed=0;car.occupied=false;active=null;panel.hidden=true;
  avatar.position.copy(spot);avatar.rotation.y=car.group.rotation.y;
  avatar.legs.forEach(l=>{l.rotation.set(0,0,0);l.knee.rotation.set(0,0,0);});
  avatar.arms.forEach(a=>a.rotation.set(0,0,0));onExit();status('Você saiu do carro. Ele ficou estacionado aqui.');return true;
 }
 function pose(){
  if(!active)return;
  const p=active.group.userData.driver.clone().applyAxisAngle(new T.Vector3(0,1,0),active.group.rotation.y).add(active.group.position);
  avatar.position.copy(p);avatar.rotation.y=active.group.rotation.y;avatar.visible=true;
  if(avatar.portraitHead)avatar.portraitHead.visible=true;
  avatar.legs.forEach(l=>{l.rotation.set(-Math.PI/2,0,0);l.knee.rotation.set(Math.PI/2,0,0);});
  avatar.arms.forEach((a,i)=>a.rotation.set(-.98,0,(i?-.16:.16)));
 }
 function update(dt){
  if(!active)return;
  if(getPaused()){active.speed=0;panel.hidden=true;return;}
  panel.hidden=false;dt=Math.min(dt,.06);entryTime=Math.max(0,entryTime-dt);
  const forward=keys.w||keys.arrowup,back=keys.s||keys.arrowdown;
  const braking=!!keys[' ']||!!(back&&active.speed>.1)||!!(forward&&active.speed<-.1);
  const desired=entryTime||keys[' ']?0:forward?10.5:back?-3.6:0;
  const rate=braking?11:desired?3.0:2.1;
  active.speed+=T.MathUtils.clamp(desired-active.speed,-rate*dt,rate*dt);
  const turn=Number(!!(keys.a||keys.arrowleft))-Number(!!(keys.d||keys.arrowright));
  active.steer=T.MathUtils.damp(active.steer,turn*T.MathUtils.lerp(.64,.38,Math.min(1,Math.abs(active.speed)/10.5)),7,dt);
  const distance=moveVehicle(active,dt,[...solids,...getDynamic()],DRIVE_BOUNDS);
  animateCar(active.group,distance,active.steer,braking);
  pose();speed.textContent=Math.round(Math.abs(active.speed)*3.6)+' km/h'+(active.speed<-.1?' · Ré':'');
 }
 function orbit(dx,dy){if(!active)return;orbitYaw=(orbitYaw+dx)%(Math.PI*2);orbitPitch=T.MathUtils.clamp(orbitPitch+dy,.06,1.15);}
 function zoom(delta){if(active)orbitDistance=T.MathUtils.clamp(orbitDistance+delta,5.2,15);}
 function view(dt){
  if(!active)return;
  pose();target.copy(active.group.position);target.y=1.2;
  const yaw=active.group.rotation.y+orbitYaw,horizontal=orbitDistance*Math.cos(orbitPitch);
  wanted.set(target.x-Math.sin(yaw)*horizontal,target.y+orbitDistance*Math.sin(orbitPitch),target.z-Math.cos(yaw)*horizontal);
  keepCamera(target,wanted);camera.position.lerp(wanted,1-Math.exp(-5*dt));camera.lookAt(target);
 }
 return {get active(){return active;},nearby,enter,exit,update,pose,view,orbit,zoom};
}