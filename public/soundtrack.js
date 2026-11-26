// Sons reais por proximidade, vozes infantis e trilha instrumental licenciada.
// Trilha reduzida e filtrada dentro das salas; áudio local da sala permanece claro.
export function createSoundtrack(toggle,slider){
 let ctx=null,master=null,birdGain=null,birdFilter=null,gemGain=null,carGain=null,kidsGain=null,kidsCompressor=null,musicGain=null,musicFilter=null,musicSource=null,musicLoading=null;
 let ambientBus=null,tributeQuiet=false;
 let enabled=true,started=false,paused=true,room='',volume=.40,ready=false;
 // Política acústica por ambiente:
 // Pátio: piano presente e nítido; salas: piano distante/abafado;
 // GEM: piano completamente silenciado para priorizar a trilha própria.
 function musicLevelForRoom(name){
   if(name==='GEM')return 0;
   if(name==='DIJ')return .07;
   if(name)return .105;
   return .45;
 }
 function musicCutoffForRoom(name){
   return name==='GEM'?500:name?850:9200;
 }
 let birdsBuffers=[],birdTrack=0,nextBird=0,birdZone=false,catBuffer=null,dogBuffer=null,gemBuffer=null,carBuffer=null,kidsBuffers=[],applauseBuffer=null,applauseSource=null,applauseGain=null,loaded=false,loading=null;
 let nextCat=0,nextDog=0,nextCarPass=0,nextKidsVoice=0,kidVoiceIndex=0,kidsActiveSource=null,kidsActiveGain=null,kidsUntil=-1,kidsOrder=[],kidsActiveIndex=-1,kidsBedSource=null,kidsBedGain=null,kidsBedUntil=-1,kidsBedNext=0,kidsBedLastIndex=-1,catWasNear=false,dogWasNear=false,lastUpdate=-10,lastFruitCrushAt=-1;
 const get=id=>document.getElementById(id);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const report=txt=>{const e=get('soundStatus');if(e)e.textContent=txt;};
 try{const stored=Number(localStorage.getItem('gepe-music-volume-v2')??40);if(Number.isFinite(stored))volume=clamp(stored/100,0,1)}catch{}
 function ui(){
   toggle.textContent=enabled?'Todos os sons: ligados':'Todos os sons: desligados';
   toggle.setAttribute('aria-pressed',String(enabled));
   slider.value=Math.round(volume*100);
   const q=get('soundQuick');
   if(q){q.textContent=enabled?'🔊':'🔇';q.setAttribute('aria-label',enabled?'Desligar todos os sons do jogo':'Ativar todos os sons do jogo');q.setAttribute('aria-pressed',String(enabled));q.title=enabled?'Desligar todos os sons':'Ativar todos os sons';}
 }
 function gainNode(value){
   const g=ctx.createGain();g.gain.value=value;g.connect(ambientBus);return g;
 }
 function noiseBuffer(){
   const rate=ctx.sampleRate,length=rate*4,b=ctx.createBuffer(1,length,rate),data=b.getChannelData(0);
   let prev=0;
   for(let i=0;i<length;i++){
     const white=Math.random()*2-1;
     prev=(prev+.055*white)/1.055;
     data[i]=prev*2.0; // ruído suave, sem chiado agudo
   }
   return b;
 }
 function filter(type,freq,q=0.7){
   const node=ctx.createBiquadFilter();node.type=type;node.frequency.value=freq;node.Q.value=q;return node;
 }
 function init(){
   if(ready)return;
   const AudioCtx=globalThis.AudioContext||globalThis.webkitAudioContext;
   if(!AudioCtx){report('Este navegador não oferece áudio ambiente.');return;}
   ctx=new AudioCtx();
   master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
   ambientBus=ctx.createGain();ambientBus.gain.value=tributeQuiet?0:1;ambientBus.connect(master);
   // Nenhum gerador de ruído eletrônico: ele produzia o som de trem/motor.
   // Ficam apenas gravações reais (aves, gato, cachorro e GEM).
   musicGain=gainNode(0);
   musicFilter=filter('lowpass',9200,.58);
   musicFilter.connect(musicGain);
   gemGain=gainNode(0);
   kidsGain=gainNode(0);
   // Suavizar picos do vozerio real sem transformar crianças em robôs.
   kidsCompressor=ctx.createDynamicsCompressor();
   kidsCompressor.threshold.value=-14;
   kidsCompressor.knee.value=14;
   kidsCompressor.ratio.value=2.6;
   kidsCompressor.attack.value=.009;
   kidsCompressor.release.value=.22;
   kidsCompressor.connect(kidsGain);
   carGain=gainNode(0);
   birdGain=gainNode(0);
   const birdLowpass=filter('lowpass',5700,.68);
   birdFilter=filter('highpass',850,.65);
   birdFilter.connect(birdLowpass);birdLowpass.connect(birdGain);
   ready=true;
 }
 async function localAudio(name){
   try{
     const response=await fetch(new URL('./audio/'+name,document.baseURI));
     if(!response.ok)throw Error('missing '+name);
     return await ctx.decodeAudioData(await response.arrayBuffer());
   }catch(e){return null;}
 }
 // Composição original para piano e violão.
 function loadBackgroundMusic(){
   if(musicSource||musicLoading||!ctx||!musicGain)return;
   musicLoading=localAudio('patio-em-paz.mp3').then(buffer=>{
     if(!buffer){report('Trilha não carregou; sons ambientes continuam disponíveis.');return;}
     const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;
     src.connect(musicFilter);src.start();
     musicSource=src;
     // A música vem do pátio: dentro das salas soa distante e abafada.
     musicGain.gain.setTargetAtTime(musicLevelForRoom(room),ctx.currentTime,room==='GEM'?.09:.55);
     musicFilter.frequency.setTargetAtTime(musicCutoffForRoom(room),ctx.currentTime,.55);
     report('Trilha instrumental e sons do jogo prontos.');
   }).catch(()=>{report('Trilha não disponível neste navegador.');});
 }
 async function load(){
   if(loaded)return;
   if(loading)return loading;
   loading=Promise.all([
     localAudio('canto-sabia-fonte-v30.ogg'),
     localAudio('gato-miado.ogg'),
     localAudio('cachorro-latido.ogg'),
     localAudio('gem-misterio.mp3'),
     localAudio('carros-rua-asfalto-v47.oga'),
     localAudio('dij-criancas-conversando-br-v58.mp3'),
     localAudio('dij-criancas-brincando-br-v58.mp3'),
     localAudio('dij-criancas-vozes-br-v58.mp3'),
     localAudio('aplausos-teatro-suaves-v95.mp3')
   ]).then(([bird,cat,dog,gem,car,kidConversation,kidPlaying,kidVoices,theaterClaps])=>{
     birdsBuffers=[bird].filter(Boolean);catBuffer=cat;dogBuffer=dog;gemBuffer=gem;carBuffer=car;
     kidsBuffers=[kidConversation,kidPlaying,kidVoices].filter(Boolean);
     applauseBuffer=theaterClaps;
     nextBird=0;
     if(gemBuffer){
       const source=ctx.createBufferSource();source.buffer=gemBuffer;source.loop=true;
       source.connect(gemGain);source.start();
     }
     // Som de crianças reais na escola, sem TTS nem risadas sintéticas.
     nextKidsVoice=0;
     loaded=true;
     report('Sons prontos: '+[
       birdsBuffers.length?'pássaro':'pássaro indisponível',
       catBuffer?'gato':'gato indisponível',
       dogBuffer?'cachorro':'cachorro indisponível',
       carBuffer?'carros':'carros indisponíveis',
       kidsBuffers.length+' gravações reais de crianças brasileiras no DIJ'
     ].join(' · ')+'.');
   }).catch(()=>{report('Ambiente suave ativo.');loaded=true;});
   return loading;
 }
 function mix(enabledNow){
   if(!ctx||!ready)return;
   const target=enabledNow?volume*.76:0;
   master.gain.setTargetAtTime(target,ctx.currentTime,.32);
 }
 async function start(force=false){
   if(force){enabled=true;if(volume===0)volume=.40;}
   started=true;paused=false;
   try{
     init();if(!ctx)return;
     // Resume no próprio gesto de clicar, antes de qualquer fetch assíncrono.
     const res=ctx.resume();
     mix(enabled&&!document.hidden);
     ui();report('Iniciando sons do jardim…');
     void load();void loadBackgroundMusic();await res;
   }catch{report('Toque no botão Ambiente para ativar o som.');}
 }
 function pause(){
   paused=true;stopKidSpeech();stopApplause();mix(false);ctx?.suspend().catch(()=>{});
 }
 function ramp(g,value,t=.9){
   if(g&&ctx)g.gain.setTargetAtTime(value,ctx.currentTime,t);
 }
 function playLocal(buffer,level,rate=1){
   if(!buffer||!ctx||!enabled||paused||document.hidden)return;
   const source=ctx.createBufferSource();
   source.buffer=buffer;source.playbackRate.value=rate;
   const gain=ctx.createGain();gain.gain.value=0;
   source.connect(gain);gain.connect(ambientBus);
   const t=ctx.currentTime;
   gain.gain.setValueAtTime(0,t);
   gain.gain.linearRampToValueAtTime(level,t+.045);
   gain.gain.setValueAtTime(level,t+Math.max(.08,buffer.duration/rate-.13));
   gain.gain.linearRampToValueAtTime(0,t+buffer.duration/rate);
   source.start(t);source.stop(t+buffer.duration/rate+.01);
 }
 // Sutil som úmido de fruta sendo pisada, curto e filtrado (não parece impacto nem motor).
 function playFruitSquash(){
   if(!ctx||!ready||!enabled||paused||document.hidden)return;
   const t=ctx.currentTime;
   if(t-lastFruitCrushAt<.25)return;
   lastFruitCrushAt=t;
   const len=Math.ceil(ctx.sampleRate*.19),buffer=ctx.createBuffer(1,len,ctx.sampleRate);
   const samples=buffer.getChannelData(0);
   let wet=0;
   for(let i=0;i<len;i++){
     wet=wet*.88+(Math.random()*2-1)*.12;
     samples[i]=wet;
   }
   const src=ctx.createBufferSource(),low=ctx.createBiquadFilter(),gain=ctx.createGain();
   low.type='lowpass';low.frequency.value=680;low.Q.value=.55;
   src.buffer=buffer;src.connect(low);low.connect(gain);gain.connect(ambientBus);
   gain.gain.setValueAtTime(.001,t);
   gain.gain.linearRampToValueAtTime(.20,t+.035);
   gain.gain.exponentialRampToValueAtTime(.001,t+.18);
   src.start(t);src.stop(t+.19);
 }
 // DIJ: AMBIENTE REAL de crianças brasileiras na escola.
 // Gravações originais de mateusrameh (Freesound), CC BY 4.0.
 // Cada trecho é natural, nunca misturar risadas/samples nem sintetizar vozes.
 function stopKidSpeech(){
   for(const src of [kidsActiveSource,kidsBedSource]){
     try{src?.stop();}catch{}
     try{src?.disconnect();}catch{}
   }
   for(const gain of [kidsActiveGain,kidsBedGain]){
     try{gain?.disconnect();}catch{}
   }
   kidsActiveSource=null;kidsActiveGain=null;kidsActiveIndex=-1;
   kidsBedSource=null;kidsBedGain=null;
   kidsUntil=-1;kidsBedUntil=-1;
 }
 function shuffleKidsOrder(){
   kidsOrder=kidsBuffers.map((_,i)=>i);
   for(let i=kidsOrder.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));
     [kidsOrder[i],kidsOrder[j]]=[kidsOrder[j],kidsOrder[i]];
   }
   // A seleção percorre todos os arquivos antes de começar outro ciclo.
 }
 function playKidsPlaying(now){
   if(room!=='DIJ'||!ctx||!kidsGain||!enabled||paused||document.hidden||volume<=.005)return;
   if(!kidsBuffers.length||kidsActiveSource||now<nextKidsVoice)return;
   if(!kidsOrder.length)shuffleKidsOrder();
   // Faixa principal diferente da gravação usada no ambiente ao fundo.
   let index=kidsOrder.pop();
   if(index===kidsBedLastIndex&&kidsOrder.length){
     const alternative=kidsOrder.pop();kidsOrder.push(index);index=alternative;
   }
   kidsActiveIndex=index;
   const buffer=kidsBuffers[index];
   const duration=Math.max(.5,Math.min(buffer.duration-.12,18+Math.random()*8));
   if(duration<2)return;
   const offset=buffer.duration>duration+.5?
     Math.random()*Math.max(0,buffer.duration-duration-.12):0;
   const startAt=ctx.currentTime;
   const source=ctx.createBufferSource();
   const voice=ctx.createGain();
   const high=filter('highpass',115,.65),low=filter('lowpass',6800,.65);
   source.buffer=buffer;
   source.playbackRate.value=1; // voz real, sem distorção ou pitch artificial
   source.connect(high);high.connect(low);low.connect(voice);voice.connect(kidsCompressor);
   voice.gain.setValueAtTime(0,startAt);
   voice.gain.linearRampToValueAtTime(1.02,startAt+.38);
   voice.gain.setValueAtTime(1.02,startAt+Math.max(.9,duration-.55));
   voice.gain.linearRampToValueAtTime(0,startAt+duration);
   kidsActiveSource=source;kidsActiveGain=voice;
   kidsUntil=now+duration;
   nextKidsVoice=kidsUntil+.6+Math.random()*1.4;
   source.onended=()=>{
     if(kidsActiveSource===source){
       kidsActiveSource=null;kidsActiveGain=null;
       try{source.disconnect();voice.disconnect();}catch{}
     }
   };
   source.start(startAt,offset,duration);
   source.stop(startAt+duration+.03);
 }
 // Segunda camada SUAVE, de outra gravação real, para dar sensação de
 // várias crianças na roda. Não duplicar a mesma fala nem criar eco.
 function playKidsBackground(now){
   if(room!=='DIJ'||!ctx||!kidsCompressor||!enabled||paused||document.hidden||
      volume<=.005||kidsBuffers.length<2||kidsBedSource||now<kidsBedNext)return;
   const choices=kidsBuffers.map((_,i)=>i).filter(i=>
     i!==kidsActiveIndex&&i!==kidsBedLastIndex);
   if(!choices.length)choices.push(...kidsBuffers.map((_,i)=>i).filter(i=>i!==kidsActiveIndex));
   const ix=choices[Math.floor(Math.random()*choices.length)];
   const buffer=kidsBuffers[ix];if(!buffer||buffer.duration<3)return;
   const duration=Math.min(buffer.duration-.15,13+Math.random()*8);
   const offset=Math.random()*Math.max(0,buffer.duration-duration-.2);
   const t=ctx.currentTime;
   const src=ctx.createBufferSource(),gain=ctx.createGain();
   const high=filter('highpass',160,.65),low=filter('lowpass',5300,.65);
   src.buffer=buffer;src.playbackRate.value=1;
   src.connect(high);high.connect(low);low.connect(gain);gain.connect(kidsCompressor);
   // Ao fundo, aproximadamente 40% do nível da conversa mais próxima.
   gain.gain.setValueAtTime(0,t);
   gain.gain.linearRampToValueAtTime(.40,t+1.35);
   gain.gain.setValueAtTime(.40,t+Math.max(1.5,duration-1.25));
   gain.gain.linearRampToValueAtTime(0,t+duration);
   kidsBedSource=src;kidsBedGain=gain;kidsBedLastIndex=ix;
   kidsBedUntil=now+duration;kidsBedNext=kidsBedUntil+.65+Math.random()*1.3;
   src.onended=()=>{if(kidsBedSource===src){
     kidsBedSource=null;kidsBedGain=null;
     try{src.disconnect();gain.disconnect();}catch{}
   }};
   src.start(t,offset,duration);src.stop(t+duration+.05);
 }
 // Áudio real de veículos passando em pista asfaltada, sem estalo de folhas,
 // sem motor sintético, e sem filtrar as frequências do próprio motor.
 function playNearbyCar(now,near){
   if(!carBuffer||!ctx||!enabled||paused||document.hidden||now<nextCarPass)return;
   const t=ctx.currentTime;
   const duration=Math.min(6.8+Math.random()*1.7,carBuffer.duration-.2);
   if(duration<2)return;
   const offset=Math.random()*Math.max(.01,carBuffer.duration-duration-.2);
   const source=ctx.createBufferSource(),high=filter('highpass',65,.55),
     low=filter('lowpass',5200,.7),fade=ctx.createGain();
   source.buffer=carBuffer;source.playbackRate.value=.98+Math.random()*.04;
   source.connect(high);high.connect(low);low.connect(fade);fade.connect(carGain);
   fade.gain.setValueAtTime(0,t);
   fade.gain.linearRampToValueAtTime(.86,t+.65);
   fade.gain.setValueAtTime(.86,t+duration-1.0);
   fade.gain.linearRampToValueAtTime(0,t+duration);
   source.start(t,offset,duration);source.stop(t+duration+.03);
   nextCarPass=now+duration+1.5+Math.random()*3.0;
 }
 // Canto melódico de melro (ave canora), gravação real sem motor sintético.
 // Fora do raio da fonte o canal de aves fica 100% mudo.
 function birdsong(now,nearFountain){
   if(!nearFountain){if(birdZone){birdZone=false;nextBird=now;}return;}
   if(!birdZone){birdZone=true;nextBird=now+.08;}
   if(!birdsBuffers.length||now<nextBird||!ctx||!birdFilter)return;
   const buffer=birdsBuffers[birdTrack++%birdsBuffers.length];
   const source=ctx.createBufferSource(),envelope=ctx.createGain(),t=ctx.currentTime;
   source.buffer=buffer;source.playbackRate.value=1;
   source.connect(envelope);envelope.connect(birdFilter);
   const duration=Math.min(7.2,buffer.duration);
   const offset=buffer.duration>duration+1
     ?(birdTrack%3)*Math.min(5,(buffer.duration-duration)/3):0;
   envelope.gain.setValueAtTime(0,t);
   envelope.gain.linearRampToValueAtTime(.82,t+.45);
   envelope.gain.setValueAtTime(.82,t+Math.max(.6,duration-.65));
   envelope.gain.linearRampToValueAtTime(0,t+duration);
   source.start(t,offset,duration);source.stop(t+duration+.01);
   nextBird=now+duration+2.5+Math.random()*3.0;
 }
 function update({listener,pets=[],vehicles=[],planes=[],now=0,indoors=false,birdsAtFountain=false,allowKidsVoices=true}={}){
   if(!ctx||!ready||!listener||paused||!enabled||document.hidden)return;
   if(now-lastUpdate<.12)return;
   lastUpdate=now;
   const inGem=room==='GEM';
   const fountainDist=Math.hypot(listener.x-5,listener.z-10);
   // Só emitir cantos quando o jogador está próximo E existe ave pousada bebendo na fonte.
   // Enquanto a fonte está vazia, o canal fica imediatamente mudo.
   const birdNear=!indoors&&birdsAtFountain&&fountainDist<8.5;
   const proximity=clamp((8.5-fountainDist)/5,0,1);
   const birdLevel=birdNear?.29*proximity:0;
   ramp(birdGain,birdLevel,birdNear?.20:.018);
   birdsong(now,birdNear);
   // No GEM, o som exclusivo da sala tem prioridade total, sem piano sobreposto.
   ramp(gemGain,inGem?.77:0,inGem?.3:.2);
   // Gravação real de crianças brasileiras, apenas dentro da sala DIJ.
   // Vozes reais mais audíveis no DIJ, protegidas por compressor próprio.
   ramp(kidsGain,room==='DIJ'&&allowKidsVoices?1.95:0,.22);
   if(room==='DIJ'&&allowKidsVoices){
     playKidsPlaying(now);
     playKidsBackground(now);
   }else if(kidsActiveSource||kidsBedSource)stopKidSpeech();
   // Som suave e audível de carros reais somente na calçada junto à rua.
   let nearestCar=Infinity,hasMovingCar=false;
   if(!indoors)for(const car of vehicles){
     if(!car?.group?.position||car.brake<.25)continue;
     const d=dist(listener,car.group.position);
     nearestCar=Math.min(nearestCar,d);hasMovingCar=true;
   }
   const carNear=hasMovingCar&&nearestCar<25&&!indoors;
   const carLevel=carNear?.12+.40*clamp((25-nearestCar)/20,0,1):0;
   ramp(carGain,carLevel,carNear?.6:.22);
   if(carNear)playNearbyCar(now,nearestCar);
   // Vento, tráfego, aeronaves e água feitos de ruído artificial foram desligados.
   // Seus antigos graves pulsantes pareciam um trem e mascaravam os pássaros.
   // Silêncio natural entre cantos; não gerar apitos eletrônicos como fallback.
   // Cada animal responde à aproximação, sem uma espera aleatória de 20-40 segundos.
   const near=kind=>pets.filter(p=>p.kind===kind&&p.spawned&&p.group?.visible!==false&&
       dist(p.group.position,listener)<(kind==='cat'?6.5:8.0))
     .sort((a,b)=>dist(a.group.position,listener)-dist(b.group.position,listener));
   const cats=near('cat'),dogs=near('dog');
   if(!indoors&&cats.length&&catBuffer&&(!catWasNear||now>=nextCat)){
     const d=dist(cats[0].group.position,listener);
     playLocal(catBuffer,.33*clamp(1-d/12,.45,1),1);
     nextCat=now+7+Math.random()*5;
   }
   if(!indoors&&dogs.length&&dogBuffer&&(!dogWasNear||now>=nextDog)){
     const d=dist(dogs[0].group.position,listener);
     playLocal(dogBuffer,.32*clamp(1-d/14,.48,1),1);
     nextDog=now+9+Math.random()*6;
   }
   catWasNear=!indoors&&cats.length>0&&!!catBuffer;
   dogWasNear=!indoors&&dogs.length>0&&!!dogBuffer;
 }
 toggle.onclick=()=>{
   enabled=!enabled;ui();
   if(enabled){void start();}else{stopKidSpeech();mix(false);report('Todos os sons desligados.');}
 };
 slider.oninput=()=>{
   volume=clamp(Number(slider.value)/100,0,1);
   try{localStorage.setItem('gepe-music-volume-v2',String(slider.value))}catch{}
   if(volume<=.005)stopKidSpeech();
   mix(enabled&&!paused&&!document.hidden);
 };
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){stopKidSpeech();mix(false);}
   else if(started&&!paused&&enabled){ctx?.resume().catch(()=>{});mix(true);}
 });
 addEventListener('pagehide',pause);
 ui();
 // Gravação REAL de aplausos em pequeno teatro (CC0, mateomici2101).
 // Nunca sintetizar estalos: eram confundidos com pancadas de madeira.
 function applaud(){
   if(!enabled||paused||!ctx||!master||document.hidden||
      !applauseBuffer||applauseSource)return;
   const t=ctx.currentTime,duration=Math.min(11.6,applauseBuffer.duration);
   const source=ctx.createBufferSource(),low=filter('lowpass',4000,.7),
     high=filter('highpass',145,.7),gain=ctx.createGain();
   source.buffer=applauseBuffer;
   source.connect(high);high.connect(low);low.connect(gain);gain.connect(master);
   gain.gain.setValueAtTime(0,t);
   gain.gain.linearRampToValueAtTime(.43,t+.7);
   gain.gain.setValueAtTime(.43,t+Math.max(.8,duration-1.0));
   gain.gain.linearRampToValueAtTime(0,t+duration);
   applauseSource=source;applauseGain=gain;
   source.onended=()=>{
     if(applauseSource!==source)return;
     applauseSource=null;applauseGain=null;
     try{source.disconnect();high.disconnect();low.disconnect();gain.disconnect();}catch{}
   };
   source.start(t,0,duration);
   source.stop(t+duration+.04);
 }
 function stopApplause(){
   if(!applauseSource||!ctx)return;
   const source=applauseSource,gain=applauseGain;
   try{
     gain.gain.cancelScheduledValues(ctx.currentTime);
     gain.gain.setTargetAtTime(0,ctx.currentTime,.12);
     source.stop(ctx.currentTime+.4);
   }catch{}
   applauseSource=null;applauseGain=null;
 }
 function setTributeQuiet(quiet){
   tributeQuiet=!!quiet;
   if(!ctx||!ambientBus)return;
   const t=ctx.currentTime,g=ambientBus.gain;
   g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(quiet?0:1,t+(quiet?.12:.55));
 }
 return {setTributeQuiet,start,pause,update,applaud,stopApplause,playFruitSquash,stopKidSpeech,get enabled(){return enabled;},get musicReady(){return !!musicSource;},setRoom(name){
   const nextRoom=name||'';
   // updateRoom() chama setRoom a cada quadro! Não reiniciar o prazo das
   // vozes infantis quando o jogador continua no mesmo DIJ.
   if(room===nextRoom)return;
   room=nextRoom;
   if(tributeQuiet&&room!=='ESDE 3')setTributeQuiet(false);
   // Entrada em TODAS as salas: piano baixo e abafado, com fades suaves.
   // GEM é exceção: piano em silêncio total e som exclusivo do GEM em destaque.
   // Saída para o pátio: voltar progressivamente ao volume/clareza normais.
   const inGem=room==='GEM';
   if(musicGain&&ctx)ramp(musicGain,musicLevelForRoom(room),inGem?.09:.65);
   if(musicFilter&&ctx)
     musicFilter.frequency.setTargetAtTime(musicCutoffForRoom(room),
       ctx.currentTime,inGem?.25:.7);
   if(gemGain&&ctx)ramp(gemGain,inGem?.77:0,inGem?.28:.2);
   if(kidsGain&&ctx)ramp(kidsGain,0,.09);
   if(room==='DIJ'){
     nextKidsVoice=lastUpdate+.4;
     kidsBedNext=lastUpdate+1.5;
     kidsOrder=[];
   }else stopKidSpeech();
 }};
}