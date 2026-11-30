// AT PROSPECT V8 — experiência de aplicativo: barra inferior no celular, aviso offline, atalhos e atualização automática.
(function(){
 var tabs=[['dashboard','▦','Início'],['search','⌕','Pesquisar'],['linkedin','in','Connect'],['chat','◉','Chat'],['pipeline','◫','Funil']];
 var bar=document.createElement('nav');bar.id='atTabbar';bar.setAttribute('aria-label','Navegação principal');
 bar.innerHTML=tabs.map(function(t){return '<button type="button" data-tab="'+t[0]+'"><i>'+t[1]+'</i><span>'+t[2]+'</span></button>'}).join('');
 document.body.appendChild(bar);
 bar.addEventListener('click',function(e){var b=e.target.closest('button[data-tab]');if(b){go(b.dataset.tab);window.scrollTo(0,0)}});
 function sync(){var a=document.querySelector('.nav button.active'),cur=a&&a.dataset.page;bar.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.tab===cur)})}
 var nav=document.querySelector('.nav');if(nav)new MutationObserver(sync).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});sync();

 var off=document.createElement('div');off.id='atOffline';off.setAttribute('role','status');
 off.textContent='Sem conexão. Os dados da equipe voltam quando a internet voltar.';document.body.appendChild(off);
 function net(){off.classList.toggle('show',!navigator.onLine)}addEventListener('online',net);addEventListener('offline',net);net();

 var h=location.hash.slice(1);
 if(h&&document.getElementById('page-'+h)){var tries=0,t=setInterval(function(){var g=document.getElementById('authGate');if(++tries>50)clearInterval(t);else if(g&&g.classList.contains('hidden')){clearInterval(t);go(h)}},400)}

 if('serviceWorker' in navigator){
  var had=!!navigator.serviceWorker.controller,done=false;
  navigator.serviceWorker.addEventListener('controllerchange',function(){if(!had||done)return;done=true;try{toast('Nova versão instalada. Atualizando…')}catch(e){}setTimeout(function(){location.reload()},1200)});
 }
})();

// V8 nativo: marca o app instalado e salva/compartilha arquivos exportados no celular.
(function(){
 var cap=window.Capacitor,native=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());
 if(native||/Electron\//.test(navigator.userAgent)||/; wv\)/.test(navigator.userAgent))document.documentElement.classList.add('at-native');
 if(!native)return;
 document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[download]');if(!a||!/^(blob:|data:)/.test(a.href))return;
  e.preventDefault();e.stopPropagation();var name=a.download||'arquivo';
  fetch(a.href).then(function(r){return r.blob()}).then(function(b){return new Promise(function(ok,no){var f=new FileReader();f.onload=function(){ok(String(f.result).split(',')[1])};f.onerror=no;f.readAsDataURL(b)})}).then(function(data){
   var P=cap.Plugins;return P.Filesystem.writeFile({path:name,data:data,directory:'CACHE'}).then(function(r){return P.Share.share({title:name,url:r.uri,dialogTitle:'Salvar ou enviar '+name})})
  }).catch(function(err){try{toast('Não foi possível salvar o arquivo: '+(err&&err.message||err))}catch(x){}});
 },true);
})();
