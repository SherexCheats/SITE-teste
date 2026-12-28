(() => {
 const main = document.querySelector('.nv-law');
 const article = main?.querySelector('article');
 const titles = [...(article?.querySelectorAll('h2') || [])];
 if (titles.length < 2) return;
 const wide = matchMedia('(min-width: 940px)');
 const grid = document.createElement('div');
 grid.className = 'nv-reading';
 const index = document.createElement('details');
 const label = document.createElement('summary');
 label.textContent = 'Nesta página';
 const nav = document.createElement('nav');
 nav.lang = 'pt-BR';
 nav.translate = false;
 nav.setAttribute('aria-label', 'Seções do documento');
 const progress = document.createElement('progress');
 progress.setAttribute('aria-label', 'Progresso de leitura');
 const links = titles.map((title, i) => {
   title.id ||= 'secao-' + (i + 1);
   title.tabIndex = -1;
   const link = document.createElement('a');
   link.href = '#' + title.id;
   link.textContent = title.textContent;
   link.addEventListener('click', () => {
     if (!wide.matches) index.open = false;
     title.focus({preventScroll:true});
   });
   nav.append(link);
   return link;
 });
 index.append(label, progress, nav);
 index.open = wide.matches;
 wide.addEventListener('change', () => { index.open = wide.matches; });
 article.before(grid);
 grid.append(index, article);
 main.classList.add('has-index');
 const steps = document.createElement('nav');
 steps.className = 'nv-steps';
 steps.setAttribute('aria-label','Navegar por seções');
 function step(text) {
   const a = document.createElement('a');
   a.textContent = text;
   steps.append(a);
   return a;
 }
 const prev = step('←');
 const jump = step('Índice');
 const next = step('→');
 jump.href = '#indice';
 label.id = 'indice';
 jump.onclick = () => {
   index.open = true;
   label.focus({preventScroll:true});
 };
 grid.append(steps);
 function position(link, target, name) {
   if(target) link.href = '#' + target.id;
   else link.removeAttribute('href');
   link.setAttribute('aria-disabled',String(!target));
   link.setAttribute('aria-label',name);
   link.title = target?.textContent || name;
 }
 let current = -1, pending = false;
 function update() {
   pending = false;
   const rect = article.getBoundingClientRect();
   progress.value = Math.max(0, Math.min(1, (innerHeight - rect.top) / rect.height));
   const active = scrollY+innerHeight >= document.documentElement.scrollHeight-2 ? titles.length-1 : Math.max(0, titles.findLastIndex(t => t.getBoundingClientRect().top <= 150));
   if (active === current) return;
   links[current]?.removeAttribute('aria-current');
   links[active].setAttribute('aria-current','location');
   current = active;
   position(prev,titles[active-1],'Seção anterior');
   position(next,titles[active+1],'Próxima seção');
   jump.dataset.position = (active+1) + ' / ' + titles.length;
   if(wide.matches && index.open && !index.contains(document.activeElement)){
     const rect=links[active].getBoundingClientRect(), bounds=index.getBoundingClientRect();
     if(rect.bottom>bounds.bottom) index.scrollTop+=rect.bottom-bounds.bottom+12;
     else if(rect.top<bounds.top) index.scrollTop-=bounds.top-rect.top+12;
   }
 }
 function schedule() {
   if (!pending) requestAnimationFrame(update);
   pending = true;
 }
 addEventListener('scroll', schedule, {passive:true});
 addEventListener('resize', schedule);
 index.addEventListener('toggle', schedule);
 titles.find(t => '#' + t.id === location.hash)?.scrollIntoView();
 update();
})();
