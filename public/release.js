(() => {
  const paused=document.documentElement.hasAttribute("data-sales-paused");
  const page=location.pathname.split("/").pop()?.replace(/\.html$/,"")||"index";
  function track(event){
    if(navigator.doNotTrack==="1"||navigator.globalPrivacyControl)return;
    fetch("/api/metrics",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({page,event}),keepalive:true,credentials:"omit",referrerPolicy:"no-referrer"}).catch(()=>{});
  }
  track("page_view");
  window.addEventListener("error",()=>track("frontend_error"),{once:true});
  window.addEventListener("unhandledrejection",()=>track("frontend_error"),{once:true});
  function depth(){
    if(scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight*.75){
      removeEventListener("scroll",depth);track("scroll_depth");
    }
  }
  addEventListener("scroll",depth,{passive:true});
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  if(paused){
    document.querySelector("#cart-dialog")?.close();
    for(const button of document.querySelectorAll("#open-cart,.footer-cart,#add-cart")){
      button.disabled=true;button.hidden=true;
    }
    for(const anchor of document.querySelectorAll("#add-cart,.buy-panel")){
      const button=el("button","Vendas pausadas — entrar na lista de espera","button primary nv-join");
      button.type="button";button.dataset.join="";
      if(anchor.id==="add-cart")anchor.after(button);
      else if(document.querySelector("#program-name"))anchor.append(button);
    }
  }
  const formURL=document.currentScript.dataset.waitForm;
  let lastRequest=0,attempt=0;
  function showRecovery(text,action,label){
    const notice=document.querySelector(".store-notice")||document.body;
    const error=el("div",null,"nv-load-error"),retry=el("button",label,"button secondary small");
    const detail=el("span",text);
    detail.setAttribute("role","alert");
    retry.type="button";retry.onclick=action;
    error.append(detail,retry);notice.append(error);
    retry.focus();
  }
  async function showList(token){
    const id=++lastRequest;
    document.querySelector(".nv-load-error")?.remove();
    if(!token&&location.hostname==="novak-software-store.classicmacaw4.chatgpt.site"){
      location.assign("https://www.sherexcheats.com/#lista");
      return;
    }
    try{
      const url=new URL(formURL,location.href);
      if(attempt)url.searchParams.set("retry",String(attempt));
      const list=await import(url.href);
      if(id===lastRequest)await list.showList(token,track);
    }catch{
      if(id!==lastRequest)return;
      attempt++;
      track("frontend_error");
      showRecovery("Não foi possível abrir o formulário. Tente novamente.",()=>showList(token),"Tentar novamente");
    }
  }
  document.addEventListener("click",e=>{
    if(paused&&e.target.closest("[data-join]")){track("cta_waitlist_click");showList()}
  });
  function openConfirmation(){
    if(paused&&location.hash==="#lista"){
      history.replaceState(history.state,"",location.pathname+location.search);
      showList();
      return;
    }
    const match=location.hash.match(/^#lista=([a-f0-9]{64})$/);
    if(!match){
      if(location.hash.startsWith("#lista=")){
        history.replaceState(history.state,"",location.pathname+location.search);
        lastRequest++;
        document.querySelector(".nv-list[open]")?.close();
        document.querySelector(".nv-load-error")?.remove();
        showRecovery("Link de confirmação incompleto. Abra o link original do e-mail ou volte à lista.",()=>showList(),"Voltar à lista de espera");
      }
      return;
    }
    history.replaceState(history.state,"",location.pathname+location.search);
    document.querySelector(".nv-list[open]")?.close();
    showList(match[1]);
  }
  window.addEventListener("hashchange",openConfirmation);
  openConfirmation();
  const report=document.querySelector('link[data-report]');
  const admin=document.querySelector(".studio .portal-heading");
  if(report&&admin){
    import(report.dataset.report).then(module=>module.mountReport(admin,el)).catch(()=>{
      const error=el("p","Relatório indisponível. Recarregue a página para tentar novamente.");
      error.setAttribute("role","alert");
      admin.after(error);
      track("frontend_error");
    });
  }
})();
