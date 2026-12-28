(() => {
 if("serviceWorker" in navigator&&window===window.top&&window.isSecureContext){
   window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).catch(()=>{}),{once:true});
   const footer=document.querySelector(".footer-bottom");
   if(footer&&!matchMedia("(display-mode: standalone)").matches){
     const install=document.createElement("button");
     install.className="button secondary small";install.textContent="Instalar SherexCheats";
     window.addEventListener("beforeinstallprompt",e=>{
       e.preventDefault();footer.append(install);
       install.onclick=async()=>{install.remove();try{await e.prompt()}catch{install.remove()}};
     });
     window.addEventListener("appinstalled",()=>install.remove());
   }
 }
 const preview=document.querySelector(".engine");
 if(preview){
   const revision=document.currentScript?.dataset.preview;
   let loading=false,observer;
   function prepare(){
     if(loading)return;
     loading=true;observer?.disconnect();
     const module=document.createElement("script");
     module.src="engine.js"+(revision?"?v="+revision:"");
     preview.setAttribute("aria-busy","true");
     module.onload=()=>{preview.removeAttribute("aria-busy");preview.removeEventListener("focusin",prepare)};
     module.onerror=()=>{
       loading=false;preview.removeAttribute("aria-busy");
       const retry=document.createElement("button");retry.type="button";retry.className="button secondary";
       retry.textContent="Tentar novamente";retry.onclick=()=>{retry.remove();prepare()};preview.before(retry);
     };
     document.head.append(module);
   }
   if("IntersectionObserver" in window&&location.hash!=="#interface"){
     observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))prepare()},{rootMargin:"650px"});
     observer.observe(preview);preview.addEventListener("focusin",prepare);
   }else prepare();
 }
 const settings=window.NOVAK?.settings||{}, root=document.documentElement;
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const link=(title,href)=>{const a=node("a",title,"text-link");a.href=href;return a;};
 if(settings.accent)root.style.setProperty("--purple",settings.accent);
 if(settings.logo)document.querySelectorAll(".brand img").forEach(n=>n.src=settings.logo);
 const hero=document.querySelector(".hero");if(hero&&settings.banner){hero.style.backgroundImage="url("+JSON.stringify(settings.banner)+")";hero.querySelector(".eclipse-light")?.setAttribute("hidden","");}
 const header=document.querySelector("header");
 if(header&&!document.querySelector(".store-notice")&&(settings.notice||settings.maintenance||settings.sales===false)){
   const banner=node("aside",null,"store-notice");
   if(settings.maintenance||settings.sales===false){banner.classList.add("nv-closed");banner.append(node("span","As vendas estão temporariamente pausadas."));}
   if(settings.notice)banner.append(" ",node("span",settings.notice));
   header.after(banner);
 }
 if(settings.signature)document.querySelectorAll(".footer-top .brand+p").forEach(el=>el.textContent=settings.signature);
 const footer=document.querySelector(".footer-bottom");
 if(footer&&settings.social)footer.append(link("Rede social oficial",settings.social));
 const oldPolicy={"#terms":"termos.html","#privacy":"privacidade.html"};
 if(Object.hasOwn(oldPolicy,location.hash))location.replace(oldPolicy[location.hash]);
 const product=document.querySelector("#product-page");
 if(product){
   const sku=new URLSearchParams(location.search).get("sku")||window.NOVAK.products[0]?.id,p=window.NOVAK.products.find(i=>i.id===sku);
   if(p){
    const content=node("div",null,"product-information");product.append(content);
    const outline=node("nav",null,"product-outline");outline.setAttribute("aria-label","Nesta página");content.before(outline);
    const section=(title)=>{
      const s=node("section",null,"surface");
      s.id=title.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g,"-");
      s.append(node("h2",title));content.append(s);
      outline.append(link(title,"#"+s.id));return s;
    };
    for(const [k,title] of [["features","Funcionalidades"],["requirements","Requisitos do sistema"],["installation","Instalação"]]){
     if(!p[k]?.length){section(title).append(node("p",k==="installation"?"As instruções de instalação serão publicadas junto ao arquivo da versão.":k==="requirements"?"Requisitos em definição pela equipe.":"Os recursos confirmados serão publicados antes da abertura das vendas."));continue;}const list=node(k==="installation"?"ol":"ul");for(const item of p[k])list.append(node("li",item));section(title).append(list);
    }
    if(p.videos?.length){const s=section("Demonstrações");for(const v of p.videos){const player=node("video");player.controls=true;player.preload="none";player.src=v.url;player.setAttribute("aria-label",v.title);if(v.captions){const track=node("track");Object.assign(track,{kind:"captions",label:"Português",srclang:"pt-BR",src:v.captions});player.append(track);}s.append(node("h3",v.title),player);}}
    {const s=section("Perguntas frequentes");const faq=p.faq?.length?p.faq:[{title:"Onde acompanho meu pedido?",answer:"Em Minha conta, abra Compras e licenças. Quando o pagamento for aprovado, a entrega fica em Downloads."}];for(const v of faq){const d=node("details");d.append(node("summary",v.title),node("p",v.answer));s.append(d);}}
    const history=section("Atualizações");history.setAttribute("aria-busy","true");
    fetch("/api/releases").then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{const notes=data.notes.filter(n=>n.sku===p.id);for(const n of notes)history.append(node("h3",n.version),node("p",n.body));if(!notes.length)history.append(node("p","Nenhuma versão publicada."));}).catch(()=>history.append(node("p","Histórico indisponível no momento."))).finally(()=>history.removeAttribute("aria-busy"));
    const related=window.NOVAK.products.filter(v=>v.id!==p.id&&(v.game===p.game||v.category===p.category));
    if(related.length){const s=section("Programas relacionados");for(const v of related)s.append(link(v.name,"programa.html?sku="+encodeURIComponent(v.id)));}
   }
 }
 const launch=document.querySelector(".floating-help");
 if(launch&&root.dataset.member){
   const badge=node("small",null,"chat-unread");badge.hidden=true;launch.append(badge);
   let lastRead=0;async function unread(){if(document.hidden||Date.now()-lastRead<10000)return;lastRead=Date.now();try{const r=await fetch("/api/chat/unread",{cache:"no-store"});if(!r.ok)return;const {count}=await r.json();badge.hidden=!count;badge.textContent=count>99?"99+":String(count);launch.setAttribute("aria-label",count?"Abrir chat · "+count+(count===1?" mensagem não lida":" mensagens não lidas"):"Abrir chat");}catch{}}
   unread();setInterval(unread,30000);addEventListener("focus",unread);launch.addEventListener("click",()=>{badge.hidden=true;});
 }
 const news=document.querySelector("#home-news");
 if(news){const fill=async()=>{try{const r=await fetch("/api/releases");if(!r.ok)throw Error();const {notes}=await r.json();const host=news.querySelector("div");if(notes.length){for(const n of notes.slice(0,3))host.append(node("h3",n.sku+" · "+n.version),node("p",n.body));}else host.append(node("p","O primeiro programa está em desenvolvimento. Acompanhe a disponibilidade no catálogo."));}catch{news.querySelector("div").append(link("Consultar status","status.html"));}};
 if("IntersectionObserver" in window){const watch=new IntersectionObserver(items=>{if(items.some(v=>v.isIntersecting)){watch.disconnect();fill();}});watch.observe(news);}else fill();}
 const motion=matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)");
 let frame=0, x=0, y=0, current=null;
 const steps=document.querySelectorAll(".home-services .surface,.portal-main .account-section,.portal-main .studio-panel,.guide-step");
 if("IntersectionObserver" in window&&steps.length){
   const observer=new IntersectionObserver(entries=>{
     for(const e of entries)if(e.isIntersecting){
       observer.unobserve(e.target);
       if(!window.nvMotion.matches)e.target.classList.add("nv-arrive");
     }
   },{rootMargin:"0px 0px 32px"});
   steps.forEach(item=>observer.observe(item));
 }
 for(const message of document.querySelectorAll("#account-notice,#studio-notice,.auth-card output:not(.private-value)")){
   new MutationObserver(()=>{if(message.textContent.trim()&&!window.nvMotion.matches)
     message.animate([{opacity:.55,translate:"0 4px"},{opacity:1,translate:"0 0"}],{duration:220,easing:"ease-out"});
   }).observe(message,{childList:true,characterData:true,subtree:true});
 }
 const interactive=".nv-health,.home-services article,.nv-game-tile,.button.primary,.store-product,.launch-card,.product-overview .surface,.portal-heading,.hero,.stats>div,.questions,.nv-cover,.account-section,.side-box,.member-menu>div,.auth-card,.studio-panel";
 function clearTarget(){
   if(!current)return;
   for(const prop of ["--tilt-x","--tilt-y","--px","--py","--pull-x","--pull-y"])current.style.removeProperty(prop);
   current=null;
 }
 function paint(){
   frame=0;
   if(!current||(!motion.matches||window.nvMotion.matches))return;
   const bounds=current.getBoundingClientRect();
   const u=Math.max(0,Math.min(1,(x-bounds.left)/Math.max(1,bounds.width)));
   const v=Math.max(0,Math.min(1,(y-bounds.top)/Math.max(1,bounds.height)));
   current.style.setProperty("--px",u*100+"%");current.style.setProperty("--py",v*100+"%");
   current.style.setProperty("--pull-x",(u-.5)*6+"px");current.style.setProperty("--pull-y",(v-.5)*5+"px");
   current.style.setProperty("--tilt-x",(.5-v)*3+"deg");current.style.setProperty("--tilt-y",(u-.5)*3+"deg");
 }
 document.addEventListener("pointermove",e=>{
   if((!motion.matches||window.nvMotion.matches)||document.hidden)return;
   const next=e.target.closest?.(interactive);
   if(current!==next){clearTarget();current=next;}
   if(current){x=e.clientX;y=e.clientY;if(!frame)frame=requestAnimationFrame(paint);}
 },{passive:true});
 document.addEventListener("pointerleave",clearTarget);
 motion.addEventListener("change",clearTarget);
 window.nvMotion.addEventListener("change",clearTarget);
})();
