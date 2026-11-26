// Música solicitada: o proprietário do vídeo impede incorporação
// (erro 150 da API YouTube). Abrir a faixa original em aba oficial, sem
// reproduzir, extrair ou redistribuir áudio indevidamente dentro do jogo.
const trackLink=document.getElementById('youtubeMusicToggle');
const trackPanel=document.getElementById('youtubeMusicPanel');
const trackClose=document.getElementById('youtubeMusicClose');
const trackStatus=document.getElementById('youtubeMusicStatus');
const trackMessage='A música foi aberta no YouTube. Pressione ▶ naquela aba e volte para continuar o jogo; o áudio poderá seguir tocando.';
trackLink?.addEventListener('click',()=>{
  // Link <a target="_blank"> faz a navegação como gesto real do usuário,
  // evitando bloqueadores de pop-up comuns em window.open().
  if(trackPanel)trackPanel.hidden=false;
  if(trackStatus)trackStatus.textContent=trackMessage;
});
trackClose?.addEventListener('click',()=>{if(trackPanel)trackPanel.hidden=true;});
document.getElementById('youtubeMusicExternal')?.addEventListener('click',()=>{
  if(trackStatus)trackStatus.textContent=trackMessage;
});
for(const id of ['returnMenu','exitGame']){
  document.getElementById(id)?.addEventListener('click',()=>{
    if(trackPanel)trackPanel.hidden=true;
  });
}