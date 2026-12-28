// SherexCheats · capacidade do provedor, consultada apenas nas páginas que a exibem.
(() => {
  if (!document.documentElement.hasAttribute("data-nv-auth")) return;
  const login=document.querySelector(".auth-card");
  const admin=document.querySelector(".studio .portal-heading");
  const anchor=admin||document.querySelector(".nv-health");
  if(!login&&!anchor)return;
  function item(tag,text,cls){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
  }
  const panel=item("section",null,login?"nv-auth-note":"surface nv-health nv-auth-health");
  const info=item("div"), live=item("div"), title=item("strong"), time=item("small");
  const refresh=item("button",login?"Verificar agora":"Verificar acesso","button secondary small");
  refresh.type="button";
  live.setAttribute("role","status");
  live.setAttribute("aria-atomic","true");
  live.append(title,time);
  if(login){
    panel.hidden=true;
    login.append(panel);
  }else{
    info.append(item("h2","Acesso à conta"),item("p","Configuração de acesso consultada no servidor."));
    panel.append(info);
    anchor.after(panel);
  }
  panel.append(live,refresh);
  const channels=item("div",null,"nv-channels");
  if(!login)panel.append(channels);
  if(admin){
    const help=item("details"),link=item("a","Abrir Supabase");
    link.href="https://supabase.com/dashboard/project/xzkvmrielbpbeklvonpa";
    link.rel="noopener noreferrer";link.target="_blank";
    help.append(item("summary","Como evitar pausas no acesso?"),item("p","No plano gratuito, acompanhe os avisos de inatividade. Se o projeto pausar, restaure o projeto existente e verifique o acesso aqui."),link);
    panel.append(help);
  }
  let current;
  async function verify(){
    current?.abort();
    const abort=new AbortController();
    current=abort;
    refresh.disabled=true;
    panel.setAttribute("aria-busy","true");
    title.textContent="Verificando…";
    time.textContent="";
    delete title.dataset.ok;
    channels.replaceChildren();
    let data={};
    const timer=setTimeout(()=>abort.abort(),8500);
    try{
      if(navigator.onLine){
        const res=await fetch("/api/identity/options",{cache:"no-store",signal:abort.signal});
        if(res.ok)data=await res.json()||{};
      }
    }catch{/* A tela permanece utilizável mesmo sem a consulta. */}
    finally{clearTimeout(timer);}
    if(current!==abort)return;
    current=null;
    refresh.disabled=false;
    panel.removeAttribute("aria-busy");
    const ready=data.available&&data.email&&data.google&&data.signup;
    title.dataset.ok=String(!!ready);
    title.textContent=!navigator.onLine?"Sem conexão com a internet":!data.available?"Não foi possível verificar o serviço de login.":ready?"Conexão confirmada":!data.email?"Acesso por e-mail indisponível":!data.google?"Login com Google indisponível":"Cadastro indisponível";
    if(!login&&data.available){
      for(const [key,label] of [["email","E-mail"],["google","Google"],["signup","Cadastro"]]){
        const line=item("div"),status=item("strong",data[key]?"Disponível":"Indisponível");
        status.dataset.ok=String(!!data[key]);
        line.append(item("span",label),status);channels.append(line);
      }
    }
    if(!login&&Number.isFinite(data.checkedAt))time.textContent=new Date(data.checkedAt).toLocaleString(document.documentElement.lang);
    if(login){
      panel.hidden=!!ready;
      document.dispatchEvent(new CustomEvent("nv:auth-options",{detail:data}));
      if(ready&&refresh===document.activeElement)login.querySelector("input")?.focus();
    }
  }
  refresh.onclick=verify;
  window.addEventListener("online",verify);
  window.addEventListener("offline",verify);
  window.addEventListener("pageshow",e=>{if(e.persisted)verify()});
  verify();
})();
