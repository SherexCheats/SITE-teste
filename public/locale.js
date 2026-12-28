// SherexCheats • catálogo local de idioma. Não envia texto a serviços de tradução.
(() => {
 const languages={pt:"Português (Brasil)",en:"English (US)",es:"Español",ru:"Русский"};
 const root=document.documentElement;
 const key="novak-language",version=document.currentScript?.dataset.dictionary;
 let lang="pt",pending,revision=0;
 try{const saved=localStorage.getItem(key);if(Object.hasOwn(languages,saved))lang=saved}catch{}
 const host=document.querySelector(".nav-actions,.room-heading");
 if(!host)return;
 const control=document.createElement("details");
 control.className="locale-picker";control.setAttribute("translate","no");
 control.innerHTML='<summary><i></i><span></span></summary><div><strong></strong><p class="currency-info"></p></div>';
 const label=control.querySelector("summary"),choices=control.querySelector("div");
 host.append(control);
 function close(){control.open=false}
 for(const [id,name] of Object.entries(languages)){
   const b=document.createElement("button");b.type="button";b.lang=id;const flag=document.createElement("i"),badge=document.createElement("small");
   flag.className="nv-flag flag-"+id;flag.ariaHidden="true";badge.textContent="BRL";b.append(flag,name,badge);
   b.onclick=()=>{close();label.focus();change(id,true)};choices.lastElementChild.before(b);
 }
 control.addEventListener("keydown",e=>{if(["ArrowDown","ArrowUp"].includes(e.key)){
   e.preventDefault();control.open=true;
   const buttons=[...choices.querySelectorAll("button")],i=buttons.indexOf(document.activeElement);
   buttons[i<0?(e.key==="ArrowDown"?0:buttons.length-1):(i+(e.key==="ArrowDown"?1:-1)+buttons.length)%buttons.length].focus();
   }else if(e.key==="Escape"){close();label.focus()}});
 document.addEventListener("click",e=>{if(!control.contains(e.target))close()});
 control.addEventListener("focusout",e=>{if(e.relatedTarget&&!control.contains(e.relatedTarget))close()});
 const stored=new WeakMap(),fields=["aria-label","placeholder","title"];
 const ignore="script,style,textarea,code,pre,[translate=no],#messages article :is(p,blockquote,strong,time),.nv-quote,#security-console tbody strong,#threads,#history,#thread-title,#profile-data strong,#license-index strong,.store-product h3,#program-name,#runtime-key,#issued-key,#nv-security output,#audit-list,.private-value,[contenteditable=true]";
 function tr(raw){
   if(lang==="pt"||!window.nvPhrases)return raw;
   const v=raw.trim(),i=lang==="en"?0:lang==="es"?1:2;
   let value=Object.hasOwn(nvPhrases,v)?nvPhrases[v][i]:null;
   if(i===0&&v.startsWith("Favoritos · "))return raw.replace("Favoritos","Favorites");
   if(i===2&&!value)return raw.replace(/^(Baixar |Acesso até |Validade até |Favoritos · |Notificações )/,m=>({"Baixar ":"Скачать ","Acesso até ":"Доступ до ","Validade até ":"Срок до ","Favoritos · ":"Избранное · ","Notificações ":"Уведомления "})[m]).replace(/(\d+) dias?\b/g,(_,n)=>n+(n==="1"?" день":" дней"));
   if(!value){
     const match=v.match(/^(Validade até |Sessão ativa até |Acesso até |Baixar |Notificações \(|Abrir carrinho, |Pedido )(.*)$/);
     const units=v.match(/^(\d+) (produto|programa)(s?)$/);
     if(units)value=units[1]+" "+(units[2]==="produto"?(i?"producto":"product"):(i?"programa":"program"))+units[3];
     else if(/^1 dia · R/.test(v))value=(i?"1 día":"1 day")+v.slice(5);
     else if(v.endsWith(" / Em desenvolvimento"))value=v.replace("Em desenvolvimento",i?"En desarrollo":"In development");
     else if(match)value=({"Validade até ":["Valid until ","Válida hasta "],"Sessão ativa até ":["Session active until ","Sesión activa hasta "],"Acesso até ":["Access until ","Acceso hasta "],"Baixar ":["Download ","Descargar "],"Notificações (":["Notifications (","Notificaciones ("],"Abrir carrinho, ":["Open cart, ","Abrir carrito, "],"Pedido ":["Order ","Pedido "]})[match[1]][i]+match[2].replace(/ itens$/,i?" artículos":" items");
     else if(/^[0-9]+ opções ativas$/.test(v))value=v.split(" ")[0]+(i?" opciones activas":" active options");
     else if(v.endsWith(" / 1 dia"))value=v.slice(0,-5)+(i?"1 día":"1 day");
   }
   return value?raw.replace(v,()=>value):raw;
 }
 window.nvTranslate=tr;
 function patch(n,k){
   const raw=k?n.getAttribute(k):n.data;
   if(!raw?.trim())return;
   const records=stored.get(n)||{},prior=records[k];
   const original=prior?.shown===raw?prior.original:raw;
   const shown=tr(original);
   if(shown!==raw){
     if(k)n.setAttribute(k,shown);
     else{
       const p=n.parentElement;
       if(p?.tagName==="OPTION"&&!p.hasAttribute("value"))p.value=original;
       n.data=shown;
     }
   }
   if(prior||shown!==raw){records[k]={original,shown};stored.set(n,records)}
 }
 function visit(n){
   if(n.nodeType===3){if(!n.parentElement?.closest(ignore))patch(n,"");return}
   if(n.nodeType!==1||n.closest(ignore))return;
   for(const attr of fields)if(n.hasAttribute(attr))patch(n,attr);
   for(const child of n.childNodes)visit(child);
 }
 const observer=new MutationObserver(changes=>{
   for(const m of changes){
     if(m.type==="childList"){for(const node of m.addedNodes)visit(node)}
     else if(m.type==="characterData")visit(m.target);
     else if(!m.target.closest(ignore))patch(m.target,m.attributeName);
   }
 });
 async function change(id,persist){
   const rev=++revision;
   if(id!=="pt"&&!window.nvPhrases){
     pending??=new Promise((ok,fail)=>{const s=document.createElement("script");s.src="/languages.js"+(version?"?v="+version:"");s.onload=ok;s.onerror=fail;document.head.append(s)});
     try{await pending}catch{pending=null;label.title="Falha ao carregar idioma. Tente novamente.";return}
   }
   if(rev!==revision)return;
   observer.disconnect();lang=id;
   if(persist)try{localStorage.setItem(key,id)}catch{}
   root.lang=id==="pt"?"pt-BR":id;
   label.querySelector("span").textContent=id.toUpperCase();
   label.querySelector("i").className="nv-flag flag-"+id;
   const title=({pt:"Idioma",en:"Language",es:"Idioma",ru:"Язык"})[id];
   choices.firstElementChild.textContent=title;
   choices.lastElementChild.textContent=({pt:"Preços e cobranças em reais (BRL).",en:"Prices and payments in Brazilian reais (BRL).",es:"Precios y pagos en reales brasileños (BRL).",ru:"Оплата в бразильских реалах (BRL)."})[id];
   label.title=title+": "+languages[id];
   label.setAttribute("aria-label",id.toUpperCase()+" · "+label.title);
   for(const b of choices.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.lang===id));
   if(window.nvPhrases){visit(document.querySelector("title")||document.head);visit(document.body)}
   if(id!=="pt")observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:fields});
   document.dispatchEvent(new Event("nv-language"));
   if(persist)document.querySelectorAll('iframe[src*="comunidade.html"]').forEach(f=>f.contentWindow?.postMessage({locale:id},location.origin));
 }
 window.addEventListener("message",e=>{if(e.origin===location.origin&&e.source===parent&&Object.hasOwn(languages,e.data?.locale))change(e.data.locale,false)});
 window.addEventListener("storage",e=>{if(e.key===key&&Object.hasOwn(languages,e.newValue))change(e.newValue,false)});
 change(lang,false);
})();
