const seed=[
["Grupo Muffato","Supermercados","Salto","SP",92,"Expansão / nova unidade"],
["Iguatemi","Shopping centers","Brasília","DF",95,"Expansão de shopping e novas operações"],
["Unidasul","Supermercados","Esteio","RS",87,"Plano de expansão de lojas"],
["Havan","Varejo","Tijucas","SC",90,"Nova megaloja anunciada"],
["RD Saúde","Saúde","Londrina","PR",84,"Centro de distribuição"],
["GoodBom","Supermercados","Hortolândia","SP",82,"Novas unidades anunciadas"],
["Grupo Passarela","Supermercados","Bento Gonçalves","RS",78,"Nova unidade Via Atacadista"],
["Grupo Pereira","Supermercados","Porto Alegre","RS",88,"Nova unidade Fort Atacadista"],
["FedEx","Logística","Brasil","BR",86,"Expansão de instalações logísticas"],
["Multiplan","Shopping centers","São Paulo","SP",94,"Expansão do MorumbiShopping"],
["Direcional Engenharia","Construtoras","Belo Horizonte","MG",83,"Construtora de grande porte"],
["Pacaembu Construtora","Construtoras","São Paulo","SP",79,"Construtora de grande porte"],
["Cury Construtora","Construtoras","São Paulo","SP",82,"Construtora de grande porte"],
["Construtora JL","Construtoras","Curitiba","PR",76,"Construtora de grande porte"],
["Grupo Plaenge","Construtoras","Londrina","PR",84,"Construtora de grande porte"],
["Construtora Tenda","Construtoras","São Paulo","SP",81,"Construtora de grande porte"],
["MPD Engenharia","Construtoras","Barueri","SP",80,"Construtora de grande porte"],
["Plano & Plano","Construtoras","São Paulo","SP",78,"Construtora de grande porte"],
["Moura Dubeux","Construtoras","Recife","PE",79,"Construtora de grande porte"],
["Grupo Bild","Construtoras","Ribeirão Preto","SP",77,"Construtora de grande porte"]
].map((x,i)=>({id:"seed"+i,empresa:x[0],segmento:x[1],cidade:x[2],estado:x[3],score:40,oportunidade:"Empresa candidata em segmento de interesse. Verificar em fonte pública se há obras, expansão, novas unidades ou demanda por projetos elétricos e de comunicação.",score_motivos:["Empresa incluída como candidata; oportunidade específica ainda não verificada."],score_aviso:"Pontuação inicial provisória. Não indica probabilidade comprovada de contratação.",validacaoContato:"Pendente de validação",status:"Nova oportunidade",site:"",telefone:"",whatsapp:"",email:"",contato:"",fonte:"Lista preliminar de empresas candidatas — validar em fonte pública",observacoes:"Esta empresa foi incluída como candidata para pesquisa comercial. Não há evidência de obra, expansão ou intenção de contratação confirmada nesta lista.",created:Date.now()}));
let leads=[];try{leads=JSON.parse(localStorage.getItem("bfsprospect_leads"))||[]}catch(e){}
if(!leads.length)leads=seed;
// Neutraliza oportunidades e pontuações antigas da lista inicial que ainda não foram enriquecidas/validadas.
const BFS_SEED_CLEANUP_KEY="bfsprospect_seed_cleanup_v3";
if(!localStorage.getItem(BFS_SEED_CLEANUP_KEY)){
 let cleaned=false;
 leads=leads.map(x=>{
  const isInitial=/^seed\d+$/.test(String(x.id||'')) && String(x.fonte||'').includes('Lista inicial') && !x.telefone && !x.email && !x.site && !x.cnpj && !x.responsavelInterno;
  if(!isInitial)return x;
  cleaned=true;
  return {...x,score:40,oportunidade:"Empresa candidata em segmento de interesse. Verificar em fonte pública se há obras, expansão, novas unidades ou demanda por projetos elétricos e de comunicação.",score_motivos:["Empresa incluída como candidata; oportunidade específica ainda não verificada."],score_aviso:"Pontuação inicial provisória. Não indica probabilidade comprovada de contratação.",validacaoContato:"Pendente de validação",fonte:"Lista preliminar de empresas candidatas — validar em fonte pública",observacoes:"Esta empresa foi incluída como candidata para pesquisa comercial. Não há evidência de obra, expansão ou intenção de contratação confirmada nesta lista."};
 });
 if(cleaned)localStorage.setItem("bfsprospect_leads",JSON.stringify(leads));
 localStorage.setItem(BFS_SEED_CLEANUP_KEY,"1");
}
function save(){localStorage.setItem("bfsprospect_leads",JSON.stringify(leads))}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(t){let e=document.getElementById("toast");e.textContent=t;e.classList.remove("hidden");setTimeout(()=>e.classList.add("hidden"),2600)}
const stages=["Nova oportunidade","Contato realizado","Em negociação","Proposta enviada","Cliente convertido"];
function go(p){document.querySelectorAll('[id^="page-"]').forEach(x=>x.classList.add("hidden"));document.getElementById("page-"+p).classList.remove("hidden");document.querySelectorAll(".nav button").forEach(b=>b.classList.toggle("active",b.dataset.page===p));document.getElementById("crumb").textContent=({dashboard:"Visão geral",leads:"Base de empresas",search:"Pesquisar empresas",pipeline:"Funil comercial",reports:"Relatórios",import:"Importar / Exportar",settings:"Configurações",profiles:"Perfis",assistant:"Assistente AT"})[p];render()}
document.querySelectorAll(".nav button").forEach(b=>b.onclick=()=>go(b.dataset.page));
function render(){renderStats();renderLeads();renderPriority();renderSegments();renderPipeline();renderReports()}
function renderStats(){document.getElementById("s-total").textContent=leads.length;document.getElementById("s-high").textContent=leads.filter(x=>+x.score>=85).length;document.getElementById("s-neg").textContent=leads.filter(x=>["Em negociação","Proposta enviada"].includes(x.status)).length;document.getElementById("s-won").textContent=leads.filter(x=>x.status==="Cliente convertido").length}
function scoreClass(s){return s>=85?"green":s>=65?"amber":""}
function renderLeads(){let q=(document.getElementById("q")?.value||"").toLowerCase(),seg=document.getElementById("fsegment")?.value||"",st=document.getElementById("fstatus")?.value||"";let arr=leads.filter(x=>([x.empresa,x.cidade,x.estado,x.contato].join(" ").toLowerCase().includes(q))&&(!seg||x.segmento===seg)&&(!st||x.status===st)).sort((a,b)=>b.score-a.score);let tb=document.getElementById("leadrows");if(!tb)return;tb.innerHTML=arr.map(x=>`<tr><td><div class="company">${esc(x.empresa)}</div><div class="muted">${x.cnpj?"CNPJ "+esc(x.cnpj):esc(x.contato||"Responsável não identificado")}</div></td><td>${esc(x.segmento)}</td><td>${esc([x.cidade,x.estado].filter(Boolean).join(" / ")||"—")}</td><td><span class="pill ${scoreClass(+x.score)}">${+x.score||0} pontos</span></td><td><span class="pill">${esc(x.status)}</span></td><td>${x.whatsapp?`<a target="_blank" rel="noopener" href="https://wa.me/${x.whatsapp.replace(/\D/g,'')}">WhatsApp ↗</a>`:x.telefone?esc(x.telefone):'<span class="muted">Pendente</span>'}</td><td><div class="rowactions"><button class="iconbtn" title="Editar" onclick="editLead('${x.id}')">✎</button><button class="iconbtn" title="Excluir" onclick="delLead('${x.id}')">×</button></div></td></tr>`).join("");document.getElementById("leadempty").classList.toggle("hidden",arr.length>0)}
function renderPriority(){let el=document.getElementById("priority");let a=[...leads].sort((x,y)=>y.score-x.score).slice(0,6);el.innerHTML=a.length?a.map(x=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #f0f0f2"><div><b>${esc(x.empresa)}</b><div class="muted">${esc(x.segmento)} · ${esc(x.estado||"Brasil")}</div></div><span class="pill ${scoreClass(+x.score)}">${x.score} pts</span></div>`).join(""):'<div class="empty">Cadastre empresas para visualizar prioridades.</div>'}
function renderSegments(){let el=document.getElementById("segments"),counts={};leads.forEach(x=>counts[x.segmento]=(counts[x.segmento]||0)+1);let a=Object.entries(counts).sort((x,y)=>y[1]-x[1]).slice(0,7),max=Math.max(1,...a.map(x=>x[1]));el.innerHTML=a.map(([k,v])=>`<div class="barline"><span>${esc(k)}</span><div class="track"><div class="fill" style="width:${v/max*100}%"></div></div><b>${v}</b></div>`).join("")||'<span class="muted">Sem dados.</span>'}
function renderPipeline(){let el=document.getElementById("pipeline");if(!el)return;el.innerHTML=stages.map(s=>{let a=leads.filter(x=>x.status===s);return `<div class="stage"><div class="stagehead">${s}<span>${a.length}</span></div>${a.map(x=>`<div class="leadcard"><b>${esc(x.empresa)}</b><small>${esc(x.segmento)} · ${x.score} pts</small><select class="field" style="width:100%;min-width:0;margin-top:9px;padding:6px;font-size:11px" onchange="changeStatus('${x.id}',this.value)">${stages.concat(["Sem interesse"]).map(t=>`<option ${t===x.status?"selected":""}>${t}</option>`).join("")}</select></div>`).join("")||'<div class="muted">Sem oportunidades</div>'}</div>`}).join("")}
function renderReports(){document.getElementById("r-conv").textContent=(leads.length?Math.round(leads.filter(x=>x.status==="Cliente convertido").length/leads.length*100):0)+"%";document.getElementById("r-contact").textContent=leads.filter(x=>x.telefone||x.whatsapp||x.email).length;document.getElementById("r-score").textContent=leads.length?Math.round(leads.reduce((a,x)=>a+(+x.score||0),0)/leads.length):0;document.getElementById("r-pending").textContent=leads.filter(x=>!x.telefone&&!x.whatsapp&&!x.email).length;let el=document.getElementById("reportstages");el.innerHTML=stages.concat("Sem interesse").map(s=>{let n=leads.filter(x=>x.status===s).length;return `<div class="barline"><span>${s}</span><div class="track"><div class="fill" style="width:${leads.length?n/leads.length*100:0}%"></div></div><b>${n}</b></div>`}).join("")}
function openLeadBase(){document.getElementById("leadform").reset();document.getElementById("editid").value="";document.getElementById("score").value=60;document.getElementById("modal-title").textContent="Cadastrar empresa";document.getElementById("modal").classList.remove("hidden")}
function closeModal(){document.getElementById("modal").classList.add("hidden")}
function editLeadBase(id){let x=leads.find(x=>x.id===id);if(!x)return;openLeadBase();document.getElementById("modal-title").textContent="Editar empresa";Object.keys(x).forEach(k=>{let e=document.getElementById(({empresa:"empresa",segmento:"segmento",cidade:"cidade",estado:"estado",site:"site",telefone:"telefone",whatsapp:"whatsapp",email:"email",contato:"contato",score:"score",status:"status",fonte:"fonte",oportunidade:"oportunidade",observacoes:"observacoes"})[k]);if(e)e.value=x[k]??""});document.getElementById("editid").value=id}
document.getElementById("leadform").onsubmit=e=>{e.preventDefault();let id=document.getElementById("editid").value,old=leads.find(x=>x.id===id)||{};let x={...old,id:id||"lead"+Date.now(),created:old.created||Date.now()};["empresa","segmento","cidade","estado","site","telefone","whatsapp","email","contato","score","status","fonte","oportunidade","observacoes"].forEach(k=>x[k]=document.getElementById(k).value.trim());x.score=Math.max(0,Math.min(100,+x.score||0));if(id)leads=leads.map(y=>y.id===id?x:y);else leads.push(x);save();closeModal();render();toast("Empresa salva com sucesso.")}
function delLead(id){if(confirm("Excluir esta empresa da sua carteira?")){leads=leads.filter(x=>x.id!==id);save();render();toast("Empresa excluída.")}}
function changeStatus(id,s){let x=leads.find(x=>x.id===id);if(x){x.status=s;save();render();toast("Etapa comercial atualizada.")}}
function csvCell(v){return '"'+String(v??"").replace(/"/g,'""')+'"'}
function exportCSV(){let keys=["empresa","cnpj","segmento","cidade","estado","site","telefone","whatsapp","email","contato","score","status","oportunidade","fonte","observacoes"];let csv="\ufeff"+keys.join(";")+"\\r\\n"+leads.map(x=>keys.map(k=>csvCell(x[k])).join(";")).join("\\r\\n");download("bfs_prospect_leads.csv",csv,"text/csv;charset=utf-8");}
function download(name,data,type){let a=document.createElement("a"),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
function parseCSV(t){let rows=[],row=[],v="",q=false;for(let i=0;i<t.length;i++){let c=t[i];if(c==='"'&&q&&t[i+1]==='"'){v+='"';i++}else if(c==='"')q=!q;else if((c===';'||c===',')&&!q){row.push(v);v=""}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&t[i+1]==='\n')i++;row.push(v);if(row.some(x=>x.trim()))rows.push(row);row=[];v=""}else v+=c}row.push(v);if(row.some(x=>x.trim()))rows.push(row);return rows}
function importCSV(){let f=document.getElementById("csvfile").files[0];if(!f)return toast("Selecione um CSV primeiro.");let r=new FileReader();r.onload=()=>{let rows=parseCSV(r.result.replace(/^\ufeff/,"")),head=rows.shift().map(x=>x.trim().toLowerCase()),n=0;rows.forEach(row=>{let x={id:"imp"+Date.now()+Math.random(),created:Date.now()};head.forEach((h,i)=>x[h]=row[i]||"");if(x.empresa){x.score=+x.score||50;x.status=x.status||"Nova oportunidade";leads.push(x);n++}});save();render();toast(n+" empresas importadas.")};r.readAsText(f,"UTF-8")}
function backup(){download("bfs_prospect_backup.json",JSON.stringify(leads,null,2),"application/json")}
function restoreBackup(ev){let f=ev.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{try{let x=JSON.parse(r.result);if(!Array.isArray(x))throw 0;if(confirm("Substituir a carteira atual pelo backup?")){leads=x;save();render();toast("Backup restaurado.")}}catch(e){toast("Arquivo de backup inválido.")}};r.readAsText(f)}
function clearData(){if(confirm("Tem certeza? Esta ação apaga todos os leads salvos neste navegador.")){leads=[];save();render();toast("Carteira limpa.")}}

// Pesquisa pública de estabelecimentos OpenStreetMap via Cloudflare Worker / Overpass API.
let searchResults=[];
let searchBusy=false;
const BFS_WORKER_STORAGE_KEY="bfs_prospect_worker_url_v1";
const BFS_DEFAULT_WORKER_URL="https://bfs-prospect-api.adryanbfsengenharia.workers.dev";
function getSearchWorkerUrl(){return (localStorage.getItem(BFS_WORKER_STORAGE_KEY)||BFS_DEFAULT_WORKER_URL).trim().replace(/\/+$/ ,"")}
function saveSearchWorkerUrl(){
 const input=document.getElementById("searchWorkerUrl");
 const raw=(input?.value||"").trim().replace(/\/+$/ ,"");
 if(!raw){setSearchStatus("Cole o endereço HTTPS do Cloudflare Worker antes de salvar.","error");return}
 let parsed;try{parsed=new URL(raw)}catch(e){setSearchStatus("Endereço inválido. Informe a URL completa do Worker.","error");return}
 if(parsed.protocol!=="https:"){setSearchStatus("Por segurança, o endereço do serviço deve começar com https://.","error");return}
 localStorage.setItem(BFS_WORKER_STORAGE_KEY,parsed.origin+parsed.pathname.replace(/\/$/,""));
 input.value=parsed.origin+parsed.pathname.replace(/\/$/,"");
 setSearchStatus("Endereço do Worker salvo neste navegador. Clique em Testar conexão para verificar se ele está publicado.","success");
}
function readableApiError(value){
 if(value==null)return "Erro sem detalhes retornados pela fonte.";
 if(typeof value==="string")return value;
 try{return JSON.stringify(value)}catch(e){return String(value)}
}
async function testSearchWorker(){
 const input=document.getElementById("searchWorkerUrl");
 if(input && input.value.trim()!==getSearchWorkerUrl())saveSearchWorkerUrl();
 const worker=getSearchWorkerUrl();
 if(!worker){setSearchStatus("Informe e salve primeiro o endereço do Cloudflare Worker.","error");return}
 setSearchStatus("Verificando se o Worker está publicado...");
 try{
  const response=await fetch(worker+"/health",{method:"GET",headers:{"Accept":"application/json"},cache:"no-store"});
  const data=await response.json().catch(()=>({error:"O Worker não retornou JSON válido. HTTP "+response.status}));
  if(!response.ok||data.ok!==true)throw new Error(readableApiError(data.error||("HTTP "+response.status)));
  setSearchStatus("Worker ativo. Fonte configurada: OpenStreetMap / Overpass. Para validar a consulta de dados, informe cidade e UF e execute uma pesquisa.","success");
 }catch(err){setSearchStatus("Não foi possível validar o Worker. "+readableApiError(err?.message||err),"error")}
}
function loadSearchWorkerConfig(){const input=document.getElementById("searchWorkerUrl");if(input)input.value=getSearchWorkerUrl()}
function normText(v){return String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}
function setSearchStatus(msg,type=""){let e=document.getElementById("searchStatus");e.textContent=msg;e.className="search-status"+(type?" "+type:"")}
function resultScore(r){let score=48;if(r.telefone)score+=8;if(r.site)score+=10;if(r.email)score+=8;if(r.razao_social)score+=6;if(/Shopping|Supermercados/.test(r.segmento))score+=5;return Math.min(90,score)}
async function runCompanySearch(){
 if(searchBusy)return;
 const limit=Math.max(10,Math.min(500,+document.getElementById("searchLimit").value||50));
 const uf=document.getElementById("searchState").value.trim();
 const city=document.getElementById("searchCity").value.trim();
 const seg=document.getElementById("searchSegment").value;
 const terms=document.getElementById("searchTerms").value.trim();
 const workerUrl=getSearchWorkerUrl();
 if(!workerUrl){setSearchStatus("Conexão não configurada. Cole a URL do Cloudflare Worker, clique em Salvar conexão e depois em Testar conexão.","error");return}
 if(!uf){setSearchStatus("Selecione o estado (UF) para delimitar a pesquisa.","error");return}
 if(city.length<2){setSearchStatus("Informe o nome do município. A primeira versão pesquisa uma cidade por vez para respeitar os limites da fonte pública.","error");return}
 searchBusy=true;const btn=document.getElementById("btnSearch");btn.disabled=true;btn.textContent="PESQUISANDO...";
 const prog=document.getElementById("searchProgress"),bar=document.getElementById("searchProgressBar");prog.classList.remove("hidden");bar.style.width="15%";
 searchResults=[];renderSearchResults();
 setSearchStatus("Consultando estabelecimentos mapeados em "+city+"/"+uf+" no OpenStreetMap...");
 try{
  const params=new URLSearchParams({city,state:uf,segment:seg,limit:String(limit)});
  if(terms)params.set("terms",terms);
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),50000);
  let response;
  try{response=await fetch(workerUrl+"/search?"+params.toString(),{method:"GET",headers:{"Accept":"application/json"},cache:"no-store",signal:controller.signal})}
  finally{clearTimeout(timeout)}
  bar.style.width="75%";
  const data=await response.json().catch(()=>({error:"O serviço não retornou JSON válido. HTTP "+response.status}));
  if(!response.ok||data.ok!==true)throw new Error(readableApiError(data.error||("HTTP "+response.status))+(data.hint?" "+data.hint:""));
  const incoming=Array.isArray(data.results)?data.results:[];
  const seen=new Set();
  searchResults=incoming.map(r=>{
    const key=String(r.id||normText(r.empresa)+"|"+normText(r.cidade)+"|"+r.estado);
    return {...r,key,checked:true,score:Number(r.score)||resultScore(r),cnpj:r.cnpj||"",situacao:r.situacao||"Mapeada no OpenStreetMap",pagina:r.pagina||"https://www.openstreetmap.org/"};
  }).filter(r=>{if(seen.has(r.key))return false;seen.add(r.key);return true}).slice(0,limit);
  renderSearchResults();bar.style.width="100%";
  document.getElementById("searchResultCount").textContent=searchResults.length+" estabelecimento(s) mapeado(s) encontrados em "+city+"/"+uf;
  if(searchResults.length){
   setSearchStatus(data.message+" Revise os contatos e selecione os leads que deseja incluir na carteira. Fonte: OpenStreetMap.","success");
  }else{
   setSearchStatus(data.message||"Nenhum estabelecimento foi encontrado para os filtros. Tente outro segmento ou remova o filtro por nome/marca.","error");
  }
 }catch(err){
  const message=err?.name==="AbortError"?"A consulta excedeu 50 segundos. Tente reduzir o limite ou pesquisar outro município.":(err?.message||"Falha inesperada na consulta.");
  setSearchStatus("Falha na pesquisa: "+message,"error");
  document.getElementById("searchResultCount").textContent="A pesquisa não retornou dados.";
 }finally{searchBusy=false;btn.disabled=false;btn.textContent="⌕ PESQUISAR EMPRESAS ONLINE";prog.classList.add("hidden")}
}
function renderSearchResults(){
 const tb=document.getElementById("searchRows");if(!tb)return;
 if(!searchResults.length){tb.innerHTML='<tr><td colspan="5" class="empty">Nenhum resultado para exibir.</td></tr>';return}
 tb.innerHTML=searchResults.map((r,i)=>{
  const contacts=[r.telefone?"Tel.: "+r.telefone:"",r.email?"E-mail: "+r.email:"",r.site?"Site: "+r.site:"",r.cnpj?"CNPJ: "+r.cnpj:"CNPJ não disponível na fonte cartográfica"].filter(Boolean).map(esc).join(" · ");
  return `<tr><td><input type="checkbox" ${r.checked?"checked":""} ${typeof canWrite==='function'&&!canWrite()?"disabled":""} aria-label="Selecionar ${esc(r.empresa)}" onchange="searchResults[${i}].checked=this.checked"></td><td><div class="company">${esc(r.empresa)}</div><div class="muted">${contacts}</div></td><td>${esc([r.cidade,r.estado].filter(Boolean).join(" / ")||"Não informado")}${r.endereco?`<div class="muted">${esc(r.endereco)}</div>`:""}</td><td><span class="pill green">${esc(r.categoria_osm||r.segmento)}</span></td><td><a class="source-link" href="${esc(r.pagina)}" target="_blank" rel="noopener">OpenStreetMap ↗</a></td></tr>`;
 }).join("");
 document.getElementById("searchResultCount").textContent=searchResults.length+" estabelecimento(s) encontrados";
}
function toggleSearchSelection(value){searchResults.forEach(x=>x.checked=value);renderSearchResults()}
function clearSearchResults(){searchResults=[];renderSearchResults();document.getElementById("searchResultCount").textContent="Resultados limpos.";setSearchStatus("Os resultados temporários foram limpos. Sua carteira de leads não foi alterada.")}
function saveSelectedSearchResults(){
 const chosen=searchResults.filter(x=>x.checked);if(!chosen.length){toast("Selecione pelo menos uma empresa.");return}
 let added=0,duplicates=0;
 chosen.forEach(r=>{
  const exists=leads.some(x=>(r.id&&x.osmId===r.id)||(normText(x.empresa)===normText(r.empresa)&&normText(x.cidade)===normText(r.cidade)&&String(x.estado||"").toUpperCase()===String(r.estado||"").toUpperCase()));
  if(exists){duplicates++;return}
  leads.push({id:"osm_"+String(r.id||Date.now()+Math.random()).replace(/[^a-zA-Z0-9_-]/g,"_"),osmId:r.id,empresa:r.empresa,cnpj:"",segmento:r.segmento||"Outros",cidade:r.cidade,estado:r.estado,score:r.score,status:"Nova oportunidade",site:r.site||"",telefone:r.telefone||"",whatsapp:"",email:r.email||"",contato:"",fonte:"OpenStreetMap — "+r.pagina,fonteUrl:r.pagina,oportunidade:"Estabelecimento identificado em mapa público. Avaliar aderência ao portfólio da AT PROSPECT e verificar obras, ampliações, novas unidades ou necessidade de projetos.",observacoes:"Dados provenientes do OpenStreetMap. CNPJ não informado pela fonte. Contatos devem ser validados antes da abordagem. Categoria mapeada: "+(r.categoria_osm||r.segmento||"Não informada")+".",created:Date.now()});added++;
 });
 save();render();toast(added+" leads adicionados · "+duplicates+" duplicados ignorados.");
 setSearchStatus(added+" estabelecimentos foram adicionados à carteira. "+duplicates+" duplicados foram ignorados.","success");
}

// Perfis locais são apenas modo demonstração. No modo compartilhado, a fonte é Supabase Auth + public.profiles.
const BFS_PROFILES_KEY="bfsprospect_profiles_v1";
let profiles=[];
try{profiles=JSON.parse(localStorage.getItem(BFS_PROFILES_KEY))||[]}catch(e){profiles=[]}
if(!profiles.length){profiles=[{id:"bfs-profile-demo",name:"Equipe AT PROSPECT (demonstração)",email:"",area:"Modo local deste navegador",role:"Administrador",created:Date.now()}];saveProfiles()}
function saveProfiles(){localStorage.setItem(BFS_PROFILES_KEY,JSON.stringify(profiles))}
function resetProfileForm(){/* perfis reais são geridos pelo Supabase */}
function editProfile(id){toast("Perfis reais são editados pelo administrador na tabela da equipe.")}
function deleteProfile(id){toast("Desativação de usuários é feita pelo administrador na tabela da equipe.")}
function renderProfiles(){
 const body=document.getElementById("profileRows"); if(!body)return;
 const modeLabel=document.getElementById("profileModeLabel");
 if(cloudMode){
  modeLabel.textContent="Equipe compartilhada";
  const canAdmin=currentRole()==="admin";
  if(!profiles.length){body.innerHTML='<tr><td colspan="6" class="empty">Nenhum perfil carregado.</td></tr>';return}
  body.innerHTML=profiles.map(p=>{
   const roleOptions=[['admin','Administrador'],['manager','Gerente'],['comercial','Comercial'],['consulta','Consulta']].map(([v,l])=>`<option value="${v}" ${p.role===v?'selected':''}>${l}</option>`).join('');
   const status=p.active===false?'Inativo':'Ativo';
   const roleControl=canAdmin?`<select class="field" onchange="updateTeamRole('${p.id}',this.value)">${roleOptions}</select>`:`<span class="role-tag">${roleLabel(p.role)}</span>`;
   const statusControl=canAdmin && p.id!==cloudUser?.id ? `<button class="btn small" onclick="updateTeamActive('${p.id}',${p.active===false?'true':'false'})">${p.active===false?'Reativar':'Desativar'}</button>` : `<span class="pill ${p.active===false?'amber':'green'}">${status}</span>`;
   return `<tr><td><div class="team-person-cell"><span class="team-person-avatar">${p.avatarSignedUrl?`<img src="${esc(p.avatarSignedUrl)}" alt=""/>`:esc((p.full_name||p.name||'A').trim().slice(0,1).toUpperCase())}</span><b>${esc(p.full_name||p.name||'Colaborador')}</b></div></td><td>${esc(p.email||'')}</td><td>${esc(p.area||'—')}</td><td>${roleControl}</td><td>${statusControl}</td><td><span class="muted">${p.id===cloudUser?.id?'Você':''}</span></td></tr>`;
  }).join('');
  document.getElementById('profileNotice').innerHTML='<b>Equipe conectada:</b> os usuários entram com e-mail e senha individuais. Somente o administrador pode alterar papéis e ativar/desativar contas. As permissões também são aplicadas no banco de dados.';
 } else {
  modeLabel.textContent="Demonstração local";
  document.getElementById('profileNotice').innerHTML='<b>Modo local:</b> esses perfis não são contas reais e não são compartilhados. Configure o Supabase em Configurações para habilitar autenticação e permissões reais.';
  body.innerHTML=profiles.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.email||'—')}</td><td>${esc(p.area||'—')}</td><td><span class="role-tag">${esc(p.role||'Comercial')}</span></td><td><span class="pill amber">Somente local</span></td><td>—</td></tr>`).join('');
 }
}

const AT_PROFILE_AVATAR_BUCKET='at-prospect-avatars';
async function getProfilePhotoUrl(path){if(!path||!cloudMode||!supabaseClient)return '';try{const {data,error}=await supabaseClient.storage.from(AT_PROFILE_AVATAR_BUCKET).createSignedUrl(path,3600);if(error)throw error;return data?.signedUrl||'';}catch(e){console.warn('Falha ao carregar foto de perfil:',e.message);return '';}}
function setAvatarImage(el,url,initials){if(!el)return;if(url){el.innerHTML='';const img=document.createElement('img');img.src=url;img.alt='Foto de perfil';img.loading='lazy';el.appendChild(img);}else{el.textContent=(initials||'A').trim().slice(0,1).toUpperCase();}}
async function refreshMyProfilePhoto(){const path=cloudProfile?.avatar_url||'';const url=await getProfilePhotoUrl(path);const name=cloudProfile?.full_name||cloudUser?.email||'AT';setAvatarImage(document.getElementById('topAvatar'),url,name);setAvatarImage(document.getElementById('myProfileAvatar'),url,name);}
async function uploadMyProfilePhoto(event){
 const file=event?.target?.files?.[0];if(!file)return;
 if(!cloudMode||!supabaseClient||!cloudUser){toast('Entre na sua conta para salvar uma foto compartilhada.');event.target.value='';return;}
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)){toast('Use uma imagem PNG, JPG ou WEBP.');event.target.value='';return;}
 if(file.size>5*1024*1024){toast('A foto deve ter no máximo 5 MB.');event.target.value='';return;}
 const status=document.getElementById('profilePhotoStatus');if(status)status.textContent='Enviando foto...';
 const ext=file.type==='image/jpeg'?'jpg':file.type.split('/')[1];const path=cloudUser.id+'/profile-'+Date.now()+'.'+ext;const old=cloudProfile?.avatar_url||'';
 try{
  const {error:upErr}=await supabaseClient.storage.from(AT_PROFILE_AVATAR_BUCKET).upload(path,file,{contentType:file.type,upsert:false,cacheControl:'3600'});if(upErr)throw upErr;
  const {data,error}=await supabaseClient.from('profiles').update({avatar_url:path,updated_at:new Date().toISOString()}).eq('id',cloudUser.id).select('id,avatar_url').single();if(error)throw error;
  cloudProfile={...cloudProfile,avatar_url:data.avatar_url};await refreshMyProfilePhoto();await refreshTeamProfiles();
  if(old){try{await supabaseClient.storage.from(AT_PROFILE_AVATAR_BUCKET).remove([old]);}catch(e){console.warn('Foto anterior não removida:',e.message);}}
  if(status)status.textContent='Foto atualizada e compartilhada com a equipe.';toast('Foto de perfil atualizada.');
 }catch(e){if(status)status.textContent='Falha ao salvar: '+e.message;toast('Não foi possível salvar a foto: '+e.message);}finally{event.target.value='';}
}
async function removeMyProfilePhoto(){
 if(!cloudMode||!cloudUser||!cloudProfile?.avatar_url){toast('Não há uma foto compartilhada para remover.');return;}
 if(!confirm('Remover sua foto de perfil?'))return;
 const old=cloudProfile.avatar_url;
 try{const {error}=await supabaseClient.from('profiles').update({avatar_url:null,updated_at:new Date().toISOString()}).eq('id',cloudUser.id);if(error)throw error;cloudProfile={...cloudProfile,avatar_url:null};await refreshMyProfilePhoto();await refreshTeamProfiles();await supabaseClient.storage.from(AT_PROFILE_AVATAR_BUCKET).remove([old]);const status=document.getElementById('profilePhotoStatus');if(status)status.textContent='Foto removida.';toast('Foto removida.');}catch(e){toast('Falha ao remover foto: '+e.message);}
}
const atProfilePhotoInput=document.getElementById('profilePhotoInput');if(atProfilePhotoInput)atProfilePhotoInput.addEventListener('change',uploadMyProfilePhoto);

async function refreshTeamProfiles(){
 if(!cloudMode||!supabaseClient){renderProfiles();return}
 const {data,error}=await supabaseClient.from('profiles').select('id,email,full_name,area,role,active,avatar_url,created_at').order('created_at',{ascending:true});
 if(error){toast('Não foi possível atualizar a equipe: '+error.message);return}
 profiles=await Promise.all((data||[]).map(async p=>({...p,avatarSignedUrl:await getProfilePhotoUrl(p.avatar_url)}))); renderProfiles();
}
async function updateTeamRole(id, role){
 if(!cloudMode||currentRole()!=='admin'){toast('Somente o administrador pode alterar perfis.');return}
 const {error}=await supabaseClient.rpc('bfs_admin_set_role',{target_user:id,new_role:role});
 if(error){toast('Falha ao alterar perfil: '+error.message);return}
 await refreshTeamProfiles();toast('Perfil atualizado.');
}
async function updateTeamActive(id, active){
 if(!cloudMode||currentRole()!=='admin'){toast('Somente o administrador pode ativar ou desativar usuários.');return}
 const {error}=await supabaseClient.rpc('bfs_admin_set_active',{target_user:id,is_active:active});
 if(error){toast('Falha ao alterar status: '+error.message);return}
 await refreshTeamProfiles();toast('Status do usuário atualizado.');
}

/* AT PROSPECT v3 — autenticação, dados compartilhados, CRM, scoring e radar. */
var supabaseClient = null;
var cloudMode = false;
var cloudUser = null;
var cloudProfile = null;
var cloudRole = 'consulta';
var cloudRealtime = null;
var cloudReady = false;
var cloudSyncTimer = null;
var cloudSnapshot = new Map();
var cloudSignals = [];
var activatingUserId = null;
var bfsPasswordRecoveryMode = false;
var radarResults = [];
var radarBusy = false;
var BFS_SB_URL_KEY = 'bfsprospect_sb_url_v1';
var BFS_SB_PUBLIC_KEY = 'bfsprospect_sb_public_key_v1';
var BFS_RADAR_LOCAL_KEY = 'bfsprospect_radar_v1';
var BFS_LAST_ACTIVITY_KEY = 'bfsprospect_activity_v1';
try { cloudSignals = JSON.parse(localStorage.getItem(BFS_RADAR_LOCAL_KEY) || '[]'); } catch (e) { cloudSignals = []; }
var _bfsOriginalOpenLead = openLeadBase;
var _bfsOriginalEditLead = editLeadBase;

function currentRole(){ return cloudMode ? cloudRole : 'admin'; }
function roleLabel(role){ return ({admin:'Administrador',manager:'Gerente',comercial:'Comercial',consulta:'Consulta'})[role] || 'Comercial'; }
function canWrite(){ return !cloudMode || ['admin','manager','comercial'].includes(cloudRole); }
function canManageTeam(){ return !cloudMode || ['admin','manager'].includes(cloudRole); }
function canAdmin(){ return !cloudMode || cloudRole==='admin'; }
function authStatus(message, error=false){ const el=document.getElementById('authStatus'); if(el){el.textContent=message;el.classList.toggle('error',!!error);el.classList.toggle('success',!error && /sucesso|enviada|atualizada|conectado/i.test(String(message||'')));} }
function authPanel(id){['authSetupBox','authLoginBox','authSignupBox','authForgotBox','authRecoveryBox'].forEach(x=>document.getElementById(x)?.classList.toggle('hidden',x!==id));}
function setAuthHeading(title,subtitle){const h=document.getElementById('authHeading'),p=document.getElementById('authIntro');if(h)h.textContent=title;if(p)p.textContent=subtitle;}
function showCloudConfig(){authPanel('authSetupBox');setAuthHeading('Conectar ambiente','Configure a conexão segura com o Supabase para habilitar o acesso da equipe.');const c=getSupabaseConfig();const u=document.getElementById('authSbUrl');const k=document.getElementById('authSbKey');if(u)u.value=c.url;if(k)k.value=c.key;authStatus('Use somente a URL do projeto e a chave pública publishable/anon. Nunca cole a chave secreta ou service_role.',false);}
function showCloudLogin(message){authPanel('authLoginBox');setAuthHeading('Entre na sua conta','Use seu e-mail corporativo e sua senha para acessar o AT PROSPECT.');const email=document.getElementById('authEmail');if(email&&document.getElementById('authSignupEmail')?.value&&!email.value)email.value=document.getElementById('authSignupEmail').value;if(message)authStatus(message,false);}
function showCloudSignup(){authPanel('authSignupBox');setAuthHeading('Solicite seu acesso','Informe seus dados corporativos. O administrador aprovará seu cadastro.');authStatus('Crie uma senha com pelo menos 8 caracteres. Após confirmar o e-mail, aguarde a aprovação do administrador.',false);}
function showForgotPassword(){const source=document.getElementById('authEmail')?.value||'';const target=document.getElementById('authForgotEmail');if(target)target.value=source;authPanel('authForgotBox');setAuthHeading('Recuperar senha','Enviaremos um link seguro para o e-mail associado à sua conta.');authStatus('Informe o e-mail que você utiliza para entrar no AT PROSPECT.',false);}
function showCloudRecovery(){bfsPasswordRecoveryMode=true;authPanel('authRecoveryBox');setAuthHeading('Criar nova senha','Escolha uma nova senha para sua conta AT PROSPECT.');authStatus('Link de recuperação validado. Defina sua nova senha abaixo.',false);}
function updateCloudChrome(){
 const chip=document.getElementById('cloudModeChip');
 const settingsChip=document.getElementById('dbStatusChip');
 const side=document.getElementById('sideMode');
 const signout=document.getElementById('signOutBtn');
 const name=cloudProfile?.full_name||cloudUser?.email||'Equipe comercial';
 if(chip){chip.textContent=cloudMode?'Equipe sincronizada':'Demonstração local';chip.className='cloud-chip '+(cloudMode?'online':'local');}
 if(settingsChip){settingsChip.textContent=cloudMode?'Conectado e sincronizado':'Não conectado';settingsChip.className='cloud-chip '+(cloudMode?'online':'local');}
 if(side)side.textContent=cloudMode?'Dados compartilhados na nuvem':'Modo local deste navegador';
 if(signout)signout.style.display=cloudMode?'inline-flex':'none';
 const top=document.getElementById('topUserName');if(top)top.textContent=name;
 const avatar=document.getElementById('topAvatar');if(avatar)avatar.textContent=(name.trim()[0]||'A').toUpperCase();refreshMyProfilePhoto().catch(()=>{});
 setWriteButtons();
 const cfg=getSupabaseConfig();
 const url=document.getElementById('settingsSbUrl');if(url)url.value=cfg.url;
 const key=document.getElementById('settingsSbKey');if(key)key.value=cfg.key;
}
function showApp(){document.getElementById('authGate')?.classList.add('hidden');document.querySelector('.app')?.classList.remove('hidden');}
function showAuthGate(){document.getElementById('authGate')?.classList.remove('hidden');document.querySelector('.app')?.classList.remove('hidden');}
function getSupabaseConfig(){const published=window.BFS_SUPABASE_CONFIG||{};return {url:(published.url||localStorage.getItem(BFS_SB_URL_KEY)||'').trim().replace(/\/$/,''),key:(published.anonKey||published.publishableKey||localStorage.getItem(BFS_SB_PUBLIC_KEY)||'').trim()};}
function createSupabaseClient(url,key){
 if(!window.supabase?.createClient)throw new Error('Não foi possível carregar o SDK do Supabase. Verifique a conexão com a internet e atualize a página.');
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url))throw new Error('URL inválida. Use https://SEU-PROJETO.supabase.co.');
 if(!key || key.length<20)throw new Error('Chave pública inválida. Use a chave publishable ou anon do Supabase.');
 return window.supabase.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
}
async function connectSupabaseFromGate(){
 const url=document.getElementById('authSbUrl')?.value.trim()||'';
 const key=document.getElementById('authSbKey')?.value.trim()||'';
 try{localStorage.setItem(BFS_SB_URL_KEY,url);localStorage.setItem(BFS_SB_PUBLIC_KEY,key);supabaseClient=createSupabaseClient(url,key);showCloudLogin();authStatus('Projeto conectado neste navegador. Agora entre ou crie seu primeiro acesso.',false);updateCloudChrome();}
 catch(e){authStatus(e.message,true);}
}
async function saveSupabaseSettings(){
 const published=window.BFS_SUPABASE_CONFIG||{};if(published.url&& (published.anonKey||published.publishableKey)){toast('A conexão compartilhada vem de config.js. Atualize esse arquivo e publique no Netlify para trocar o projeto de toda a equipe.');return;}
 const url=document.getElementById('settingsSbUrl')?.value.trim()||'';
 const key=document.getElementById('settingsSbKey')?.value.trim()||'';
 try{localStorage.setItem(BFS_SB_URL_KEY,url);localStorage.setItem(BFS_SB_PUBLIC_KEY,key);cloudMode=false;cloudUser=null;cloudProfile=null;cloudReady=false;supabaseClient=createSupabaseClient(url,key);updateCloudChrome();toast('Conexão Supabase salva neste navegador. Entre pelo acesso da equipe para sincronizar.');showAuthGate();showCloudLogin();}
 catch(e){toast('Não foi possível salvar: '+e.message);}
}
async function signInBfs(){
 try{
  if(!supabaseClient){const c=getSupabaseConfig();if(!c.url||!c.key)throw new Error('Primeiro conecte seu projeto Supabase.');supabaseClient=createSupabaseClient(c.url,c.key);}
  const email=document.getElementById('authEmail')?.value.trim()||'';
  const password=document.getElementById('authPassword')?.value||'';
  if(!email||!password)throw new Error('Informe e-mail e senha.');
  authStatus('Validando acesso...');
  const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
  if(error)throw error;
  await activateCloudSession(data.user);
 }catch(e){authStatus('Não foi possível entrar: '+(e.message||e),true);}
}
async function signUpBfs(){
 try{
  if(!supabaseClient){const c=getSupabaseConfig();if(!c.url||!c.key)throw new Error('Primeiro conecte seu projeto Supabase.');supabaseClient=createSupabaseClient(c.url,c.key);}
  const email=document.getElementById('authSignupEmail')?.value.trim()||'';
  const password=document.getElementById('authSignupPassword')?.value||'';
  const confirm=document.getElementById('authSignupPasswordConfirm')?.value||'';
  const fullName=document.getElementById('authFullName')?.value.trim()||'';
  const area=document.getElementById('authArea')?.value.trim()||'';
  if(!fullName||!area||!email||!password||!confirm)throw new Error('Preencha todos os campos para solicitar acesso.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Informe um endereço de e-mail válido.');
  if(password.length<8)throw new Error('Use uma senha com pelo menos 8 caracteres.');
  if(password!==confirm)throw new Error('As senhas não conferem.');
  const button=document.getElementById('authSignupSubmit');if(button){button.disabled=true;button.textContent='Enviando solicitação...';}
  authStatus('Criando sua solicitação de acesso...');
  const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{full_name:fullName,area},emailRedirectTo:location.origin+'/'}});
  if(error)throw error;
  if(data.session&&data.user){await activateCloudSession(data.user);}
  else{authStatus('Solicitação enviada. Verifique seu e-mail para confirmar o cadastro. Depois, aguarde o administrador ativar seu perfil.',false);}
 }catch(e){authStatus('Não foi possível solicitar acesso: '+(e.message||e),true);}
 finally{const button=document.getElementById('authSignupSubmit');if(button){button.disabled=false;button.innerHTML='Solicitar acesso <span>→</span>';}}
}

async function resetPasswordBfs(){
 try{
  if(!supabaseClient){const c=getSupabaseConfig();if(!c.url||!c.key)throw new Error('Configure primeiro a conexão Supabase.');supabaseClient=createSupabaseClient(c.url,c.key);}
  const email=document.getElementById('authForgotEmail')?.value.trim()||'';
  if(!email)throw new Error('Informe seu e-mail para receber o link de recuperação.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Informe um e-mail válido.');
  authStatus('Enviando link de recuperação...');
  const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/?auth=recovery'});
  if(error)throw error;
  authStatus('Solicitação enviada. Verifique sua caixa de entrada e spam para redefinir sua senha.',false);
 }catch(e){authStatus('Não foi possível solicitar a recuperação: '+(e.message||e),true);}
}

async function completePasswordRecovery(){
 try{
  const password=document.getElementById('authNewPassword')?.value||'';
  const confirm=document.getElementById('authNewPasswordConfirm')?.value||'';
  if(password.length<8)throw new Error('Use uma senha com pelo menos 8 caracteres.');
  if(password!==confirm)throw new Error('As senhas não conferem.');
  authStatus('Atualizando sua senha...');
  const {error}=await supabaseClient.auth.updateUser({password});
  if(error)throw error;
  bfsPasswordRecoveryMode=false;
  await supabaseClient.auth.signOut();
  showAuthGate();showCloudLogin();authStatus('Senha atualizada com sucesso. Entre com seu e-mail e a nova senha.',false);
 }catch(e){authStatus('Não foi possível atualizar a senha: '+(e.message||e),true);}
}
function toggleAuthPassword(){const input=document.getElementById('authPassword');const button=document.querySelector('.auth-toggle');if(!input)return;const visible=input.type==='password';input.type=visible?'text':'password';if(button)button.textContent=visible?'Ocultar':'Mostrar';}

async function signOutBfs(){
 if(cloudMode&&supabaseClient){await supabaseClient.auth.signOut();}
 cloudMode=false;cloudUser=null;cloudProfile=null;cloudRole='consulta';cloudReady=false;
 if(cloudRealtime){supabaseClient?.removeChannel(cloudRealtime);cloudRealtime=null;}
 showAuthGate();updateCloudChrome();showCloudLogin();authStatus('Você saiu da conta. Entre novamente para acessar a carteira compartilhada.');
}
function enterLocalDemo(){
 cloudMode=false;cloudUser=null;cloudProfile=null;cloudRole='admin';cloudReady=true;
 showApp();updateCloudChrome();render();renderProfiles();toast('Demonstração local ativada. Os dados ficam somente neste navegador.');
}
async function initBfsCloud(){
 const cfg=getSupabaseConfig();
 if(!cfg.url||!cfg.key){showAuthGate();updateCloudChrome();showCloudConfig();return;}
 try{
  supabaseClient=createSupabaseClient(cfg.url,cfg.key);
  updateCloudChrome();
  supabaseClient.auth.onAuthStateChange((event,session)=>{
   if(event==='PASSWORD_RECOVERY'){showAuthGate();showCloudRecovery();return;}
   if(event==='SIGNED_OUT'){cloudMode=false;cloudUser=null;cloudProfile=null;cloudReady=false;showAuthGate();updateCloudChrome();}
   if(event==='SIGNED_IN'&&session?.user&&!bfsPasswordRecoveryMode&&(!cloudMode||cloudUser?.id!==session.user.id)){setTimeout(()=>activateCloudSession(session.user),0);}
  });
  const urlParams=new URLSearchParams(location.search);
  if(urlParams.get('auth')==='recovery'||/type=recovery/.test(location.hash)){bfsPasswordRecoveryMode=true;showAuthGate();showCloudRecovery();}
  const {data,error}=await supabaseClient.auth.getSession();
  if(error)throw error;
  if(bfsPasswordRecoveryMode){showAuthGate();showCloudRecovery();}
  else if(data.session?.user){await activateCloudSession(data.session.user);}
  else{showAuthGate();showCloudLogin();}
 }catch(e){showAuthGate();authStatus('Falha ao conectar ao Supabase: '+e.message,true);}
}
async function activateCloudSession(user){
 if(!user?.id)return;
 if(activatingUserId===user.id)return;
 if(cloudMode&&cloudReady&&cloudUser?.id===user.id)return;
 activatingUserId=user.id;
 try{
  cloudUser=user;
  const {data:profile,error}=await supabaseClient.from('profiles').select('id,email,full_name,area,role,active,avatar_url,created_at').eq('id',user.id).single();
  if(error)throw new Error('Perfil não encontrado. Execute o SQL de instalação v3 no Supabase. Detalhe: '+error.message);
  if(profile.active===false){await supabaseClient.auth.signOut();throw new Error('Cadastro recebido, mas ainda aguarda ativação do administrador. Peça ao responsável pelo AT PROSPECT para liberar seu perfil.');}
  cloudProfile=profile;cloudRole=profile.role||'consulta';cloudMode=true;
  await loadCloudData();
  showApp();updateCloudChrome();render();await refreshTeamProfiles();renderSavedSignals();
  subscribeCloudChanges();
  if(typeof refreshLinkedInData==='function')refreshLinkedInData().catch(err=>setLinkedInStatus('Módulo ainda não configurado no banco: '+err.message,true));
 }catch(e){cloudMode=false;cloudReady=false;showAuthGate();showCloudLogin();authStatus(e.message||String(e),true);}
 finally{activatingUserId=null;}
}
function normalizeLeadData(raw){const d=raw&&typeof raw==='object'?raw:{};return {...d,id:String(d.id||('lead_'+Date.now()+Math.random().toString(36).slice(2,7))),historico:Array.isArray(d.historico)?d.historico:[]};}
async function loadCloudData(){
 const {data,error}=await supabaseClient.from('leads').select('id,data,created_at,updated_at').order('updated_at',{ascending:false});
 if(error)throw new Error('Falha ao carregar carteira compartilhada: '+error.message);
 if(!data?.length){
  if(leads.length&&cloudRole==='admin'){
   const migrate=confirm('A carteira compartilhada está vazia. Deseja enviar os '+leads.length+' registros que estão neste navegador para a equipe? A base inicial contém empresas candidatas que precisam de validação antes de qualquer abordagem.');
   if(migrate)await pushLeadsToCloud(leads);
   else leads=[];
  } else leads=[];
 } else leads=data.map(row=>normalizeLeadData(row.data));
 cloudSnapshot=new Map(leads.map(x=>[String(x.id),JSON.stringify(x)]));
 try{const {data:sig,error:sigErr}=await supabaseClient.from('market_signals').select('id,data,created_at').order('created_at',{ascending:false}).limit(100);if(!sigErr)cloudSignals=(sig||[]).map(x=>x.data).filter(Boolean);}catch(e){cloudSignals=[];}
 localStorage.setItem('bfsprospect_leads',JSON.stringify(leads));
 localStorage.setItem(BFS_RADAR_LOCAL_KEY,JSON.stringify(cloudSignals));
 cloudReady=true;
}
async function pushLeadsToCloud(items){
 if(!cloudMode&&!cloudUser)throw new Error('Usuário não autenticado.');
 const rows=(items||[]).map(x=>({id:String(x.id),data:x,created_by:cloudUser.id,updated_by:cloudUser.id,updated_at:new Date().toISOString()}));
 for(let i=0;i<rows.length;i+=100){const {error}=await supabaseClient.from('leads').upsert(rows.slice(i,i+100),{onConflict:'id'});if(error)throw error;}
}
function queueCloudSync(){
 if(!cloudMode||!cloudReady||!supabaseClient||!cloudUser)return;
 clearTimeout(cloudSyncTimer);cloudSyncTimer=setTimeout(syncCloudDiff,450);
}
async function syncCloudDiff(){
 if(!cloudMode||!cloudReady||!supabaseClient||!cloudUser)return;
 const current=new Map(leads.map(x=>[String(x.id),JSON.stringify(x)]));
 const changed=[];
 for(const x of leads){const key=String(x.id),serialized=current.get(key);if(cloudSnapshot.get(key)!==serialized)changed.push({id:key,data:x,created_by:cloudUser.id,updated_by:cloudUser.id,updated_at:new Date().toISOString()});}
 const removed=[...cloudSnapshot.keys()].filter(id=>!current.has(id));
 try{
  for(let i=0;i<changed.length;i+=100){const {error}=await supabaseClient.from('leads').upsert(changed.slice(i,i+100),{onConflict:'id'});if(error)throw error;}
  if(removed.length){const {error}=await supabaseClient.from('leads').delete().in('id',removed);if(error)throw error;}
  cloudSnapshot=current;
 }catch(e){toast('Falha ao sincronizar carteira: '+e.message);}
}
async function migrateLocalToCloud(){
 if(!cloudMode||!supabaseClient){toast('Entre na conta da equipe antes de migrar.');return;}
 if(!canWrite()){toast('Seu perfil não permite importar dados.');return;}
 if(!confirm('Enviar '+leads.length+' leads deste navegador para a carteira compartilhada? Registros com o mesmo ID serão atualizados.'))return;
 try{await pushLeadsToCloud(leads);cloudSnapshot=new Map(leads.map(x=>[String(x.id),JSON.stringify(x)]));toast('Carteira enviada para a nuvem.');}catch(e){toast('Falha na migração: '+e.message);}
}
function subscribeCloudChanges(){
 if(!cloudMode||!supabaseClient)return;
 if(cloudRealtime)supabaseClient.removeChannel(cloudRealtime);
 let refreshTimer=null;
 cloudRealtime=supabaseClient.channel('bfs-prospect-shared')
  .on('postgres_changes',{event:'*',schema:'public',table:'leads'},()=>{clearTimeout(refreshTimer);refreshTimer=setTimeout(refreshCloudLeads,500);})
  .on('postgres_changes',{event:'*',schema:'public',table:'profiles'},()=>{refreshTeamProfiles();})
  .on('postgres_changes',{event:'*',schema:'public',table:'market_signals'},()=>{refreshCloudSignals();})
  .on('postgres_changes',{event:'*',schema:'public',table:'linkedin_contacts'},()=>{if(typeof refreshLinkedInData==='function')refreshLinkedInData();})
  .on('postgres_changes',{event:'*',schema:'public',table:'linkedin_activities'},()=>{if(typeof refreshLinkedInData==='function')refreshLinkedInData();})
  .on('postgres_changes',{event:'*',schema:'public',table:'announcements'},()=>{if(document.getElementById('page-announcements')&&!document.getElementById('page-announcements').classList.contains('hidden'))loadAnnouncements().catch(e=>announcementStatus(e.message,true));})
  .subscribe();
}
async function refreshCloudLeads(){
 if(!cloudMode||!supabaseClient)return;
 const {data,error}=await supabaseClient.from('leads').select('id,data,updated_at').order('updated_at',{ascending:false});
 if(error){toast('Falha ao atualizar carteira: '+error.message);return;}
 leads=(data||[]).map(r=>normalizeLeadData(r.data));cloudSnapshot=new Map(leads.map(x=>[String(x.id),JSON.stringify(x)]));
 localStorage.setItem('bfsprospect_leads',JSON.stringify(leads));render();
}
async function refreshCloudSignals(){
 if(!cloudMode||!supabaseClient)return;
 const {data,error}=await supabaseClient.from('market_signals').select('id,data,created_at').order('created_at',{ascending:false}).limit(100);
 if(!error){cloudSignals=(data||[]).map(x=>x.data).filter(Boolean);localStorage.setItem(BFS_RADAR_LOCAL_KEY,JSON.stringify(cloudSignals));renderSavedSignals();}
}
function save(){localStorage.setItem('bfsprospect_leads',JSON.stringify(leads));queueCloudSync();}
function go(page){
 if(page==='profiles'&&!cloudMode){toast('A aba Perfis está em modo demonstrativo. Configure o banco e entre para gerenciar usuários reais.');}
 document.querySelectorAll('[id^="page-"]').forEach(x=>x.classList.add('hidden'));
 const target=document.getElementById('page-'+page);if(target)target.classList.remove('hidden');
 document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
  const labels={dashboard:'Visão geral',leads:'Base de empresas',search:'Pesquisar empresas',radar:'Radar de oportunidades',announcements:'Avisos',linkedin:'AT Connect · LinkedIn',chat:'Pessoas e chat',assistant:'Assistente AT',pipeline:'Funil comercial',reports:'Relatórios',import:'Importar / Exportar',settings:'Configurações',profiles:'Perfis'};
 const crumb=document.getElementById('crumb');if(crumb)crumb.textContent=labels[page]||page;
 render();if(page==='profiles')renderProfiles();if(page==='radar')renderSavedSignals();if(page==='announcements')loadAnnouncements().catch(err=>announcementStatus(err.message,true));if(page==='linkedin'){renderLinkedIn();refreshLinkedInData().catch(err=>setLinkedInStatus(err.message,true));}if(page==='assistant'){atAssistantUpdateRole();atAssistantSetStatus(cloudMode?'Conectado · '+roleLabel(cloudRole):'Entre para ativar',!cloudMode);}
}
function render(){renderStats();renderLeads();renderPriority();renderSegments();renderPipeline();renderReports();renderFollowups();renderRecentActivity();renderSavedSignals();}
function renderFollowups(){
 const el=document.getElementById('followups');if(!el)return;
 const list=leads.filter(x=>x.dataRetorno).sort((a,b)=>String(a.dataRetorno).localeCompare(String(b.dataRetorno))).slice(0,8);
 el.innerHTML=list.length?list.map(x=>`<div class="followup-item"><div><b>${esc(x.empresa)}</b><div class="muted">${esc(x.proximaAcao||'Retornar contato')} · ${esc(x.responsavelInterno||'Sem responsável')}</div></div><div class="pill ${x.dataRetorno<new Date().toISOString().slice(0,10)?'amber':'green'}">${esc(x.dataRetorno)}</div><button class="btn small" onclick="${canWrite()?'editLead':'viewLead'}('${esc(x.id)}')">Abrir</button></div>`).join(''):'<div class="empty">Nenhum retorno agendado. Registre uma próxima ação em cada lead.</div>';
}
function renderRecentActivity(){
 const el=document.getElementById('recent');if(!el)return;
 const items=[];leads.forEach(l=>(l.historico||[]).forEach(h=>items.push({empresa:l.empresa,...h})));
 items.sort((a,b)=>new Date(b.when||b.date||0)-new Date(a.when||a.date||0));
 el.innerHTML=items.length?items.slice(0,7).map(a=>`<div class="activity-line"><b>${esc(a.empresa)}</b><div class="muted">${esc(a.text||a.description||'Atividade registrada')} · ${esc(a.by||'Equipe')} · ${esc(a.when?new Date(a.when).toLocaleString('pt-BR'):'')}</div></div>`).join(''):'<span class="muted">Nenhuma atividade registrada ainda.</span>';
}
function computeLeadScore(lead){
 const reasons=[];let score=30;
 if(['Shopping centers','Construtoras','Supermercados','Restaurantes e franquias','Logística'].includes(lead.segmento)){score+=18;reasons.push('Segmento com aderência provável aos serviços de engenharia');}
 if(lead.site){score+=8;reasons.push('Site institucional disponível para validação');}
 if(lead.telefone||lead.email){score+=10;reasons.push('Contato comercial público cadastrado');}
 if(lead.cnpj){score+=8;reasons.push('CNPJ informado para validação cadastral');}
 if(lead.validacaoContato==='Confirmado em fonte pública'){score+=10;reasons.push('Contato confirmado em fonte pública');}
 if(/expans|obra|constru|inaugur|nova unidade|reforma|amplia/i.test((lead.oportunidade||'')+' '+(lead.motivoSinal||''))){score+=18;reasons.push('Indício de obra, expansão ou nova unidade');}
 if(lead.fonteUrl||lead.fonte){score+=5;reasons.push('Origem da informação registrada');}
 if(lead.unidades&&Number(lead.unidades)>1){score+=8;reasons.push('Mais de uma unidade informada');}
 if(lead.status==='Em negociação'||lead.status==='Proposta enviada'){score+=5;reasons.push('Relacionamento comercial em andamento');}
 score=Math.min(100,score);
 return {score,reasons,label:score>=85?'A — Prioridade alta':score>=65?'B — Prioridade média':score>=40?'C — Nutrir':'D — Baixa prioridade',disclaimer:'Regra heurística de triagem; não é probabilidade de contratação.'};
}
function showScoreReasons(lead){const info=computeLeadScore(lead);return info.reasons.join(' · ')||info.disclaimer;}
function scoreLeadNow(){
 if(!canWrite()){toast('Seu perfil não permite alterar leads.');return;}
 const obj={};['segmento','site','telefone','email','cnpj','oportunidade','fonte','dataRetorno','status','validacaoContato','unidades'].forEach(k=>obj[k]=document.getElementById(k)?.value||'');
 const result=computeLeadScore(obj);document.getElementById('score').value=result.score;
 toast(result.label+' · '+result.score+' pontos. '+result.disclaimer);
}
function renderSavedSignals(){
 const el=document.getElementById('savedSignals');if(!el)return;
 const items=cloudMode?cloudSignals:(()=>{try{return JSON.parse(localStorage.getItem(BFS_RADAR_LOCAL_KEY)||'[]')}catch(e){return []}})();
 el.innerHTML=items.length?items.slice(0,12).map(x=>`<div class="signal-item"><div><b>${esc(x.title||x.empresa||'Sinal de mercado')}</b><div class="muted">${esc(x.domain||x.source||'Fonte pública')} · ${esc(x.seenDate||'Data não informada')} · ${esc(x.confidence||'Validar na matéria original')}</div></div><a class="source-link" href="${safeHttpUrl(x.url)}" target="_blank" rel="noopener noreferrer">Abrir fonte ↗</a></div>`).join(''):'<div class="empty">Nenhum sinal salvo. Pesquise notícias no Radar e salve os sinais relevantes.</div>';
}
function setRadarStatus(message,type=''){const el=document.getElementById('radarStatus');if(el){el.textContent=message;el.className='search-status'+(type?' '+type:'');}}
async function runRadarSearch(){
 if(radarBusy)return;
 const worker=getSearchWorkerUrl();if(!worker){setRadarStatus('Configure o endereço do Cloudflare Worker na aba Pesquisar empresas.', 'error');return;}
 const segment=document.getElementById('radarSegment').value;
 const city=document.getElementById('radarCity').value.trim();
 const query=document.getElementById('radarQuery').value.trim();
 const btn=document.getElementById('btnRadar');radarBusy=true;btn.disabled=true;btn.textContent='BUSCANDO...';setRadarStatus('Consultando notícias públicas dos últimos 30 dias...');
 try{
  const params=new URLSearchParams({segment,city,query,limit:'30'});
  const response=await fetch(worker+'/radar?'+params.toString(),{headers:{'Accept':'application/json'},cache:'no-store'});
  const data=await response.json().catch(()=>({error:'Resposta inválida do Worker.'}));
  if(!response.ok||!data.ok)throw new Error(data.error||('HTTP '+response.status));
  radarResults=data.articles||[];renderRadarResults();
  document.getElementById('radarCount').textContent=radarResults.length+' notícia(s) encontradas · janela: '+(data.timespan||'30d');
  setRadarStatus(data.message||'Busca concluída.',radarResults.length?'success':'');
 }catch(e){setRadarStatus('Falha ao consultar Radar: '+e.message,'error');}
 finally{radarBusy=false;btn.disabled=false;btn.textContent='◉ BUSCAR SINAIS DE MERCADO';}
}
function safeHttpUrl(raw){try{const u=new URL(String(raw||''));return ['http:','https:'].includes(u.protocol)?u.href:'#';}catch(e){return '#';}}
function renderRadarResults(){
 const el=document.getElementById('radarResults');if(!el)return;
 el.innerHTML=radarResults.length?radarResults.map((x,i)=>`<article class="signal-item"><div><b>${esc(x.title)}</b><div class="muted">${esc(x.domain||'Fonte pública')} · ${esc(x.seenDate||'Data não informada')} · ${esc(x.source||'GDELT')}</div><div class="muted">${esc(x.confidence||'Sinal de mercado; confirmar na fonte original')}</div></div><div class="actions"><a class="btn small" href="${safeHttpUrl(x.url)}" target="_blank" rel="noopener noreferrer">Abrir notícia ↗</a><button class="btn small" ${canWrite()?'':'disabled'} onclick="createLeadFromSignal(${i})">Criar lead</button><button class="btn small primary" ${canWrite()?'':'disabled'} onclick="saveRadarSignal(${i})">Salvar sinal</button></div></article>`).join(''):'<div class="empty">Nenhum resultado disponível. Amplie os termos ou tente mais tarde.</div>';
}
async function saveRadarSignal(index){
 if(!canWrite()){toast('Seu perfil é somente consulta.');return;}
 const signal=radarResults[index];if(!signal)return;
 const id='signal_'+(await hashString(signal.url||signal.title));
 const saved={...signal,id,savedAt:new Date().toISOString(),segment:document.getElementById('radarSegment').value,city:document.getElementById('radarCity').value.trim()};
 if(cloudSignals.some(x=>x.id===id)){toast('Este sinal já foi salvo.');return;}
 cloudSignals.unshift(saved);localStorage.setItem(BFS_RADAR_LOCAL_KEY,JSON.stringify(cloudSignals));
 if(cloudMode){
  const {error}=await supabaseClient.from('market_signals').insert({id,data:saved,created_by:cloudUser.id});
  if(error&&error.code!=='23505'){toast('Sinal salvo neste navegador, mas houve erro na nuvem: '+error.message);}
 }
 renderSavedSignals();toast('Sinal de mercado salvo. Valide a matéria antes de abordar a empresa.');
}
async function persistCloudSignals(){
 if(!cloudMode||!supabaseClient||!cloudUser)return;
 let failures=0;
 for(const signal of cloudSignals){
  const id=String(signal.id||('signal_'+(await hashString(signal.url||signal.title||JSON.stringify(signal)))));
  signal.id=id;
  const {error}=await supabaseClient.from('market_signals').insert({id,data:signal,created_by:cloudUser.id});
  if(error&&error.code!=='23505')failures++;
 }
 localStorage.setItem(BFS_RADAR_LOCAL_KEY,JSON.stringify(cloudSignals));
 if(failures)toast(failures+' sinal(is) não puderam ser sincronizados com a nuvem.');
 else await refreshCloudSignals();
}
async function hashString(value){
 const bytes=new TextEncoder().encode(String(value));
 if(window.crypto?.subtle){const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest)).slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');}
 return Array.from(bytes).reduce((a,b)=>((a*31+b)>>>0).toString(16),'').slice(0,20);
}
function clearRadar(){radarResults=[];renderRadarResults();document.getElementById('radarCount').textContent='Resultados limpos.';setRadarStatus('Os resultados temporários foram limpos. Sinais já salvos permanecem na carteira.');}
function createLeadFromSignal(index){
 if(!canWrite()){toast('Seu perfil não permite cadastrar leads.');return;}
 const s=radarResults[index];if(!s)return;
 const lead={id:'radar_'+Date.now()+'_'+index,empresa:s.title,segmento:document.getElementById('radarSegment').value==='all'?'Outros':document.getElementById('radarSegment').value,cidade:document.getElementById('radarCity').value.trim(),estado:'',score:65,status:'Nova oportunidade',validacaoContato:'Pendente de validação',site:'',telefone:'',email:'',contato:'',responsavelInterno:cloudProfile?.full_name||'',fonte:'Notícia pública — GDELT',fonteUrl:s.url,oportunidade:'Sinal de mercado: '+s.title+' (validar a matéria e identificar a empresa citada antes de prospecção).',motivoSinal:s.confidence,observacoes:'Esta notícia é um indício, não confirmação de contratação. Verificar matéria original, empresa, data e aderência aos serviços do AT PROSPECT.',historico:[{when:new Date().toISOString(),text:'Lead criado a partir de sinal de notícia pública.',by:cloudProfile?.full_name||'Equipe AT PROSPECT'}],created:Date.now()};
 const scoreInfo=computeLeadScore(lead);lead.score=scoreInfo.score;lead.score_motivos=scoreInfo.reasons;lead.score_aviso=scoreInfo.disclaimer;leads.push(lead);save();render();toast('Lead provisório adicionado. Confirme a empresa e o conteúdo da notícia.');
}
function renderRecentActivity(){
 const el=document.getElementById('recent');if(!el)return;
 const items=[];leads.forEach(l=>(l.historico||[]).forEach(h=>items.push({empresa:l.empresa,...h})));
 items.sort((a,b)=>new Date(b.when||b.date||0)-new Date(a.when||a.date||0));
 el.innerHTML=items.length?items.slice(0,7).map(a=>`<div class="activity-line"><b>${esc(a.empresa)}</b><div class="muted">${esc(a.text||a.description||'Atividade registrada')} · ${esc(a.by||'Equipe')} · ${esc(a.when?new Date(a.when).toLocaleString('pt-BR'):'')}</div></div>`).join(''):'<span class="muted">Nenhuma atividade registrada ainda.</span>';
}
function openLead(){
 if(!canWrite()){toast('Seu perfil é somente consulta.');return;}
 _bfsOriginalOpenLead();
 const a=document.getElementById('responsavelInterno');if(a&&cloudProfile&&!a.value)a.value=cloudProfile.full_name||'';
 const hp=document.getElementById('leadHistoryPreview');if(hp)hp.textContent='Nenhuma atividade registrada para este lead.';
 const btn=document.getElementById('scoreAutoBtn');if(btn)btn.disabled=!canWrite();
}
function editLead(id){
 if(!canWrite()){toast('Seu perfil é somente consulta.');return;}
 _bfsOriginalEditLead(id);const x=leads.find(y=>String(y.id)===String(id));if(!x)return;
 ['responsavelInterno','proximaAcao','dataRetorno','registroAtividade','unidades','validacaoContato','dataVerificacao','cnpj'].forEach(k=>{const e=document.getElementById(k);if(e)e.value=k==='registroAtividade'?'':(x[k]||'');});
 const hp=document.getElementById('leadHistoryPreview');if(hp){const history=Array.isArray(x.historico)?x.historico:[];hp.innerHTML=history.length?history.slice().reverse().map(h=>`<div class="history-line"><b>${esc(h.by||'Equipe AT PROSPECT')}</b> · <span>${esc(h.when?new Date(h.when).toLocaleString('pt-BR'):'')}</span><div>${esc(h.text||'Atividade registrada')}</div></div>`).join(''):'Nenhuma atividade registrada para este lead.';}
}
document.getElementById('leadform').onsubmit=function(e){
 e.preventDefault();if(!canWrite()){toast('Seu perfil é somente consulta.');return;}
 const id=document.getElementById('editid').value,old=leads.find(x=>String(x.id)===String(id))||{};
 const x={...old,id:id||('lead_'+Date.now()),created:old.created||Date.now()};
 ['empresa','segmento','cidade','estado','site','cnpj','telefone','whatsapp','email','contato','score','status','fonte','oportunidade','observacoes','responsavelInterno','proximaAcao','dataRetorno','unidades','validacaoContato','dataVerificacao'].forEach(k=>{const el=document.getElementById(k);if(el)x[k]=el.value.trim();});
 x.score=Math.max(0,Math.min(100,Number(x.score)||0));x.historico=Array.isArray(old.historico)?[...old.historico]:[];const scoreInfo=computeLeadScore(x);x.score_motivos=scoreInfo.reasons;x.score_aviso=scoreInfo.disclaimer+(Number(x.score)!==scoreInfo.score?' Pontuação ajustada manualmente para '+Number(x.score)+'.':'');
 const actor=cloudProfile?.full_name||cloudUser?.email||'Equipe AT PROSPECT';
 x.historico.push({when:new Date().toISOString(),text:id?'Dados cadastrais/comerciais atualizados.':'Lead cadastrado na carteira.',by:actor});
 const note=document.getElementById('registroAtividade')?.value.trim();
 if(note)x.historico.push({when:new Date().toISOString(),text:note,by:actor});
 x.updatedAt=new Date().toISOString();x.updatedBy=cloudProfile?.full_name||'Modo local';
 if(id)leads=leads.map(y=>String(y.id)===String(id)?x:y);else leads.push(x);
 save();closeModal();render();toast(id?'Empresa atualizada e atividade registrada.':'Empresa cadastrada.');
};
function delLead(id){
 if(!canWrite()){toast('Seu perfil é somente consulta.');return;}
 if(confirm('Excluir esta empresa da carteira compartilhada?')){leads=leads.filter(x=>String(x.id)!==String(id));save();render();toast('Empresa excluída.');}
}
function changeStatus(id,status){
 if(!canWrite()){toast('Seu perfil é somente consulta.');return;}
 const x=leads.find(y=>String(y.id)===String(id));if(x){x.status=status;x.historico=x.historico||[];x.historico.push({when:new Date().toISOString(),text:'Etapa alterada para '+status,by:cloudProfile?.full_name||'Equipe AT PROSPECT'});save();render();toast('Etapa comercial atualizada.');}
}
function saveSelectedSearchResults(){
 if(!canWrite()){toast('Seu perfil é somente consulta.');return;}
 const chosen=searchResults.filter(x=>x.checked);if(!chosen.length){toast('Selecione pelo menos uma empresa.');return;}
 let added=0,duplicates=0;
 chosen.forEach(r=>{
  const exists=leads.some(x=>(r.id&&x.osmId===r.id)||(normText(x.empresa)===normText(r.empresa)&&normText(x.cidade)===normText(r.cidade)&&String(x.estado||'').toUpperCase()===String(r.estado||'').toUpperCase()));
  if(exists){duplicates++;return;}
  const draft={id:'osm_'+String(r.id||Date.now()+Math.random()).replace(/[^a-zA-Z0-9_-]/g,'_'),osmId:r.id,empresa:r.empresa,cnpj:'',segmento:r.segmento||'Outros',validacaoContato:'Pendente de validação',unidades:'',cidade:r.cidade,estado:r.estado,score:Number(r.score)||50,status:'Nova oportunidade',site:r.site||'',telefone:r.telefone||'',whatsapp:'',email:r.email||'',contato:'',fonte:'OpenStreetMap — '+r.pagina,fonteUrl:r.pagina,oportunidade:'Estabelecimento identificado em mapa público. Avaliar aderência ao portfólio da AT PROSPECT e validar sinais de obra, expansão ou novas unidades.',observacoes:'Dados do OpenStreetMap; CNPJ não disponível nesta fonte. Contatos devem ser verificados.',historico:[{when:new Date().toISOString(),text:'Empresa adicionada pela pesquisa OpenStreetMap.',by:cloudProfile?.full_name||'Equipe AT PROSPECT'}],created:Date.now()};
  const scored=computeLeadScore(draft);draft.score=scored.score;draft.score_motivos=scored.reasons;draft.score_aviso=scored.disclaimer;leads.push(draft);added++;
 });
 save();render();toast(added+' leads adicionados · '+duplicates+' duplicados ignorados.');setSearchStatus(added+' leads adicionados. O score é uma triagem heurística; valide os contatos. '+duplicates+' duplicados ignorados.','success');
}
function renderLeads(){
 const query=(document.getElementById('q')?.value||'').toLowerCase(),segment=(document.getElementById('fsegment')?.value||''),status=(document.getElementById('fstatus')?.value||'');
 const rows=leads.filter(x=>[x.empresa,x.cidade,x.estado,x.contato,x.responsavelInterno].join(' ').toLowerCase().includes(query)&&(!segment||x.segmento===segment)&&(!status||x.status===status)).sort((a,b)=>(Number(b.score)||0)-(Number(a.score)||0));
 const body=document.getElementById('leadrows');if(!body)return;
 body.innerHTML=rows.map(x=>{
  const actions=canWrite()?`<button class="iconbtn" title="Editar" onclick="editLead('${esc(x.id)}')">✎</button><button class="iconbtn" title="Excluir" onclick="delLead('${esc(x.id)}')">×</button>`:`<button class="iconbtn" title="Visualizar" onclick="viewLead('${esc(x.id)}')">◉</button>`;
  const contact=x.whatsapp?`<a target="_blank" rel="noopener" href="https://wa.me/${String(x.whatsapp).replace(/\D/g,'')}">WhatsApp ↗</a>`:x.email?`<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>`:x.telefone?esc(x.telefone):'<span class="muted">Pendente</span>';
  return `<tr><td><div class="company">${esc(x.empresa)}</div><div class="muted">${esc(x.cnpj?'CNPJ '+x.cnpj:(x.contato||'Responsável não identificado'))}</div><div class="muted">Contato: ${esc(x.validacaoContato||'Pendente de validação')}${x.dataVerificacao?' · Verificado em '+esc(x.dataVerificacao):''}</div></td><td>${esc(x.segmento||'Outros')}</td><td>${esc([x.cidade,x.estado].filter(Boolean).join(' / ')||'—')}</td><td><span class="pill ${scoreClass(Number(x.score)||0)}" title="${esc((x.score_motivos||computeLeadScore(x).reasons).join(' · '))}">${Number(x.score)||0} pontos</span><div class="muted">${esc(computeLeadScore(x).label)}</div></td><td><span class="pill">${esc(x.status||'Nova oportunidade')}</span></td><td>${contact}</td><td><div class="rowactions">${actions}</div></td></tr>`;
 }).join('');
 document.getElementById('leadempty')?.classList.toggle('hidden',rows.length>0);
}
function viewLead(id){
 const x=leads.find(y=>String(y.id)===String(id));if(!x)return;
 const source=safeHttpUrl(x.fonteUrl||'');
 const history=Array.isArray(x.historico)?x.historico:[];
 const rows=[['Empresa',x.empresa],['Segmento',x.segmento],['Localização',[x.cidade,x.estado].filter(Boolean).join(' / ')],['CNPJ',x.cnpj],['Site',x.site],['Telefone',x.telefone],['WhatsApp',x.whatsapp],['E-mail',x.email],['Responsável/setor',x.contato],['Responsável interno',x.responsavelInterno],['Validação do contato',x.validacaoContato],['Última verificação',x.dataVerificacao],['Status',x.status],['Próxima ação',x.proximaAcao],['Data de retorno',x.dataRetorno],['Unidades',x.unidades],['Prioridade',String(x.score||0)+' pontos'],['Motivos do score',(x.score_motivos||computeLeadScore(x).reasons).join(' · ')],['Oportunidade',x.oportunidade],['Observações',x.observacoes]];
 document.getElementById('viewLeadTitle').textContent=x.empresa||'Visualizar empresa';
 document.getElementById('viewLeadContent').innerHTML=`<div class="formgrid">${rows.filter(r=>r[1]).map(r=>`<div class="formfield"><label>${esc(r[0])}</label><div>${esc(r[1])}</div></div>`).join('')}<div class="formfield full"><label>Fonte</label><div>${esc(x.fonte||'Não informada')} ${source!=='#'?`· <a class="source-link" href="${source}" target="_blank" rel="noopener noreferrer">Abrir fonte ↗</a>`:''}</div></div><div class="formfield full"><label>Histórico de atividades</label><div class="history-preview">${history.length?history.slice().reverse().map(h=>`<div class="history-line"><b>${esc(h.by||'Equipe')}</b> · ${esc(h.when?new Date(h.when).toLocaleString('pt-BR'):'')}<div>${esc(h.text||'Atividade registrada')}</div></div>`).join(''):'Nenhuma atividade registrada.'}</div></div></div>`;
 document.getElementById('viewModal').classList.remove('hidden');
}
function closeViewLead(){document.getElementById('viewModal')?.classList.add('hidden');}

function renderPriority(){
 const el=document.getElementById('priority');if(!el)return;const a=[...leads].sort((x,y)=>(y.score||0)-(x.score||0)).slice(0,6);
 el.innerHTML=a.length?a.map(x=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #f0f0f2"><div><b>${esc(x.empresa)}</b><div class="muted">${esc(x.segmento)} · ${esc(x.estado||'Brasil')}</div></div><span class="pill ${scoreClass(+x.score)}" title="${esc((x.score_motivos||computeLeadScore(x).reasons).join(' · '))}">${x.score} pts</span></div>`).join(''):'<div class="empty">Cadastre empresas para visualizar prioridades.</div>';
}
function renderPipeline(){
 const el=document.getElementById('pipeline');if(!el)return;
 el.innerHTML=stages.map(stage=>{const group=leads.filter(x=>x.status===stage);return `<div class="stage"><div class="stagehead">${esc(stage)}<span>${group.length}</span></div>${group.map(x=>`<div class="leadcard"><b>${esc(x.empresa)}</b><small>${esc(x.segmento)} · ${Number(x.score)||0} pts</small><select class="field" style="width:100%;min-width:0;margin-top:9px;padding:6px;font-size:11px" ${canWrite()?'':'disabled'} onchange="changeStatus('${esc(x.id)}',this.value)">${stages.concat(['Sem interesse']).map(s=>`<option ${s===x.status?'selected':''}>${esc(s)}</option>`).join('')}</select></div>`).join('')||'<div class="muted">Sem oportunidades</div>'}</div>`;}).join('');
}
function renderStats(){
 document.getElementById('s-total').textContent=leads.length;
 document.getElementById('s-high').textContent=leads.filter(x=>+x.score>=85).length;
 document.getElementById('s-neg').textContent=leads.filter(x=>['Em negociação','Proposta enviada'].includes(x.status)).length;
 document.getElementById('s-won').textContent=leads.filter(x=>x.status==='Cliente convertido').length;
 const cap=document.getElementById('storageCaption');if(cap)cap.textContent=cloudMode?'Carteira compartilhada com a equipe':'Na sua base local';
}
function renderReports(){
 const converted=leads.filter(x=>x.status==='Cliente convertido').length;
 document.getElementById('r-conv').textContent=(leads.length?Math.round(converted/leads.length*100):0)+'%';
 document.getElementById('r-contact').textContent=leads.filter(x=>x.telefone||x.whatsapp||x.email).length;
 document.getElementById('r-score').textContent=leads.length?Math.round(leads.reduce((a,x)=>a+(Number(x.score)||0),0)/leads.length):0;
 document.getElementById('r-pending').textContent=leads.filter(x=>!x.telefone&&!x.whatsapp&&!x.email).length;
 const stageEl=document.getElementById('reportstages');if(stageEl)stageEl.innerHTML=stages.concat('Sem interesse').map(stage=>{const n=leads.filter(x=>x.status===stage).length;return `<div class="barline"><span>${esc(stage)}</span><div class="track"><div class="fill" style="width:${leads.length?n/leads.length*100:0}%"></div></div><b>${n}</b></div>`}).join('');
 const today=new Date().toISOString().slice(0,10);
 const values={'r-high':leads.filter(x=>Number(x.score)>=85).length,'r-overdue':leads.filter(x=>x.dataRetorno&&x.dataRetorno<today&&!['Cliente convertido','Sem interesse'].includes(x.status)).length,'r-verified':leads.filter(x=>x.validacaoContato==='Confirmado em fonte pública').length,'r-signals':cloudSignals.length};
 Object.entries(values).forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.textContent=value;});
 const ownerEl=document.getElementById('ownerReport');
 if(ownerEl){
  const groups=new Map();
  leads.forEach(x=>{const name=(x.responsavelInterno||'Não atribuído').trim()||'Não atribuído';if(!groups.has(name))groups.set(name,{name,total:0,contacts:0,proposals:0,converted:0,overdue:0});const g=groups.get(name);g.total++;if(['Contato realizado','Em negociação','Proposta enviada','Cliente convertido'].includes(x.status))g.contacts++;if(x.status==='Proposta enviada')g.proposals++;if(x.status==='Cliente convertido')g.converted++;if(x.dataRetorno&&x.dataRetorno<today&&!['Cliente convertido','Sem interesse'].includes(x.status))g.overdue++;});
  const rows=[...groups.values()].sort((a,b)=>b.converted-a.converted||b.proposals-a.proposals||b.total-a.total);
  ownerEl.innerHTML=rows.length?rows.map(x=>`<tr><td><b>${esc(x.name)}</b></td><td>${x.total}</td><td>${x.contacts}</td><td>${x.proposals}</td><td>${x.converted}</td><td>${x.overdue}</td></tr>`).join(''):'<tr><td colspan="6" class="empty">Sem dados de responsáveis.</td></tr>';
 }
}
function enterLocalDemo(){cloudMode=false;cloudUser=null;cloudProfile=null;cloudRole='admin';cloudReady=true;showApp();updateCloudChrome();render();renderProfiles();toast('Demonstração local ativada. Os dados ficam somente neste navegador.');}
function setWriteButtons(){
 const disabled=!canWrite();
 ['btnSearch','btnRadar'].forEach(id=>{const el=document.getElementById(id);if(el)el.disabled=disabled;});
}
function exportCSV(){
 const keys=['empresa','cnpj','segmento','cidade','estado','site','telefone','whatsapp','email','contato','validacaoContato','dataVerificacao','unidades','score','score_motivos','status','responsavelInterno','proximaAcao','dataRetorno','oportunidade','fonte','fonteUrl','observacoes','historico'];
 const value=(lead,key)=>key==='score_motivos'||key==='historico'?JSON.stringify(lead[key]||[]):(lead[key]??'');
 const csv='\ufeff'+keys.join(';')+'\r\n'+leads.map(x=>keys.map(k=>csvCell(value(x,k))).join(';')).join('\r\n');
 download('bfs_prospect_leads.csv',csv,'text/csv;charset=utf-8');
}
function backup(){download('bfs_prospect_backup.json',JSON.stringify({leads,signals:cloudSignals,exportedAt:new Date().toISOString()},null,2),'application/json');}
async function restoreBackup(ev){
 const file=ev.target?.files?.[0];if(!file)return;
 const reader=new FileReader();
 reader.onload=async()=>{
  try{
   const parsed=JSON.parse(reader.result);const list=Array.isArray(parsed)?parsed:parsed.leads;
   if(!Array.isArray(list))throw new Error('Formato inválido.');
   if(!confirm('Substituir a carteira atual por '+list.length+' registros?'))return;
   leads=list.map(normalizeLeadData);
   if(!Array.isArray(parsed)&&Array.isArray(parsed.signals)){
    cloudSignals=parsed.signals.map((x,i)=>({...x,id:x.id||('signal_restore_'+i)}));
    localStorage.setItem(BFS_RADAR_LOCAL_KEY,JSON.stringify(cloudSignals));
   }
   save();render();
   if(cloudMode&&Array.isArray(parsed.signals))await persistCloudSignals();
   if(!Array.isArray(parsed)&&Array.isArray(parsed.linkedinContacts))await restoreLinkedInBackupData(parsed);
   toast('Backup restaurado.');
  }catch(e){toast('Não foi possível restaurar: '+e.message);}
  finally{ev.target.value='';}
 };
 reader.readAsText(file);
}
function importCSV(){
 if(!canWrite()){toast('Seu perfil é somente consulta.');return;}
 const file=document.getElementById('csvfile')?.files?.[0];if(!file){toast('Selecione um CSV primeiro.');return;}
 const headerMap={responsavelinterno:'responsavelInterno',proximaacao:'proximaAcao',dataretorno:'dataRetorno',validacaocontato:'validacaoContato',dataverificacao:'dataVerificacao',fonteurl:'fonteUrl',score_motivos:'score_motivos',historico:'historico'};
 const parseArray=(value)=>{if(!value)return [];try{const v=JSON.parse(value);return Array.isArray(v)?v:[];}catch(e){return [];}};
 const reader=new FileReader();reader.onload=()=>{
  try{
   const rows=parseCSV(String(reader.result).replace(/^\ufeff/,''));
   const headers=(rows.shift()||[]).map(x=>{const k=x.trim().toLowerCase();return headerMap[k]||k;});
   let count=0;
   rows.forEach(row=>{
    const lead={id:'import_'+Date.now()+'_'+Math.random().toString(36).slice(2,7),created:Date.now(),status:'Nova oportunidade',historico:[],score_motivos:[]};
    headers.forEach((h,i)=>{const value=row[i]||'';if(h==='historico'||h==='score_motivos')lead[h]=parseArray(value);else lead[h]=value;});
    if(lead.empresa){lead.score=Math.max(0,Math.min(100,Number(lead.score)||50));lead.unidades=lead.unidades?Number(lead.unidades):'';leads.push(normalizeLeadData(lead));count++;}
   });
   save();render();toast(count+' empresas importadas.');
  }catch(e){toast('Falha ao importar CSV: '+e.message);}
  finally{document.getElementById('csvfile').value='';}
 };
 reader.readAsText(file,'UTF-8');
}
function clearData(){if(cloudMode){toast('A limpeza em massa da carteira compartilhada foi bloqueada para evitar apagar os dados da equipe. Exclua registros individualmente após confirmar.');return;}if(!canAdmin()){toast('Somente o administrador pode apagar dados locais.');return;}if(confirm('Apagar todos os leads deste navegador?')){leads=[];save();render();toast('Carteira local limpa.');}}
function applyReadOnlyState(){
 const writeBlocked=cloudMode&&!canWrite();
 document.querySelectorAll('#page-leads .actions .btn.primary,#page-dashboard .actions .btn.primary,[onclick="saveSelectedSearchResults()"],[onclick="importCSV()"],[onclick="migrateLocalToCloud()"],[onclick="clearData()"]')
 .forEach(el=>{if(writeBlocked||(!cloudMode&&cloudRole==='consulta'))el.disabled=true;});
}
// Renderiza após inicializar o estado local; inicia o login depois que a página carregar.
loadSearchWorkerConfig();
renderProfiles();
render();
window.addEventListener('load',()=>setTimeout(initBfsCloud,50));
