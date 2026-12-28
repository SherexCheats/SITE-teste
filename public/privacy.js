// Valores de acesso não são inseridos na página até a revelação explícita.
(() => {
 const reset=new Set();
 function conceal(){
   for(const hide of reset)hide();
   const visible=document.querySelector('input[name="password"][type="text"]');
   if(visible)visible.form.querySelector('button[data-password-toggle]')?.click();
 }
 const root=document.documentElement;
 let away=false,printing=false,snapshot=false,timer;
 function update(){
   const covered=away||document.hidden||printing||snapshot;
   root.classList.toggle("nv-screen-away",covered);
   if(covered){
     conceal();
     document.querySelectorAll("video:not([muted])").forEach(v=>{if(!v.paused)v.pause()});
   }
 }
 // A mudança de foco para o chat incorporado não deve apagar a página.
 window.addEventListener("blur",()=>{
   conceal();
   if(window===window.top){
     away=!document.activeElement?.matches("iframe");
     update();
   }
 });
 window.addEventListener("focus",()=>{away=false;update()});
 window.addEventListener("pagehide",()=>{away=true;update()});
 window.addEventListener("pageshow",()=>{away=false;update()});
 window.addEventListener("beforeprint",()=>{printing=true;update()});
 window.addEventListener("afterprint",()=>{printing=false;update()});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)away=false;update()});
 for(const art of document.querySelectorAll(".astral,.program-art")){
   const stamp=document.createElement("span");
   stamp.className="nv-art-signature";stamp.setAttribute("aria-hidden","true");
   stamp.textContent="SherexCheats  /  NOVAKSTORE.COM.BR";art.append(stamp);
 }
 function shortcut(e){
   if(e.key==="Escape")conceal();
   if(e.key==="PrintScreen"||e.code==="PrintScreen"||(e.metaKey&&e.shiftKey&&["KeyS","Digit3","Digit4","Digit5"].includes(e.code))){
     clearTimeout(timer);snapshot=true;update();
     timer=setTimeout(()=>{snapshot=false;update()},1800);
   }
 }
 for(const kind of ["keydown","keyup"])document.addEventListener(kind,shortcut,true);
 window.nvPrivate=(host,value,caption="",expires=0)=>{
   host.clearPrivate?.();
   const view=document.createElement("span"),toggle=document.createElement("button"),hint=document.createElement("span");
   view.className="private-value";view.setAttribute("translate","no");hint.textContent=caption;
   toggle.type="button";toggle.className="button secondary small private-toggle";
   let timer,discard,open=false;
   function hide(){clearTimeout(timer);view.textContent="••••••••";toggle.textContent="Ver dados por 20 segundos";toggle.setAttribute("aria-pressed","false");open=false;reset.delete(hide)}
   toggle.onclick=()=>{
     if(open)return hide();
     conceal();view.textContent=value;open=true;
     toggle.textContent="Ocultar dados agora";toggle.setAttribute("aria-pressed","true");
     reset.add(hide);timer=setTimeout(hide,20000);
   };
   host.classList.add("private-block");host.replaceChildren(hint,view,toggle);hide();
   function clear(){clearTimeout(discard);hide();value="";toggle.onclick=null;if(host.contains(toggle))host.replaceChildren();delete host.clearPrivate}
   host.clearPrivate=clear;
   if(expires)discard=setTimeout(clear,expires);
 };
})();
