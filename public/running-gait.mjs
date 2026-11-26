// Corrida humana voxel em quatro fases: contato, impulso, voo e recuperação.
// Flexão do joelho SEMPRE para trás (ângulo positivo de joelho), nunca invertida.
const FRAMES=[
  // quadril, joelho, pé (orientação do tênis em relação ao solo)
  [-.46,.32,.06], // 0%: calcanhar da perna dianteira próximo ao chão
  [.18,.10,-.08], // 25%: apoio e impulso, pé praticamente plano
  [.60,1.18,-.24],// 50%: perna atrás, joelho recolhido e calcanhar elevado
  [.08,1.00,.07], // 75%: pé vindo de trás para preparar novo contato
  [-.46,.32,.06]
];
function smooth(t){return t*t*(3-2*t);}
export function runningPose(phase,sideIndex=0){
 const turn=((phase/(2*Math.PI)+sideIndex*.5)%1+1)%1;
 const frame=turn*4,index=Math.floor(frame);
 const k=smooth(frame-index),a=FRAMES[index],b=FRAMES[index+1];
 const hip=a[0]+(b[0]-a[0])*k;
 const knee=a[1]+(b[1]-a[1])*k;
 const foot=a[2]+(b[2]-a[2])*k;
 // A posição local do tênis compensa quadril e joelho para não ficar em pé de ponta.
 const ankle=foot-hip-knee;
 return {hip,knee,ankle,contact:turn<.23||turn>.97,
         front:Math.max(0,1-4*Math.min(turn,1-turn)),
         rear:Math.max(0,1-4*Math.abs(turn-.5)),heelLift:turn>.30&&turn<.68};
}