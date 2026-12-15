/* =============================================================================
   AT PROSPECT V9 — CAMADA DE INTERFACE (at-app.js)
   -----------------------------------------------------------------------------
   Este arquivo NÃO contém regras de negócio. Toda a lógica de dados, Supabase,
   pontuação, pesquisa, chat e assistente continua em at-core.js / at-crm.js /
   at-assistant.js / chat-v7.js / chat-v8.js / export-v7.js, exatamente como
   antes. Este arquivo só adiciona comportamento visual: tema, menu, atalhos de
   teclado, paleta de comandos, ajuda contextual, e melhorias na tabela de
   empresas e no funil (seleção em massa, ordenação, arrastar-e-soltar).
   Ele é carregado por último, de propósito, e reaproveita as funções globais
   que já existem (go, render, renderLeads, canWrite, currentRole, esc, etc.),
   seguindo o mesmo padrão que o próprio projeto já usa em chat-v8.js.
   ========================================================================== */
(function(){
"use strict";
const AT = window.AT = window.AT || {};
const $  = (sel, root) => (root||document).querySelector(sel);
const $$ = (sel, root) => Array.prototype.slice.call((root||document).querySelectorAll(sel));
function on(el, ev, fn){ if(el) el.addEventListener(ev, fn); }
function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
function todayStr(){ return new Date().toISOString().slice(0,10); }
function safe(fn){ return function(){ try{ return fn.apply(this, arguments); }catch(e){ console.warn("AT PROSPECT:", e); } }; }

/* ==========================================================================
   1) AVISOS RÁPIDOS (toasts) — substitui o antigo aviso de canto único
   ========================================================================== */
const TOAST_OK   = /sucesso|salv[ao]|import|export|atualizad|cadastr|criad[ao]|conectad|envi|ativad|copiad|exclu[ií]d|restaurad/i;
const TOAST_ERR  = /erro|falha|n[ãa]o foi poss[íi]vel|inv[áa]lid|express?ou|j[áa] existe/i;
window.toast = safe(function(message, kind){
  const host = $("#atToasts"); if(!host) return;
  const text = String(message==null?"":message);
  const type = kind || (TOAST_ERR.test(text) ? "err" : TOAST_OK.test(text) ? "ok" : "info");
  const icon = type==="err" ? "i-alert" : type==="ok" ? "i-check-circle" : "i-info";
  const el = document.createElement("div");
  el.className = "toast-item " + type;
  el.setAttribute("role", type==="err" ? "alert" : "status");
  el.innerHTML = '<svg class="ic"><use href="#'+icon+'"/></svg><span class="msg"></span><button type="button" aria-label="Fechar aviso"><svg class="ic"><use href="#i-x"/></svg></button>';
  el.querySelector(".msg").textContent = text;
  el.querySelector("button").onclick = () => dismiss();
  host.appendChild(el);
  let done = false;
  function dismiss(){ if(done) return; done = true; el.classList.add("out"); setTimeout(()=>el.remove(), 220); }
  setTimeout(dismiss, type==="err" ? 6200 : 4200);
});

/* ==========================================================================
   2) APARÊNCIA — tema claro/escuro/automático, preto e branco, tamanho do texto
   ========================================================================== */
const html = document.documentElement;
function effectiveIsDark(pref){ return pref==="dark" || (pref==="auto" && matchMedia("(prefers-color-scheme: dark)").matches); }
AT.setTheme = safe(function(pref){
  lsSet("at_theme", pref);
  const dark = effectiveIsDark(pref);
  html.setAttribute("data-theme", dark ? "dark" : "light");
  html.setAttribute("data-theme-pref", pref);
  const mc = $('meta[name="theme-color"]'); if(mc) mc.setAttribute("content", dark ? "#0c0911" : "#6D28D9");
  $$("[data-theme-set]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themeSet===pref)));
  $$(".theme-card").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themeSet===pref)));
  $$("[data-at-theme-toggle] use").forEach(u => u.setAttribute("href", dark ? "#i-sun" : "#i-moon"));
});
AT.toggleTheme = safe(function(){
  const pref = lsGet("at_theme") || "auto";
  AT.setTheme(effectiveIsDark(pref) ? "light" : "dark");
});
AT.setMono = safe(function(on_){
  lsSet("at_mono", on_ ? "1" : "0");
  html.toggleAttribute("data-mono", !!on_);
  html.setAttribute("data-mono", on_ ? "1" : "0");
  if(!on_) html.removeAttribute("data-mono");
  const t = $("#monoToggle"); if(t) t.checked = !!on_;
});
AT.setFont = safe(function(size){
  lsSet("at_font", size);
  if(size==="normal") html.removeAttribute("data-font"); else html.setAttribute("data-font", size);
  $$("[data-font-set]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.fontSet===size)));
});
AT.requestNotifications = safe(function(){
  if(!("Notification" in window)){ toast("Seu navegador não aceita notificações."); return; }
  Notification.requestPermission().then(r=>{
    AT.syncNotifButton();
    toast(r==="granted" ? "Avisos de novas mensagens ativados." : "Avisos não ativados. Libere nas configurações do navegador.");
  });
});
AT.syncNotifButton = safe(function(){
  const b = $("#notifPermBtn"); if(!b || !("Notification" in window)) return;
  if(Notification.permission==="granted"){ b.textContent="Ativado"; b.disabled=true; }
  else if(Notification.permission==="denied"){ b.textContent="Bloqueado pelo navegador"; b.disabled=true; }
  else { b.textContent="Ativar"; b.disabled=false; }
});
function initAppearanceControls(){
  AT.setTheme(lsGet("at_theme") || "auto");
  AT.setMono((lsGet("at_mono")||"0")==="1");
  AT.setFont(lsGet("at_font") || "normal");
  on($("#monoToggle"),"change", e=>AT.setMono(e.target.checked));
  $$("[data-theme-set]").forEach(b => on(b,"click", ()=>AT.setTheme(b.dataset.themeSet)));
  $$(".theme-card").forEach(b => on(b,"click", ()=>AT.setTheme(b.dataset.themeSet)));
  $$("[data-font-set]").forEach(b => on(b,"click", ()=>AT.setFont(b.dataset.fontSet)));
  $$("[data-at-theme-toggle]").forEach(b => on(b,"click", AT.toggleTheme));
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", ()=>{ if((lsGet("at_theme")||"auto")==="auto") AT.setTheme("auto"); });
  AT.syncNotifButton();
}

/* ==========================================================================
   3) MODO DESENVOLVEDOR — oculto por padrão; só quem sabe o gesto o ativa
   ========================================================================== */
let devClicks = 0, devClickTimer = null;
AT.setDevMode = safe(function(on_){
  lsSet("at_dev", on_ ? "1" : "0");
  html.setAttribute("data-dev", on_ ? "1" : "0");
  $("#authDevTools")?.classList.toggle("hidden", !on_);
});
function devGesture(el){
  on(el, "click", ()=>{
    devClicks++;
    clearTimeout(devClickTimer);
    devClickTimer = setTimeout(()=>{ devClicks=0; }, 2500);
    if(devClicks>=5){
      devClicks=0;
      const now = (lsGet("at_dev")||"0")==="1";
      AT.setDevMode(!now);
      toast(now ? "Modo desenvolvedor desativado." : "Modo desenvolvedor ativado. Opções técnicas visíveis.");
    }
  });
}
function initDevMode(){
  AT.setDevMode((lsGet("at_dev")||"0")==="1");
  // Gesto discreto (5 cliques em ~2,5s) para ligar/desligar o modo desenvolvedor:
  // na tela de login (antes de entrar) e no rodapé do menu (já dentro do app).
  devGesture($("#sideVersion"));
  devGesture($(".auth-brand"));
}

/* ==========================================================================
   4) LAYOUT — menu lateral recolhível, menu móvel, barra inferior
   ========================================================================== */
function closeMobileNav(){ html.removeAttribute("data-nav-open"); $("#topMenu")?.setAttribute("aria-expanded","false"); }
function openMobileNav(){ html.setAttribute("data-nav-open","1"); $("#topMenu")?.setAttribute("aria-expanded","true"); }
function initLayout(){
  if((lsGet("at_side")||"0")==="1" && innerWidth>900) html.setAttribute("data-side","collapsed");
  on($("#sideCollapse"), "click", ()=>{
    const collapsed = html.getAttribute("data-side")==="collapsed";
    if(collapsed){ html.removeAttribute("data-side"); lsSet("at_side","0"); }
    else { html.setAttribute("data-side","collapsed"); lsSet("at_side","1"); }
  });
  on($("#topMenu"), "click", openMobileNav);
  on($("#sideBackdrop"), "click", closeMobileNav);
  on($("#sideVersion"), "click", ()=>{}); // (gesto do modo dev já ligado acima)
}

/* ==========================================================================
   5) NAVEGAÇÃO — grupos do menu, breadcrumb, barra inferior, rótulos
   ========================================================================== */
const PAGE_GROUP = {
  dashboard:"Início", search:"Prospectar", radar:"Prospectar", linkedin:"Prospectar",
  leads:"Carteira", pipeline:"Carteira",
  chat:"Equipe", announcements:"Equipe", assistant:"Equipe",
  reports:"Gestão", import:"Gestão", profiles:"Gestão", settings:"Gestão", help:"Gestão"
};
const PAGE_LABEL = {
  dashboard:"Visão geral", leads:"Empresas", search:"Pesquisar empresas", radar:"Radar de oportunidades",
  linkedin:"Decisores", pipeline:"Funil comercial", chat:"Chat da equipe", announcements:"Avisos",
  assistant:"Assistente AT", reports:"Relatórios", import:"Importar e exportar", profiles:"Equipe e acessos",
  settings:"Configurações", help:"Central de ajuda"
};
const TABBAR_DIRECT = ["dashboard","leads","search","pipeline"];
AT.currentPage = "dashboard";

function paintNavState(page){
  $$(".nav button[data-page]").forEach(b => b.classList.toggle("active", b.dataset.page===page));
  $$(".tabbar button[data-page]").forEach(b => b.classList.toggle("active", b.dataset.page===page));
  const moreActive = page!=="" && !TABBAR_DIRECT.includes(page);
  $("#tabMoreBtn")?.classList.toggle("active", moreActive);
  const cg = $("#crumbGroup"); if(cg) cg.textContent = PAGE_GROUP[page] || "AT PROSPECT";
  const cr = $("#crumb"); if(cr) cr.textContent = PAGE_LABEL[page] || page;
  document.title = (PAGE_LABEL[page] ? PAGE_LABEL[page]+" · " : "") + "AT PROSPECT";
}
function syncRoleAttr(){
  try{
    const role = typeof currentRole === "function" ? currentRole() : "admin";
    if(html.getAttribute("data-role") !== role) html.setAttribute("data-role", role);
  }catch(e){}
}

function initNavigation(){
  // Observação: at-core.js já faz "b.onclick=()=>go(b.dataset.page)" para todo ".nav button"
  // (isso continua chamando a versão mais recente de go(), por causa do jeito que o JavaScript
  // resolve essa referência). Para o menu lateral usamos essa mesma propriedade onclick (ela
  // simplesmente substitui a anterior), evitando que go() seja disparada duas vezes por clique.
  // Para a barra inferior e o menu "Mais" (elementos novos desta versão) usamos addEventListener.
  $$(".nav button[data-page]").forEach(b=>{ b.onclick = ()=> go(b.dataset.page); });
  $$(".tabbar button[data-page], #tabMoreMenu button[data-page]").forEach(b=>{
    on(b, "click", ()=> go(b.dataset.page));
  });
  $$("[data-help-go]").forEach(b => on(b, "click", ()=> go(b.dataset.helpGo)));
  $$("[data-go]").forEach(b => on(b, "click", ()=> { closeAllMenus(); go(b.dataset.go); }));
  on($("#tabMoreBtn"), "click", (e)=>{
    e.stopPropagation();
    const m = $("#tabMoreMenu"); const open = !m.classList.contains("hidden");
    closeAllMenus();
    if(!open){ m.classList.remove("hidden"); $("#tabMoreBtn").setAttribute("aria-expanded","true"); }
  });

  if(typeof window.go === "function"){
    const baseGo = window.go;
    window.go = function(page){
      baseGo(page);
      AT.currentPage = page;
      paintNavState(page);
      syncRoleAttr();
      closeMobileNav();
      closeAllMenus();
      $("#main")?.scrollTo({top:0, behavior:"instant" in document.documentElement.style ? "instant" : "auto"});
      if(page==="help") renderHelpToolGrid();
      if(page==="profiles") AT.syncMyAvatar();
    };
  }
  // sincroniza assim que a sessão/local mode terminar de carregar os leads
  setInterval(safe(syncRoleAttr), 2000);
}

/* ==========================================================================
   6) MENUS (usuário, notificações, menu rápido "+Novo")
   ========================================================================== */
function closeAllMenus(){
  $$(".menu").forEach(m => m.classList.add("hidden"));
  $$('[aria-haspopup] , .icon-btn[aria-expanded], #quickAdd, #userBtn, #bellBtn').forEach(b=>b.setAttribute?.("aria-expanded","false"));
}
function toggleMenu(btn, menu){
  const open = !menu.classList.contains("hidden");
  closeAllMenus();
  if(!open){ menu.classList.remove("hidden"); btn.setAttribute("aria-expanded","true"); }
}
function initMenus(){
  const pairs = [["#quickAdd","#quickMenu"], ["#userBtn","#userMenu"], ["#bellBtn","#bellMenu"]];
  pairs.forEach(([b,m])=>{
    const btn=$(b), menu=$(m);
    on(btn, "click", (e)=>{ e.stopPropagation(); toggleMenu(btn, menu); if(menu===$("#bellMenu")) renderNotifications(); });
  });
  document.addEventListener("click", (e)=>{
    if(!e.target.closest(".menu-wrap") && !e.target.closest("#tabMoreBtn") && !e.target.closest("#tabMoreMenu")) closeAllMenus();
  });
  $$('#quickMenu [data-act]').forEach(b=>on(b,"click", ()=>{
    closeAllMenus();
    const act=b.dataset.act;
    if(act==="new-lead") openLead();
    else if(act==="go-search") go("search");
    else if(act==="new-contact"){ go("linkedin"); setTimeout(()=>$('[data-li-tab="form"]')?.click(), 60); }
    else if(act==="go-radar") go("radar");
  }));
  $$('[data-act="shortcuts"]').forEach(b=>on(b,"click", ()=>{ closeAllMenus(); openShortcuts(); }));
  $$('[data-act="tour"]').forEach(b=>on(b,"click", ()=>{ closeAllMenus(); AT.startTour(); }));
  $$('#bellMenu [data-act="go-leads-late"]').forEach(b=>on(b,"click", ()=>{ closeAllMenus(); go("leads"); AT.leadsChip("retorno"); }));
}
function renderNotifications(){
  const el = $("#notifList"); if(!el || typeof leads==="undefined") return;
  const today = todayStr();
  const overdue = leads.filter(x=>x.dataRetorno && x.dataRetorno<today && !["Cliente convertido","Sem interesse"].includes(x.status));
  const items = [];
  overdue.slice(0,8).forEach(x=> items.push({cls:"bad", icon:"i-clock", title:"Retorno atrasado: "+x.empresa, sub:x.proximaAcao||"Sem próxima ação definida"}));
  if(typeof profiles!=="undefined" && typeof cloudMode!=="undefined" && cloudMode && currentRole()==="admin"){
    const pending = profiles.filter(p=>p.active===false);
    if(pending.length) items.push({cls:"warn", icon:"i-users", title: pending.length+" conta(s) aguardando revisão", sub:"Veja em Equipe e acessos"});
  }
  const bellCount = $("#bellCount"); if(bellCount) bellCount.textContent = overdue.length ? String(overdue.length>99?"99+":overdue.length) : "";
  el.innerHTML = items.length ? items.map(i=>'<div class="notif-item '+i.cls+'"><svg class="ic"><use href="#'+i.icon+'"/></svg><div><b>'+esc(i.title)+'</b><small>'+esc(i.sub)+'</small></div></div>').join("")
    : '<div class="empty" style="padding:20px">Sem notificações no momento.</div>';
}
AT.syncMyAvatar = safe(function(){
  try{
    const name = (typeof cloudProfile!=="undefined" && cloudProfile && (cloudProfile.full_name||cloudProfile.email)) || "Equipe comercial";
    const initials = String(name).trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase() || "AT";
    ["#topAvatar","#myProfileAvatar"].forEach(sel=>{ const el=$(sel); if(el && !el.querySelector("img")) el.textContent = initials; });
    const nameEl = $("#topUserName"); if(nameEl) nameEl.textContent = (typeof cloudMode!=="undefined" && cloudMode) ? name : "Equipe comercial";
    const roleEl = $("#topUserRole"); if(roleEl) roleEl.textContent = (typeof cloudMode!=="undefined" && cloudMode) ? (typeof roleLabel==="function"?roleLabel(cloudRole):currentRole()) : "Demonstração";
    const menuName=$("#menuName"); if(menuName) menuName.textContent=name;
    const menuEmail=$("#menuEmail"); if(menuEmail) menuEmail.textContent=(typeof cloudUser!=="undefined" && cloudUser && cloudUser.email) || "";
    const signOut=$("#signOutBtn"); if(signOut) signOut.style.display = (typeof cloudMode!=="undefined" && cloudMode) ? "flex" : "none";
    const chip=$("#cloudModeChip"); if(chip){
      const on_ = typeof cloudMode!=="undefined" && cloudMode;
      chip.textContent = on_ ? "Nuvem conectada" : "Demonstração local";
      chip.className = "cloud-chip " + (on_?"online":"local");
    }
    const dot=$("#sideDot"), sm=$("#sideMode");
    if(dot){ const on_=typeof cloudMode!=="undefined"&&cloudMode; dot.classList.toggle("off", !on_); }
    if(sm){ sm.textContent = (typeof cloudMode!=="undefined" && cloudMode) ? "Conectado à nuvem" : "Modo local deste navegador"; }
  }catch(e){}
});

/* ==========================================================================
   7) GAVETA DE AJUDA CONTEXTUAL
   ========================================================================== */
const HELP = {
  dashboard:{t:"Visão geral", b:["Mostra seus retornos pendentes, o funil em números e as empresas de maior prioridade.","Clique em qualquer número para ir direto à lista correspondente.","Os avisos de confiança no rodapé lembram que o score é uma triagem, não uma garantia."]},
  leads:{t:"Empresas", b:["Esta é a sua carteira completa. Use a busca e os filtros para encontrar rapidamente.","Clique no nome da empresa para visualizar, ou use os ícones de editar/excluir.","Marque várias empresas para mudar a etapa ou exportar em lote.","Os chips abaixo da busca filtram casos comuns com um clique."]},
  search:{t:"Pesquisar empresas", b:["Escolha estado, cidade e o tipo de empresa para buscar estabelecimentos em mapas públicos (OpenStreetMap).","Revise os resultados, marque os que interessam e adicione à carteira.","Sempre confirme telefone, e-mail e CNPJ antes do primeiro contato."]},
  radar:{t:"Radar de oportunidades", b:["Busca notícias públicas recentes sobre obras, expansões e novas unidades.","Salve os sinais relevantes ou crie uma empresa diretamente a partir de uma notícia.","Valide a notícia na fonte original antes de usar como argumento comercial."]},
  linkedin:{t:"Decisores", b:["Cadastre profissionais com quem vale a pena se conectar em cada empresa.","Use os modelos de mensagem como ponto de partida — sempre revise antes de enviar.","Convites e mensagens no LinkedIn são sempre enviados por você, manualmente.","A aba Buscar profissionais usa a base da Snov.io e pode consumir créditos do plano."]},
  pipeline:{t:"Funil comercial", b:["Cada coluna é uma etapa do relacionamento comercial.","Arraste um cartão para outra coluna, ou use o menu suspenso dentro do cartão.","Empresas sem interesse ficam na última coluna, fora da contagem principal."]},
  reports:{t:"Relatórios", b:["Indicadores gerais da carteira: conversão, pontuação média e contatos pendentes.","A tabela por responsável ajuda a enxergar a carga e o resultado de cada pessoa da equipe."]},
  profiles:{t:"Equipe e acessos", b:["Veja quem tem acesso ao AT PROSPECT e qual é o papel de cada pessoa.","Somente administradores podem mudar papéis ou desativar contas.","Sua foto de perfil ajuda a equipe a te identificar no chat e nos registros."]},
  import:{t:"Importar e exportar", b:["Traga uma planilha CSV para popular a carteira rapidamente.","Baixe o modelo em branco se não tiver certeza dos nomes das colunas.","Faça backup completo antes de qualquer importação grande."]},
  settings:{t:"Configurações", b:["Ajuste tema, modo preto e branco e tamanho do texto — isso fica salvo só neste aparelho.","A lista de atalhos de teclado funciona em qualquer tela.","Dados técnicos de conexão aparecem somente no modo desenvolvedor."]},
  announcements:{t:"Avisos", b:["Mural de comunicados oficiais da equipe.","Somente administradores publicam ou removem avisos.","Avisos urgentes aparecem destacados no topo da lista."]},
  chat:{t:"Chat da equipe", b:["Converse individualmente com qualquer colega ou crie um grupo de trabalho.","Mensagens não lidas aparecem como um número sobre o ícone de chat.","No celular, toque em uma conversa para abrir e use Voltar para trocar de conversa."]},
  assistant:{t:"Assistente AT", b:["Converse em linguagem natural para tirar dúvidas sobre o sistema.","Ele pode preparar cadastros e buscas, mas sempre pede sua confirmação antes de salvar algo.","As ferramentas disponíveis respeitam o papel da sua conta."]}
};
function openHelpDrawer(page){
  const h = HELP[page] || HELP.dashboard;
  $("#helpDrawerTitle").textContent = h.t;
  $("#helpDrawerSub").textContent = "Guia rápido desta tela";
  $("#helpDrawerBody").innerHTML = "<div><h3>Como usar</h3><ul>"+h.b.map(x=>"<li>"+esc(x)+"</li>").join("")+"</ul></div>";
  $("#helpDrawerBack").classList.remove("hidden");
}
function closeHelpDrawer(){ $("#helpDrawerBack")?.classList.add("hidden"); }
function renderHelpToolGrid(){ /* conteúdo estático já no HTML; função mantida para futura expansão */ }
function initHelp(){
  $$("[data-help]").forEach(b => on(b, "click", ()=> openHelpDrawer(b.dataset.help)));
  on($("#helpBtn"), "click", ()=> openHelpDrawer(AT.currentPage));
  on($("#helpDrawerClose"), "click", closeHelpDrawer);
  on($("#helpDrawerBack"), "click", (e)=>{ if(e.target.id==="helpDrawerBack") closeHelpDrawer(); });
}

/* ==========================================================================
   8) PALETA DE COMANDOS (Ctrl+K)
   ========================================================================== */
const PALETTE_PAGES = Object.keys(PAGE_LABEL).map(k=>({type:"page", key:k, label:PAGE_LABEL[k], icon:navIconFor(k)}));
function navIconFor(k){
  return {dashboard:"i-home",leads:"i-building",search:"i-search",radar:"i-radar",linkedin:"i-user",pipeline:"i-kanban",
    chat:"i-chat",announcements:"i-megaphone",assistant:"i-sparkles",reports:"i-chart",import:"i-swap",
    profiles:"i-users",settings:"i-sliders",help:"i-help"}[k] || "i-chev-right";
}
const PALETTE_ACTIONS = [
  {type:"action", key:"new-lead", label:"Nova empresa", icon:"i-plus", run:()=>openLead()},
  {type:"action", key:"export", label:"Exportar carteira (CSV)", icon:"i-download", run:()=>exportCSV()},
  {type:"action", key:"theme", label:"Alternar tema claro/escuro", icon:"i-contrast", run:()=>AT.toggleTheme()},
  {type:"action", key:"shortcuts", label:"Ver atalhos de teclado", icon:"i-keyboard", run:()=>openShortcuts()}
];
let palSel = 0, palItems = [];
function paletteCompute(q){
  const items = [];
  const nq = (typeof normText==="function") ? normText(q) : q.toLowerCase();
  if(!nq){
    items.push({h:"Telas"}); items.push(...PALETTE_PAGES);
    items.push({h:"Ações rápidas"}); items.push(...PALETTE_ACTIONS);
  } else {
    const pg = PALETTE_PAGES.filter(p => (typeof normText==="function"?normText(p.label):p.label.toLowerCase()).includes(nq));
    const ac = PALETTE_ACTIONS.filter(p => (typeof normText==="function"?normText(p.label):p.label.toLowerCase()).includes(nq));
    if(pg.length){ items.push({h:"Telas"}); items.push(...pg); }
    if(ac.length){ items.push({h:"Ações"}); items.push(...ac); }
    if(typeof leads!=="undefined"){
      const found = leads.filter(x => (typeof normText==="function"?normText([x.empresa,x.cidade,x.segmento].join(" ")):"").includes(nq)).slice(0,8);
      if(found.length){
        items.push({h:"Empresas"});
        found.forEach(x => items.push({type:"lead", key:x.id, label:x.empresa, sub:[x.segmento,x.cidade].filter(Boolean).join(" · "), icon:"i-building", run:()=>viewLead(x.id)}));
      }
    }
  }
  return items;
}
function paletteRender(q){
  palItems = paletteCompute(q).filter(x=>!x.h || true);
  const list = $("#paletteList");
  let html_ = ""; let idx=0; const selectable=[];
  palItems.forEach(it=>{
    if(it.h){ html_ += '<div class="pal-group">'+esc(it.h)+'</div>'; return; }
    selectable.push(it);
    const n = idx===palSel ? " sel" : "";
    html_ += '<button type="button" class="pal-item'+n+'" data-idx="'+idx+'"><svg class="ic"><use href="#'+it.icon+'"/></svg><span class="tx"><b>'+esc(it.label)+'</b>'+(it.sub?'<small>'+esc(it.sub)+'</small>':'')+'</span></button>';
    idx++;
  });
  palItems = selectable;
  list.innerHTML = html_ || '<div class="pal-empty">Nada encontrado para esta busca.</div>';
  $$(".pal-item", list).forEach(b => on(b, "click", ()=> paletteActivate(+b.dataset.idx)));
  if(!palItems.length) palSel = 0;
}
function paletteActivate(i){
  const it = palItems[i]; if(!it) return;
  closePalette();
  if(it.type==="page") go(it.key); else if(it.run) it.run();
}
function openPalette(){
  $("#paletteBack").classList.remove("hidden");
  const input = $("#paletteInput"); input.value=""; palSel=0;
  paletteRender("");
  setTimeout(()=>input.focus(), 10);
}
function closePalette(){ $("#paletteBack")?.classList.add("hidden"); }
function initPalette(){
  on($("#openPalette"), "click", openPalette);
  on($("#paletteClose"), "click", closePalette);
  on($("#paletteBack"), "click", (e)=>{ if(e.target.id==="paletteBack") closePalette(); });
  on($("#paletteInput"), "input", (e)=>{ palSel=0; paletteRender(e.target.value); });
  on($("#paletteInput"), "keydown", (e)=>{
    if(e.key==="ArrowDown"){ e.preventDefault(); palSel=Math.min(palSel+1, palItems.length-1); paletteRender($("#paletteInput").value); }
    else if(e.key==="ArrowUp"){ e.preventDefault(); palSel=Math.max(palSel-1, 0); paletteRender($("#paletteInput").value); }
    else if(e.key==="Enter"){ e.preventDefault(); paletteActivate(palSel); }
  });
}

/* ==========================================================================
   9) ATALHOS DE TECLADO GLOBAIS + ATALHOS MODAL
   ========================================================================== */
function openShortcuts(){ $("#shortcutsModal")?.classList.remove("hidden"); }
function closeShortcuts(){ $("#shortcutsModal")?.classList.add("hidden"); }
function topOverlayClose(){
  if(!$("#paletteBack").classList.contains("hidden")) return closePalette();
  if(!$("#shortcutsModal").classList.contains("hidden")) return closeShortcuts();
  if(!$("#helpDrawerBack").classList.contains("hidden")) return closeHelpDrawer();
  if(!$("#tourBack").classList.contains("hidden")) return AT.endTour();
  if($("#tabMoreMenu") && !$("#tabMoreMenu").classList.contains("hidden")) return closeAllMenus();
  if(html.hasAttribute("data-nav-open")) return closeMobileNav();
  const openModal = $$(".modalback").find(m=>!m.classList.contains("hidden"));
  if(openModal){ if(openModal.id==="modal") return closeModal(); if(openModal.id==="viewModal") return closeViewLead(); openModal.classList.add("hidden"); return; }
  closeAllMenus();
}
function isTypingTarget(e){
  const t=e.target; if(!t) return false;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
}
function initShortcuts(){
  on($("#shortcutsClose"), "click", closeShortcuts);
  document.addEventListener("keydown", (e)=>{
    if(e.key==="Escape"){ topOverlayClose(); return; }
    const mod = e.ctrlKey || e.metaKey;
    if(mod && (e.key==="k" || e.key==="K")){ e.preventDefault(); openPalette(); return; }
    if(mod && (e.key==="b" || e.key==="B")){ e.preventDefault(); $("#sideCollapse")?.click(); return; }
    if(mod && e.shiftKey && (e.key==="d"||e.key==="D")){ e.preventDefault(); const now=(lsGet("at_dev")||"0")==="1"; AT.setDevMode(!now); toast(now?"Modo desenvolvedor desativado.":"Modo desenvolvedor ativado."); return; }
    if(isTypingTarget(e)) return;
    if(e.key==="?"){ openShortcuts(); return; }
    if(e.key==="/"){ if(AT.currentPage==="leads"){ e.preventDefault(); $("#q")?.focus(); } return; }
    if(e.key==="n" || e.key==="N"){ if(typeof canWrite==="function" && canWrite()){ e.preventDefault(); openLead(); } return; }
    if(e.key==="t" || e.key==="T"){ AT.toggleTheme(); return; }
  });
}

/* ==========================================================================
   10) CONFIRMAÇÃO (modal próprio, usado só em ações novas desta versão)
   ========================================================================== */
AT.confirmDialog = function(title, message, opts){
  opts = opts || {};
  return new Promise(resolve=>{
    const back=$("#atConfirmModal");
    $("#atConfirmTitle").textContent = title || "Confirmar";
    $("#atConfirmMsg").innerHTML = message || "";
    const okBtn=$("#atConfirmOk"), cancelBtn=$("#atConfirmCancel");
    okBtn.textContent = opts.okText || "Confirmar";
    cancelBtn.textContent = opts.cancelText || "Cancelar";
    okBtn.classList.toggle("danger", opts.danger!==false && !opts.okText);
    okBtn.classList.toggle("primary", !!opts.okText);
    back.classList.remove("hidden");
    function done(v){ back.classList.add("hidden"); okBtn.onclick=null; cancelBtn.onclick=null; resolve(v); }
    okBtn.onclick=()=>done(true); cancelBtn.onclick=()=>done(false);
  });
};

/* ==========================================================================
   11) EMPRESAS — busca, chips, ordenação, seleção em massa, paginação
   ========================================================================== */
AT._leadsVisible = 25;
AT._leadsChip = null;
AT._leadsSelected = new Set();
const CHIP_DEFS = [
  {key:"alta", label:"Alta prioridade", test:x=>Number(x.score)>=85},
  {key:"retorno", label:"Retorno atrasado", test:x=>x.dataRetorno && x.dataRetorno<todayStr() && !["Cliente convertido","Sem interesse"].includes(x.status)},
  {key:"semcontato", label:"Sem contato", test:x=>!x.telefone && !x.whatsapp && !x.email},
  {key:"semresp", label:"Sem responsável", test:x=>!x.responsavelInterno}
];
function dueBadge(x){
  if(!x.dataRetorno) return "";
  const cls = x.dataRetorno<todayStr() ? "bad" : (x.dataRetorno===todayStr() ? "warn" : "ok");
  return '<span class="due '+cls+'">'+esc(x.dataRetorno)+'</span>';
}
function leadsFiltered(){
  if(typeof leads==="undefined") return [];
  const q = (($("#q")||{}).value||"").toLowerCase();
  const seg = ($("#fsegment")||{}).value||"";
  const st = ($("#fstatus")||{}).value||"";
  let arr = leads.filter(x => [x.empresa,x.cidade,x.estado,x.contato,x.responsavelInterno].join(" ").toLowerCase().includes(q)
    && (!seg || x.segmento===seg) && (!st || x.status===st));
  if(AT._leadsChip){ const c = CHIP_DEFS.find(c=>c.key===AT._leadsChip); if(c) arr = arr.filter(c.test); }
  const sortKey = ($("#fsort")||{}).value || "score";
  arr = arr.slice().sort((a,b)=>{
    if(sortKey==="nome") return String(a.empresa||"").localeCompare(String(b.empresa||""),"pt-BR");
    if(sortKey==="recente") return (b.created||0)-(a.created||0);
    if(sortKey==="retorno") return String(a.dataRetorno||"9999").localeCompare(String(b.dataRetorno||"9999"));
    return (Number(b.score)||0)-(Number(a.score)||0);
  });
  return arr;
}
AT.renderLeadChips = safe(function(){
  const host = $("#leadChips"); if(!host || typeof leads==="undefined") return;
  host.innerHTML = CHIP_DEFS.map(c=>{
    const n = leads.filter(c.test).length;
    return '<button type="button" class="chip" data-chip="'+c.key+'" aria-pressed="'+(AT._leadsChip===c.key)+'">'+esc(c.label)+' <span class="n">'+n+'</span></button>';
  }).join("");
  $$("#leadChips .chip").forEach(b=>on(b,"click", ()=>AT.leadsChip(b.dataset.chip)));
});
AT.renderLeadsTable = safe(function(){
  if(typeof leads==="undefined") return;
  const all = leadsFiltered();
  const visible = all.slice(0, AT._leadsVisible);
  const canW = typeof canWrite==="function" ? canWrite() : true;
  const body = $("#leadrows");
  if(body) body.innerHTML = visible.map(x=>{
    const checked = AT._leadsSelected.has(String(x.id));
    const contact = x.whatsapp ? '<a target="_blank" rel="noopener" class="cbtn wa" href="https://wa.me/'+String(x.whatsapp).replace(/\D/g,'')+'"><svg class="ic"><use href="#i-whats"/></svg>WhatsApp</a>'
      : x.email ? '<a class="cbtn" href="mailto:'+esc(x.email)+'"><svg class="ic"><use href="#i-mail"/></svg>E-mail</a>'
      : x.telefone ? '<span class="cbtn"><svg class="ic"><use href="#i-phone"/></svg>'+esc(x.telefone)+'</span>' : '<span class="muted">Pendente</span>';
    const stageSelect = canW
      ? '<select class="stage-select pill" onchange="changeStatus(\''+x.id+'\',this.value)" aria-label="Etapa de '+esc(x.empresa)+'">'+stages.concat(["Sem interesse"]).map(s=>'<option '+(s===x.status?"selected":"")+'>'+esc(s)+'</option>').join("")+'</select>'
      : '<span class="pill">'+esc(x.status||"Nova oportunidade")+'</span>';
    const actions = canW
      ? '<button class="iconbtn" data-tip="Editar" onclick="editLead(\''+x.id+'\')" aria-label="Editar"><svg class="ic"><use href="#i-edit"/></svg></button><button class="iconbtn danger" data-tip="Excluir" onclick="delLead(\''+x.id+'\')" aria-label="Excluir"><svg class="ic"><use href="#i-trash"/></svg></button>'
      : '<button class="iconbtn" data-tip="Visualizar" onclick="viewLead(\''+x.id+'\')" aria-label="Visualizar"><svg class="ic"><use href="#i-eye"/></svg></button>';
    const reasons = (x.score_motivos && x.score_motivos.join(" · ")) || (typeof computeLeadScore==="function" ? computeLeadScore(x).reasons.join(" · ") : "");
    return '<tr class="'+(checked?"is-selected":"")+'">'
      + '<td class="sel" data-label=""><input type="checkbox" aria-label="Selecionar '+esc(x.empresa)+'" '+(checked?"checked":"")+' onchange="AT.leadsSelectOne(\''+x.id+'\',this.checked)"/></td>'
      + '<td class="first" data-label="Empresa"><button type="button" class="company" style="background:none;border:0;padding:0;text-align:left;cursor:pointer;color:inherit;font:inherit" onclick="viewLead(\''+x.id+'\')">'+esc(x.empresa)+'</button><div class="muted">'+esc(x.cnpj?("CNPJ "+x.cnpj):(x.contato||"Responsável não identificado"))+'</div></td>'
      + '<td data-label="Segmento">'+esc(x.segmento||"Outros")+'</td>'
      + '<td data-label="Local">'+esc([x.cidade,x.estado].filter(Boolean).join(" / ")||"—")+'</td>'
      + '<td data-label="Prioridade"><span class="pill '+(typeof scoreClass==="function"?scoreClass(Number(x.score)||0):"")+'" title="'+esc(reasons)+'">'+(Number(x.score)||0)+' pontos</span></td>'
      + '<td data-label="Etapa">'+stageSelect+'</td>'
      + '<td data-label="Contato">'+contact+'</td>'
      + '<td data-label="Retorno">'+(dueBadge(x)||'<span class="muted">—</span>')+'</td>'
      + '<td class="actions" data-label=""><div class="rowactions">'+actions+'</div></td>'
      + '</tr>';
  }).join("");
  const empty = $("#leadempty"); if(empty) empty.classList.toggle("hidden", all.length>0);
  const emptyMsg = $("#leadEmptyMsg");
  if(emptyMsg) emptyMsg.textContent = (typeof leads!=="undefined" && leads.length===0)
    ? "Você ainda não cadastrou nenhuma empresa. Pesquise empresas ou cadastre manualmente."
    : "Nenhuma empresa corresponde aos filtros atuais. Tente limpar a busca ou os filtros.";
  const moreWrap = $("#leadMore"); if(moreWrap) moreWrap.classList.toggle("hidden", all.length<=AT._leadsVisible);
  const countEl = $("#leadCount");
  if(countEl) countEl.textContent = all.length ? ("Mostrando "+Math.min(AT._leadsVisible,all.length)+" de "+all.length+" empresa"+(all.length>1?"s":"") + (typeof leads!=="undefined" && leads.length!==all.length ? (" · "+leads.length+" na carteira") : "")) : "";
  AT.updateBulkBar();
});
window.renderLeads = safe(function(){ AT.renderLeadChips(); AT.renderLeadsTable(); });

AT.leadsReset = safe(function(){ AT._leadsVisible = 25; renderLeads(); });
AT.leadsMore = safe(function(){ AT._leadsVisible += 25; renderLeads(); });
AT.leadsChip = safe(function(key){ AT._leadsChip = (AT._leadsChip===key) ? null : key; AT.leadsReset(); });
AT.leadsSelectOne = safe(function(id, on_){ if(on_) AT._leadsSelected.add(String(id)); else AT._leadsSelected.delete(String(id)); renderLeads(); });
AT.leadsSelectAll = safe(function(on_){
  const visible = leadsFiltered().slice(0, AT._leadsVisible);
  if(on_) visible.forEach(x=>AT._leadsSelected.add(String(x.id))); else visible.forEach(x=>AT._leadsSelected.delete(String(x.id)));
  renderLeads();
});
AT.bulkClear = safe(function(){ AT._leadsSelected.clear(); renderLeads(); });
AT.updateBulkBar = safe(function(){
  const bar = $("#bulkBar"); if(!bar) return;
  const n = AT._leadsSelected.size;
  bar.classList.toggle("on", n>0);
  const c = $("#bulkCount"); if(c) c.textContent = n + (n===1?" selecionada":" selecionadas");
  const sel = $("#leadSelectAll");
  if(sel){ const vis = leadsFiltered().slice(0, AT._leadsVisible); const allIn = vis.length>0 && vis.every(x=>AT._leadsSelected.has(String(x.id))); sel.checked = allIn; }
});
on(document, "change", (e)=>{ if(e.target && e.target.id==="bulkStage" && e.target.value){ AT.bulkChangeStage(e.target.value); e.target.value=""; } });
AT.bulkChangeStage = safe(function(stage){
  if(typeof canWrite==="function" && !canWrite()){ toast("Seu perfil é somente consulta."); return; }
  let n=0; leads.forEach(x=>{ if(AT._leadsSelected.has(String(x.id))){ x.status=stage; n++; } });
  if(n){ save(); toast(n+" empresa(s) movida(s) para "+stage+"."); AT._leadsSelected.clear(); render(); }
});
AT.bulkExport = safe(function(){
  const chosen = leads.filter(x=>AT._leadsSelected.has(String(x.id)));
  if(!chosen.length){ toast("Selecione pelo menos uma empresa."); return; }
  const keys=["empresa","cnpj","segmento","cidade","estado","site","telefone","whatsapp","email","contato","score","status","oportunidade","fonte","observacoes"];
  const csv="\ufeff"+keys.join(";")+"\r\n"+chosen.map(x=>keys.map(k=>typeof csvCell==="function"?csvCell(x[k]):('"'+String(x[k]||"")+'"')).join(";")).join("\r\n");
  download("at_prospect_selecionadas.csv", csv, "text/csv;charset=utf-8");
  toast(chosen.length+" empresas exportadas.");
});
AT.bulkDelete = safe(async function(){
  if(typeof canWrite==="function" && !canWrite()){ toast("Seu perfil é somente consulta."); return; }
  const n = AT._leadsSelected.size; if(!n) return;
  const ok = await AT.confirmDialog("Excluir empresas selecionadas", "Tem certeza que deseja excluir <b>"+n+"</b> empresa(s) da carteira? Esta ação não pode ser desfeita.");
  if(!ok) return;
  leads = leads.filter(x=>!AT._leadsSelected.has(String(x.id)));
  AT._leadsSelected.clear(); save(); render(); toast(n+" empresa(s) excluída(s).");
});
function initLeadsTable(){
  $$('th [data-sort]').forEach(b=>on(b,"click", ()=>{
    const map={nome:"nome",score:"score",retorno:"retorno"};
    const key = map[b.dataset.sort]; const sel=$("#fsort");
    if(sel){ sel.value = sel.value===key ? (key==="score"?"recente":"score") : key; }
    const th=b.closest("th"); $$("th[aria-sort]").forEach(x=>x.removeAttribute("aria-sort"));
    th.setAttribute("aria-sort","ascending");
    AT.leadsReset();
  }));
  AT.downloadCsvTemplate = safe(function(){
    const header="empresa;segmento;cidade;estado;site;cnpj;telefone;whatsapp;email;contato;score;status;fonte;responsavelInterno;proximaAcao;dataRetorno;oportunidade;validacaoContato;dataVerificacao;unidades;observacoes";
    const sample="Empresa Exemplo Ltda;Varejo;Itajaí;SC;https://exemplo.com.br;;47 0000-0000;5547900000000;contato@exemplo.com.br;Setor de expansão;60;Nova oportunidade;Indicação;;;;Avaliar necessidade de projeto elétrico;Pendente de validação;;;";
    download("modelo_at_prospect.csv", "\ufeff"+header+"\r\n"+sample+"\r\n", "text/csv;charset=utf-8");
  });
}

/* ==========================================================================
   11-b) PESQUISAR EMPRESAS — mostrar a barra "Adicionar à carteira"
   (correção: a barra existia na tela mas nada a acionava quando o usuário
   marcava uma empresa encontrada na pesquisa)
   ========================================================================== */
AT.updateSearchBar = safe(function(){
  if(typeof searchResults === "undefined") return;
  const n = searchResults.filter(x=>x.checked).length;
  const bar = $("#searchBar"); if(bar) bar.classList.toggle("on", n>0);
  const c = $("#searchBarCount"); if(c) c.textContent = n + (n===1?" selecionada":" selecionadas");
});
function initSearchSelectionBar(){
  // cobre "Marcar todos" / "Desmarcar" / "Limpar" (chamam renderSearchResults por completo)
  if(typeof window.renderSearchResults === "function"){
    const base = window.renderSearchResults;
    window.renderSearchResults = function(){ base(); AT.updateSearchBar(); };
  }
  // cobre o clique em cada checkbox de linha (o HTML original só marca o item,
  // sem re-renderizar a lista inteira), capturando o evento que sobe do clique
  on(document, "change", (e)=>{ if(e.target && e.target.closest && e.target.closest("#searchRows")) AT.updateSearchBar(); });
}

/* ==========================================================================
   12) FUNIL — colunas reestilizadas + arrastar-e-soltar
   ========================================================================== */
window.renderPipeline = safe(function(){
  const el = $("#pipeline"); if(!el || typeof leads==="undefined") return;
  const canW = typeof canWrite==="function" ? canWrite() : true;
  const allStages = stages.concat(["Sem interesse"]);
  el.innerHTML = allStages.map(stage=>{
    const group = leads.filter(x=>x.status===stage);
    const cards = group.map(x=>{
      const reasons = (x.score_motivos && x.score_motivos.join(" · ")) || "";
      return '<div class="kcard" draggable="'+canW+'" data-id="'+esc(x.id)+'">'
        + '<div class="t"><button type="button" onclick="viewLead(\''+x.id+'\')" style="background:none;border:0;padding:0;font:inherit;cursor:pointer">'+esc(x.empresa)+'</button>'
        + '<span class="pill '+(typeof scoreClass==="function"?scoreClass(Number(x.score)||0):"")+'" title="'+esc(reasons)+'">'+(Number(x.score)||0)+'</span></div>'
        + '<div class="m"><span>'+esc(x.segmento||"Outros")+'</span>'+(x.dataRetorno?('<span>· '+esc(x.dataRetorno)+'</span>'):'')+'</div>'
        + (canW ? '<select onchange="changeStatus(\''+x.id+'\',this.value)" aria-label="Mudar etapa de '+esc(x.empresa)+'">'+allStages.map(s=>'<option '+(s===x.status?"selected":"")+'>'+esc(s)+'</option>').join("")+'</select>' : '')
        + '</div>';
    }).join("") || '<div class="kempty">Sem oportunidades nesta etapa.</div>';
    return '<div class="kcol '+(stage==="Sem interesse"?"lost":"")+'" data-stage="'+esc(stage)+'">'
      + '<div class="kcol-head"><i style="background:var(--line-2)"></i>'+esc(stage)+'<span class="n">'+group.length+'</span></div>'
      + cards + '</div>';
  }).join("");
  if(canW) wireKanbanDnD(el);
});
function wireKanbanDnD(root){
  let draggedId = null;
  $$(".kcard", root).forEach(card=>{
    card.addEventListener("dragstart", ()=>{ draggedId = card.dataset.id; card.classList.add("dragging"); });
    card.addEventListener("dragend", ()=>{ card.classList.remove("dragging"); $$(".kcol", root).forEach(c=>c.classList.remove("over")); });
  });
  $$(".kcol", root).forEach(col=>{
    col.addEventListener("dragover", e=>{ e.preventDefault(); col.classList.add("over"); });
    col.addEventListener("dragleave", ()=> col.classList.remove("over"));
    col.addEventListener("drop", e=>{
      e.preventDefault(); col.classList.remove("over");
      if(draggedId) changeStatus(draggedId, col.dataset.stage);
    });
  });
}

/* ==========================================================================
   13) PAINEL INICIAL — saudação, funil em mini-gráfico, primeiros passos
   ========================================================================== */
function greetingWord(){ const h=new Date().getHours(); return h<12?"Bom dia":h<18?"Boa tarde":"Boa noite"; }
AT.renderDashboardExtras = safe(function(){
  if(typeof leads==="undefined") return;
  const nameEl=$("#helloName"); if(nameEl){ const n=(typeof cloudProfile!=="undefined"&&cloudProfile&&cloudProfile.full_name) || "equipe"; nameEl.textContent = n.split(" ")[0]; }
  const gEl=$("#helloGreeting"); if(gEl) gEl.textContent = greetingWord();
  const sumEl=$("#helloSummary");
  if(sumEl){
    const today = todayStr();
    const overdue = leads.filter(x=>x.dataRetorno && x.dataRetorno<today && !["Cliente convertido","Sem interesse"].includes(x.status)).length;
    sumEl.innerHTML = overdue>0
      ? "Você tem <b>"+overdue+" retorno"+(overdue>1?"s":"")+" atrasado"+(overdue>1?"s":"")+"</b> aguardando contato."
      : "Nenhum retorno atrasado — bom trabalho. Aqui está o resumo da carteira.";
  }
  const stageCounts = stages.map(s=>leads.filter(x=>x.status===s).length);
  const total = stageCounts.reduce((a,b)=>a+b,0) || 1;
  const colors = ["stg-0","stg-1","stg-2","stg-3","stg-4"];
  const bar = $("#dashFunnel");
  if(bar){
    bar.innerHTML = '<div class="funnel-bar">'+stages.map((s,i)=>stageCounts[i]?('<i class="'+colors[i]+'" style="width:'+(stageCounts[i]/total*100)+'%"></i>'):'').join("")+'</div>'
      + '<div class="funnel-legend">'+stages.map((s,i)=>'<span><i class="'+colors[i]+'"></i>'+esc(s)+'<b>'+stageCounts[i]+'</b></span>').join("")+'</div>';
  }
  const kpiConv = $("#kpiConv"); if(kpiConv && leads.length){ kpiConv.textContent = Math.round(leads.filter(x=>x.status==="Cliente convertido").length/leads.length*100)+"% de conversão"; }

  const gs = $("#gettingStarted");
  if(gs){
    const steps = [
      {done: leads.length>0, t:"Cadastre ou pesquise sua primeira empresa", a:()=>go("search")},
      {done: leads.some(x=>x.telefone||x.whatsapp||x.email), t:"Garanta um contato validado em pelo menos uma empresa", a:()=>go("leads")},
      {done: leads.some(x=>x.status!=="Nova oportunidade"), t:"Avance uma oportunidade no funil comercial", a:()=>go("pipeline")}
    ];
    const pending = steps.filter(s=>!s.done);
    if(pending.length && leads.length<12){
      gs.classList.remove("hidden");
      gs.innerHTML = '<div class="panel soft"><div class="panel-head"><div><h2>Primeiros passos</h2><p>Para aproveitar o AT PROSPECT ao máximo.</p></div></div><div class="steps-list">'
        + steps.map(s=>'<div class="step-item '+(s.done?"done":"")+'"><span class="ck"><svg class="ic"><use href="#i-check"/></svg></span><div><b>'+esc(s.t)+'</b></div>'+(s.done?'':'<button class="btn small" type="button">Ir</button>')+'</div>').join("")
        + '</div></div>';
      $$(".step-item", gs).forEach((row,i)=>{ const btn=row.querySelector("button"); if(btn) btn.onclick = steps[i].a; });
    } else gs.classList.add("hidden");
  }
  const dismissedTrust = lsGet("at_dismiss_trustNote")==="1";
  const trustNote = $("#trustNote"); if(trustNote) trustNote.classList.toggle("hidden", dismissedTrust);
});
function initDismissables(){
  $$("[data-dismiss]").forEach(b=> on(b,"click", ()=>{ const id=b.dataset.dismiss; lsSet("at_dismiss_"+id,"1"); $("#"+id)?.classList.add("hidden"); }));
}
function wrapRenderForDashboard(){
  if(typeof window.render === "function"){
    const baseRender = window.render;
    window.render = function(){ baseRender(); AT.renderDashboardExtras(); };
  }
}

/* ==========================================================================
   14) TOUR GUIADO (opcional, sob demanda no menu do usuário)
   ========================================================================== */
const TOUR_STEPS = [
  {sel:"#openPalette", t:"Busca e comandos", d:"Use Ctrl+K a qualquer momento para achar empresas, telas e ações rapidamente, em qualquer tela."},
  {sel:'.nav button[data-page="dashboard"]', t:"Visão geral", d:"Seu resumo do dia: retornos pendentes, funil e as empresas de maior prioridade."},
  {sel:'.nav button[data-page="search"]', t:"Pesquisar empresas", d:"Encontre empresas por cidade e segmento em mapas públicos, de graça, e adicione as que interessam à sua carteira."},
  {sel:'.nav button[data-page="radar"]', t:"Radar de oportunidades", d:"Notícias recentes sobre obras e expansões — uma forma a mais de encontrar quem está prestes a precisar dos seus serviços."},
  {sel:'.nav button[data-page="linkedin"]', t:"Decisores", d:"Cadastre as pessoas certas de cada empresa, registre conversas e use modelos de mensagem prontos."},
  {sel:'.nav button[data-page="leads"]', t:"Empresas", d:"Sua carteira completa, com filtros, seleção em massa e etapas."},
  {sel:'.nav button[data-page="pipeline"]', t:"Funil comercial", d:"Arraste os cartões entre as colunas para mudar a etapa de cada oportunidade."},
  {sel:'.nav button[data-page="chat"]', t:"Chat da equipe", d:"Converse com qualquer colega, individualmente ou em grupo, direto pelo sistema."},
  {sel:'.nav button[data-page="assistant"]', t:"Assistente AT", d:"Tire dúvidas e peça ajuda para preparar cadastros — ele sempre pede sua confirmação antes de salvar algo."},
  {sel:'.nav button[data-page="help"]', t:"Central de ajuda", d:"Guias de cada ferramenta, perguntas frequentes e um glossário dos termos usados aqui."},
  {sel:"#sideCollapse", t:"Recolher o menu", d:"Ganhe espaço na tela recolhendo o menu lateral quando quiser."},
  {sel:"#themeBtn", t:"Tema", d:"Alterne entre claro e escuro. O modo preto e branco fica em Configurações → Aparência."}
];
let tourIdx = 0;
AT.startTour = safe(function(){ tourIdx=0; $("#tourBack").classList.remove("hidden"); tourPaint(); });
AT.endTour = safe(function(){ $("#tourBack").classList.add("hidden"); });
function tourPaint(){
  const step = TOUR_STEPS[tourIdx]; if(!step){ AT.endTour(); return; }
  const target = $(step.sel);
  const spot = $("#tourSpot");
  if(target){
    const r = target.getBoundingClientRect();
    spot.classList.remove("none");
    spot.style.left=(r.left-6)+"px"; spot.style.top=(r.top-6)+"px"; spot.style.width=(r.width+12)+"px"; spot.style.height=(r.height+12)+"px";
    const pop = $("#tourPop");
    let left = r.left, top = r.bottom+14;
    if(top + 170 > innerHeight) top = Math.max(14, r.top-180);
    left = Math.min(Math.max(14,left), innerWidth-374);
    pop.style.left=left+"px"; pop.style.top=top+"px";
  } else spot.classList.add("none");
  $("#tourPopTitle").textContent = step.t; $("#tourPopText").textContent = step.d;
  $("#tourDots").innerHTML = TOUR_STEPS.map((s,i)=>'<i class="'+(i===tourIdx?"on":"")+'"></i>').join("");
  $("#tourPrev").style.visibility = tourIdx===0 ? "hidden" : "visible";
  $("#tourNext").textContent = tourIdx===TOUR_STEPS.length-1 ? "Concluir" : "Avançar";
}
AT.maybeShowWelcome = safe(async function(){
  if((lsGet("at_welcome_seen")||"0")==="1") return;
  lsSet("at_welcome_seen","1");
  const start = await AT.confirmDialog(
    "Bem-vindo ao AT PROSPECT!",
    "Esta é a primeira vez que você usa o sistema neste navegador. Quer um tour rápido (cerca de 1 minuto) mostrando onde fica cada ferramenta?",
    {okText:"Fazer o tour agora", cancelText:"Agora não, obrigado"}
  );
  if(start) AT.startTour();
});
function watchFirstLogin(){
  const check = setInterval(()=>{
    const gate = $("#authGate");
    if(gate && gate.classList.contains("hidden")){
      clearInterval(check);
      setTimeout(AT.maybeShowWelcome, 500);
    }
  }, 500);
}
function initTour(){
  on($("#tourNext"), "click", ()=>{ tourIdx++; if(tourIdx>=TOUR_STEPS.length) AT.endTour(); else tourPaint(); });
  on($("#tourPrev"), "click", ()=>{ tourIdx=Math.max(0,tourIdx-1); tourPaint(); });
  on($("#tourSkip"), "click", AT.endTour);
  window.addEventListener("resize", ()=>{ if(!$("#tourBack").classList.contains("hidden")) tourPaint(); });
}

/* ==========================================================================
   14-b) EXPORTAR LISTA DE CONTATOS, BONITA E SÓ COM O ESSENCIAL
   Abre uma aba com um documento limpo (nome, cargo, empresa, e-mail e
   telefone/WhatsApp, agrupados por empresa) pronto para a pessoa usar
   "Imprimir → Salvar como PDF" do próprio navegador. Sem bibliotecas
   externas, sem custo, funciona offline.
   ========================================================================== */
AT.exportContactsPretty = safe(function(){
  if(typeof bfsLinkedInContacts === "undefined" || !bfsLinkedInContacts.length){
    toast("Não há decisores cadastrados para exportar ainda.");
    return;
  }
  const byCompany = {};
  bfsLinkedInContacts.forEach(c=>{
    const k = c.company_name || "Empresa não informada";
    (byCompany[k] = byCompany[k] || []).push(c);
  });
  const companies = Object.keys(byCompany).sort((a,b)=>a.localeCompare(b,"pt-BR"));
  const rows = companies.map(company => {
    const people = byCompany[company].slice().sort((a,b)=>String(a.full_name||"").localeCompare(String(b.full_name||""),"pt-BR"));
    const peopleRows = people.map(p => {
      const contact = [
        p.email ? ("E-mail: "+esc(p.email)) : "",
        p.phone ? ("Tel./WhatsApp: "+esc(p.phone)) : ""
      ].filter(Boolean).join(" &nbsp;·&nbsp; ") || "Sem contato cadastrado";
      return '<tr><td class="nm"><b>'+esc(p.full_name||"—")+'</b></td><td>'+esc(p.job_title||"—")+'</td><td>'+contact+'</td></tr>';
    }).join("");
    return '<h2>'+esc(company)+'</h2><table><thead><tr><th>Nome</th><th>Cargo</th><th>Contato</th></tr></thead><tbody>'+peopleRows+'</tbody></table>';
  }).join("");
  const today = new Date().toLocaleDateString("pt-BR");
  const html = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Lista de contatos — AT PROSPECT</title><style>'
    + '@page{margin:28px}body{font:14px/1.5 system-ui,Arial,sans-serif;color:#16121e;max-width:820px;margin:0 auto;padding:32px 24px}'
    + 'header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:3px solid #6d28d9;padding-bottom:14px;margin-bottom:22px}'
    + 'header b{font-size:20px}header span{color:#675f77;font-size:13px}'
    + 'h2{font-size:15px;background:#efe9fd;color:#4c1d95;padding:8px 12px;border-radius:6px;margin:24px 0 8px}'
    + 'table{width:100%;border-collapse:collapse;margin-bottom:4px}th{text-align:left;font-size:11px;letter-spacing:.02em;text-transform:uppercase;color:#675f77;padding:6px 10px;border-bottom:1px solid #d3cde2}'
    + 'td{padding:8px 10px;border-bottom:1px solid #eee;vertical-align:top;font-size:13px}td.nm{width:26%}'
    + 'footer{margin-top:28px;color:#999;font-size:11px;text-align:center}'
    + '@media print{body{padding:0}}</style></head><body>'
    + '<header><b>Lista de contatos</b><span>Gerado em '+today+' pelo AT PROSPECT</span></header>'
    + rows
    + '<footer>Documento de uso interno — confirme os dados antes do contato.</footer>'
    + '<script>window.onload=()=>setTimeout(()=>window.print(),300)<'+'/script></body></html>';
  const win = window.open("", "_blank");
  if(!win){ toast("O navegador bloqueou a nova aba. Libere pop-ups para este site e tente novamente."); return; }
  win.document.open(); win.document.write(html); win.document.close();
});

/* ==========================================================================
   14-c) SUGESTÃO DE PADRÃO DE E-MAIL (gratuita, honesta sobre o limite)
   Não existe serviço gratuito e confiável que "puxe" e-mail/telefone
   verificado de profissionais — isso tem custo real em qualquer ferramenta
   séria (por isso o Snov.io, já integrado, cobra créditos). O que É possível
   de graça: sugerir os formatos de e-mail mais comuns a partir do nome da
   pessoa e do domínio da empresa, para o usuário confirmar manualmente.
   Nunca inventa telefone — não há padrão possível para isso.
   ========================================================================== */
function normalizeNamePart(s){
  return String(s||"").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"") // remove acentos
    .replace(/[^a-z]/g,"");
}
AT.suggestEmails = safe(function(){
  const full = ($("#liFullName")||{}).value || "";
  const domain = (($("#liEmailDomain")||{}).value || "").trim().toLowerCase().replace(/^https?:\/\//,"").replace(/^www\./,"").replace(/\/.*$/,"");
  const parts = full.trim().split(/\s+/).map(normalizeNamePart).filter(Boolean);
  const host = $("#liEmailSuggestions");
  if(!host) return;
  if(!parts.length || !domain){
    toast("Preencha o nome completo e o domínio da empresa para sugerir padrões.");
    host.innerHTML = "";
    return;
  }
  const first = parts[0], last = parts[parts.length-1], firstInit = first[0]||"";
  const patterns = Array.from(new Set([
    `${first}.${last}@${domain}`,
    `${first}${last}@${domain}`,
    `${firstInit}${last}@${domain}`,
    `${first}@${domain}`,
    `${first}.${firstInit}@${domain}`
  ]));
  host.innerHTML = patterns.map(p=>'<button type="button" class="chip" data-fill-email>'+esc(p)+'</button>').join("");
  $$('[data-fill-email]', host).forEach(b=> on(b,"click", ()=>{ $("#liEmail").value = b.textContent; }));
});

/* ==========================================================================
   15) CHAT — "voltar" no celular (acompanha o que já existe em chat-v7/v8)
   ========================================================================== */
function initChatMobileBack(){
  on($("#atChatBackBtn"), "click", ()=> $("#atChatLayout")?.classList.remove("room-open"));
  if(typeof window.openAtChatConversation === "function"){
    const base = window.openAtChatConversation;
    window.openAtChatConversation = async function(id){ await base(id); if(innerWidth<=700) $("#atChatLayout")?.classList.add("room-open"); };
  }
}

/* ==========================================================================
   16) LINKEDIN — troca simples de abas (lista / cadastrar / buscar)
   ========================================================================== */
function initLinkedInTabs(){
  const tabs = $$("[data-li-tab]");
  if(!tabs.length) return;
  tabs.forEach(b=> on(b, "click", ()=>{
    const key=b.dataset.liTab;
    $$("[data-li-tab]").forEach(x=>x.setAttribute("aria-selected", String(x===b)));
    ["list","form","find"].forEach(k=> $("#liTab-"+k)?.classList.toggle("hidden", k!==key));
  }));
  $$("[data-li-tab-go]").forEach(b=> on(b,"click", ()=> $('[data-li-tab="'+b.dataset.liTabGo+'"]')?.click()));
}

/* ==========================================================================
   17) INICIALIZAÇÃO
   ========================================================================== */
function boot(){
  initAppearanceControls();
  initDevMode();
  initLayout();
  initNavigation();
  initMenus();
  initHelp();
  initPalette();
  initShortcuts();
  initLeadsTable();
  initSearchSelectionBar();
  initDismissables();
  initTour();
  initChatMobileBack();
  initLinkedInTabs();
  watchFirstLogin();
  wrapRenderForDashboard();
  syncRoleAttr();
  paintNavState(AT.currentPage);
  AT.syncMyAvatar();
  setInterval(safe(AT.syncMyAvatar), 4000);
  setInterval(safe(renderNotifications), 15000);
  // Links do manifest/atalhos do app (ex.: /#search) abrem direto na tela certa
  const hash = (location.hash||"").replace("#","");
  if(hash && PAGE_LABEL[hash]) setTimeout(()=>{ try{ go(hash); }catch(e){} }, 30);
}
boot();
})();
