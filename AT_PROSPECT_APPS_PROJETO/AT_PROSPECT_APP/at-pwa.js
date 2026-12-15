(()=>{
  const box=document.getElementById('bfsPwaInstall');
  const btn=document.getElementById('bfsPwaInstallBtn');
  const help=document.getElementById('bfsPwaHelp');
  const close=document.getElementById('bfsPwaClose');
  if(!box||!btn)return;
  let deferred=null;
  const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
  if(standalone){return;}
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();deferred=e;box.style.display='flex';help.textContent='Adicione à tela inicial ou ao menu de aplicativos.';
  });
  window.addEventListener('appinstalled',()=>{box.style.display='none';deferred=null;});
  btn.addEventListener('click',async()=>{
    if(deferred){deferred.prompt();const result=await deferred.userChoice;deferred=null;if(result&&result.outcome==='accepted'){box.style.display='none';}return;}
    help.textContent='No Chrome/Edge: menu ⋮ → Instalar AT PROSPECT. No iPhone: Compartilhar → Adicionar à Tela de Início.';
    btn.textContent='Entendi';btn.onclick=()=>{box.style.display='none';};
  });
  close.addEventListener('click',()=>box.style.display='none');
  // Some browsers do not emit beforeinstallprompt; show short installation guidance.
  setTimeout(()=>{if(!standalone&&box.style.display!=='flex'){box.style.display='flex';help.textContent='Instale no menu do navegador para abrir como aplicativo.';btn.textContent='Como instalar';}},1800);
})();
if('serviceWorker' in navigator && location.protocol==='https:'){
  window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(err=>console.warn('AT PWA: não foi possível registrar o service worker',err)));
}
