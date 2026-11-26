export const PLAYER_RADIUS = .31;
export function doorDistanceSquared(x,z,o){
  const vx=o.doorBx-o.doorAx,vz=o.doorBz-o.doorAz;
  const len2=vx*vx+vz*vz||1e-8;
  const u=Math.max(0,Math.min(1,((x-o.doorAx)*vx+(z-o.doorAz)*vz)/len2));
  const dx=x-(o.doorAx+u*vx),dz=z-(o.doorAz+u*vz);
  return dx*dx+dz*dz;
}
export function overlaps(x,z,o,r=PLAYER_RADIUS){
  if(o.enabled===false)return false;
  // Portas giratórias: testar a distância real até a folha inclinada.
  // A antiga caixa alinhada aos eixos ficava imprecisa e às vezes era
  // removida da colisão, permitindo que o personagem atravessasse a malha.
  if(o.kind==='door'&&Number.isFinite(o.doorAx)&&Number.isFinite(o.doorBx)){
    const radius=r+(o.doorHalfThickness??.11);
    return doorDistanceSquared(x,z,o)<radius*radius-1e-8;
  }
  if(o.kind==='vehicle'&&Number.isFinite(o.yaw)&&o.halfWidth){
    const dx=x-o.x,dz=z-o.z,co=Math.cos(o.yaw),si=Math.sin(o.yaw);
    const a=Math.max(0,Math.abs(dx*co-dz*si)-o.halfWidth),b=Math.max(0,Math.abs(dx*si+dz*co)-o.halfLength);
    return a*a+b*b<r*r-1e-8;
  }
  const dx=Math.max(Math.abs(x-o.x)-o.w/2,0), dz=Math.max(Math.abs(z-o.z)-o.d/2,0);
  return dx*dx+dz*dz<r*r-1e-8;
}
export function isBlocked(x,z,obstacles,r=PLAYER_RADIUS){return obstacles.some(o=>overlaps(x,z,o,r));}
export function moveWithCollisions(pos,dx,dz,obstacles,r=PLAYER_RADIUS){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.075));
  for(let i=0;i<steps;i++){const x=pos.x+dx/steps,z=pos.z+dz/steps;const clear=(nx,nz)=>obstacles.every(o=>
      !overlaps(nx,nz,o,r)||
      (o.kind==='person'&&overlaps(pos.x,pos.z,o,r)&&
        Math.hypot(nx-o.x,nz-o.z)>Math.hypot(pos.x-o.x,pos.z-o.z)+1e-8)||
      // Se alguém já estiver muito perto da folha, permitir apenas passos
      // que AUMENTEM a distância (destravar, sem atravessar a porta).
      (o.kind==='door'&&overlaps(pos.x,pos.z,o,r)&&
        doorDistanceSquared(nx,nz,o)>doorDistanceSquared(pos.x,pos.z,o)+1e-7));if(clear(x,pos.z))pos.x=x;if(clear(pos.x,z))pos.z=z;}
  return pos;
}
export class TourState{
  constructor(){this.permissions=new Set();this.completed=new Set();this.seated=null;this.step=0;}
  accept(id){this.permissions.add(id);}
  decline(id){if(!this.seated)this.permissions.delete(id);}
  sit(id){if(!this.permissions.has(id))return false;this.seated=id;this.step=0;return true;}
  finish(){if(this.seated===null)return false;this.completed.add(this.seated);return true;}
  stand(){this.seated=null;this.step=0;}
  leave(id){if(this.seated===id)return false;this.permissions.delete(id);return true;}
}