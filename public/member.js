(() => {
 const root=document.getElementById("member-area"), release=document.getElementById("release-history");
 if(!root&&!release)return;
 const txt=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
 const formatDate=v=>new Date(v).toLocaleString("pt-BR");
 const status={rejected:"Pagamento recusado",cancelled:"Pagamento cancelado",pending:"Aguardando confirmação",paid:"Pagamento aprovado",revoked:"Pagamento revertido",received:"Em análise",approved:"Aprovada",declined:"Recusada"};
 async function api(path,data){const r=await fetch(path,data?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}:{cache:"no-store"});
 const json=await r.json();if(!r.ok)throw Error(json.error||"Não foi possível concluir.");return json;}
 const notice=document.querySelector("#account-notice");
 const report=e=>{if(notice)notice.textContent=e.message;};
 function action(label,fn){const b=txt("button",label);b.className="button secondary small";b.type="button";b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){report(e);}finally{b.disabled=false;}};return b;}
 function renderAlerts(data){
   const feed=document.querySelector("#notifications");
   if(!feed)return;
   const host=feed.querySelector("div"), summary=feed.querySelector("summary");
   const nav=document.querySelector('.account-jumps a[href="#notifications"]');
   const filters=txt("div",""), list=txt("div",""), state=txt("p",""), controls=txt("div","");
   filters.className="nv-alert-tabs";controls.className="nv-alert-actions";list.className="nv-alert-list";
   state.setAttribute("role","status");
   let filter="all";
   const options=[["all","Todas"],["new","Não lidas"],["ticket","Chamados"],["version","Versões"]];
   for(const [key,label] of options){
     const b=txt("button",label);b.type="button";b.dataset.key=key;
     b.onclick=()=>{filter=key;draw();};filters.append(b);
   }
   async function sync(mark){
     refresh.disabled=read.disabled=true;list.setAttribute("aria-busy","true");
     try{
       if(mark){
         const seen=Math.max(...data.items.map(v=>v.time));
         await api("/api/alerts",{seen});
         data.seen=seen;document.querySelector(".nv-new-release")?.remove();
       }else data=await api("/api/alerts");
       draw();
     }catch{state.textContent="Não foi possível atualizar as notificações.";}
     finally{list.removeAttribute("aria-busy");refresh.disabled=read.disabled=false;if(mark&&read.hidden)refresh.focus();}
   }
   const refresh=action("Atualizar",()=>sync(false)),read=action("Marcar todas como lidas",()=>sync(true));
   controls.append(refresh,read);host.replaceChildren(filters,state,list,controls);
   function draw(){
     const unseen=v=>v.time>data.seen;
     const count=data.items.filter(unseen).length;
     summary.replaceChildren(txt("span","Notificações"));
     nav?.querySelector(".nv-unread-total")?.remove();
     if(count){
       const badge=txt("span",String(count));badge.className="nv-unread-total";
       summary.append(badge);nav?.append(badge.cloneNode(true));
     }
     for(const b of filters.children)b.setAttribute("aria-pressed",String(b.dataset.key===filter));
     const rows=data.items.filter(v=>filter==="all"||(filter==="new"?unseen(v):v.kind===filter));
     read.hidden=!count||filter!=="all";
     list.replaceChildren();
     state.textContent=rows.length?"":filter==="all"?"Você está em dia.":"Nenhuma notificação neste filtro.";
     for(const v of rows){
       const ticket=v.kind==="ticket",link=txt("a",""),title=txt("strong",v.title);
       title.translate=false;
       link.href=ticket?"suporte.html#ticket-"+encodeURIComponent(v.ref):"status.html#release-history";
       link.append(txt("span",ticket?"Resposta em chamado":"Versão"),title,txt("small",new Date(v.time).toLocaleString(document.documentElement.lang)));
       if(unseen(v))link.append(txt("em","Não lida"));
       list.append(link);
     }
   }
   draw();
 }
 async function load(){
 const [alerts,account]=await Promise.all([api("/api/alerts"),api("/api/account")]);
 renderAlerts(alerts);
 const orders=document.querySelector("#order-list"), downloads=document.querySelector("#download-list");
 const profile=document.querySelector("#profile-data");document.querySelector("#nickname-form").elements.nickname.value=account.profile.nickname||"";const emailHost=txt("div","");profile.replaceChildren(txt("strong",account.profile.nickname||"Minha conta"),emailHost);nvPrivate(emailHost,account.profile.email||"Conta autenticada","E-mail");
 if(account.profile.discord){profile.append(txt("p","Discord · "+account.profile.discord),action("Desvincular Discord",async()=>{await api("/api/discord/unlink",{});await load();}));}
 else if(account.profile.discordEnabled)profile.append(action("Vincular Discord",async()=>{location.assign((await api("/api/discord/connect",{})).url);}));
 orders.replaceChildren();downloads.replaceChildren();
 let orderFilter=root.querySelector("#nv-order-filter");
 if(!orderFilter){
   const tools=txt("div","");tools.className="nv-order-tools";
   orderFilter=document.createElement("select");orderFilter.id="nv-order-filter";
   orderFilter.setAttribute("aria-label","Filtrar pedidos");
   for(const [value,label] of Object.entries({all:"Todos os pedidos",paid:"Pagamento aprovado",pending:"Aguardando confirmação",rejected:"Pagamento recusado",cancelled:"Pagamento cancelado",revoked:"Pagamento revertido"}))orderFilter.append(new Option(label,value));
   const total=txt("output","");total.setAttribute("aria-live","polite");tools.append(orderFilter,total);orders.before(tools);
   orderFilter.onchange=()=>{
     let count=0;
     for(const row of orders.querySelectorAll("article")){
       row.hidden=orderFilter.value!=="all"&&row.dataset.state!==orderFilter.value;
       if(!row.hidden)count++;
     }
     total.textContent=count+" / "+orders.querySelectorAll("article").length;
   };
 }
 orderFilter.parentElement.hidden=account.orders.length<2;
 if(account.sandbox&&window.NOVAK.settings.sales===true)orders.append(action("Testar FiveM · 1 dia na sandbox",async()=>{
   const pref=await api("/api/checkout",{id:crypto.randomUUID(),sku:"fivem",plan:"1-dia",sandbox:true});
   location.assign(pref.url);
 }));
 if(!account.orders.length)orders.append(txt("p","Seus pedidos aparecerão aqui após o início de uma compra."));
 for(const o of account.orders){
  const row=txt("article","");row.className="order-row";row.dataset.state=o.state;row.append(txt("strong",o.title+(o.payment_env==="test"?" · teste":"")),txt("small",formatDate(o.created)+" · "+(o.cents/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})),txt("span",o.blocked?"Acesso suspenso":o.source==="reward"?"Prêmio da comunidade":o.source==="key"?"Chave resgatada":status[o.state]||o.state));
  if(o.source==="checkout")row.append(action("Consultar pagamento",async()=>{await api("/api/orders/"+o.id+"/sync",{});await load();notice.textContent="Situação consultada no Mercado Pago.";}));
  if(o.manual_delivery){
    row.append(txt("small",(window.nvTranslate?.("Pedido")||"Pedido")+" "+o.id));
    if(o.state==="paid"&&!o.blocked){
      row.append(txt("p","Pagamento aprovado. A entrega é manual pelo Discord; informe este número do pedido ao suporte."));
      const support=txt("a","Falar com suporte no Discord");support.className="button secondary small";support.href=window.NOVAK?.supportUrl||"suporte.html";support.target="_blank";support.rel="noopener noreferrer";row.append(support);
    }else if(o.state==="pending")row.append(txt("p","A entrega é manual e acontece após a confirmação do pagamento."));
  }
  orders.append(row);
  if(!o.manual_delivery&&!o.blocked&&o.state==="paid"&&o.expires>Date.now()){const a=txt("a","Baixar "+o.title);a.className="button primary";a.href="/api/orders/"+o.id+"/download";downloads.append(a,txt("p","Acesso até "+formatDate(o.expires)));}}
 if(account.orders.length<2)orderFilter.value="all";
 orderFilter.onchange();
  if(!downloads.children.length)downloads.append(txt("p",account.orders.some(o=>o.manual_delivery)?"Os pedidos com entrega manual aparecem em Compras e licenças. Fale com o suporte no Discord após a confirmação do pagamento.":"Seus downloads ficam disponíveis aqui enquanto a licença estiver ativa."));
 document.querySelector("#requests").replaceChildren(...account.requests.map(v=>txt("p",v.kind+" · "+status[v.state])));
 if(account.partner){
   const box=document.querySelector("#requests"),p=account.partner;
   const url=location.origin+"/r/"+p.code;
   const label=txt("label","Seu link de indicação"),input=document.createElement("input");input.readOnly=true;input.value=url;label.append(input);
   box.append(txt("p","Comissão apurada: "+(p.commission/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})+" · transferências desativadas."));box.append(label,action("Copiar link",async()=>{await navigator.clipboard.writeText(url);notice.textContent="Link copiado.";}),txt("p",p.orders+" pedidos indicados · "+p.paid+" aprovados · "+(p.sales/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})+" em vendas."));
 }
 const weekly=await api("/api/rewards"),section=document.querySelector("#weekly-reward");
 section.hidden=!weekly.enabled&&!weekly.history.length;
 const offer=section.querySelector("div");offer.replaceChildren();
 if(weekly.offer){offer.append(txt("p",weekly.offer.title+" · chance de "+weekly.offer.percent+"% por giro gratuito."),txt("p",weekly.offer.terms));
 if(weekly.next>Date.now())offer.append(txt("p","Próximo giro em "+formatDate(weekly.next)));
 else offer.append(action("Girar gratuitamente",async()=>{const result=await api("/api/rewards",{});await load();notice.textContent=result.won?"Você ganhou uma licença. Abra Downloads.":"Giro registrado. Consulte a data do próximo giro.";}));}
 for(const draw of weekly.history)offer.append(txt("small",formatDate(draw.drawn)+" · "+(draw.sku?"Licença recebida":"Sem prêmio")));
 const entries=document.querySelector("#runtime-list>div"),now=Date.now();
 const licenses=account.runtime||[],valid=l=>!l.revoked&&!l.blocked&&l.state==="paid"&&(l.until_ms===null||l.until_ms>now);
 const overview=document.querySelector("#account-overview");overview.replaceChildren();overview.hidden=false;
  const library=account.orders.filter(o=>!o.manual_delivery&&!o.blocked&&o.state==="paid"&&o.expires>now);
 for(const [link,count,label] of [["compras",account.orders.length,"Pedidos"],["runtime-list",licenses.filter(valid).length,"Licenças ativas"],["downloads",library.length,"Downloads disponíveis"]]){
   const item=document.createElement("a");item.href="#"+link;item.append(txt("strong",String(count)),txt("span",label));overview.append(item);
 }
 entries.replaceChildren();
 if(!licenses.length)entries.append(txt("p","Você ainda não tem licenças de execução."));
 const events={issue:"Emissão",activate:"Ativação",deactivate:"Desativação",release:"Sessão encerrada pela equipe",revoke:"Revogação",renew:"Renovação",rotate:"Chave substituída",suspend:"Sessão encerrada por suspensão",refund:"Estorno","owner/end":"Sessão encerrada por você"};
 for(const license of licenses){
   const card=document.createElement("article");card.className="license-row";
   const live=valid(license),label=license.revoked||license.state==="revoked"?"Revogada":license.blocked?"Suspensa":license.state!=="paid"?"Inativa":live?"Ativa":"Expirada";
   const state=txt("span",label);state.className="license-state";state.dataset.live=String(live);
   const head=txt("div","");head.append(txt("h3",license.title),state);
   card.append(head,txt("p",license.until_ms===null?"Permanente":"Validade até "+formatDate(license.until_ms)));
   if(live&&license.session_until>now){
     card.append(txt("p","Sessão ativa até "+formatDate(license.session_until)),action("Encerrar sessão",async()=>{
       await api("/api/runtime-session/end",{id:license.id});await load();notice.textContent="Sessão do programa encerrada.";
     }));
   }
   const details=txt("details","");details.append(txt("summary","Histórico e identificação"),txt("p","Pedido "+license.order_id));
   for(const event of account.runtimeHistory||[])if(event.license_id===license.id)details.append(txt("p",formatDate(event.created)+" · "+(events[event.event]||event.event)));
   card.append(details);entries.append(card);
 }
 if(account.partner&&account.withdrawEnabled){const box=document.querySelector("#requests"),field=document.createElement("input");field.type="number";field.step="0.01";field.min="1";field.setAttribute("aria-label","Valor da solicitação em reais");box.append(txt("p","Saldo para solicitação: "+(account.partner.available/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})),field,action("Registrar solicitação",async()=>{await api("/api/partners/withdraw",{cents:Math.round(Number(field.value)*100)});await load();}));for(const req of account.partner.requests)box.append(txt("p",formatDate(req.created)+" · "+(req.cents/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})+" · "+req.state));}
 if(account.admin)await loadAdmin();
 }
 async function loadAdmin(){const admin=document.querySelector("#store-admin");admin.hidden=false;
 const result=await api("/api/admin/overview");const list=document.querySelector("#admin-list");list.replaceChildren();
 list.append(txt("h3","Pedidos recentes"),...result.orders.map(o=>txt("p",o.title+" · "+status[o.state])));
 if(!result.orders.length)list.append(txt("p","Nenhum pedido recebido."));
 list.append(txt("h3","Solicitações de parceria"));
 if(!result.requests.length)list.append(txt("p","Nenhuma solicitação recebida."));
 for(const r of result.requests){const box=txt("article","");box.className="order-row";box.append(txt("strong",r.kind+" · "+r.contact),txt("p",r.proposal),txt("small",status[r.state]));
 if(r.state==="received")for(const [label,state] of [["Aprovar","approved"],["Recusar","declined"]])box.append(action(label,async()=>{await api("/api/admin/review",{owner:r.owner,kind:r.kind,state});await loadAdmin();}));list.append(box);}
 }
 function watch(host,prefs){
   const panel=txt("div","");panel.className="nv-follow";
   const title=txt("strong","Alertas de lançamento"),note=txt("small","Receba avisos no site quando uma versão for publicada.");
   const set=v=>{button.textContent=v.following?"Seguindo lançamentos":"Acompanhar lançamentos";button.setAttribute("aria-pressed",String(!!v.following))};
   const button=action("",async()=>{try{const data=await api("/api/preferences",{following:button.getAttribute("aria-pressed")!=="true"});set(data);if(!data.following)document.querySelector(".nv-new-release")?.remove()}catch{note.textContent="Tente novamente em instantes."}});
   const box=txt("div","");box.append(title,note);panel.append(box,button);host.before(panel);set(prefs);
 }
 if(release){
   if(document.documentElement.hasAttribute("data-member"))api("/api/preferences").then(v=>watch(release,v)).catch(()=>{});
   const check=document.querySelector("#health-check"),warning=document.querySelector("#notes-warning");
   const salesState=document.getElementById("sales-state");
   function showSales(text=""){
     salesState.textContent=window.nvTranslate?.(text)||text;
   }
   function showHealth(data){
     if(data.ok!==true||typeof data.sales!=="boolean")throw Error();
     salesState.dataset.state=data.sales?"active":"paused";
     showSales(data.sales?"Vendas habilitadas":"Vendas pausadas");
   }
   let generation=0,recheck=false;
   async function readService(id,path,render,revision){
     const result=document.getElementById(id+"-result"),time=document.getElementById(id+"-time");
     const start=performance.now();
     result.textContent="Verificando…";result.removeAttribute("data-ok");time.textContent="";
     try{
       const response=await fetch(path,{cache:"no-store",signal:AbortSignal.timeout(8000)});
       if(!response.ok)throw Error();
       const data=await response.json();
       if(revision!==generation)return;
       if(!navigator.onLine)throw Error();
       render(data);
       result.textContent="Conexão confirmada";result.dataset.ok="true";
       time.textContent=new Date().toLocaleTimeString(document.documentElement.lang)+" · "+Math.round(performance.now()-start)+" ms";
     }catch{
       if(revision!==generation)return;
       result.textContent="Não foi possível verificar";result.dataset.ok="false";
       time.textContent=new Date().toLocaleTimeString(document.documentElement.lang);
       if(id==="health")showSales("Vendas sem confirmação");
       if(id==="notes"){
         warning.hidden=false;
         warning.textContent=release.childElementCount?"Exibindo o último histórico carregado. A atualização falhou.":"Tente novamente em instantes.";
       }
     }
   }
   const query=document.getElementById("release-query");
   const normalize=text=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
   let records=[],lastNotes;
   function matchNotes(){
     const words=normalize(query.value.trim()).split(/\s+/);
     let count=0;
     for(const {entry,search} of records){
       entry.hidden=!words.every(word=>search.includes(word));
       if(!entry.hidden)count++;
     }
     document.getElementById("release-count").textContent=count+" / "+records.length;
     document.getElementById("release-empty").hidden=!records.length||count>0;
   }
   query.oninput=matchNotes;
   function showNotes({notes}){
     if(!Array.isArray(notes))throw Error();
     const signature=JSON.stringify([document.documentElement.lang,notes]);
     if(signature===lastNotes){warning.hidden=true;return;}
     const entries=notes.map(n=>{
       const entry=txt("article","");
       entry.append(txt("strong",n.sku+" · "+n.version),txt("p",n.body),txt("small",formatDate(n.published)));
       return entry;
     });
     records=entries.map(entry=>({entry,search:normalize(Array.from(entry.children,child=>child.textContent).join(" "))}));
     document.getElementById("release-filter").hidden=!records.length;
     matchNotes();
     if(!entries.length)entries.push(txt("p","Ainda não há versões publicadas."));
     release.replaceChildren(...entries);
     lastNotes=signature;
     warning.hidden=true;
   }
   async function probe(){
     if(document.hidden){recheck=true;return;}
     if(check.disabled||!navigator.onLine)return;
     const revision=++generation;
     recheck=false;
     check.disabled=true;
     delete salesState.dataset.state;
     showSales();
     try{
       await Promise.all([
         readService("health","/api/health",showHealth,revision),
         readService("notes","/api/releases",showNotes,revision)
       ]);
     }finally{if(revision===generation)check.disabled=false}
   }
   check.onclick=probe;
   window.addEventListener("online",()=>{check.disabled=false;probe()});
   function offline(){
     generation++;
     check.disabled=true;
     delete salesState.dataset.state;
     showSales("Vendas sem confirmação");
     for(const key of ["health","notes"]){
       const result=document.getElementById(key+"-result");
       result.dataset.ok="false";
       result.textContent=window.nvTranslate?.("Sem conexão")||"Sem conexão";
       document.getElementById(key+"-time").textContent="";
     }
   }
   window.addEventListener("offline",offline);
   document.addEventListener("visibilitychange",()=>{if(recheck&&!document.hidden)probe()});
   window.addEventListener("pageshow",e=>{if(e.persisted)probe()});
   if(navigator.onLine)probe();else offline();
 }
 if(!root)return;
 const cover=txt("div","");cover.className="nv-cover-id";cover.hidden=true;
 const portrait=txt("span","");portrait.className="nv-portrait";portrait.setAttribute("aria-hidden","true");
 const caption=txt("div","");caption.append(txt("small","SherexCheats CLUB"),txt("strong","Meu perfil"));
 cover.append(portrait,caption);document.querySelector("#profile-data").before(cover);
 const controls=txt("div","");controls.className="nv-design";
 function publicIdentity(v){
   const form=txt("form",""),label=txt("label","Apelido público no chat"),input=txt("input","");
   const hint=txt("small","Use de 3 a 20 letras, números ou _ e comece com uma letra.");
   const preview=txt("strong",""),sample=txt("div",""),feedback=txt("output",""),actions=txt("div","");
   form.className="nv-chat-identity";form.id="chat-identity";
   const fromProfile=txt("button","Usar nome do perfil"),reset=txt("button","Desfazer"),save=txt("button","Fixar apelido");
   fromProfile.type=reset.type="button";save.type="submit";
   fromProfile.className=reset.className="text-button";save.className="button primary small";
   input.autocomplete="off";input.spellcheck=false;input.maxLength=20;input.id="public-handle";
   label.htmlFor=input.id;hint.id="handle-hint";input.setAttribute("aria-describedby","handle-hint handle-note");
   const note=txt("small","Ao salvar, o apelido aparece nas mensagens novas e antigas. Seu e-mail continua privado.");
   note.id="handle-note";feedback.setAttribute("role","status");feedback.setAttribute("aria-live","polite");
   let saved=v.chatHandle||"";
   const consent=txt("label",""),check=txt("input",""),supportLink=txt("a","Solicitar correção");
   supportLink.href="suporte.html";supportLink.className="text-button";
   check.type="checkbox";check.required=true;consent.className="nv-consent";
   consent.append(check,txt("span","Confirmo a grafia. Só o suporte poderá corrigir meu apelido."));
   function locked(){
     note.textContent="Apelido fixado. Solicite uma correção ao suporte.";
     label.removeAttribute("for");
     form.replaceChildren(label,sample,note,supportLink,feedback);
   }
   input.value=saved;sample.className="nv-handle-sample";const miniature=txt("span","");miniature.className="nv-portrait";miniature.setAttribute("aria-hidden","true");
   sample.append(miniature,txt("small","Prévia no chat"),preview);
   const syncSample=()=>{
     miniature.dataset.avatar=portrait.dataset.avatar;
     sample.dataset.frame=cover.dataset.frame;
     sample.dataset.tone=cover.dataset.tone;
   };
   syncSample();
   new MutationObserver(syncSample).observe(cover,{attributes:true,subtree:true,attributeFilter:["data-avatar","data-frame","data-tone"]});
   const paint=()=>{
     const value=input.value.trim();
     preview.translate=!value;
     preview.textContent=value?(v.chatStaff?"Equipe SherexCheats · ":"")+"@"+value:v.chatStaff?"Equipe SherexCheats":"Nome automático";
     save.disabled=!check.checked||!input.validity.valid||!value;
     reset.hidden=value===saved;
   };
   input.required=true;input.pattern="[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ0-9_]{2,19}";check.onchange=paint;
   input.oninput=()=>{check.checked=false;feedback.textContent="";paint()};
   reset.onclick=()=>{input.value=saved;input.oninput();input.focus()};
   fromProfile.onclick=()=>{
     const name=document.querySelector("#nickname-form").elements.nickname.value.trim();
     if(!name||name.includes("@")){feedback.textContent="Digite um apelido sem e-mail.";input.focus();return;}
     input.value=name.normalize("NFC").replace(/\s+/g,"_").slice(0,20);
     input.oninput();input.focus();input.select();
   };
   form.onsubmit=async e=>{
     e.preventDefault();if(save.disabled)return;
     check.disabled=input.disabled=save.disabled=reset.disabled=fromProfile.disabled=true;feedback.textContent="";
     try{
       const result=await api("/api/preferences",{chatHandle:input.value.trim(),confirmHandle:check.checked});
       saved=input.value=result.chatHandle;
       feedback.textContent="Apelido publicado.";locked();
     }catch(error){feedback.textContent=error.message;}
     finally{check.disabled=input.disabled=reset.disabled=fromProfile.disabled=false;paint();}
   };
   actions.append(save,reset);
   form.append(label,input,hint,fromProfile,sample,note,consent,actions,feedback);if(v.handleFixed)locked();
   document.querySelector("#nickname-form").after(form);paint();
   if(location.hash==="#chat-identity"){
     form.closest("details").open=true;(v.handleFixed?supportLink:input).focus({preventScroll:true});form.scrollIntoView({block:"center"});
   }
 }
 function customize(initial){
   let saved={...initial},draft={...initial};
   const groups=[["cover","Capa",["Ghost","Eclipse","Nebula"]],["frame","Moldura",["Clássica","Halo","Órbita"]],["tone","Cor",["Violeta","Rosa","Azul","Âmbar"]]];
   const feedback=txt("output","");feedback.setAttribute("role","status");
   const save=txt("button","Salvar aparência");save.type="button";save.className="button primary small";save.onclick=async()=>{
     controls.inert=true;
     try{
       const result=await api("/api/preferences",{style:draft});
       saved={...result.style};draft={...saved};paint();feedback.textContent="Aparência salva.";
     }catch{feedback.textContent="Tente novamente em instantes."}
     finally{controls.inert=false;paint()}
   };
   const undo=txt("button","Desfazer");undo.type="button";undo.className="text-button";
   undo.onclick=()=>{draft={...saved};feedback.textContent="";paint()};
   function paint(){
     for(const [k] of groups)cover.dataset[k]=draft[k];
     for(const b of controls.querySelectorAll("[data-pick]"))b.setAttribute("aria-pressed",String(draft[b.dataset.pick]===Number(b.value)));
     undo.disabled=save.disabled=groups.every(([k])=>draft[k]===saved[k]);
   }
   for(const [k,title,options] of groups){
     const section=txt("fieldset","");section.append(txt("legend",title));
     options.forEach((label,i)=>{
       const b=txt("button",label);b.type="button";b.dataset.pick=k;b.value=i;
       if(k==="tone")b.dataset.tone=i;
       b.onclick=()=>{draft[k]=i;feedback.textContent="";paint()};section.append(b);
     });controls.append(section)
   }
   const actions=txt("div","");actions.append(save,undo,feedback);
   controls.append(txt("small","A capa fica no seu perfil. A cor e a moldura aparecem também no chat."),actions);
   paint();cover.hidden=false;
 }
 const avatarBox=txt("fieldset","");avatarBox.className="nv-avatar-list";
 avatarBox.append(txt("legend","Avatar da comunidade"));
 cover.after(avatarBox,controls);
 const avatars=["Ghost","Eclipse","Nebula","Orbit","Veil","Solar","Pulse","Echo"];
 const drawAvatar=n=>{portrait.dataset.avatar=n;for(const b of avatarBox.querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.avatar)===n))};
 for(const [id,name] of avatars.entries()){
   const b=action(name,async()=>{
     avatarBox.disabled=true;
     try{drawAvatar((await api("/api/preferences",{avatar:id})).avatar)}
     finally{avatarBox.disabled=false}
   });
   b.dataset.avatar=id;avatarBox.append(b);
 }
 avatarBox.disabled=true;api("/api/preferences").then(v=>{drawAvatar(v.avatar);avatarBox.disabled=false;customize(v.style);publicIdentity(v);
   watch(document.querySelector("#notifications"),v);
   const levels=["Member","Plus","Elite","Phantom","Eclipse"],steps=[0,1,3,6,12];
   const index=steps.filter(n=>v.paid>=n).length-1;
   const badge=txt("section","");badge.className="nv-rank";badge.dataset.level=index;
   const info=txt("div","");info.append(txt("small","SherexCheats CLUB"),txt("h2",levels[index]),txt("span","Compras aprovadas"),txt("strong"," · "+v.paid));
   const track=txt("ol","");
   levels.forEach((name,i)=>{const item=txt("li","");item.classList.toggle("earned",i<=index);
     if(i===index)item.setAttribute("aria-current","step");
     item.append(txt("strong",name),txt("small",String(steps[i])));track.append(item)});
   badge.append(info,track);document.querySelector("#perfil").append(badge);
 }).catch(report);
 for(const select of root.querySelectorAll("select[data-products]"))select.replaceChildren(...window.NOVAK.products.map(p=>new Option(p.name,p.id)));
 const keyForm=document.querySelector("#issue-form");function selectPlans(){const p=window.NOVAK.products.find(v=>v.id===keyForm.elements.sku.value);keyForm.elements.plan.replaceChildren(...(p?.plans||[]).map(v=>new Option(v.label,v.id)));}selectPlans();keyForm.elements.sku.onchange=selectPlans;keyForm.addEventListener("reset",()=>queueMicrotask(selectPlans));
 document.getElementById("upload-form").onsubmit=async e=>{
   e.preventDefault();const form=e.currentTarget,button=form.querySelector("button"),file=form.elements.file.files[0];
   button.disabled=true;
   try{if(!file||file.size>33554432)throw Error("Selecione um ZIP de até 32 MB.");
   const res=await fetch("/api/admin/upload",{method:"POST",headers:{"Content-Type":"application/zip","X-Product-Id":form.elements.sku.value,"X-Product-Version":form.elements.version.value},body:file});
   const result=await res.json();if(!res.ok)throw Error(result.error);notice.textContent="Arquivo salvo.";form.reset();}
   catch(e){report(e);}finally{button.disabled=false;}
 };
 for(const [id,path] of [["nickname-form","/api/profile"],["availability-form","/api/admin/availability"],["issue-form","/api/admin/issue"],["redeem-form","/api/redeem"],["partner-form","/api/partners"],["release-form","/api/admin/release"]]){
 const f=document.getElementById(id);f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector("button");b.disabled=true;try{const result=await api(path,Object.fromEntries(new FormData(f)));if(result.key)nvPrivate(document.querySelector("#issued-key"),result.key,"Chave de acesso · 60 s",60000);f.reset();await load();notice.textContent=({"nickname-form":"Perfil atualizado.","availability-form":"Disponibilidade atualizada.","issue-form":"Chave emitida. Copie e guarde agora.","redeem-form":"Chave resgatada.","partner-form":"Solicitação recebida.","release-form":"Atualização publicada."})[id];}catch(err){report(err);}finally{b.disabled=false;}};}
 const returned=new URLSearchParams(location.search).get("pedido");
 async function start(){
 if(returned && new URLSearchParams(location.search).get("sandbox")==="1"){
   await load();
   for(let attempt=0;attempt<24;attempt++){
     const account=await api("/api/account");
     if(account.orders.find(order=>order.id===returned)?.state!=="pending")break;
     await new Promise(resolve=>setTimeout(resolve,2500));
   }
   await load();return;
 }
 if(returned&&/^[a-f0-9-]{36}$/.test(returned)){try{await api("/api/orders/"+returned+"/sync",{});}catch(e){report(e);}}await load();}
 const pending=root.querySelectorAll("#order-list,#download-list,#runtime-list");
 for(const item of pending)item.setAttribute("aria-busy","true");
 start().catch(report).finally(()=>{for(const item of pending)item.removeAttribute("aria-busy")});
})();
