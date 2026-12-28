(() => {
  const actions = document.querySelector('.nav-actions');
  const main = document.querySelector('main');
  if (!actions || !main) return;
  if (!main.id) main.id = 'main-content';
  const skip = document.createElement('a');
  skip.className = 'skip-link';
  skip.href = '#' + main.id;
  skip.textContent = 'Pular para o conteúdo';
  document.body.prepend(skip);

  // Ícones lineares compartilhados pelo cabeçalho e pelo menu do cliente.
  function glyph(path){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',path);svg.append(line);
    return svg;
  }
  const userPath='M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0';
  const symbols={
    perfil:userPath,compras:'M5 7h14l2 14H3L5 7Zm4 2V6a3 3 0 0 1 6 0v3',
    'runtime-list':'M15 13a5.5 5.5 0 1 0-4-4L3 17v4h4v-3h3v-2zM16 7h.01',
    downloads:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    notifications:'M18 9a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8ZM10 21h4',
    parcerias:'M4 20a6 6 0 0 1 12 0M13 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3-3a3 3 0 0 1 0 6m1 3q4 1 4 6',
    search:'M16 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm-2 5 7 6'
  };
  document.querySelector('.catalog-page .portal-search')?.prepend(glyph(symbols.search));
  const customer=actions.querySelector('.member-menu summary,.account-link');
  if(customer){
    const label=document.createElement('span');label.textContent=customer.textContent;
    customer.replaceChildren(glyph(userPath),label);
    if(customer.matches('summary'))customer.append(glyph('m6 9 6 6 6-6'));
  }
  const menuIcons={
    'Visão geral':'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    'Meu perfil':userPath,
    'Compras':'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6M9 12h4',
    'Licenças de execução':'M21 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 12l-9 9m3-3 2 2m1-5 2 2',
    'Downloads':'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    'Meus chamados':'M3 15v-3a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-4M3 12h4v6H3zM17 12h4v6h-4z',
    'Notificações':'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
    'Sair':'M10 4H4v16h6M10 12h11m-4-4 4 4-4 4'
  };
  for(const a of actions.querySelectorAll('.member-menu a')){
    const d=menuIcons[a.textContent];if(d)a.prepend(glyph(d));
  }
  const cart=actions.querySelector('#open-cart'),count=cart?.querySelector('#cart-count');
  if(cart&&count){
    cart.replaceChildren(glyph('M2 4h3l3 12h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM19 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z'),count);
    cart.title='Carrinho';cart.setAttribute('aria-haspopup','dialog');
    let previous;
    const updateCount=()=>{
      const n=Number(count.textContent);count.hidden=!n;
      cart.setAttribute('aria-label',n?'Abrir carrinho, '+n+(n===1?' item':' itens'):'Abrir carrinho');
      if(n&&n!==previous&&previous!==undefined&&!window.nvMotion.matches)
        count.animate([{transform:'scale(.6)'},{transform:'scale(1.24)'},{transform:'scale(1)'}],{duration:340});
      previous=n;
    };
    new MutationObserver(updateCount).observe(count,{childList:true,characterData:true,subtree:true});updateCount();
  }
  const primary=document.querySelector("header nav");
  if(primary&&!primary.querySelector('a[href="suporte.html"]')){
    const support=document.createElement("a");support.href="suporte.html";support.textContent="Suporte";primary.append(support);
  }
  const member = document.documentElement.hasAttribute('data-member');
  const pages = [
    ['Início', 'index.html'], ['Catálogo', 'loja.html'], ['Status dos programas', 'status.html'],
    ['Guias', 'guias.html'], ['Parcerias', 'parcerias.html'],
    [member ? 'Minha conta' : 'Entrar', member ? 'conta.html' : 'login.html'],
    ['Suporte', 'suporte.html']
  ];
  pages.push(['Política de privacidade','privacidade.html'],['Termos de uso','termos.html']);
  if(document.documentElement.hasAttribute('data-sales-paused'))pages.push(['Lista de espera','/#lista']);
  if (member) pages.push(['Compras e licenças', 'conta.html#compras'], ['Licenças de execução','conta.html#runtime-list'], ['Downloads', 'conta.html#downloads'], ['Notificações', 'conta.html#notifications']);
  for (const p of window.NOVAK?.products || []) pages.push([p.name, 'programa.html?sku=' + encodeURIComponent(p.id)]);
  pages.push(...(window.nvGameLinks||[]));
  const open = document.createElement('button');
  open.className = 'finder-open';
  open.type = 'button';
  open.title = 'Buscar na SherexCheats (Ctrl ou ⌘ + K)';
  open.setAttribute('aria-label', 'Buscar na SherexCheats');
  open.setAttribute('aria-haspopup', 'dialog');
  open.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg>';
  const narrow = matchMedia('(max-width:540px)');
  const primaryNav = document.querySelector('.nav-wrap nav');
  function placeFinder() {
    if (narrow.matches && primaryNav) primaryNav.append(open);
    else actions.prepend(open);
  }
  placeFinder();
  narrow.addEventListener('change',placeFinder);
  const dialog = document.createElement('dialog');
  dialog.className = 'finder';
  dialog.setAttribute('aria-labelledby', 'finder-title');
  dialog.innerHTML = '<button type="button" class="close" aria-label="Fechar busca">×</button><h2 id="finder-title">Buscar na SherexCheats</h2><input type="search" aria-label="Buscar página ou programa" placeholder="Página ou programa"><div class="finder-results"></div><p role="status" class="fine"></p>';
  document.body.append(dialog);
  const input = dialog.querySelector('input'), results = dialog.querySelector('.finder-results');
  const clearSearch=document.createElement('button');
  clearSearch.type='button';
  clearSearch.className='finder-clear';
  clearSearch.textContent='Limpar busca';
  clearSearch.onclick=()=>{input.value='';render();input.focus()};
  const line=document.createElement('div');
  line.className='finder-info';
  const announcement=dialog.querySelector('[role=status]');
  line.append(announcement,clearSearch);
  results.before(line);
  results.id='finder-links';
  input.setAttribute('aria-controls',results.id);
  input.setAttribute('enterkeyhint','go');
  input.autocomplete='off';
  input.maxLength=100;
  const normalize = text => text.toLocaleLowerCase('pt-BR').replaceAll('ø','o').normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const questions = [...document.querySelectorAll('#faq .questions details')].filter(item =>
    !item.matches('.nv-pause-faq') || document.documentElement.hasAttribute('data-sales-paused'));
  pages.push(['Perguntas frequentes','/#faq']);
  const questionIndex = [["Quando as vendas voltam?","faq-volta",true],["O que muda durante a pausa?","faq-pausa",true],["Já sou cliente. Continuo com acesso?","faq-clientes",true],["Como acompanho a manutenção?","faq-manutencao",false],["Onde vejo a validade da minha licença?","faq-validade",false],["O que é a SherexCheats?","faq-marca",false],["O programa para FiveM já está disponível?","faq-fivem",false],["Quanto vai custar?","faq-valores",false],["Como poderei pagar?","faq-pagamento",false],["Como recebo e ativo meu produto?","faq-ativacao",false],["A interface apresentada é o programa final?","faq-interface",false]];
  if (!questions.length) {
    for (const [label,id,paused] of questionIndex) {
      if (!paused || document.documentElement.hasAttribute('data-sales-paused')) pages.push([label,'/#'+id]);
    }
  }
  if (questions.length) {
    for (const item of questions) pages.push([item.querySelector('summary').textContent, '#' + item.id]);
    const bar = document.createElement('div');
    bar.className = 'answer-filter';
    const field = document.createElement('input');
    field.type = 'search';
    field.maxLength = 100;
    field.placeholder = 'Buscar nas perguntas';
    field.setAttribute('aria-label',field.placeholder);
    const count = document.createElement('output');
    count.setAttribute('aria-live','polite');
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.textContent = 'Limpar busca';
    reset.hidden = true;
    const support = document.createElement('a');
    support.href = 'suporte.html';
    support.className = 'answer-help';
    support.textContent = 'Central de suporte';
    support.hidden = true;
    bar.append(field, count, reset, support);
    document.querySelector('#faq .questions').before(bar);
    function filter() {
      const query = normalize(field.value);
      const terms = query.split(' ');
      let found = 0;
      for (const item of questions) {
        const text = normalize([...item.querySelectorAll('summary,p')].map(n=>n.textContent).join(' '));
        item.hidden = !terms.every(word => text.includes(word));
        if (!item.hidden) found++;
      }
      questions[0].parentElement.hidden = !found;
      support.hidden = Boolean(found);
      reset.hidden = !field.value;
      count.textContent = !query ? '' : found ? found + ' / ' + questions.length : 'Nenhuma resposta encontrada.';
    }
    field.oninput = filter;
    reset.onclick = () => { field.value = ''; filter(); field.focus(); };
    field.onkeydown = event => {
      if (event.isComposing || event.key !== 'Enter') return;
      const first = questions.find(item => !item.hidden);
      if (first) { event.preventDefault(); first.open = true; first.querySelector('summary').focus(); }
    };
    function followQuestion() {
      const target = questions.find(q => '#' + q.id === location.hash);
      if (!target) return;
      field.value = '';
      filter();
      target.open = true;
      target.querySelector('summary').focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    }
    addEventListener('hashchange', followQuestion);
    if (location.hash.startsWith('#faq-')) addEventListener('load', followQuestion, {once:true});
    results.addEventListener('click', e => {
      if (e.target.closest('a')?.hash === location.hash && !e.ctrlKey && !e.metaKey) followQuestion();
    });
  }
  const keywords={
    "/#faq":"faq duvidas questions dudas вопросы",
    'privacidade.html':'lgpd dados data privacidad privacy',
    'suporte.html':'ajuda atendimento chamado help ticket ayuda помощь',
    'login.html':'cadastro senha login registro password пароль',
    'loja.html':'loja catalogo tienda store магазин',
    '/#lista':'reabertura aviso waitlist reopening aviso espera уведомление',
    'index.html':'novak home inicio'
  };
  const unique=[...new Map(pages.map(entry=>[entry[1],entry])).values()];
  const finderIcons = {
    'index.html':'M3 10 12 3l9 7v11h-7v-7h-4v7H3z',
    'loja.html':'M3 8h18l-1 13H4zM8 10V7a4 4 0 0 1 8 0v3',
    'status.html':'M2 12h5l3-8 4 16 3-8h5',
    'guias.html':'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    'parcerias.html':'M3 12h18m-5-5 5 5-5 5M8 7l-5 5 5 5',
    'suporte.html':menuIcons['Meus chamados'],
    'conta.html':userPath,'login.html':userPath,
    'privacidade.html':'M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6',
    'programa.html':'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
    '/#lista':symbols.notifications,
    '/#faq':'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5'
  };
  const fallbackIcon='M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4';
  const hint=document.createElement('div');
  hint.className='finder-keys';
  hint.setAttribute('aria-hidden','true');
  for(const [keys,action] of [['↑ ↓','Navegar'],['Enter','Abrir'],['Esc','Fechar']]){
    const k=document.createElement('kbd'),caption=document.createElement('span');
    k.textContent=keys;caption.textContent=action;hint.append(k,caption);
  }
  results.after(hint);
  const scopes = document.createElement('div');
  scopes.className = 'finder-scopes';
  let scope = 'all';
  const kinds = {all:'Todos',page:'Páginas',program:'Programas',question:'Perguntas'};
  const kind = url => url.includes('#faq-') ? 'question' : url.startsWith('programa.html') ? 'program' : 'page';
  for(const [id,name] of Object.entries(kinds)){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=name;
    button.dataset.scope=id;
    button.setAttribute('aria-controls',results.id);
    button.onclick=()=>{scope=id;render()};
    scopes.append(button);
  }
  line.before(scopes);
  const retry = document.createElement('button');
  retry.type='button';
  retry.className='finder-retry';
  results.before(retry);
  function near(a,b) {
    if(a.length<4 || Math.abs(a.length-b.length)>1)return false;
    if(a.length>b.length)[a,b]=[b,a];
    let i=0;
    while(i<a.length && a[i]===b[i])i++;
    if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && b[i]===a[i+1] && a.slice(i+2)===b.slice(i+2));
  }
  function offer(query,otherScopes) {
    retry.hidden=true;
    retry.onclick=null;
    if(!query)return;
    if(otherScopes){
      retry.textContent='Buscar em todas as categorias';
      retry.onclick=()=>{scope='all';render();input.focus()};
    }else{
      const terms=query.split(' ');
      const candidates=unique.filter(([,url])=>scope==='all'||kind(url)===scope);
      for(const [label] of candidates){
        const translated=window.nvTranslate?.(label)||label;
        const words=normalize(translated).split(' ');
        const missing=terms.filter(term=>!words.some(w=>w.includes(term)));
        if(missing.length!==1||!words.some(w=>near(missing[0],w)))continue;
        const prompt=document.createElement('span');
        prompt.textContent='Você quis dizer';
        retry.replaceChildren(prompt,document.createTextNode(' “'+translated+'”?'));
        retry.onclick=()=>{input.value=translated;render();input.focus()};
        break;
      }
    }
    retry.hidden=!retry.onclick;
  }
  function render() {
    for(const b of scopes.children)b.setAttribute("aria-pressed",String(b.dataset.scope===scope));
    const query=normalize(input.value);
    const terms=query.split(' ');
    const matches=[];
    let otherScopes=false;
    for(const [label,url] of unique){

      if (!query && scope==='all' && kind(url)==='question') continue;
      const names=[normalize(label),normalize(window.nvTranslate?.(label)||label)];
      if(url==='index.html')names.push('novak');
      const text=names.join(' ')+' '+(keywords[url]||'');
      if(!terms.every(term=>text.includes(term)))continue;
      if(scope!=='all' && kind(url)!==scope){otherScopes=true;continue}
      const rank=!query?0:names.includes(query)?0:names.some(name=>name.startsWith(query))?1:names.some(name=>name.includes(query))?2:3;
      matches.push({label,url,rank});
    }
    const links=matches.sort((a,b)=>a.rank-b.rank).map(({label,url})=>{
      const link=document.createElement('a');
      link.href=url;
      link.dataset.kind=kind(url);
      link.textContent=window.nvTranslate?.(label)||label;
      if(url.includes('#faq-'))link.classList.add('answer-link');
      else link.prepend(glyph(finderIcons[url.split('?')[0]]||fallbackIcon));
      link.addEventListener('click',event=>{
        if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)dialog.close();
      });
      return link;
    });
    results.replaceChildren(...links);
    results.scrollTop=0;
    hint.hidden=!links.length;
    offer(links.length?'':query,otherScopes);
    clearSearch.hidden=!input.value;
    if(!links.length)announcement.textContent='Nenhum resultado neste filtro.';
    else{
      const heading=document.createElement('span');
      heading.textContent=query?'Resultados da busca':'Atalhos da loja';
      announcement.replaceChildren(heading,document.createTextNode(' · '+links.length));
    }
  }
  function show() {
    if (dialog.open || document.querySelector('dialog[open]')) return;
    scope='all'; input.value = ''; render(); dialog.showModal(); input.focus();
  }
  document.addEventListener('nv-language',()=>{if(dialog.open)render()});
  const footer = document.querySelector('footer .footer-top>div:first-child');
  if(footer){
    const tools=document.createElement('div');
    tools.className='nv-footer-tools';
    function action(text,path,run){
      const b=document.createElement('button');
      b.type='button';
      b.append(glyph(path),document.createTextNode(text));
      b.onclick=run;
      tools.append(b);
      return b;
    }
    action('Buscar na SherexCheats','M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',show).setAttribute('aria-haspopup','dialog');
    action('Voltar ao topo','M12 21V4m-7 7 7-7 7 7',()=>{
      document.querySelector('header .brand,header a')?.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:window.nvMotion.matches?'instant':'smooth'});
    });
    function preference(mode,path,label,systemLabel){
      const b=action(label,path,mode.toggle);
      const refresh=()=>{
        b.setAttribute('aria-pressed',String(mode.matches));
        b.disabled=mode.system;
        b.replaceChildren(glyph(path),document.createTextNode(mode.system?systemLabel:label));
      };
      mode.addEventListener('change',refresh);
      refresh();
    }
    preference(window.nvMotion,'M7 4v16M17 4v16','Reduzir movimento','Movimento reduzido pelo sistema');
    preference(window.nvSolid,'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18v18M16 6v12m3-9v6','Fundo sólido','Fundo sólido pelo sistema');
    footer.append(tools);
  }
  open.onclick = show;
  dialog.querySelector('.close').onclick = () => dialog.close();
  input.oninput = render;
  input.onkeydown = e => {
    if(e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();dialog.close();return}
    if(e.key==='ArrowUp'&&results.lastElementChild){
      e.preventDefault();results.lastElementChild.focus();return;
    }
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      const first = results.firstElementChild;
      if (first) { e.preventDefault(); if (e.key === 'Enter') first.click(); else first.focus(); }
    }
  };
  results.addEventListener('keydown', e => {
    if (e.key==='/' && !e.ctrlKey && !e.metaKey){e.preventDefault();input.focus();input.select();return}
    if (!['ArrowDown','ArrowUp','Home','End'].includes(e.key)) return;
    const current = e.target.closest('a');
    if (!current) return;
    e.preventDefault();
    if (e.key === 'Home') results.firstElementChild.focus();
    else if (e.key === 'End') results.lastElementChild.focus();
    else if (e.key === 'ArrowUp') (current.previousElementSibling || input).focus();
    else (current.nextElementSibling || results.firstElementChild).focus();
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); if (dialog.open) dialog.close(); else show();
    }
  });
  const account = document.querySelector('#member-area');
  if (account) {
    const jumps = document.createElement('nav');
    jumps.className = 'account-jumps'; jumps.setAttribute('aria-label','Atalhos da conta');
    for (const [id,label] of [['perfil','Perfil'],['compras','Compras'],['runtime-list','Licenças'],['downloads','Downloads'],['notifications','Notificações'],['parcerias','Parcerias']]) {
      const a = document.createElement('a'); a.href = '#' + id; a.append(glyph(symbols[id]),document.createTextNode(label)); jumps.append(a);
    }
    account.querySelector('.portal-heading')?.after(jumps);
    function reveal() { const target = document.getElementById(location.hash.slice(1)); if (target?.matches('details')) target.open = true; for(const a of jumps.children){if(a.hash===location.hash)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')} }
    addEventListener('hashchange',reveal); jumps.addEventListener('click',e=>{const target=e.target.closest('a');if(target){const panel=document.getElementById(target.hash.slice(1));if(panel?.matches('details'))panel.open=true;}});
    reveal();
  }
})();
