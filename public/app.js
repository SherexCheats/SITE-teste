(() => {
 function preference(key,query,attribute){
 const system=matchMedia(query);
 const motion=new EventTarget();
 let selected=false;
 function read(){
   try{selected=localStorage.getItem(key)==='1'}catch{}
   refresh();
 }
 function refresh(){
   motion.matches=system.matches||selected;
   motion.system=system.matches;
   document.documentElement.toggleAttribute(attribute,motion.matches);
   motion.dispatchEvent(new Event('change'));
 }
 motion.toggle=()=>{
   if(system.matches)return;
   selected=!selected;
   try{localStorage.setItem(key,selected?'1':'0')}catch{}
   refresh();
 };

 system.addEventListener('change',refresh);
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)read()});
 read();
 return motion;
 }
 window.nvMotion=preference('nv-reduce-motion','(prefers-reduced-motion: reduce)','data-nv-still');
 window.nvSolid=preference('nv-solid','(prefers-reduced-transparency: reduce)','data-nv-solid');
})();
// JavaScript / app.js / navegador moderno / SherexCheats Store
(() => {
 'use strict';
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], cfg=window.NOVAK;
 // Reduz cópias casuais de arte. Mantém os menus de links e a edição de texto.
 const artwork='img,picture,.program-art,.store-product-art,.nv-cover,.nv-portrait,.brand svg';
 function protectArt(event){
   if(event.target instanceof Element&&event.target.closest(artwork)&&!event.target.closest('input,textarea,[contenteditable=true],.nv-art-nav'))event.preventDefault();
 }
 document.addEventListener('dragstart',protectArt);
 document.addEventListener('contextmenu',protectArt);
 const nvAuth=document.documentElement.hasAttribute('data-nv-auth');
 const signInPath=nvAuth?'/login.html?return_to=':'/signin-with-chatgpt?return_to=';
 const products=cfg.products || [{id:'fivem',name:cfg.product.name,game:'FiveM',category:'Software',price:cfg.product.price,status:cfg.product.status,checkoutUrl:cfg.product.checkoutUrl,image:'assets/fivem-cover.webp'}];
 const paused=cfg.settings?.sales!==true||cfg.settings.maintenance;
 const currency=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
 const status={online:'Online',development:'Em desenvolvimento',available:'Disponível',maintenance:'Em manutenção'};
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
 const storedCart=read('novak-basket',[]);
 let cart=(document.documentElement.dataset.member&&Array.isArray(storedCart)?storedCart:[]).filter(id=>products.some(p=>p.id===id));
 let selected=products[0],category='all';
 const savedPlans=read('novak-plan-choices',{});
 const planChoices=savedPlans&&typeof savedPlans==='object'&&!Array.isArray(savedPlans)?savedPlans:{};
 const plans=p=>p.plans||[{id:'default',label:p.priceLabel||'1 dia',price:p.price,checkoutUrl:p.checkoutUrl}];
 const planOf=p=>plans(p).find(x=>x.id===planChoices[p.id])||plans(p)[0];
 function updatePlan(p){const plan=planOf(p),d=$('#product-dialog');d.querySelectorAll('dd')[0].textContent=currency.format(plan.price);d.querySelectorAll('dd')[2].textContent=plan.label;}
 const safeUrl=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null;}catch{return null;}};
 function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
 function modalClose(dialog){dialog?.querySelector('.close')?.addEventListener('click',()=>dialog.close());dialog?.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});}
 all('dialog').forEach(modalClose);
 function comparePlan(p,chosen){
   const summary=$('#plan-breakdown');if(!summary)return;
   const one=plans(p).find(v=>v.days===1);
   const savings=one?Math.round(one.price*100)*chosen.days-Math.round(chosen.price*100):0;
   const stat=(label,value)=>{const block=node('div');block.append(node('small',label),node('strong',value));return block};
   summary.replaceChildren(stat('Duração',chosen.label),stat('Custo por dia',currency.format(chosen.price/chosen.days)));
   if(savings>0)summary.append(stat('Economia',currency.format(savings/100)));
   else summary.append(stat('Pagamento único',currency.format(chosen.price)));
   summary.classList.toggle('saving',savings>0);
 }
 function selectPlan(p,id){
   const chosen=plans(p).find(v=>v.id===id);if(!chosen)return;
   planChoices[p.id]=id;save('novak-plan-choices',planChoices);
   for(const set of all('[data-nv-plans]')){
     if(set.dataset.nvPlans!==p.id)continue;
     for(const radio of set.querySelectorAll('input'))radio.checked=radio.value===id;
     const panel=set.closest('.buy-panel');
     if(panel){
       const total=panel.querySelector('#program-price');
       total.textContent=currency.format(chosen.price);
       panel.querySelector('.selected-term').textContent=chosen.label;comparePlan(p,chosen);
       if(!window.nvMotion.matches)total.animate([{opacity:.6,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:220});
     }
   }
   if(selected?.id===p.id)updatePlan(p);
 }
 function planPicker(host,p,name,onPick){
   host.replaceChildren();host.dataset.nvPlans=p.id;
   const list=plans(p),one=list.find(v=>v.days===1);
   const cents=v=>Math.round(v.price*100);
   const rate=v=>v.days?cents(v)/v.days:Infinity;
   const best=one?Math.min(...list.map(rate)):0;
   for(const v of list){
     const line=node('label',undefined,'plan-option nv-rate'),radio=node('input'),copy=node('span',undefined,'rate-copy');
     radio.type='radio';radio.name=name;radio.value=v.id;radio.checked=v.id===planOf(p).id;
     radio.onchange=()=>onPick?onPick(v):selectPlan(p,v.id);
     const title=node('span',v.label,'rate-name');copy.append(title);
     if(one&&v.days>1&&rate(v)<rate(one)){
       if(rate(v)===best)title.append(node('small','Menor custo diário','rate-best'));
       const saving=(onPick?Math.round:Math.floor)(100*(cents(one)*v.days-cents(v))/(cents(one)*v.days));
       const hint=node('small',undefined,'rate-hint');
       hint.append(currency.format(v.price/v.days)+' ',node('span','por dia'));
       if(saving>0){
         const off=node('b','−'+saving+'%');
         if(onPick)off.replaceChildren(node('span','economize'),' '+saving+'%');
         hint.append(onPick?' · ':' ',off);
       }
       copy.append(hint);
     }
     line.append(radio,copy,node('strong',currency.format(v.price)));host.append(line);
   }
   if(one&&list.some(v=>rate(v)<rate(one)))host.append(node('small','Comparação com o plano de 1 dia.','rate-note'));
 }
 function detail(p){
   if(!document.documentElement.dataset.member){location.assign('programa.html?sku='+encodeURIComponent(p.id));return;}
   selected=p;const d=$('#product-dialog');
   $('#add-cart').disabled=paused||p.status==='maintenance';
   d.querySelector('h2').textContent=p.name;
   d.querySelector('.eyebrow').textContent=p.game+' / '+status[p.status];
   d.querySelector('.fine').textContent=$('#add-cart').disabled?'As vendas estão temporariamente pausadas.':p.status==='available'&&p.delivery==='manual'?'Entrega manual: após a confirmação do pagamento, fale com o suporte no Discord e informe o número do pedido.':p.status==='available'?'O pagamento é confirmado pelo Mercado Pago.':'Você pode montar o carrinho enquanto aguarda o lançamento.';
   d.querySelector('p').textContent=p.description||'Recursos, requisitos e condições de licença serão anunciados antes da abertura das vendas.';
   d.querySelectorAll('dd')[1].textContent=status[p.status];
   planPicker($('#plan-options'),p,'product-plan');updatePlan(p);d.showModal();
 }
 const pricing=$('#faq-prices'),selling=products.filter(p=>p.status==='available');
 if(pricing&&selling.length){
   pricing.replaceChildren(...selling.map(p=>{
     const group=node('span',undefined,'faq-price-group');group.append(node('strong',p.name));
     for(const v of plans(p)){const row=node('span',undefined,'faq-rate');row.append(node('span',v.label),node('strong',currency.format(v.price)));group.append(row)}
     const link=node('a','Ver programa','program-link');link.href='programa.html?sku='+encodeURIComponent(p.id);group.append(link);return group;
   }));
 }
 const videoSection=$('#videos');
 if(videoSection){
   const player=$('#store-video'),options=$('#video-options');

   const modal=player.closest('dialog');
   const videos=products.flatMap(p=>(p.videos||[]).filter(v=>safeUrl(v.url)&&v.title).map(v=>({...v,game:p.game,cover:p.image})));
   for(const v of videos){
     const b=node('button',undefined,'nv-video'),img=node('img');
     img.loading='lazy';img.src=v.cover;img.alt='';b.append(img,node('span',v.game),node('small',v.title));
     b.onclick=()=>{
       $('#nv-video-title').textContent=v.title;
       player.replaceChildren();player.src=v.url;player.setAttribute('aria-label',v.title);
       if(v.captions&&safeUrl(v.captions)){const t=node('track');Object.assign(t,{kind:'captions',label:'Português',srclang:'pt-BR',src:v.captions});player.append(t)}
       modal.showModal();player.play().catch(()=>{});
     };
     options.append(b);
   }
   modal.onclose=()=>{player.pause();player.removeAttribute('src');player.load()};
   videoSection.hidden=!videos.length;
 }
 // A coleção editorial não entra no carrinho ou no catálogo financeiro.
 const names=["FiveM","Rob Run","Arena Breakout: Infinite","Warface (Steam)","The Outlast Trials","The Isle (Evrima)","Deadlock","Dead by Daylight","Rainbow Six Siege","CrossFire (BR)","Dota 2","Counter-Strike 2","Wardogs","Fortnite","Rust","Fishing Planet","ARC Raiders","PUBG"];
 const key=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
 const collection=names.map((game,i)=>products.find(p=>key(p.game)===key(game))||{game,id:'preview-'+key(game),image:'assets/role-'+i+'.webp',category:game==='Rob Run'?'Spoofers':null,status:'maintenance',preview:true});
 const rob=collection.find(p=>p.id==='preview-rob-run');
 if(rob){
   rob.name='Spoofer Rob Run HWID';
   rob.status='online';
   collection.splice(collection.indexOf(rob),0,{...rob,id:'preview-rob-run-cheat',name:'Rob Run · Cheat',category:'Software',status:'online',
     displayRates:[
       {days:1,price:15},{days:7,price:40},{days:15,price:60},{days:30,price:90},{days:null,price:650}
     ]});
 }
 const tileName=p=>p.preview&&p.name?p.name:p.game;
 const favoriteId=p=>p.id==='preview-rob-run-cheat'||p.id==='rob-run-cheat'?p.id:key(p.game);
 for(const p of products)if(!collection.some(c=>c.id===p.id))collection.push(p);

 const community=$('#home-count'),signed=document.documentElement.hasAttribute('data-member');
 let heartbeat;
 if(community||signed){
   let pending=false,lastPing=0;
   const ping=async()=>{
     if(document.hidden||pending||Date.now()-lastPing<30000)return;lastPing=Date.now();
     pending=true;
     try{
       const response=await fetch('/api/presence',signed?{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',cache:'no-store'}:{cache:'no-store'});
       if(!response.ok)throw Error();
       const data=await response.json();
       if(community)heartbeat?.(data);
       const host=$('.store-notice')||$('header');
       if(host&&data.releaseAlert&&!$('.nv-new-release')){
         const link=node('a','Nova versão disponível','nv-new-release');link.href='conta.html#notifications';host.after(link);
       }else if(!data.releaseAlert)$('.nv-new-release')?.remove();
     }catch{if(community)heartbeat?.({});}finally{pending=false}
   };
   setInterval(ping,90000);document.addEventListener('visibilitychange',ping);queueMicrotask(ping);
 }
 if (community) {
   const count = (element, total) => {
     element.textContent = String(total);
     if (!total || window.nvMotion.matches || !('IntersectionObserver' in window)) return;
     element.setAttribute('aria-label', String(total));
     const observer = new IntersectionObserver(([entry]) => {
       if (!entry.isIntersecting) return;
       observer.disconnect();
       const start = performance.now();
       function tick(now) {
         const progress = Math.min(1, (now-start)/440);
         element.textContent = String(Math.round(total*(1-(1-progress)**3)));
         if (progress<1 && !document.hidden && !window.nvMotion.matches) requestAnimationFrame(tick);
         else element.textContent = String(total);
       }
       requestAnimationFrame(tick);
     });
     observer.observe(element);
   };
   heartbeat=data=>{
     const live=$('#community-online');
     if(live){live.textContent=Number.isInteger(data.online)?String(data.online):'—';live.parentElement.classList.toggle('has-users',data.online>0)}
     for(const [id,key] of [['count','total'],['online','online'],['offline','offline']]){
       const el=$('#home-'+id),value=data[key];el.removeAttribute('aria-label');
       if(!Number.isInteger(value)){el.textContent='—';continue}
       if(el.textContent!==String(value))count(el,value);
     }
   };
   count($('#home-games'),new Set(collection.map(p=>key(p.game))).size);

 }
 const discord=$('#community-discord'),invite=safeUrl(cfg.supportUrl);
 if(discord&&invite&&['discord.gg','discord.com','www.discord.com'].includes(new URL(invite).hostname)){
   discord.href=invite;discord.hidden=false;
 }
 function renderCart(){
  if($('#cart-count'))$('#cart-count').textContent=cart.length;
  const host=$('#cart-content');if(!host)return;host.replaceChildren();
  if(!cart.length){const wrap=node('div',undefined,'empty');wrap.append(node('p','Seu carrinho ainda está vazio.'));const link=node('a','Explorar programas','button secondary');link.href='loja.html';wrap.append(link);host.append(wrap);return;}
  let sum=0;
  cart.forEach(id=>{const p=products.find(p=>p.id===id);const plan=planOf(p);sum+=plan.price;const row=node('div',undefined,'cart-item'),info=node('div');info.append(node('strong',p.name),node('small',plan.label+' · '+status[p.status]));const remove=node('button','Remover','remove');remove.addEventListener('click',()=>{cart=cart.filter(x=>x!==id);save('novak-basket',cart);renderCart();});if(plans(p).length>1){
     const chooser=node('select');chooser.setAttribute('aria-label','Trocar plano');chooser.className='cart-plan';
     for(const v of plans(p)){const opt=node('option',v.label);opt.value=v.id;opt.selected=v.id===plan.id;chooser.append(opt)}
     chooser.onchange=()=>{selectPlan(p,chooser.value);renderCart();host.querySelectorAll('.cart-plan')[index]?.focus()};
     const index=host.querySelectorAll('.cart-plan').length;
     info.append(chooser);
   }
   info.append(remove);const thumb=node('img',undefined,'cart-thumb');thumb.src=p.image;thumb.alt='';row.append(thumb,info,node('strong',currency.format(plan.price)));host.append(row);});
  const total=node('div',undefined,'total');total.append(node('span','Total previsto'),node('strong',currency.format(sum)));host.append(total);
  const valid=cart.length===1&&products.find(p=>p.id===cart[0]);
  if(paused)host.append(node('p','As vendas estão temporariamente pausadas.','fine'));else if(valid&&valid.status==="available"){
    if(valid.delivery==='manual')host.append(node('p','Entrega manual: após a confirmação do pagamento, fale com o suporte no Discord e informe o número do pedido.','fine'));
    const promo=node('input');promo.placeholder='Cupom (opcional)';promo.setAttribute('aria-label','Cupom de desconto');promo.maxLength=32;host.append(promo);
    const pay=node('button','Continuar para pagamento','button primary');const feedback=node('p','','fine');feedback.setAttribute('role','status');
    const quote=node('button','Conferir desconto','button secondary');quote.type='button';promo.after(quote);
    quote.onclick=async()=>{quote.disabled=true;promo.readOnly=true;pay.disabled=true;quote.setAttribute('aria-busy','true');try{const response=await fetch('/api/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sku:valid.id,plan:planOf(valid).id,coupon:promo.value})});const result=await response.json();if(!response.ok)throw Error(result.error);total.lastElementChild.textContent=currency.format(result.total/100);feedback.textContent=result.percent+'% de desconto · total '+currency.format(result.total/100);}catch(e){feedback.textContent=e.message;}finally{promo.readOnly=false;pay.disabled=false;quote.disabled=false;quote.removeAttribute('aria-busy');}};
    promo.oninput=()=>{feedback.textContent='';total.lastElementChild.textContent=currency.format(sum)};
    pay.onclick=async()=>{
      if(!document.documentElement.dataset.member){location.href=signInPath+encodeURIComponent('/loja.html#carrinho');return;}
      pay.disabled=true;quote.disabled=true;promo.readOnly=true;host.querySelectorAll('.cart-plan,.remove').forEach(b=>b.disabled=true);pay.setAttribute('aria-busy','true');
      try{
        const plan=planOf(valid),key='novak-order:'+valid.id+':'+plan.id+':'+promo.value.trim().toUpperCase();
        let id=sessionStorage.getItem(key);if(!id){id=crypto.randomUUID();sessionStorage.setItem(key,id);}
        const response=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sku:valid.id,plan:plan.id,id,coupon:promo.value})});
        const result=await response.json();if(!response.ok){if(response.status===409)sessionStorage.removeItem(key);throw Error(result.error);}
        location.assign(result.url);
      }catch(e){feedback.textContent=e.message;}finally{pay.disabled=false;quote.disabled=false;promo.readOnly=false;host.querySelectorAll('.cart-plan,.remove').forEach(b=>b.disabled=false);pay.removeAttribute('aria-busy');}
    };host.append(pay,feedback);
  }else host.append(node('p',cart.length>1?'Selecione um programa por pedido.':'As vendas deste programa começam no lançamento.','fine'));
 }
 function openCart(){if(paused)return;if(!document.documentElement.dataset.member){location.assign(signInPath+encodeURIComponent('/loja.html#carrinho'));return;}renderCart();$('#cart-dialog').showModal();}
 if(location.hash==='#carrinho'&&cart.length&&document.documentElement.dataset.member&&$('#cart-dialog'))openCart();
 $('#open-cart')?.addEventListener('click',openCart);$('.footer-cart')?.addEventListener('click',openCart);
 $('#add-cart')?.addEventListener('click',()=>{if(paused||!selected)return;if(!cart.includes(selected.id))cart.push(selected.id);save('novak-basket',cart);renderCart();$('#product-dialog').close();openCart();});if(!paused)renderCart();
 function card(p){const article=node('article',undefined,'store-product');article.dataset.art=p.image.includes('role-')?'ghost':'default';const button=node('button',undefined,'store-product-art');button.style.backgroundImage='linear-gradient(0deg,#08060ce8,transparent 75%),url("'+p.image+'")';button.setAttribute('aria-label','Ver produto '+p.name);const stamp=node('span','SherexCheats','nv-cover-stamp');stamp.setAttribute('aria-hidden','true');button.append(stamp,node('span',status[p.status],'product-status '+p.status),node('span',p.game,'store-game'));button.addEventListener('click',()=>detail(p));const body=node('div',undefined,'store-product-body');body.append(node('h3',p.name),node('span',currency.format(plans(p)[0].price)+' / '+plans(p)[0].label));const link=node('a','Ver programa','program-link');link.href='programa.html?sku='+encodeURIComponent(p.id);body.append(link);article.append(button,body);return article;}
 window.nvGameLinks=collection.filter(p=>p.preview).map(p=>[tileName(p),'programa.html?sku='+encodeURIComponent(p.id)]);
 function cover(p){
   const a=node('a',undefined,'nv-cover'),img=node('img');
   a.href='programa.html?sku='+encodeURIComponent(p.id);img.width=416;img.height=416;img.src=p.image;img.alt='';img.loading='lazy';img.decoding='async';
   a.append(img,node('span',status[p.status],'nv-label '+p.status),node('strong',tileName(p)));
   return a;
 }
 const stage=$('#showcase'),track=$('#showcase-track'),reduced=window.nvMotion;
 let updateRail;
 if(stage){
   const [prev,pause,next]=stage.querySelectorAll('button');
   const controls=stage.querySelector('.reel-controls');
   $('.catalog-toolbar').append(pause);
   for(const b of [prev,pause,next])b.setAttribute('aria-controls',track.id);
   pause.className='rail-pause';
   let visible=false,paused=read('nv-rail-paused',false)===true,hover=false,focus=false,frame=0,last=0,x=0,dir=1,manual=0;
   function tick(t){
     if(t>manual){
       const end=track.scrollWidth-track.clientWidth;
       x+=dir*Math.min(60,t-(last||t))*.032;
       if(x>=end||x<=0){dir=x>=end?-1:1;x=Math.max(0,Math.min(end,x))}
       track.scrollLeft=x;
     }else x=track.scrollLeft;
     last=t;frame=requestAnimationFrame(tick);
   }
   updateRail=()=>{
     cancelAnimationFrame(frame);last=0;x=track.scrollLeft;
     const movable=track.scrollWidth>track.clientWidth+1;
     controls.hidden=!movable;
     pause.hidden=!movable||reduced.matches;
     pause.classList.toggle('is-paused',paused);if(pause.firstChild)pause.replaceChildren();pause.setAttribute('aria-label',paused?'Reproduzir galeria':'Pausar galeria');
     if(movable&&visible&&!document.hidden&&!paused&&!reduced.matches&&!hover&&!focus)frame=requestAnimationFrame(tick);
   };
   function move(delta){
     manual=performance.now()+1400;
     const end=track.scrollWidth-track.clientWidth;
     const left=delta===1&&track.scrollLeft>=end-1?0:delta===-1&&track.scrollLeft<1?end:track.scrollLeft+delta*(track.firstElementChild.offsetWidth+16);
     track.scrollTo({left,behavior:reduced.matches?'instant':'smooth'});
   }
   prev.onclick=()=>move(-1);next.onclick=()=>move(1);pause.onclick=()=>{paused=!paused;save('nv-rail-paused',paused);updateRail()};
   track.onkeydown=e=>{
     if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
     const link=e.target.closest('a');if(!link)return;
     const target=e.key==='Home'?track.firstElementChild:e.key==='End'?track.lastElementChild:e.key==='ArrowRight'?link.nextElementSibling:link.previousElementSibling;
     if(!target)return;e.preventDefault();target.focus({preventScroll:true});
     target.scrollIntoView({block:'nearest',inline:'center',behavior:reduced.matches?'instant':'smooth'});
   };
   track.addEventListener('wheel',e=>{if(e.deltaX)manual=performance.now()+2200},{passive:true});
   stage.onpointerenter=e=>{hover=e.pointerType==='mouse';updateRail()};
   stage.onpointerleave=()=>{hover=false;updateRail()};
   track.onfocusin=()=>{focus=true;updateRail()};track.onfocusout=()=>{focus=false;updateRail()};
   track.addEventListener('touchstart',()=>manual=Infinity,{passive:true});
   for(const ev of ['touchend','touchcancel'])track.addEventListener(ev,()=>manual=performance.now()+2500,{passive:true});
   document.addEventListener('visibilitychange',updateRail);reduced.addEventListener('change',updateRail);
   new ResizeObserver(updateRail).observe(track);
   new IntersectionObserver(([e])=>{visible=e.isIntersecting;updateRail()}).observe(stage);
 }
 function reel(q){
   const games=collection.filter(p=>(p.game+' '+(p.name||'')+' '+(p.category||'')).toLowerCase().includes(q));
   stage.hidden=!games.length;$('#no-results').hidden=!!games.length;
   track.replaceChildren(...games.map(cover));track.scrollLeft=0;updateRail();
 }
 // Valores editoriais, sem SKU de checkout ou duração de licença implícita.
 function previewPlans(preview){
   const list=preview.displayRates.map(({days,price})=>({days,price,id:String(days??'life'),label:days===null?'Vitalício':days===1?'1 dia':days+' dias'}));
   const group=node('fieldset',undefined,'nv-plans nv-quote'),legend=node('legend','Escolha o plano'),opts=node('div',undefined,'rate-list');
   legend.append(node('small','BRL'));group.append(legend,opts);
   const counter=node('div',undefined,'nv-quantity'),buttons=node('div'),minus=node('button','−'),plus=node('button','+'),number=node('output');
   minus.type=plus.type='button';minus.setAttribute('aria-label','Reduzir quantidade');plus.setAttribute('aria-label','Aumentar quantidade');
   buttons.append(minus,number,plus);counter.append(node('span','Quantidade'),buttons);
   const total=$('#program-price'),term=node('small',undefined,'selected-term');
   total.previousElementSibling.replaceChildren(node('strong','Total'),term);
   total.closest('dl').before(group,counter);
   total.closest('dl').after($('#program-description'));
   total.setAttribute('aria-live','polite');
   let chosen=list[0],quantity=1;
   function refresh(){
     minus.disabled=quantity<=1;plus.disabled=quantity>=99;number.value=String(quantity);
     term.textContent=chosen.label;total.textContent=currency.format(quantity*chosen.price);
     if(!reduced.matches)total.animate([{opacity:.65,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:180});
   }
   minus.onclick=()=>{if(quantity>1){quantity--;refresh()}};
   plus.onclick=()=>{if(quantity<99){quantity++;refresh()}};
   planPicker(opts,{id:preview.id,plans:list},'display-plan',v=>{chosen=v;refresh()});
   opts.querySelector('input').checked=true;
   refresh();
 }
 const productPage=$('#product-page');
 if(productPage){
   const id=new URLSearchParams(location.search).get('sku')||products[0]?.id;
   const product=products.find(p=>p.id===id);
   const preview=collection.find(c=>c.preview&&c.id===id);
   if(preview){document.title=tileName(preview)+' — SherexCheats';$('#program-name').textContent=tileName(preview);$('#game-label').textContent=preview.category?'SherexCheats · '+preview.category:'SherexCheats';$('.program-art img').src=preview.image;$('#program-state').textContent=status[preview.status];$('#program-state').dataset.state=preview.status;$('#program-description').textContent='As vendas estão temporariamente pausadas.';$('#program-plans').remove();
     if(preview.displayRates)previewPlans(preview);
     else{$('#program-price').previousElementSibling.remove();$('#program-price').remove();}
     const more=node('a','Voltar à loja','button secondary');more.href='loja.html';$('.product-overview .surface').append(more)}else if(product){document.title=product.name+' — SherexCheats';$('#game-label').textContent='Planos de acesso';$('#program-name').textContent=product.name;
     $('.program-art img').src=product.image;$('#program-description').textContent=product.description;$('#program-state').textContent=status[product.status];

     const group=node('fieldset',undefined,'nv-plans'),total=$('#program-price'),title=node('legend','Escolha o plano');
     const opts=node('div',undefined,'rate-list'),term=node('small',planOf(product).label,'selected-term');
     title.append(node('small','BRL'));group.append(title,opts);planPicker(opts,product,'page-plan');
     total.previousElementSibling.replaceChildren(node('strong','Total'),term);
     total.textContent=currency.format(planOf(product).price);
     total.closest('dl').before(group);total.setAttribute('aria-live','polite');
     $('#program-plans').textContent='Revisar plano';
     if(paused||product.status==='maintenance')$('#program-plans').before(node('p','As vendas estão temporariamente pausadas.','nv-paused'));
     $('#program-plans').onclick=()=>detail(product);
   }else{const back=node('a','Voltar à loja','button secondary');back.href='loja.html';productPage.replaceChildren(node('h1','Programa não encontrado'),back);}
 }

 if(productPage?.querySelector('.program-art')){
   const art=$('.program-art'),cover=art.querySelector('img'),panel=$('.buy-panel'),state=$('#program-state');
   state.previousElementSibling.remove();$('#program-name').after(node('p',state.textContent,'nv-availability '+(state.dataset.state||'')));state.remove();
   const gallery=products.find(p=>p.id===(new URLSearchParams(location.search).get('sku')||products[0]?.id))?.gallery||[];
   const images=[...new Set([cover.getAttribute('src'),...gallery].filter(Boolean))];
   if(images.length>1){
     let index=0;
     const controls=node('div',undefined,'nv-art-nav'),position=node('output');
     const show=i=>{
       index=(i+images.length)%images.length;
       cover.src=images[index];
       position.textContent=(index+1)+' / '+images.length;
     };
     function arrow(label,icon,step){
       const button=node('button',icon);button.type='button';button.setAttribute('aria-label',label);
       button.onclick=()=>show(index+step);return button;
     }
     controls.append(arrow('Anterior','‹',-1),position,arrow('Próxima','›',1));
     art.append(controls);show(0);
   }
   if(!panel.querySelector('dd'))panel.querySelector('dl').remove();
   const desc=$('#program-description');
   if(panel.querySelector('.nv-quote')){
     desc.classList.add('nv-paused');state.dataset.state==='online'&&panel.querySelector('.nv-availability').append(' · ',node('span','5 planos'));
   }else if(panel.querySelector('.nv-plans')){
     const about=node('section',undefined,'nv-about'),summary=node('div');summary.id='plan-breakdown';
     about.append(node('h2','Sobre o produto'),desc,summary);panel.after(about);
     const current=products.find(p=>p.id===(new URLSearchParams(location.search).get('sku')||products[0]?.id));
     if(current)comparePlan(current,planOf(current));
   }else desc.classList.add('nv-paused');
 }
 const gameParam=new URLSearchParams(location.search).get('jogo');

 const categories=['Software','Internal','External','Spoofers'];
 const categoryOf=p=>{
   const value=(p.category||'Software').trim().replace(/^spoofer$/i,'Spoofers');
   return categories.find(c=>c.toLowerCase()===value.toLowerCase())||value;
 };
 const glyphs=new Map([
   ['all','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
   ['Software','M3 4h18v16H3z M3 9h18 M6 6.5h.1 M9 6.5h.1'],
   ['Internal','M2 4h20v13H2z M12 17v4 M8 21h8'],
   ['External','M12 2 21 6v5q0 7-9 11-9-4-9-11V6Z'],
   ['Spoofers','M12 3v4 M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2Z M1 12v3 M23 12v3 M9 12v3 M15 12v3']
 ]);
 function categoryIcon(cat){
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
   path.setAttribute('d',glyphs.get(cat)||glyphs.get('Software'));svg.append(path);return svg;
 }
 const ratesOf=p=>p.preview?(p.displayRates||[]):plans(p);
 const catalogEntries=[...products,...collection.filter(p=>p.preview&&p.category)];
 const grid=$('#catalog-grid'),savedButton=$('#nv-saved'),savedKey='novak-favorites-v1';
 const folding=$('.catalog-filters'),compactFilters=matchMedia('(max-width:760px)');
 const normalize=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('ø','o').replace(/[^\p{L}\p{N}]+/gu,'');
 const readSaved=()=>{try{const v=JSON.parse(localStorage.getItem(savedKey));return new Set(Array.isArray(v)?v.filter(x=>typeof x==='string'):[])}catch{return new Set()}};
 let saved=grid?readSaved():new Set(),savedOnly=false;
 function savedCount(){savedButton.querySelector('b').textContent=collection.filter(p=>saved.has(favoriteId(p))).length}
 function gameTile(p){
   const item=p.preview?node('div',undefined,'nv-game-tile'):card(p),id=favoriteId(p);
   if(p.preview)item.append(cover(p));
   else if(p.status==='maintenance'){
     const link=item.querySelector('.program-link');
     link.setAttribute('aria-label',link.textContent+' · '+p.game);
     link.title=link.textContent;
     link.replaceChildren();
   }
   const pin=node('button',undefined,'nv-pin');
   pin.type='button';pin.dataset.pin=id;pin.setAttribute('aria-pressed',String(saved.has(id)));
   pin.setAttribute('aria-label','Favoritos · '+tileName(p));
   pin.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z"/></svg>';
   pin.onclick=()=>{
     saved.has(id)?saved.delete(id):saved.add(id);
     try{localStorage.setItem(savedKey,JSON.stringify([...saved]))}catch{}
     if(savedOnly){filter();savedButton.focus({preventScroll:true});return}
     for(const btn of all('[data-pin]'))if(btn.dataset.pin===id)btn.setAttribute('aria-pressed',String(saved.has(id)));
     savedCount();
   };
   item.append(pin);return item;
 }
 if(grid){
   const params=new URLSearchParams(location.search);
   const price=$('#nv-price');
   const prices=[...new Set(catalogEntries.flatMap(p=>ratesOf(p).map(plan=>Number(plan.price))))].filter(Number.isFinite).sort((a,b)=>a-b);
   for(const value of prices)price.append(new Option(currency.format(value),String(value)));
   if(prices.includes(Number(params.get('max'))))price.value=params.get('max')||'';
   price.addEventListener('change',filter);
   const resizeFilters=()=>folding.open=!compactFilters.matches;
   resizeFilters();compactFilters.addEventListener('change',resizeFilters);
   savedButton.onclick=()=>{savedOnly=!savedOnly;filter()};
   window.addEventListener('storage',e=>{if(!e.key||e.key===savedKey){saved=readSaved();filter()}});
   if(params.has('disponivel'))$('#only-available').checked=true;
   if(['price-up','price-down'].includes(params.get('ordem')))$('#sort').value=params.get('ordem');
   savedOnly=params.has('favoritos');
   category=[...categories,...catalogEntries.map(categoryOf)].find(c=>c===params.get('categoria'))||'all';
 }
 function filter(){
   const raw=($('#search')?.value||'').trim();
   if(!grid){if($('#showcase'))reel(raw.toLowerCase());return}
   const q=normalize(raw),available=$('#only-available').checked,sort=$('#sort').value;
   const max=$('#nv-price').value,terms=raw.split(/\s+/).map(normalize).filter(Boolean);
   const low=p=>Math.min(...ratesOf(p).map(plan=>plan.price));
   const matches=p=>(!max||low(p)<=Number(max))&&
     (!q||terms.every(t=>normalize([p.game,p.name,p.category].join(' ')).includes(t)))&&
     (category==='all'||categoryOf(p)===category)&&(!available||p.status==='available'||p.status==='online')&&(!savedOnly||saved.has(favoriteId(p)));
   const list=products.filter(matches),previews=collection.filter(p=>p.preview&&(category==='all'||p.category)&&matches(p));
   const groups={'live-games':[],'other-games':[],'upcoming-games':[]};
   for(const p of [...list,...previews]){
     const bucket=['online','available'].includes(p.status)?'live-games':p.status==='maintenance'?'other-games':'upcoming-games';
     groups[bucket].push(p);
   }
   function compare(a,b){
     const byName=tileName(a).localeCompare(tileName(b),document.documentElement.lang||'pt-BR',{numeric:true});
     if(sort==='name')return byName;
     const x=low(a),y=low(b);
     if(!Number.isFinite(x)||!Number.isFinite(y))return Number.isFinite(x)?-1:Number.isFinite(y)?1:byName;
     return (x-y)*(sort==='price-down'?-1:1)||byName;
   }
   for(const [id,entries] of Object.entries(groups)){
     const group=document.getElementById(id);
     group.replaceChildren(...entries.sort(compare).map(gameTile));
     group.parentElement.hidden=!entries.length;
   }
   grid.hidden=!list.length&&!previews.length;
   $('#result-count').textContent=String(list.length+previews.length);
   $('#catalog-empty').hidden=list.length+previews.length>0;
   savedButton.setAttribute('aria-pressed',String(savedOnly));savedCount();
   folding.querySelector('summary small').textContent=[category==='all'?'':category,available?'✓':'',max?currency.format(max):''].filter(Boolean).join(' ');
   const url=new URL(location.href);
   for(const [name,value] of Object.entries({jogo:raw,categoria:category!=='all'&&category,disponivel:available&&'1',max,ordem:sort!=='name'&&sort,favoritos:savedOnly&&'1'}))value?url.searchParams.set(name,value):url.searchParams.delete(name);
   if(url.href!==location.href)history.replaceState(history.state,'',url);
 }
 let searchFrame=0;
 $('#search')?.addEventListener('input',()=>{cancelAnimationFrame(searchFrame);searchFrame=requestAnimationFrame(filter)});$('#only-available')?.addEventListener('change',filter);$('#sort')?.addEventListener('change',filter);
 function clearFilters(){category='all';savedOnly=false;$('#nv-price').value='';$('#sort').value='name';if($('#search'))$('#search').value='';if($('#only-available'))$('#only-available').checked=false;all('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category==='all')));filter();}
 $('#clear-filters')?.addEventListener('click',clearFilters);$('#clear-empty')?.addEventListener('click',()=>{clearFilters();$('#search').focus()});
 if($('#categories')){['all',...new Set([...categories,...catalogEntries.map(categoryOf)])].forEach(cat=>{const b=node('button',undefined,'category-button');b.dataset.category=cat;b.setAttribute('aria-pressed',String(cat===category));b.append(categoryIcon(cat),node('span',cat==='all'?'Todos os programas':cat),node('small',String(cat==='all'?collection.length:catalogEntries.filter(p=>categoryOf(p)===cat).length)));b.onclick=()=>{category=cat;all('[data-category]').forEach(other=>other.setAttribute('aria-pressed',String(other===b)));filter();};$('#categories').append(b);});}

 const gameLinks=$('#game-links');
 if(gameLinks&&products.length<2)gameLinks.parentElement.hidden=true;
 if(gameLinks&&products.length>1){
   for(const game of new Set(products.map(p=>p.game))){
     const group=products.filter(p=>p.game===game),link=node('a'),art=node('img');
     art.src=group[0].image;art.alt='';art.loading='lazy';
     link.href='loja.html?jogo='+encodeURIComponent(game);
     link.append(art,node('strong',game),node('small',group.length+' '+(group.length===1?'programa':'programas')));gameLinks.append(link);
   }
 }
 if(gameParam && $('#catalog-grid'))$('#search').value=gameParam;
 filter();
 if($('#status-list')){
   const list=$('#status-list'), controls=node('div',undefined,'nv-status-tools');
   const field=node('input'), select=node('select'), counter=node('output'), clear=node('button','Limpar filtros');
   field.type='search';
   field.maxLength=80;
   field.placeholder='Filtrar por nome';
   field.setAttribute('aria-label',field.placeholder);
   select.setAttribute('aria-label','Status dos produtos');
   clear.type='button';
   counter.setAttribute('aria-live','polite');
   controls.append(field,select,counter,clear);
   list.before(controls);
   select.add(new Option('Todos',''));
   const states=new Set();
   const fold=value=>value.toLowerCase().replaceAll('ø','o').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
   const rows=catalogEntries.map(p=>{
     if(!states.has(p.status)){
       select.add(new Option(status[p.status],p.status));
       states.add(p.status);
     }
     const row=node('div',undefined,'status-row'),info=node('div');
     info.append(node('h2',p.name),node('p',p.game+' · '+p.category));
     row.append(info,node('span',status[p.status],'status-label '+p.status));
     list.append(row);
     return {row,state:p.status,text:fold(info.textContent)};
   });
   const empty=node('p','Nenhum resultado neste filtro.','muted');
   list.after(empty);
   function filterStatus(){
     const terms=fold(field.value.trim()).split(/\s+/);
     let count=0;
     for(const {row,state,text} of rows){
       row.hidden=Boolean(select.value&&select.value!==state)||!terms.every(term=>text.includes(term));
       if(!row.hidden)count++;
     }
     counter.textContent=count+' / '+rows.length;
     empty.hidden=count>0;
     clear.hidden=!field.value&&!select.value;
   }
   field.oninput=select.onchange=filterStatus;
   clear.onclick=()=>{field.value=select.value='';filterStatus();field.focus()};
   filterStatus();
 }
 $('.mobile-menu')?.addEventListener('click',e=>{const nav=$('header nav');const open=nav.classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',String(open));});all('header nav a').forEach(a=>a.addEventListener('click',()=>{$('header nav').classList.remove('open');$('.mobile-menu').setAttribute('aria-expanded','false');}));
 const account=$('.account-link');
 if(account && document.documentElement.dataset.member){
   const menu=node('details',undefined,'member-menu'), trigger=node('summary','Minha conta'),links=node('div');
   for(const [label,url] of [['Visão geral','conta.html'],['Meu perfil','conta.html#perfil'],['Compras','conta.html#compras'],['Licenças de execução','conta.html#runtime-list'],['Downloads','conta.html#downloads'],['Meus chamados','suporte.html'],['Notificações','conta.html#notifications'],['Sair','/signout-with-chatgpt?return_to=%2Flogin.html']]){
     const link=node('a',label);link.href=url;if(nvAuth&&label==='Sair'){link.href='/login.html';link.onclick=async e=>{e.preventDefault();const r=await fetch('/api/identity/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(r.ok)location.assign('/login.html');};}links.append(link);
   }
   menu.append(trigger,links);account.replaceWith(menu);
   links.addEventListener('click',()=>menu.open=false);
   menu.addEventListener('focusout',e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false;});
   document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false;});
   menu.onkeydown=e=>{if(e.key==='Escape'){menu.open=false;trigger.focus();}};
 }
 const search=$('#search');
 if(search&&!grid){
   search.placeholder='Buscar programa';
 }
 const demo=$('.preview-shell');
 if(demo && demo.requestFullscreen && document.fullscreenEnabled){
   const expand=node('button','Ampliar demonstração','demo-expand');
   expand.type='button';demo.append(expand);
   expand.onclick=async()=>{try{if(document.fullscreenElement===demo)await document.exitFullscreen();else await demo.requestFullscreen();}catch{expand.textContent='Tela cheia indisponível';}};
   document.addEventListener('fullscreenchange',()=>{expand.textContent=document.fullscreenElement===demo?'Sair da tela cheia':'Ampliar demonstração';});
 }
 const launcher=$('.floating-help');
 const compact=location.pathname.endsWith('/suporte.html') && new URLSearchParams(location.search).has('compact') && window!==window.parent;
 if(compact) document.documentElement.classList.add('compact-chat');
 if(launcher && !compact){
   const panel=node('dialog',undefined,'quick-chat');
   panel.id='quick-chat';
   panel.setAttribute('aria-label','Chat da comunidade');
   const bar=node('div',undefined,'quick-chat-bar'), logo=node('img');
   logo.src=document.querySelector('img[src^="assets/mark.svg"]')?.src||'assets/mark.svg?v=75';logo.alt='';
   const title=node('strong','Chat da comunidade'), close=node('button','×');
   close.setAttribute('aria-label','Minimizar chat');
   const frame=node('iframe');frame.title='Sala da comunidade SherexCheats';
   const center=node('a','Suporte privado');center.href='suporte.html';
   const member=Boolean(document.documentElement.dataset.member);
   bar.append(logo,title);
   if(member){
     const resize=node('button');resize.type='button';resize.className='nv-resize';
     const size=wide=>{
       panel.classList.toggle('nv-wide',wide);
       resize.title=wide?'Reduzir chat':'Ampliar chat';
       resize.setAttribute('aria-label',resize.title);
     };
     size(false);
     resize.onclick=()=>size(!panel.classList.contains('nv-wide'));
     const escape=()=>{
       if(panel.classList.contains('nv-wide')){size(false);resize.focus();}
       else panel.close();
     };
     panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();escape();}});
     window.addEventListener('message',e=>{
       if(panel.open&&e.source===frame.contentWindow&&e.origin===location.origin&&e.data==='room-escape')escape();
     });
     bar.append(center,resize);
   }
   bar.append(close);panel.append(bar);
   if(member)panel.append(frame);
   else{
     const guest=node('div',undefined,'chat-guest'),signIn=node('a','Entrar','button primary');
     signIn.href=signInPath+encodeURIComponent(location.pathname+location.search+'#comunidade');
     signIn.target='_top';guest.append(node('p','Entre na sua conta para participar do chat.'),signIn);panel.append(guest);
   }
   document.body.append(panel);
   const communityOpen=$('#community-open');
   let origin=launcher;
   if(communityOpen)communityOpen.onclick=()=>{if(!panel.open){origin=communityOpen;launcher.click()}else close.focus()};
   launcher.onclick=()=>{
     if(panel.open){panel.close();return;}
     if(member){
       if(!frame.hasAttribute('src'))frame.src='comunidade.html';
       else frame.contentWindow.postMessage('room-open',location.origin);
     }
     panel.show();communityOpen?.setAttribute('aria-expanded','true');launcher.setAttribute('aria-expanded','true');close.focus();
   };
   if(location.hash==='#comunidade' && document.documentElement.dataset.member)launcher.click();
   close.onclick=()=>panel.close();
   panel.addEventListener('close',()=>{launcher.setAttribute('aria-expanded','false');communityOpen?.setAttribute('aria-expanded','false');origin.focus({preventScroll:true});origin=launcher;});
 }
 const support=safeUrl(cfg.supportUrl);if(support&&$('#support-description')){$('#support-description').textContent='Prepare os detalhes da sua solicitação e abra nosso canal de atendimento.';const a=node('a','Abrir #suporte no Discord','button secondary');a.href=support;a.target='_blank';a.rel='noopener noreferrer';$('#support-description').after(a);}
 $('#support-form')?.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.currentTarget);const text='SherexCheats — Solicitação de suporte\nProduto: '+data.get('product')+'\nAssunto: '+data.get('subject')+'\n\n'+data.get('description');const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=node('a');a.href=url;a.download='novak-solicitacao.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('#support-result').textContent='Arquivo preparado. A solicitação não foi enviada à equipe.';});
})();
