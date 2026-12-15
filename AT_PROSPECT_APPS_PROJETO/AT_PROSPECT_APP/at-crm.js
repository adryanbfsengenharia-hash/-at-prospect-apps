// BFS CONNECT — LinkedIn Intelligence. Dados pessoais profissionais são registrados manualmente.
var bfsLinkedInContacts = [];
var bfsLinkedInActivities = [];
var bfsLinkedInSelectedId = null;
var bfsLinkedInEditingId = null;
var BFS_LI_CONTACTS_KEY = 'bfsprospect_linkedin_contacts_v1';
var BFS_LI_ACTIVITIES_KEY = 'bfsprospect_linkedin_activities_v1';
try { bfsLinkedInContacts = JSON.parse(localStorage.getItem(BFS_LI_CONTACTS_KEY) || '[]'); } catch (e) { bfsLinkedInContacts = []; }
try { bfsLinkedInActivities = JSON.parse(localStorage.getItem(BFS_LI_ACTIVITIES_KEY) || '[]'); } catch (e) { bfsLinkedInActivities = []; }
var bfsLinkedInTemplates = {
  connection: 'Olá, [Nome]! Trabalho com desenvolvimento de projetos de engenharia elétrica e de comunicação para empreendimentos comerciais. Gostaria de me conectar para trocar experiências e conhecer melhor o trabalho de vocês na [Empresa].',
  intro: 'Olá, [Nome], tudo bem? Obrigado por aceitar a conexão. Sou da AT PROSPECT. Atuamos no desenvolvimento de projetos elétricos e de comunicação para empreendimentos comerciais, redes e operações. Gostaria de entender um pouco sobre os projetos da [Empresa] e avaliar se podemos contribuir em alguma oportunidade.',
  expansion: 'Olá, [Nome]. Vi a divulgação sobre os movimentos de expansão da [Empresa] e gostaria de apresentar a AT PROSPECT. Desenvolvemos projetos de engenharia elétrica e de comunicação para empreendimentos comerciais. Caso exista uma frente de novas unidades, reformas ou adequações, será um prazer conversar e entender as necessidades técnicas.',
  portfolio: 'Olá, [Nome]. Gostaria de compartilhar uma breve apresentação da AT PROSPECT e de nossa atuação em projetos elétricos e de comunicação. Podemos apoiar desde o desenvolvimento e compatibilização de projetos até as etapas de detalhamento técnico. Posso encaminhar nosso portfólio para sua avaliação?',
  followup: 'Olá, [Nome], tudo bem? Retomo nosso contato para saber se houve alguma oportunidade de conversar sobre projetos elétricos ou de comunicação na [Empresa]. Fico à disposição para entender o planejamento de vocês e compartilhar informações da AT PROSPECT.'
};
function setLinkedInStatus(message, isError=false){var el=document.getElementById('liStatusMessage');if(el){el.textContent=message;el.className='search-status'+(isError?' error':'');}}
function liUUID(){return (globalThis.crypto&&crypto.randomUUID)?crypto.randomUUID():'li_'+Date.now()+'_'+Math.random().toString(36).slice(2,10);}
function liDate(value){if(!value)return '—';try{return new Date(value+'T12:00:00').toLocaleDateString('pt-BR');}catch(e){return value;}}
function liSafeProfileUrl(raw){try{var u=new URL(String(raw||''));return (u.protocol==='https:'&&/(^|\.)linkedin\.com$/i.test(u.hostname))?u.href:'';}catch(e){return '';}}
function liStatusClass(status){if(status==='Conexão aceita')return 'connected';if(status==='Reunião agendada')return 'meeting';if(['Convite enviado','Mensagem enviada'].includes(status))return 'sent';if(status==='Em conversa')return 'talk';return '';}
function renderLinkedInLeadOptions(selected){var sel=document.getElementById('liLeadId');if(!sel)return;var current=selected!==undefined?String(selected):sel.value;var opts=['<option value="">Selecionar empresa...</option>'];(leads||[]).slice().sort((a,b)=>String(a.empresa||'').localeCompare(String(b.empresa||''),'pt-BR')).forEach(function(l){opts.push('<option value="'+esc(String(l.id))+'">'+esc(l.empresa||'Empresa sem nome')+'</option>');});sel.innerHTML=opts.join('');if(current)sel.value=current;}
function renderLinkedInStats(){var total=bfsLinkedInContacts.length;var connected=bfsLinkedInContacts.filter(x=>['Conexão aceita','Em conversa','Reunião agendada'].includes(x.status)).length;var touched=bfsLinkedInContacts.filter(x=>['Convite enviado','Mensagem enviada','Em conversa','Reunião agendada'].includes(x.status)).length;var today=new Date().toISOString().slice(0,10);var pending=bfsLinkedInContacts.filter(x=>x.next_follow_up&&!['Sem interesse'].includes(x.status)).length;[['liStatTotal',total],['liStatConnected',connected],['liStatTouched',touched],['liStatFollow',pending]].forEach(([id,v])=>{var el=document.getElementById(id);if(el)el.textContent=v;});}
function renderLinkedIn(){
  var rows=document.getElementById('liContactRows');if(!rows)return;
  renderLinkedInLeadOptions(document.getElementById('liLeadId')?.value||'');
  var mode=document.getElementById('liStorageMode');if(mode)mode.textContent=cloudMode?'Equipe sincronizada':'Somente neste navegador';
  var caption=document.getElementById('liListCaption');if(caption)caption.textContent=cloudMode?'Contatos compartilhados com a equipe AT PROSPECT.':'Modo local: os contatos não são compartilhados com outros computadores.';
  var q=(document.getElementById('liFilterText')?.value||'').trim().toLowerCase();var status=document.getElementById('liFilterStatus')?.value||'';
  var list=bfsLinkedInContacts.filter(function(c){var blob=[c.full_name,c.company_name,c.job_title,c.department,c.email,c.owner_name].join(' ').toLowerCase();return (!q||blob.includes(q))&&(!status||c.status===status);}).sort((a,b)=>new Date(b.updated_at||b.created_at||0)-new Date(a.updated_at||a.created_at||0));
  rows.innerHTML=list.length?list.map(function(c){var id=esc(c.id);var url=liSafeProfileUrl(c.linkedin_url);return '<tr><td><div class="li-person">'+esc(c.full_name)+'</div><small class="muted">'+esc(c.department||'')+'</small></td><td><b>'+esc(c.company_name)+'</b><small class="muted">'+esc(c.job_title||'Cargo não informado')+'</small></td><td><span class="li-status '+liStatusClass(c.status)+'">'+esc(c.status||'Identificado')+'</span></td><td>'+liDate(c.next_follow_up)+'</td><td><div class="li-row-actions">'+(url?'<a class="btn small" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">LinkedIn ↗</a>':'')+'<button class="btn small" onclick="selectLinkedInContact(\''+id+'\')">Histórico</button><button class="btn small" onclick="editLinkedInContact(\''+id+'\')">Editar</button>'+(canManageTeam()||canAdmin()?'<button class="btn small" onclick="deleteLinkedInContact(\''+id+'\')">Excluir</button>':'')+'</div></td></tr>';}).join(''):'<tr><td colspan="5" class="empty">Nenhum decisor encontrado. Cadastre um contato profissional para iniciar o relacionamento.</td></tr>';
  renderLinkedInStats();renderLinkedInTimeline();renderLinkedInMessage();
  var btn=document.getElementById('liSaveContact');if(btn)btn.disabled=!canWrite();
  var activityButton=document.querySelector('#page-linkedin button[onclick="saveLinkedInActivity()"]');if(activityButton)activityButton.disabled=!canWrite()||!bfsLinkedInSelectedId;
}
function resetLinkedInForm(){bfsLinkedInEditingId=null;['liLeadId','liCompany','liFullName','liTitle','liProfileUrl','liEmail','liPhone','liNotes'].forEach(id=>{var el=document.getElementById(id);if(el)el.value='';});var d=document.getElementById('liDepartment');if(d)d.value='Engenharia';var st=document.getElementById('liStatus');if(st)st.value='Identificado';var owner=document.getElementById('liOwner');if(owner)owner.value=cloudProfile?.full_name||'';var b=document.getElementById('liSaveContact');if(b)b.textContent='Salvar decisor';setLinkedInStatus('Novo cadastro. Associe a empresa e informe o perfil profissional, quando disponível.');}
function editLinkedInContact(id){var c=bfsLinkedInContacts.find(x=>String(x.id)===String(id));if(!c)return;bfsLinkedInEditingId=c.id;document.getElementById('liLeadId').value=c.lead_id||'';document.getElementById('liCompany').value=c.company_name||'';document.getElementById('liFullName').value=c.full_name||'';document.getElementById('liTitle').value=c.job_title||'';document.getElementById('liDepartment').value=c.department||'Outro';document.getElementById('liProfileUrl').value=c.linkedin_url||'';document.getElementById('liEmail').value=c.email||'';document.getElementById('liPhone').value=c.phone||'';document.getElementById('liStatus').value=c.status||'Identificado';document.getElementById('liOwner').value=c.owner_name||'';document.getElementById('liNotes').value=c.notes||'';document.getElementById('liSaveContact').textContent='Salvar alterações';setLinkedInStatus('Editando '+c.full_name+'.');document.getElementById('liCompany').focus();}
function selectedLinkedInLeadName(){var id=document.getElementById('liLeadId')?.value;var l=(leads||[]).find(x=>String(x.id)===String(id));return l?.empresa||'';}
async function saveLinkedInContact(){
 if(!canWrite()){toast('Seu perfil não permite cadastrar contatos.');return;}
 var company=document.getElementById('liCompany').value.trim()||selectedLinkedInLeadName();var name=document.getElementById('liFullName').value.trim();var rawUrl=document.getElementById('liProfileUrl').value.trim();var url=rawUrl?liSafeProfileUrl(rawUrl):'';
 if(!company||!name){setLinkedInStatus('Informe o nome do profissional e a empresa.',true);return;}
 if(rawUrl&&!url){setLinkedInStatus('O link precisa ser HTTPS e pertencer ao domínio linkedin.com.',true);return;}
 var now=new Date().toISOString();var existing=bfsLinkedInContacts.find(x=>String(x.id)===String(bfsLinkedInEditingId));
 var payload={lead_id:document.getElementById('liLeadId').value||null,company_name:company,full_name:name,job_title:document.getElementById('liTitle').value.trim(),department:document.getElementById('liDepartment').value,linkedin_url:url,email:document.getElementById('liEmail').value.trim(),phone:document.getElementById('liPhone').value.trim(),status:document.getElementById('liStatus').value,owner_name:document.getElementById('liOwner').value.trim()||(cloudProfile?.full_name||cloudUser?.email||''),owner_id:cloudUser?.id||null,notes:document.getElementById('liNotes').value.trim(),updated_at:now};
 try{
  if(cloudMode&&supabaseClient){
   var result;if(existing){var upd=await supabaseClient.from('linkedin_contacts').update({...payload,updated_by:cloudUser.id}).eq('id',existing.id).select('*').single();if(upd.error)throw upd.error;result=upd.data;}
   else{var ins=await supabaseClient.from('linkedin_contacts').insert({...payload,created_by:cloudUser.id,updated_by:cloudUser.id}).select('*').single();if(ins.error)throw ins.error;result=ins.data;}
   if(existing){bfsLinkedInContacts=bfsLinkedInContacts.map(x=>String(x.id)===String(existing.id)?result:x);}else{bfsLinkedInContacts.unshift(result);}
  }else{
   var local={id:existing?.id||liUUID(),...payload,created_at:existing?.created_at||now};if(existing)bfsLinkedInContacts=bfsLinkedInContacts.map(x=>String(x.id)===String(existing.id)?local:x);else bfsLinkedInContacts.unshift(local);
   localStorage.setItem(BFS_LI_CONTACTS_KEY,JSON.stringify(bfsLinkedInContacts));
  }
  bfsLinkedInEditingId=null;renderLinkedIn();resetLinkedInForm();setLinkedInStatus(cloudMode?'Decisor salvo na carteira compartilhada.':'Decisor salvo neste navegador. Para compartilhar com a equipe, entre no Supabase e execute a migração do AT Connect.');toast('Decisor salvo.');
 }catch(e){setLinkedInStatus('Falha ao salvar decisor: '+(e.message||e),true);}
}
async function refreshLinkedInData(){
 if(cloudMode&&supabaseClient){
  var c=await supabaseClient.from('linkedin_contacts').select('*').order('updated_at',{ascending:false}).limit(500);if(c.error)throw new Error(c.error.message+' — execute BFS_PROSPECT_LINKEDIN_MIGRATION.sql no Supabase.');
  var a=await supabaseClient.from('linkedin_activities').select('*').order('created_at',{ascending:false}).limit(1000);if(a.error)throw new Error(a.error.message+' — execute BFS_PROSPECT_LINKEDIN_MIGRATION.sql no Supabase.');
  bfsLinkedInContacts=c.data||[];bfsLinkedInActivities=a.data||[];localStorage.setItem(BFS_LI_CONTACTS_KEY,JSON.stringify(bfsLinkedInContacts));localStorage.setItem(BFS_LI_ACTIVITIES_KEY,JSON.stringify(bfsLinkedInActivities));setLinkedInStatus('Dados sincronizados com a equipe AT PROSPECT.');
 }else{
  try{bfsLinkedInContacts=JSON.parse(localStorage.getItem(BFS_LI_CONTACTS_KEY)||'[]');}catch(e){bfsLinkedInContacts=[];}try{bfsLinkedInActivities=JSON.parse(localStorage.getItem(BFS_LI_ACTIVITIES_KEY)||'[]');}catch(e){bfsLinkedInActivities=[];}
  setLinkedInStatus('Modo local: os contatos ficam apenas neste navegador. Configure e entre no Supabase para sincronizar com a equipe.');
 }
 renderLinkedIn();
}
function selectLinkedInContact(id){bfsLinkedInSelectedId=id;var c=bfsLinkedInContacts.find(x=>String(x.id)===String(id));var title=document.getElementById('liHistoryTitle');if(title)title.textContent=c?c.full_name+' · '+c.company_name:'Selecione um decisor';var badge=document.getElementById('liHistoryBadge');if(badge)badge.textContent=c?'Selecionado':'Nenhum selecionado';renderLinkedInTimeline();renderLinkedInMessage();}
function renderLinkedInTimeline(){var el=document.getElementById('liActivityTimeline');if(!el)return;var list=bfsLinkedInActivities.filter(x=>String(x.contact_id)===String(bfsLinkedInSelectedId)).sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));el.innerHTML=list.length?list.map(x=>'<div class="li-timeline-item"><b>'+esc(liActivityLabel(x.event_type))+'</b><small>'+new Date(x.created_at||Date.now()).toLocaleString('pt-BR')+' · '+esc(x.created_by_name||'Equipe AT PROSPECT')+'</small><p>'+esc(x.description||'')+(x.message_content?'\n\nMensagem: '+esc(x.message_content):'')+(x.next_follow_up?'\nRetorno: '+liDate(x.next_follow_up):'')+'</p></div>').join(''):'<div class="empty">Nenhuma interação registrada para este decisor.</div>';var c=bfsLinkedInContacts.find(x=>String(x.id)===String(bfsLinkedInSelectedId));var button=document.querySelector('#page-linkedin button[onclick="saveLinkedInActivity()"]');if(button)button.disabled=!canWrite()||!c;}
function liActivityLabel(k){return ({connection_sent:'Convite de conexão enviado',connection_accepted:'Conexão aceita',message_sent:'Mensagem enviada',reply_received:'Resposta recebida',call:'Ligação realizada',meeting:'Reunião agendada / realizada',portfolio_sent:'Portfólio apresentado',note:'Anotação interna',followup:'Retorno programado'})[k]||k||'Interação';}
async function saveLinkedInActivity(){
 if(!canWrite()){toast('Seu perfil não permite registrar interações.');return;}var c=bfsLinkedInContacts.find(x=>String(x.id)===String(bfsLinkedInSelectedId));if(!c){toast('Selecione um decisor no histórico antes de registrar uma interação.');return;}
 var type=document.getElementById('liActivityType').value;var description=document.getElementById('liActivityDescription').value.trim();var message=document.getElementById('liActivityMessage').value.trim();var next=document.getElementById('liNextFollowUp').value||null;var now=new Date().toISOString();if(!description&&!message){toast('Descreva brevemente a interação.');return;}
 var record={contact_id:c.id,lead_id:c.lead_id||null,event_type:type,description:description,message_content:message,next_follow_up:next,created_by:cloudUser?.id||null,created_by_name:cloudProfile?.full_name||cloudUser?.email||'Equipe AT PROSPECT',created_at:now};
 try{
  if(cloudMode&&supabaseClient){var res=await supabaseClient.from('linkedin_activities').insert(record).select('*').single();if(res.error)throw res.error;bfsLinkedInActivities.unshift(res.data);}
  else{record.id=liUUID();bfsLinkedInActivities.unshift(record);localStorage.setItem(BFS_LI_ACTIVITIES_KEY,JSON.stringify(bfsLinkedInActivities));}
  var statusMap={connection_sent:'Convite enviado',connection_accepted:'Conexão aceita',message_sent:'Mensagem enviada',reply_received:'Em conversa',meeting:'Reunião agendada',portfolio_sent:'Em conversa'};var updated={...c,status:statusMap[type]||c.status,next_follow_up:next,updated_at:now};
  if(cloudMode&&supabaseClient){var u=await supabaseClient.from('linkedin_contacts').update({status:updated.status,next_follow_up:next,updated_at:now,updated_by:cloudUser.id}).eq('id',c.id).select('*').single();if(u.error)throw u.error;updated=u.data;}
  else{bfsLinkedInContacts=bfsLinkedInContacts.map(x=>String(x.id)===String(c.id)?updated:x);localStorage.setItem(BFS_LI_CONTACTS_KEY,JSON.stringify(bfsLinkedInContacts));}
  document.getElementById('liActivityDescription').value='';document.getElementById('liActivityMessage').value='';document.getElementById('liNextFollowUp').value='';renderLinkedIn();toast('Interação registrada no histórico.');
 }catch(e){setLinkedInStatus('Falha ao registrar interação: '+(e.message||e),true);}
}
function renderLinkedInMessage(){var sel=document.getElementById('liTemplate');var out=document.getElementById('liMessagePreview');if(!sel||!out)return;var c=bfsLinkedInContacts.find(x=>String(x.id)===String(bfsLinkedInSelectedId));var name=c?.full_name||document.getElementById('liFullName')?.value||'[Nome]';var company=c?.company_name||document.getElementById('liCompany')?.value||'[Empresa]';out.value=(bfsLinkedInTemplates[sel.value]||'').replaceAll('[Nome]',name).replaceAll('[Empresa]',company);}
async function copyLinkedInMessage(){var text=document.getElementById('liMessagePreview')?.value||'';if(!text){toast('Selecione um modelo de mensagem.');return;}try{await navigator.clipboard.writeText(text);toast('Mensagem copiada. Revise antes de enviar pelo LinkedIn.');}catch(e){var el=document.getElementById('liMessagePreview');el.select();document.execCommand('copy');toast('Mensagem copiada.');}}
function openSelectedLinkedInProfile(){var c=bfsLinkedInContacts.find(x=>String(x.id)===String(bfsLinkedInSelectedId));if(!c?.linkedin_url){toast('Selecione um decisor com link de perfil cadastrado.');return;}var u=liSafeProfileUrl(c.linkedin_url);if(u)window.open(u,'_blank','noopener,noreferrer');}
function deleteLinkedInContact(id){if(!canAdmin()&&!canManageTeam()){toast('Somente administrador ou gerente pode excluir decisores.');return;}var c=bfsLinkedInContacts.find(x=>String(x.id)===String(id));if(!c||!confirm('Excluir o contato '+c.full_name+' e seu histórico?'))return;(async()=>{try{if(cloudMode&&supabaseClient){var r=await supabaseClient.from('linkedin_contacts').delete().eq('id',id);if(r.error)throw r.error;var a=await supabaseClient.from('linkedin_activities').delete().eq('contact_id',id);if(a.error)throw a.error;}bfsLinkedInContacts=bfsLinkedInContacts.filter(x=>String(x.id)!==String(id));bfsLinkedInActivities=bfsLinkedInActivities.filter(x=>String(x.contact_id)!==String(id));localStorage.setItem(BFS_LI_CONTACTS_KEY,JSON.stringify(bfsLinkedInContacts));localStorage.setItem(BFS_LI_ACTIVITIES_KEY,JSON.stringify(bfsLinkedInActivities));if(String(bfsLinkedInSelectedId)===String(id))bfsLinkedInSelectedId=null;renderLinkedIn();toast('Contato excluído.');}catch(e){setLinkedInStatus('Falha ao excluir: '+e.message,true);}})();}
function openLinkedInProfile(id){var c=bfsLinkedInContacts.find(x=>String(x.id)===String(id));if(!c?.linkedin_url){toast('Este decisor ainda não tem um perfil do LinkedIn cadastrado.');return;}var u=liSafeProfileUrl(c.linkedin_url);if(u)window.open(u,'_blank','noopener,noreferrer');}
function exportLinkedInCSV(){
 var cols=['full_name','company_name','job_title','department','linkedin_url','email','phone','status','owner_name','next_follow_up','notes'];
 var rows=[cols.join(';')].concat(bfsLinkedInContacts.map(c=>cols.map(k=>{var v=String(c[k]??'').replace(/"/g,'""');return '"'+v+'"';}).join(';')));
 var blob=new Blob(['\ufeff'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bfs_connect_decisores.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(a.href);toast('CSV de decisores exportado.');
}
// Busca B2B de profissionais por meio da API oficial Snov.io (credenciais somente no Worker).
var atSnovTaskHash = '';
var atSnovLastResults = [];
function atSnovStatus(msg,error=false){var el=document.getElementById('liProviderSearchStatus');if(el){el.textContent=msg;el.className='search-status'+(error?' error':'');}}
async function atSnovRequest(path,method,body){
 if(!cloudMode||!supabaseClient)throw new Error('Entre no AT PROSPECT com uma conta ativa para pesquisar profissionais.');
 var sessionResult=await supabaseClient.auth.getSession();var token=sessionResult?.data?.session?.access_token;if(!token)throw new Error('Sua sessão expirou. Entre novamente.');
 var worker=getSearchWorkerUrl();if(!worker)throw new Error('Configure o endereço do Cloudflare Worker em Pesquisar empresas.');
 var response=await fetch(worker+path,{method:method,headers:{'Accept':'application/json','Content-Type':'application/json','Authorization':'Bearer '+token},body:body?JSON.stringify(body):undefined,cache:'no-store'});
  var payload={};try{payload=await response.json();}catch(e){}
  if(response.status===405&&String(payload.error||'').includes('GET nesta rota'))throw new Error('O Cloudflare Worker conectado não reconhece a rota de pesquisa de profissionais. Publique o Worker V7 incluído na pasta CLOUDFLARE e confira o endereço em Pesquisar empresas.');
  if(!response.ok||!payload.ok)throw new Error(payload.error||('Falha HTTP '+response.status));return payload;
}
async function atSnovStartSearch(){
 var company=document.getElementById('liSearchCompany').value.trim();var domain=document.getElementById('liSearchDomain').value.trim().replace(/^https?:\/\//i,'').replace(/^www\./i,'').split('/')[0];
 var positions=document.getElementById('liSearchPositions').value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,10);
 if(!domain||!domain.includes('.')){atSnovStatus('Informe o domínio do site da empresa, por exemplo empresa.com.br.',true);return;}
 var btn=document.getElementById('liProviderSearchBtn');btn.disabled=true;atSnovStatus('Enviando pesquisa à Snov.io...');
 try{var p=await atSnovRequest('/prospects/start','POST',{domain,positions,page:1});atSnovTaskHash=p.task_hash||'';if(!atSnovTaskHash)throw new Error('A Snov.io não retornou o identificador da pesquisa.');document.getElementById('liProviderResultsBtn').disabled=false;atSnovStatus('Pesquisa iniciada para '+(company||domain)+'. Clique em “Consultar resultados” em alguns instantes. A Snov.io pode levar um pouco para concluir.');}
 catch(e){atSnovStatus(e.message,true);}finally{btn.disabled=false;}
}
async function atSnovLoadResults(){
 if(!atSnovTaskHash){atSnovStatus('Inicie uma pesquisa antes de consultar os resultados.',true);return;}
 var btn=document.getElementById('liProviderResultsBtn');btn.disabled=true;atSnovStatus('Consultando resultados na Snov.io...');
 try{var p=await atSnovRequest('/prospects/result?task_hash='+encodeURIComponent(atSnovTaskHash),'GET');atSnovLastResults=Array.isArray(p.data)?p.data:[];var rows=document.getElementById('liProviderSearchRows');
 if(!atSnovLastResults.length){rows.innerHTML='<tr><td colspan="6" class="empty">A pesquisa ainda está em processamento ou não encontrou profissionais para esse domínio e filtros.</td></tr>';atSnovStatus('Status: '+(p.status||'sem resultados')+'. Total informado pela Snov.io: '+(p.meta?.total_count??0)+'.');return;}
 rows.innerHTML=atSnovLastResults.map((x,i)=>{var name=[x.first_name,x.last_name].filter(Boolean).join(' ')||'Nome não informado';var url=liSafeProfileUrl(x.source_page||x.linkedin_url);var email=x.atEmail||'';var emailButton=x.search_emails_start?'<button class="btn small" onclick="atSnovRevealEmail('+i+')">'+(x.atEmailTask?'Consultar e-mail':'Buscar e-mail')+'</button>':'—';return '<tr><td><b>'+esc(name)+'</b></td><td>'+esc(document.getElementById('liSearchCompany').value.trim()||x.company_name||document.getElementById('liSearchDomain').value)+'<small class="muted">'+esc(x.position||x.job_title||'Cargo não informado')+'</small></td><td>'+ (email?'<a href="mailto:'+esc(email)+'">'+esc(email)+'</a>':emailButton)+'</td><td>'+atSnovPhoneCell(x,i)+'</td><td>'+(url?'<a class="btn small" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">Abrir perfil ↗</a>':'—')+'</td><td><button class="btn small" onclick="atSnovImportResult('+i+')">Adicionar à carteira</button></td></tr>';}).join('');
 atSnovStatus(atSnovLastResults.length+' profissional(is) retornado(s). Cargo e perfil vêm da Snov.io. Use “Buscar e-mail” por pessoa para solicitar o e-mail (pode consumir créditos). Telefone individual não é fornecido pela Snov.io nesta consulta. Use “Buscar na web” para procurar páginas públicas e “Registrar número” para salvar um telefone divulgado com sua fonte.');
 }catch(e){atSnovStatus(e.message,true);}finally{btn.disabled=false;}
}
async function atSnovRevealEmail(i){
 var x=atSnovLastResults[i];if(!x)return;
 var raw=String(x.search_emails_start||'');var match=raw.match(/\/start\/([a-f0-9]{32,120})/i);var prospectHash=match?match[1]:'';
 try{
  if(!x.atEmailTask){if(!prospectHash)throw new Error('A Snov.io não retornou o identificador necessário para localizar o e-mail deste profissional.');atSnovStatus('Solicitando e-mail profissional para '+[x.first_name,x.last_name].filter(Boolean).join(' ')+'...');var started=await atSnovRequest('/snov/action','POST',{action:'domain-prospect-reveal-email',prospect_hash:prospectHash});x.atEmailTask=started.task_hash;atSnovStatus('Busca de e-mail iniciada. Clique novamente em “Consultar e-mail” após alguns instantes.');}
  else{atSnovStatus('Consultando o resultado do e-mail...');var result=await atSnovRequest('/snov/result?kind=domain-prospect-email&task_hash='+encodeURIComponent(x.atEmailTask),'GET');var payload=result.data||{};var emails=Array.isArray(payload.emails)?payload.emails:(Array.isArray(payload.data?.emails)?payload.data.emails:[]);var found=emails.find(e=>e.email)?.email||payload.email||'';if(found){x.atEmail=found;atSnovStatus('E-mail encontrado para '+[x.first_name,x.last_name].filter(Boolean).join(' ')+'. Revise a validade antes de usar.');}else{atSnovStatus('A Snov.io ainda está processando ou não encontrou e-mail. Tente consultar novamente mais tarde.');}}
  atSnovLoadResultsKeepState();
 }catch(e){atSnovStatus(e.message,true);}
}
function atSnovLoadResultsKeepState(){var rows=document.getElementById('liProviderSearchRows');if(!rows)return;rows.innerHTML=atSnovLastResults.map((x,i)=>{var name=[x.first_name,x.last_name].filter(Boolean).join(' ')||'Nome não informado';var url=liSafeProfileUrl(x.source_page||x.linkedin_url);var email=x.atEmail||'';var emailButton=x.search_emails_start?'<button class="btn small" onclick="atSnovRevealEmail('+i+')">'+(x.atEmailTask?'Consultar e-mail':'Buscar e-mail')+'</button>':'—';return '<tr><td><b>'+esc(name)+'</b></td><td>'+esc(document.getElementById('liSearchCompany').value.trim()||x.company_name||document.getElementById('liSearchDomain').value)+'<small class="muted">'+esc(x.position||x.job_title||'Cargo não informado')+'</small></td><td>'+(email?'<a href="mailto:'+esc(email)+'">'+esc(email)+'</a>':emailButton)+'</td><td>'+atSnovPhoneCell(x,i)+'</td><td>'+(url?'<a class="btn small" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">Abrir perfil ↗</a>':'—')+'</td><td><button class="btn small" onclick="atSnovImportResult('+i+')">Adicionar à carteira</button></td></tr>';}).join('');}
function atSnovPhoneCell(x,i){
 if(x.atPublicPhone){var source=x.atPublicPhoneSource||'';return '<b>'+esc(x.atPublicPhone)+'</b><br>'+(source?'<a class="source-link" target="_blank" rel="noopener noreferrer" href="'+esc(source)+'">Fonte pública ↗</a>':'<span class="muted">Fonte não informada</span>');}
 return '<span class="muted">Não localizado</span><br><button class="btn small" onclick="atSnovSearchPublicPhone('+i+')">Buscar na web</button> <button class="btn small" onclick="atSnovRegisterPublicPhone('+i+')">Registrar número</button>';
}
function atSnovSearchPublicPhone(i){
 var x=atSnovLastResults[i];if(!x)return;
 var name=[x.first_name,x.last_name].filter(Boolean).join(' ');
 var company=document.getElementById('liSearchCompany').value.trim()||x.company_name||document.getElementById('liSearchDomain').value.trim();
 var query='"'+name+'" "'+company+'" (telefone OR celular OR WhatsApp OR contato)';
 window.open('https://www.google.com/search?q='+encodeURIComponent(query),'_blank','noopener,noreferrer');
 atSnovStatus('Pesquisa pública aberta em outra aba. Registre apenas números divulgados para contato profissional e informe a página original como fonte.');
}
function atSnovRegisterPublicPhone(i){
 var x=atSnovLastResults[i];if(!x)return;
 var phone=window.prompt('Cole o telefone divulgado publicamente para contato profissional deste profissional:');if(phone===null)return;
 var digits=String(phone).replace(/\D/g,'');if(digits.length<10||digits.length>15){atSnovStatus('Número inválido. Informe DDD e telefone, com 10 a 15 dígitos.',true);return;}
 var source=window.prompt('Cole o link da página pública onde esse número aparece:');if(source===null)return;
 try{var u=new URL(source);if(u.protocol!=='https:'&&u.protocol!=='http:')throw new Error();}catch(e){atSnovStatus('Informe um link público válido começando com https:// ou http://.',true);return;}
 x.atPublicPhone=String(phone).trim();x.atPublicPhoneSource=source.trim();atSnovLoadResultsKeepState();atSnovStatus('Telefone registrado com a fonte pública. Confirme se a página realmente associa o número a este profissional.');
}
function atSnovImportResult(i){var x=atSnovLastResults[i];if(!x)return;var name=[x.first_name,x.last_name].filter(Boolean).join(' ');document.getElementById('liFullName').value=name;document.getElementById('liCompany').value=document.getElementById('liSearchCompany').value.trim()||document.getElementById('liSearchDomain').value.trim();document.getElementById('liTitle').value=x.position||x.job_title||'';document.getElementById('liProfileUrl').value=liSafeProfileUrl(x.source_page||x.linkedin_url);var emailField=document.getElementById('liEmail');if(emailField&&x.atEmail)emailField.value=x.atEmail;var phoneField=document.getElementById('liPhone');if(phoneField&&x.atPublicPhone)phoneField.value=x.atPublicPhone;var note=document.getElementById('liNotes');note.value='Origem: Snov.io API. Resultado de pesquisa por domínio. '+(x.atEmail?'E-mail retornado pela Snov.io; validar antes do uso. ':'E-mail ainda não localizado. ')+(x.atPublicPhone?'Telefone divulgado publicamente; fonte: '+(x.atPublicPhoneSource||'não informada')+'. Confirmar associação ao profissional. ':'Telefone não localizado.');setLinkedInStatus('Dados preenchidos no formulário. Revise e clique em “Salvar decisor” para adicionar à carteira.');document.getElementById('liFullName').scrollIntoView({behavior:'smooth',block:'center'});}
window.atSnovStartSearch=atSnovStartSearch;window.atSnovLoadResults=atSnovLoadResults;window.atSnovRevealEmail=atSnovRevealEmail;window.atSnovSearchPublicPhone=atSnovSearchPublicPhone;window.atSnovRegisterPublicPhone=atSnovRegisterPublicPhone;window.atSnovImportResult=atSnovImportResult;
async function restoreLinkedInBackupData(parsed){
 if(!parsed||!Array.isArray(parsed.linkedinContacts))return;
 var contacts=parsed.linkedinContacts;
 var activities=Array.isArray(parsed.linkedinActivities)?parsed.linkedinActivities:[];
 if(cloudMode&&supabaseClient){
  if(contacts.length){var c=await supabaseClient.from('linkedin_contacts').upsert(contacts,{onConflict:'id'});if(c.error)throw c.error;}
  if(activities.length){var a=await supabaseClient.from('linkedin_activities').upsert(activities,{onConflict:'id'});if(a.error)throw a.error;}
 }else{
  bfsLinkedInContacts=contacts;bfsLinkedInActivities=activities;
  localStorage.setItem(BFS_LI_CONTACTS_KEY,JSON.stringify(bfsLinkedInContacts));localStorage.setItem(BFS_LI_ACTIVITIES_KEY,JSON.stringify(bfsLinkedInActivities));
 }
 await refreshLinkedInData();
}
// Inclui o módulo AT Connect no backup JSON geral da carteira.
window.backup=function(){
 var payload={leads:leads,signals:cloudSignals,linkedinContacts:bfsLinkedInContacts,linkedinActivities:bfsLinkedInActivities,exportedAt:new Date().toISOString()};
 var blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bfs_prospect_backup.json';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(a.href);toast('Backup geral exportado, incluindo AT Connect.');
};
window.saveLinkedInContact=saveLinkedInContact;window.refreshLinkedInData=refreshLinkedInData;window.resetLinkedInForm=resetLinkedInForm;window.editLinkedInContact=editLinkedInContact;window.selectLinkedInContact=selectLinkedInContact;window.saveLinkedInActivity=saveLinkedInActivity;window.copyLinkedInMessage=copyLinkedInMessage;window.openSelectedLinkedInProfile=openSelectedLinkedInProfile;window.deleteLinkedInContact=deleteLinkedInContact;window.openLinkedInProfile=openLinkedInProfile;window.renderLinkedIn=renderLinkedIn;window.exportLinkedInCSV=exportLinkedInCSV;
(function(){
 var leadSel=document.getElementById('liLeadId');if(leadSel)leadSel.addEventListener('change',function(){var l=(leads||[]).find(x=>String(x.id)===String(this.value));if(l)document.getElementById('liCompany').value=l.empresa||'';});
 ['liFilterText','liFilterStatus'].forEach(id=>{var el=document.getElementById(id);if(el)el.addEventListener('input',renderLinkedIn);});
 ['liFullName','liCompany','liTemplate'].forEach(id=>{var el=document.getElementById(id);if(el)el.addEventListener('input',renderLinkedInMessage);});
 var t=document.getElementById('liTemplate');if(t)t.addEventListener('change',renderLinkedInMessage);
 document.addEventListener('visibilitychange',function(){if(!document.hidden&&cloudMode&&document.getElementById('page-linkedin')&&!document.getElementById('page-linkedin').classList.contains('hidden'))refreshLinkedInData().catch(e=>setLinkedInStatus(e.message,true));});
  renderLinkedIn();
})();

/* AT PROSPECT — Avisos e comunicados internos (Supabase + Storage privado). */
const AT_ANNOUNCEMENT_BUCKET = 'at-prospect-announcements';
let atAnnouncements = [];
let atAnnouncementRenderToken = 0;
function announcementStatus(message, error=false){
 const el=document.getElementById('announcementAdminStatus');
 if(el){el.textContent=message;el.classList.toggle('error',!!error);el.classList.toggle('success',!error);}
 const globalEl=document.getElementById('announcementLoadStatus');
 if(globalEl){globalEl.textContent=message;globalEl.classList.toggle('error',!!error);globalEl.classList.toggle('success',!error);globalEl.classList.remove('hidden');}
}
function announcementDate(value){try{return new Date(value).toLocaleString('pt-BR',{dateStyle:'medium',timeStyle:'short'});}catch(e){return '';}}
function clearAnnouncementPreview(){const p=document.getElementById('announcementUploadPreview');if(p)p.innerHTML='';}
function previewAnnouncementFiles(){
 const input=document.getElementById('announcementFiles'), box=document.getElementById('announcementUploadPreview');if(!input||!box)return;
 const files=Array.from(input.files||[]);box.innerHTML='';
 if(files.length>5){box.innerHTML='<span class="announcement-file-chip">Selecione no máximo 5 arquivos.</span>';return;}
 files.forEach(f=>{const item=document.createElement('span');item.className='announcement-file-chip';item.textContent=(f.type.startsWith('video/')?'▶ ':'▧ ')+f.name+' · '+(f.size/1024/1024).toFixed(1)+' MB';box.appendChild(item);});
}
async function loadAnnouncements(){
 const list=document.getElementById('announcementsList');if(!list)return;
 const adminPanel=document.getElementById('announcementAdminPanel');
 const isAdmin=!!(cloudMode&&supabaseClient&&canAdmin());
 if(adminPanel)adminPanel.classList.toggle('hidden',!isAdmin);
 if(!cloudMode||!supabaseClient){list.innerHTML='<div class="announcement-empty"><strong>Entre na equipe para visualizar os avisos.</strong>Os comunicados são compartilhados pelo banco Supabase e ficam disponíveis aos colaboradores autorizados.</div>';const c=document.getElementById('announcementCount');if(c)c.textContent='Aguardando acesso';const st=document.getElementById('announcementLoadStatus');if(st)st.classList.add('hidden');return;}
 list.innerHTML='<div class="empty">Carregando comunicados...</div>';
 const {data,error}=await supabaseClient.from('announcements').select('id,title,body,category,priority,media,published,author_name,created_by,created_at,published_at').order('published_at',{ascending:false,nullsFirst:false}).order('created_at',{ascending:false}).limit(100);
 if(error)throw new Error(error.message+' — execute AT_PROSPECT_V5_AVISOS_MIGRATION.sql no Supabase.');
 const st=document.getElementById('announcementLoadStatus');if(st){st.classList.add('hidden');st.textContent='';}
 atAnnouncements=(data||[]).filter(a=>a.published||isAdmin);
 const count=document.getElementById('announcementCount');if(count)count.textContent=atAnnouncements.length+' comunicado(s)';
 const sub=document.getElementById('announcementSubcaption');if(sub)sub.textContent=isAdmin?'Você pode publicar avisos para toda a equipe.':'Atualizações publicadas pelo administrador.';
 const token=++atAnnouncementRenderToken;
 const cards=await Promise.all(atAnnouncements.map(async a=>{
   const media=Array.isArray(a.media)?a.media:[];
   const mediaHtml=await Promise.all(media.map(async m=>{
     if(!m||!m.path)return '';
     const {data:signed,error:signedError}=await supabaseClient.storage.from(AT_ANNOUNCEMENT_BUCKET).createSignedUrl(m.path,3600);
     if(signedError||!signed?.signedUrl)return '<div class="announcement-file-chip">Anexo indisponível: '+esc(m.name||'arquivo')+'</div>';
     const url=esc(signed.signedUrl),mime=String(m.type||'');
     if(mime.startsWith('image/'))return '<a href="'+url+'" target="_blank" rel="noopener noreferrer"><img loading="lazy" src="'+url+'" alt="'+esc(m.name||'Imagem do comunicado')+'"></a>';
     if(mime.startsWith('video/'))return '<video controls preload="metadata" playsinline src="'+url+'"></video>';
     return '<a class="announcement-file-chip" href="'+url+'" target="_blank" rel="noopener noreferrer">Abrir '+esc(m.name||'anexo')+' ↗</a>';
   }));
   const priority=String(a.priority||'normal');const priorityLabel={normal:'Normal',important:'Importante',urgent:'Urgente'}[priority]||'Normal';
   const adminActions=isAdmin?'<div class="announcement-admin-actions"><button class="btn small" onclick="deleteAnnouncement(\''+esc(a.id)+'\')">Excluir aviso</button></div>':'';
   return '<article class="announcement-card"><div class="announcement-card-top"><div><div class="announcement-badges"><span class="pill purple-pill">'+esc(a.category||'Comunicado')+'</span><span class="announcement-priority '+esc(priority)+'">'+priorityLabel+'</span></div><h3>'+esc(a.title)+'</h3><div class="announcement-meta"><span>Publicado em '+esc(announcementDate(a.published_at||a.created_at))+'</span><span>Por '+esc(a.author_name||'Administrador AT PROSPECT')+'</span></div></div><span class="announcement-card-mark">✦</span></div><div class="announcement-body">'+esc(a.body||'')+'</div>'+(mediaHtml.filter(Boolean).length?'<div class="announcement-media">'+mediaHtml.join('')+'</div>':'')+'<div class="announcement-card-foot"><span class="muted">Aviso interno · AT PROSPECT</span>'+adminActions+'</div></article>';
 }));
 if(token!==atAnnouncementRenderToken)return;
 list.innerHTML=cards.length?cards.join(''):'<div class="announcement-empty"><strong>Nenhum aviso publicado ainda.</strong>Quando o administrador publicar um comunicado, ele aparecerá aqui para toda a equipe.</div>';
}
async function publishAnnouncement(event){
 event?.preventDefault();
 if(!cloudMode||!supabaseClient||!canAdmin()){announcementStatus('Somente um administrador conectado pode publicar avisos.',true);return;}
 const title=document.getElementById('announcementTitle')?.value.trim()||'';
 const body=document.getElementById('announcementBody')?.value.trim()||'';
 const category=document.getElementById('announcementCategory')?.value||'Comunicado';
 const priority=document.getElementById('announcementPriority')?.value||'normal';
 const files=Array.from(document.getElementById('announcementFiles')?.files||[]);
 if(!title||!body){announcementStatus('Preencha o título e a mensagem.',true);return;}
 if(files.length>5){announcementStatus('Selecione no máximo 5 fotos ou vídeos.',true);return;}
 const allowed=/^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime))$/;
 for(const f of files){if(!allowed.test(f.type)){announcementStatus('Arquivo não permitido: '+f.name+'. Use JPG, PNG, WEBP, GIF, MP4, WEBM ou MOV.',true);return;}if(f.size>50*1024*1024){announcementStatus('O arquivo '+f.name+' ultrapassa 50 MB.',true);return;}}
 const button=document.getElementById('announcementPublishBtn');if(button){button.disabled=true;button.textContent='Publicando...';}
 const paths=[];const media=[];const id=(crypto?.randomUUID?crypto.randomUUID():('notice-'+Date.now()+'-'+Math.random().toString(36).slice(2)));
 try{
   announcementStatus('Enviando arquivos e publicando para a equipe...');
   for(const f of files){
     const ext=(f.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8)||'bin';
     const path=cloudUser.id+'/'+id+'/'+(crypto?.randomUUID?crypto.randomUUID():Date.now().toString(36)) +'.'+ext;
     const {error:uploadError}=await supabaseClient.storage.from(AT_ANNOUNCEMENT_BUCKET).upload(path,f,{contentType:f.type,upsert:false,cacheControl:'3600'});
     if(uploadError)throw uploadError;
     paths.push(path);media.push({path,name:f.name,type:f.type,size:f.size});
   }
   const now=new Date().toISOString();
   const {data,error}=await supabaseClient.from('announcements').insert({id,title,body,category,priority,media,published:true,published_at:now,created_by:cloudUser.id,author_name:cloudProfile?.full_name||cloudUser.email||'Administrador'}).select('id').single();
   if(error)throw error;
   document.getElementById('announcementForm').reset();clearAnnouncementPreview();
   announcementStatus('Aviso publicado. Ele já está disponível para todos os usuários ativos.');
   toast('Comunicado publicado para a equipe.');
   await loadAnnouncements();
 }catch(e){
   if(paths.length){try{await supabaseClient.storage.from(AT_ANNOUNCEMENT_BUCKET).remove(paths);}catch(cleanErr){}}
   announcementStatus('Não foi possível publicar: '+(e.message||String(e)),true);
 }finally{if(button){button.disabled=false;button.textContent='✦ Publicar aviso para a equipe';}}
}
async function deleteAnnouncement(id){
 if(!cloudMode||!supabaseClient||!canAdmin()){toast('Somente o administrador pode excluir avisos.');return;}
 const notice=atAnnouncements.find(a=>String(a.id)===String(id));if(!notice||!confirm('Excluir o aviso “'+notice.title+'” e seus anexos?'))return;
 try{
   const paths=(Array.isArray(notice.media)?notice.media:[]).map(m=>m.path).filter(Boolean);
   const {error}=await supabaseClient.from('announcements').delete().eq('id',id);if(error)throw error;
   if(paths.length){const {error:storageError}=await supabaseClient.storage.from(AT_ANNOUNCEMENT_BUCKET).remove(paths);if(storageError)console.warn('Aviso removido, mas houve falha ao remover anexo:',storageError.message);}
   toast('Aviso excluído.');await loadAnnouncements();
 }catch(e){toast('Falha ao excluir aviso: '+(e.message||String(e)));}
}
window.publishAnnouncement=publishAnnouncement;window.loadAnnouncements=loadAnnouncements;window.deleteAnnouncement=deleteAnnouncement;window.previewAnnouncementFiles=previewAnnouncementFiles;window.clearAnnouncementPreview=clearAnnouncementPreview;
const announcementInput=document.getElementById('announcementFiles');if(announcementInput)announcementInput.addEventListener('change',previewAnnouncementFiles);
