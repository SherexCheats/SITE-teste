(() => {
 const $=s=>document.querySelector(s);
 function el(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
 async function call(action,body){const res=await fetch("/api/identity/"+action,body===undefined?{cache:"no-store"}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await res.json();if(!res.ok)throw Error(data.error||"Não foi possível concluir.");return data;}
 function button(label,fn){const b=el("button",label);b.type="button";b.className="button secondary small";if(fn)b.onclick=fn;return b;}
 function input(form,label,type,name,ac){const wrap=el("label",label),i=el("input");i.type=type;i.name=name;i.required=true;i.autocomplete=ac;i.maxLength=type==="email"?80:256;wrap.append(i);form.append(wrap);return i;}
 const enabled=document.documentElement.hasAttribute("data-nv-auth");
 const card=$(".auth-card");
 if(card&&enabled){
  const query=new URLSearchParams(location.search),frag=new URLSearchParams(location.hash.slice(1));
  window.addEventListener("hashchange",()=>{
    const incoming=new URLSearchParams(location.hash.slice(1));
    if(incoming.has("token_hash")&&["email","recovery"].includes(incoming.get("type")))location.reload();
  });
  const token=frag.get("token_hash"),type=frag.get("type");if(token)history.replaceState(null,"",location.pathname+location.search);
  const title=el("h1"),tabs=el("div"),form=el("form"),feedback=el("p"),brand=el("div","SherexCheats");brand.className="eyebrow";tabs.className="identity-tabs";feedback.setAttribute("role","status");form.className="identity-form";
  const policies=el("nav","");policies.className="nv-law-links";policies.setAttribute("aria-label","Documentos da loja");
  for(const [label,href] of [["Termos de uso","termos.html"],["Política de privacidade","privacidade.html"]]){
    const a=el("a",label);a.href=href;a.target="_blank";a.rel="noopener noreferrer";policies.append(a);
  }
  card.replaceChildren(brand,title,tabs,form,feedback,policies);
  const names={login:"Entrar",register:"Criar conta",inbox:"Confira seu e-mail",recover:"Esqueci minha senha",resend:"Reenviar confirmação",reset:"Definir nova senha",confirm:"Verificar e-mail","mfa-login":"Confirmar segundo fator"};
  let mode=token?(type==="recovery"?"reset":"confirm"):query.get("etapa")==="segundo-fator"?"mfa-login":query.get("etapa")==="recuperar"?"recover":"login";
  const googleButton=button("Continuar com Google",async e=>{const b=e.currentTarget;b.disabled=true;try{location.assign((await call("google",{next:query.get("return_to")})).next);}catch(err){feedback.textContent=err.message;b.disabled=false;}});
  function attachGoogle(){if(mode==="login"&&card.dataset.google==="true"&&!form.contains(googleButton))form.append(googleButton);}
  let rememberedEmail="";
  function switchMode(next){
   rememberedEmail=form.elements.email?.value||rememberedEmail;
   mode=next;paint();(form.elements.email||form.querySelector("button"))?.focus();
  }
  function paint(){
   form.onsubmit=null;
   title.textContent=names[mode];tabs.replaceChildren();form.replaceChildren();feedback.textContent="";
   if(["login","register","recover","resend"].includes(mode))for(const t of ["login","register"]){const b=button(names[t],()=>switchMode(t));b.setAttribute("aria-pressed",String(mode===t));tabs.append(b);}
   if(["login","register","recover","resend"].includes(mode)){
     const email=input(form,"Gmail","email","email","email");email.placeholder="nome@gmail.com";email.value=rememberedEmail;
     email.addEventListener("input",()=>email.setCustomValidity(""));
     email.addEventListener("blur",()=>{if(email.value&&!email.value.trim().toLowerCase().endsWith("@gmail.com"))email.setCustomValidity("Use um endereço @gmail.com.");});
   }
   card.dataset.step=mode;
   if(mode==="inbox"){
    form.append(el("p","Confira a caixa de entrada e o spam de "+rememberedEmail+". Para ativar um novo cadastro, abra a mensagem da SherexCheats e confirme seu endereço."),
      button(names.resend,()=>switchMode("resend")),button("Voltar para entrar",()=>switchMode("login")));
    title.tabIndex=-1;title.focus();return;
   }
   if(["login","register","reset"].includes(mode)){
    const pass=input(form,"Senha da SherexCheats","password","password",mode==="login"?"current-password":"new-password");
    if(mode!=="login"){pass.minLength=12;pass.placeholder="Mínimo de 12 caracteres";input(form,"Confirme a senha","password","confirm","new-password").minLength=12;}
    let concealTimer;
    const toggle=button("Mostrar senha",()=>setVisible(pass.type==="password"));
    function setVisible(show){
      clearTimeout(concealTimer);
      if(!form.contains(pass))return;
      for(const i of form.querySelectorAll('[name=password],[name=confirm]'))i.type=show?"text":"password";
      toggle.textContent=show?"Ocultar senha":"Mostrar senha";
      if(show)concealTimer=setTimeout(()=>setVisible(false),20000);
    }
    toggle.dataset.passwordToggle="";form.append(toggle);
   }
   if(mode==="login"){const label=el("label"),check=el("input");check.type="checkbox";check.name="remember";label.className="inline-check";label.append(check," Lembrar por 30 dias");form.append(label);}
   if(mode==="mfa-login")input(form,"Código do autenticador ou código de recuperação","password","code","one-time-code");
   const submit=el("button",names[mode]);submit.className="button primary";form.append(submit);
   if(mode==="confirm"||mode==="reset"){const step=mode==="confirm"?"resend":"recover";form.append(button("Solicitar outro link",()=>switchMode(step)));}
   attachGoogle();
   if(["login","register","recover","resend"].includes(mode)){
    const links=el("div");links.className="account-help-links";
    for(const step of ["recover","resend"])if(step!==mode)links.append(button(names[step],()=>switchMode(step)));
    form.append(links);
   }
   form.onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form));if("confirm" in data&&data.confirm!==data.password){feedback.textContent="As senhas precisam coincidir.";return;}
    const submittedMode=mode;feedback.textContent="";submit.disabled=true;submit.setAttribute("aria-busy","true");
    try{const r=await call(mode,{...data,remember:data.remember==="on",next:query.get("return_to"),token});if(mode!==submittedMode)return;if(r.next){location.assign(r.next);return;}
    if(mode==="register"||mode==="resend"){rememberedEmail=data.email;mode="inbox";paint();return;}
    if(mode==="reset"){mode="login";paint();}feedback.textContent=r.message||"Concluído.";}
    catch(err){if(mode===submittedMode)feedback.textContent=err.message;}finally{submit.disabled=false;submit.removeAttribute("aria-busy");}};
  }
  paint();if(query.has("erro"))feedback.textContent="O login com Google não foi concluído.";
  document.addEventListener("nv:auth-options",({detail})=>{
    card.dataset.google=String(!!detail.google);
    if(detail.google)attachGoogle();else googleButton.remove();
  });
 }
 const zone=$("#nv-security");
 if(zone&&enabled){
  const signout=document.querySelector('.account-session-actions a[href^="/signout-with-chatgpt"]');
  if(signout){
    const exit=button("Sair da conta",async()=>{exit.disabled=true;try{const data=await call("logout",{});location.assign(data.next);}catch(err){output.textContent=err.message;exit.disabled=false;}});
    signout.replaceWith(exit);
  }
  zone.hidden=false;const output=zone.querySelector("output"),list=zone.querySelector("ul"),code=zone.querySelector("input");
  const others=button("Encerrar outras sessões");
  others.dataset.action="other-sessions";others.hidden=true;list.after(others);
  const historyPanel=el("details"),events=el("ol");
  historyPanel.className="nv-history";historyPanel.append(el("summary","Atividade recente"),events);zone.append(historyPanel);
  const titles={"login.success":"Login realizado","logout":"Sessão encerrada","sessions.others.closed":"Outras sessões encerradas","profile.changed":"Perfil atualizado","password.changed":"Senha alterada","account.verified":"E-mail confirmado","revoke":"Sessões encerradas"};
  async function refresh(){const data=await call("sessions");
   events.replaceChildren(...data.history.map(row=>{const item=el("li"),time=el("time",new Date(row.time).toLocaleString(document.documentElement.lang));time.dateTime=new Date(row.time).toISOString();item.append(el("span",titles[row.event]),time);return item}));
   historyPanel.hidden=!events.children.length;
   others.hidden=!data.sessions.some(s=>!s.current);list.replaceChildren(...data.sessions.map(s=>el("li",s.client+" · "+(s.current?"sessão atual · ":"")+"expira em "+new Date(s.expires).toLocaleString("pt-BR"))));for(const b of zone.querySelectorAll("[data-when]"))b.hidden=(b.dataset.when==="enabled")!==data.mfa;}
  zone.addEventListener("click",async e=>{const b=e.target.closest("[data-action]");if(!b)return;
   if(["other-sessions","revoke","mfa-disable"].includes(b.dataset.action)&&!confirm(b.textContent+"?"))return;
   b.disabled=true;
   try{const r=await call(b.dataset.action,b.dataset.action.startsWith("mfa-")?{code:code.value}:{});code.value="";
    if(r.next){location.assign(r.next);return;}
    output.clearPrivate?.();if(r.seed||r.backup)nvPrivate(output,r.seed||r.backup,r.seed?"Chave do autenticador":"Código de recuperação");else output.textContent="Configuração atualizada.";await refresh();
   }catch(err){output.textContent=err.message;}finally{b.disabled=false;}});
  refresh().catch(err=>output.textContent=err.message);
 }
})();
