// Balões de fala vinculados ao personagem, com teste de obstrução dos corpos.
// A preferência é acima da cabeça, deslocando lateralmente quando necessário.
export function placeNpcBubble(element,headX,headY,viewportWidth,viewportHeight,options={}){
 const margin=options.margin??12,gap=options.gap??20;
 const topMargin=options.topMargin??12,bottomMargin=options.bottomMargin??12;
 const w=Math.min(element.offsetWidth||options.width||320,Math.max(1,viewportWidth-2*margin));
 const h=Math.min(element.offsetHeight||options.height||120,Math.max(1,viewportHeight-2*margin));
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const maxX=Math.max(margin,viewportWidth-w-margin),maxY=Math.max(topMargin,viewportHeight-h-bottomMargin);
 const people=options.avoidRects||[];
 const speaker=options.speakerRect||null;
 const center=clamp(headX-w/2,margin,maxX);
 const choices=[
   {name:'above',x:center,y:headY-gap-h,priority:0},
   {name:'above',x:headX-w*.77,y:headY-gap-h,priority:.4},
   {name:'above',x:headX-w*.23,y:headY-gap-h,priority:.4},
   {name:'right',x:(speaker?.right??headX)+19,y:headY-h*.72,priority:1.1},
   {name:'left',x:(speaker?.left??headX)-w-19,y:headY-h*.72,priority:1.1},
   {name:'right',x:(speaker?.right??headX)+19,y:headY-h*.30,priority:1.4},
   {name:'left',x:(speaker?.left??headX)-w-19,y:headY-h*.30,priority:1.4},
   {name:'below',x:center,y:(speaker?.bottom??headY)+20,priority:8}
 ];
 let best=null;
 for(const c of choices){
   const x=clamp(c.x,margin,maxX),y=clamp(c.y,topMargin,maxY);
   const outOfBounds=Math.hypot(x-c.x,y-c.y);
   // Uma seta nunca deve apontar para um canto: prioridade à proximidade real.
   const rect={left:x,top:y,right:x+w,bottom:y+h};
   let occupied=0;
   for(const r of people){
     const overlapWidth=Math.max(0,Math.min(rect.right,r.right+10)-Math.max(rect.left,r.left-10));
     const overlapHeight=Math.max(0,Math.min(rect.bottom,r.bottom+8)-Math.max(rect.top,r.top-8));
     occupied+=overlapWidth*overlapHeight;
   }
   const displaced=outOfBounds*(outOfBounds>12?11:4);
   const screenPenalty=(rect.top<topMargin||rect.bottom>viewportHeight-bottomMargin)?5000:0;
   const penalty=occupied*1.8+displaced+c.priority*120+screenPenalty;
   if(!best||penalty<best.penalty)best={...c,x,y,penalty};
 }
 const {name:placement,x,y}=best;
 let tail;
 if(placement==='above'||placement==='below')tail=clamp(headX-x,18,Math.max(18,w-18));
 else tail=clamp(headY-y,18,Math.max(18,h-18));
 element.dataset.placement=placement;
 element.style.setProperty('left',Math.round(x)+'px','important');
 element.style.setProperty('top',Math.round(y)+'px','important');
 element.style.setProperty('right','auto','important');
 element.style.setProperty('bottom','auto','important');
 element.style.setProperty('--bubble-tail',Math.round(tail)+'px');
 return {placement,x,y,width:w,height:h,tail,headX,headY,occlusion:best.penalty};
}