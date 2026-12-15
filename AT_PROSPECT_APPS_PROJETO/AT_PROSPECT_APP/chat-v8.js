// AT PROSPECT V8 — chat: nome do interlocutor, não lidas, tempo real global, avisos e atualização automática.
(function(){
 var booted=false,channel=null;
 function key(){return 'atChatSeen:'+(cloudUser&&cloudUser.id||'')}
 function getSeen(){try{return JSON.parse(localStorage.getItem(key())||'{}')}catch(e){return {}}}
 function setSeen(id,t){try{var s=getSeen();s[id]=t||Date.now();localStorage.setItem(key(),JSON.stringify(s))}catch(e){}}
 function chatVisible(){var p=document.getElementById('page-chat');return !!p&&!p.classList.contains('hidden')&&document.visibilityState==='visible'}
 window.atChatUnread={};
 function total(){var n=0;for(var k in window.atChatUnread)n+=window.atChatUnread[k];return n}
 function paint(){
  var n=total();
  document.querySelectorAll('[data-page="chat"],[data-tab="chat"]').forEach(function(b){var s=b.querySelector('.at-unread');if(!n){if(s)s.remove();return}if(!s){s=document.createElement('span');s.className='at-unread';b.appendChild(s)}s.textContent=n>99?'99+':n});
  document.title=(n?'('+n+') ':'')+'AT PROSPECT | Inteligência Comercial';
  try{var r=n?navigator.setAppBadge&&navigator.setAppBadge(n):navigator.clearAppBadge&&navigator.clearAppBadge();if(r&&r.catch)r.catch(function(){})}catch(e){}
 }
 function markOpenAsRead(){if(atChatSelectedId&&chatVisible()){setSeen(atChatSelectedId);delete window.atChatUnread[atChatSelectedId];paint()}}
 async function refresh(){
  if(!cloudMode||!supabaseClient||!cloudUser)return;
  var r=await supabaseClient.from('at_chat_members').select('conversation_id').eq('user_id',cloudUser.id);
  var ids=(r.data||[]).map(function(x){return x.conversation_id});
  if(!ids.length){window.atChatUnread={};paint();return}
  var s=getSeen(),now=Date.now();ids.forEach(function(id){if(!s[id])setSeen(id,now)});s=getSeen();
  var oldest=Math.min.apply(null,ids.map(function(id){return s[id]}));
  var m=await supabaseClient.from('at_chat_messages').select('conversation_id,created_at').in('conversation_id',ids).neq('sender_id',cloudUser.id).gt('created_at',new Date(oldest).toISOString()).limit(1000);
  var u={};(m.data||[]).forEach(function(x){if(Date.parse(x.created_at)>s[x.conversation_id])u[x.conversation_id]=(u[x.conversation_id]||0)+1});
  window.atChatUnread=u;markOpenAsRead();paint();renderAtChatThreads();
 }
 var baseRender=window.renderAtChatThreads;
 window.renderAtChatThreads=function(){
  atChatConversations.forEach(function(c){if(!c.is_group&&!c.title&&c.memberIds){var o=c.memberIds.filter(function(i){return i!==cloudUser.id})[0];var p=atChatProfiles.filter(function(x){return x.id===o})[0];if(p)c.displayTitle=atChatName(p)}});
  baseRender();
  document.querySelectorAll('#atChatThreads .at-chat-thread').forEach(function(el,i){var c=atChatConversations[i],n=c&&window.atChatUnread[c.id];if(n){var b=document.createElement('span');b.className='at-unread';b.textContent=n>99?'99+':n;el.appendChild(b)}});
 };
 var baseLoad=window.loadAtChat;
 window.loadAtChat=async function(){await baseLoad();await refresh().catch(function(){})};
 var baseOpen=window.openAtChatConversation;
 window.openAtChatConversation=async function(id){
  await baseOpen(id);markOpenAsRead();renderAtChatThreads();
  var i=document.getElementById('atChatInput');if(i&&window.innerWidth>700)i.focus();
 };
 function notify(m){
  if(!('Notification' in window)||Notification.permission!=='granted'||chatVisible())return;
  var p=atChatProfiles.filter(function(x){return x.id===m.sender_id})[0];
  try{var n=new Notification(p?atChatName(p):'Nova mensagem na equipe',{body:String(m.body||'').slice(0,140),icon:'/icons/icon-192.png',tag:'at-chat-'+m.conversation_id});n.onclick=function(){window.focus();go('chat');openAtChatConversation(m.conversation_id)}}catch(e){}
 }
 function onMessage(m){
  if(!m||m.sender_id===cloudUser.id)return;
  if(chatVisible()&&m.conversation_id===atChatSelectedId){setSeen(m.conversation_id);return}
  window.atChatUnread[m.conversation_id]=(window.atChatUnread[m.conversation_id]||0)+1;
  paint();renderAtChatThreads();notify(m);
  if(chatVisible()&&!atChatConversations.some(function(c){return c.id===m.conversation_id}))loadAtChat().catch(function(){});
 }
 async function boot(){
  if(booted||!cloudMode||!supabaseClient||!cloudUser)return;booted=true;
  try{
   var p=await supabaseClient.from('profiles').select('id,email,full_name,area,active').eq('active',true);
   if(p.data&&!atChatProfiles.length)atChatProfiles=p.data.filter(function(x){return x.id!==cloudUser.id});
   channel=supabaseClient.channel('at-chat-all').on('postgres_changes',{event:'INSERT',schema:'public',table:'at_chat_messages'},function(e){onMessage(e.new)}).subscribe();
   await refresh();
  }catch(e){booted=false}
 }
 setInterval(function(){
  if(cloudMode&&cloudUser){boot();return}
  if(booted){try{supabaseClient&&channel&&supabaseClient.removeChannel(channel)}catch(e){}channel=null;booted=false;window.atChatUnread={};paint()}
 },3000);
 setInterval(function(){if(!booted)return;refresh().catch(function(){});if(chatVisible()&&atChatSelectedId)loadAtChatMessages().catch(function(){})},30000);
 function addNotifButton(){
  if(!('Notification' in window)||Notification.permission!=='default'||document.getElementById('atNotifBtn'))return;
  var anchor=document.querySelector('#page-chat .head>.btn.primary');if(!anchor)return;
  var b=document.createElement('button');b.id='atNotifBtn';b.type='button';b.className='btn';b.style.marginRight='8px';b.textContent='🔔 Ativar avisos';
  b.onclick=function(){Notification.requestPermission().then(function(r){if(r==='granted'){b.remove();toast('Avisos de novas mensagens ativados.')}else toast('Avisos não ativados. Libere nas configurações do navegador.')})};
  anchor.parentNode.insertBefore(b,anchor);
 }
 var baseGo=window.go;
 window.go=function(p){baseGo(p);if(p==='chat'){addNotifButton();setTimeout(function(){markOpenAsRead();renderAtChatThreads()},300)}};
 document.addEventListener('visibilitychange',function(){if(chatVisible()&&atChatSelectedId){markOpenAsRead();renderAtChatThreads();loadAtChatMessages().catch(function(){})}});
})();
