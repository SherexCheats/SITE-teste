// JavaScript / engine.js / navegador moderno / demonstração visual SherexCheats
(() => {
 'use strict';const root=document.querySelector('.engine');if(!root)return;
 const $=s=>root.querySelector(s), host=$('#module-content'),tabs=$('.engine-tabs');
 let module='assist',tab='Main',values={},palette='#a68acb';
 const models={
 assist:{Main:[['ASSIST',['Ativar assistente','Modo de ativação','Seleção de alvo','Tecla de ativação']],['VISUAL',['Mostrar área','Indicador central','Cor do destaque']],['PRECISÃO',['Suavização','Tamanho da área','Distância máxima']],['PREFERÊNCIAS',['Manter seleção','Priorizar proximidade','Mostrar notificações']]],Extras:[['AJUSTES',['Intensidade','Opacidade','Espessura']],['PRÉVIA',['Indicadores','Animação','Mostrar dicas']]]},
 visual:{Enemy:[['ELEMENTOS',['Visualizar elementos','Caixas','Contornos','Nomes']],['INFORMAÇÕES',['Distância','Indicador de estado','Equipamento','Marcadores']],['ESTILO',['Tipo de caixa','Tamanho do texto','Opacidade']],['VISIBILIDADE',['Diferenciar visibilidade','Cor visível','Cor oculta']]],Team:[['EQUIPE',['Elementos da equipe','Rótulos','Cores da equipe']],['TEXTO',['Nome','Distância','Tamanho do texto']]],Misc:[['OFF-SCREEN',['Indicadores externos','Direção','Cor do indicador']],['LINHAS',['Linhas de referência','Alerta visual','Espessura']]]},
 loot:{Main:[['TIPOS DE OBJETO',['Localizações','Itens','Objetos','Veículos']],['EXIBIÇÃO',['Rótulos dos objetos','Distância dos itens','Tamanho do marcador']],['FILTRAGEM',['Mostrar raridade','Diferenciar categorias','Distância máxima']],['CORES',['Cor dos itens','Cor dos veículos','Cor dos objetos']]]},
 radar:{Main:[['RADAR',['Mostrar radar','Grade','Direção','Rotação']],['APARÊNCIA',['Tamanho do radar','Opacidade','Cor dos pontos']],['POSICIONAMENTO',['Posição do painel','Mostrar borda','Marcador central']],['ALCANCE',['Distância máxima','Intensidade']]]},
 misc:{General:[['CÂMERA',['Indicador de câmera','Guias de enquadramento','Campo visual']],['ANIMAÇÕES',['Animação da prévia','Velocidade','Transições']],['NOTIFICAÇÕES',['Mostrar notificações','Sons da interface','Mostrar dicas']],['SESSÃO',['Modo compacto','Bordas suaves','Salvar preferências']]]},
 settings:{General:[['INTERFACE',['Modo compacto','Bordas suaves','Mostrar dicas']],['PERSONALIZAÇÃO',['Opacidade','Tamanho do texto','Intensidade']]],Configs:[]}};
 const isSlider=label=>/Tamanho|Intensidade|Opacidade|Espessura|Campo visual|Velocidade|Suavização/.test(label);
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const storageKey='novak-engine-profiles-v1';
 function read(){try{const p=JSON.parse(localStorage.getItem(storageKey)||'{}');return p&&typeof p==='object'&&!Array.isArray(p)?p:{};}catch{return {};}}
 function status(text){const n=$('#config-message');if(n)n.textContent=text;}
 function setPalette(color){palette=color;root.style.setProperty('--accent',color);document.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===color)));}
 function serialize(){return {version:1,palette,values};}
 function validate(raw){if(!raw||raw.version!==1||!/^#[0-9a-f]{6}$/i.test(raw.palette)||!raw.values||typeof raw.values!=='object'||Array.isArray(raw.values))throw Error('Formato de perfil inválido.');const next={};for(const [key,value] of Object.entries(raw.values)){if(key.length>120||!['boolean','string','number'].includes(typeof value)||String(value).length>80)throw Error('Configuração inválida.');next[key]=value;}return {palette:raw.palette,values:next};}
 function loadProfile(raw){const next=validate(raw);values=next.values;setPalette(next.palette);}
 function profiles(){host.replaceChildren();const wrap=el('div',undefined,'config-manager'),left=el('div'),right=el('div');left.append(el('h4','PERFIS LOCAIS'));const select=el('select');select.id='profile-list';select.size=5;const saved=read();Object.keys(saved).forEach(name=>{const option=el('option',name);option.value=name;select.append(option);});left.append(select,el('p','Salvos somente neste navegador.','config-caption'));const label=el('label','Nome do perfil');const input=el('input');input.id='profile-name';input.maxLength=32;input.placeholder='Meu setup';label.append(input);right.append(el('h4','GERENCIAR'),label);const actions=el('div',undefined,'config-actions');const action=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=()=>{try{fn();}catch(e){status(e.message||'Não foi possível concluir.');}};actions.append(b);};
 action('Salvar perfil',()=>{const name=input.value.trim();if(!name)throw Error('Digite um nome para o perfil.');const saved=read();if(Object.keys(saved).length>=30&&!Object.hasOwn(saved,name))throw Error('Limite de 30 perfis. Exclua um perfil antes de salvar.');Object.defineProperty(saved,name,{value:serialize(),enumerable:true,writable:true,configurable:true});localStorage.setItem(storageKey,JSON.stringify(saved));profiles();status('Perfil salvo neste navegador.');});
 action('Carregar',()=>{if(!select.value)throw Error('Selecione um perfil.');loadProfile(read()[select.value]);status('Perfil carregado. Confira as outras abas.');});
 action('Excluir',()=>{if(!select.value)throw Error('Selecione um perfil.');const p=read();delete p[select.value];localStorage.setItem(storageKey,JSON.stringify(p));profiles();status('Perfil excluído.');});
 action('Restaurar padrão',()=>{values={};setPalette('#a68acb');status('Configuração padrão restaurada.');});
 action('Exportar JSON',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(serialize(),null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='novak-perfil.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Perfil exportado.');});
 const file=el('input');file.type='file';file.accept='.json,application/json';file.hidden=true;file.onchange=async()=>{try{if(!file.files[0])return;if(file.files[0].size>50000)throw Error('Arquivo maior que 50 KB.');loadProfile(JSON.parse(await file.files[0].text()));status('Perfil importado. Salve para manter neste navegador.');}catch(e){status(e.message||'Arquivo inválido.');}file.value='';};action('Importar JSON',()=>file.click());right.append(actions,file);wrap.append(left,right);host.append(wrap);const message=el('p','Os perfis alteram apenas esta demonstração.','config-caption');message.id='config-message';message.role='status';host.append(message);}
 function activeCount(){const count=Object.values(values).filter(v=>v===true).length;const label=$('#active-controls');if(label)label.textContent=count+' opções ativas';}
 const optionsFor=label=>({ 'Modo de ativação':['Manter pressionado','Alternar','Sempre ativo'],'Seleção de alvo':['Mais próximo','Centro da tela','Menor distância'],'Tipo de caixa':['Cantos','Retângulo','Preenchida'],'Posição do painel':['Superior direito','Superior esquerdo','Inferior direito']}[label]);
 tabs.onkeydown=e=>{
   const buttons=[...tabs.children],i=buttons.indexOf(e.target);
   if(i<0)return;
   const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:buttons.length-1}[e.key];
   if(next===undefined)return;
   e.preventDefault();buttons[(next+buttons.length)%buttons.length].click();
 };
 function render(){
  $('.engine-workspace').scrollTop=0;
  tabs.hidden=Object.keys(models[module]).length<2;
  tabs.replaceChildren();const sectionName=$('#engine-section-name');if(sectionName)sectionName.textContent=module.toUpperCase();
  Object.keys(models[module]).forEach(name=>{const b=el('button',name.toUpperCase());b.role='tab';b.setAttribute('aria-selected',String(name===tab));b.tabIndex=name===tab?0:-1;
    b.onclick=()=>{tab=name;render();tabs.querySelector('[aria-selected=true]').focus({preventScroll:true});};tabs.append(b);});
  if(tab==='Configs'){profiles();return;}host.replaceChildren();
  const heading=el('div',undefined,'module-heading');heading.append(el('strong',{assist:'Assistência',visual:'Elementos visuais',loot:'Objetos e itens',radar:'Radar',misc:'Preferências gerais',settings:'Configurações'}[module]),el('span','Prévia de configuração'));host.append(heading);
  const grid=el('div',undefined,'control-grid');
  models[module][tab].forEach(([title,labels])=>{
   const section=el('section',undefined,'control-group');section.append(el('h4',title));
   labels.forEach(label=>{
    const key=module+'.'+tab+'.'+label,row=el('label',undefined,'engine-control');row.append(el('span',label));
    const choices=optionsFor(label);
    if(choices){const select=el('select');select.setAttribute('aria-label',label);choices.forEach(v=>{const o=el('option',v);o.value=v;select.append(o);});select.value=values[key]||choices[0];select.onchange=()=>{values[key]=select.value;};row.append(select);}
    else if(label==='Tecla de ativação'){const keyInput=el('input');keyInput.type='text';keyInput.maxLength=16;keyInput.className='keybind';keyInput.value=values[key]||'ALT';keyInput.setAttribute('aria-label',label);keyInput.onkeydown=e=>{if(e.key==='Tab')return;e.preventDefault();values[key]=e.key===' '?'SPACE':e.key.toUpperCase();keyInput.value=values[key];};row.append(keyInput);}
    else if(isSlider(label)||label==='Distância máxima'){const input=el('input');input.type='range';input.min='0';input.max=label==='Distância máxima'?'500':'100';input.value=values[key]??(label==='Suavização'?35:label==='Distância máxima'?250:60);input.setAttribute('aria-label',label);const output=el('output',input.value);const paint=()=>input.style.setProperty('--fill',(Number(input.value)/Number(input.max)*100)+'%');paint();input.oninput=()=>{values[key]=Number(input.value);output.textContent=input.value;paint();};row.classList.add('range-control');row.append(output,input);}
    else if(label.startsWith('Cor ')){const input=el('input');input.type='color';input.value=values[key]||palette;input.setAttribute('aria-label',label);input.oninput=()=>{values[key]=input.value;};row.append(input);}
    else {const input=el('input');input.type='checkbox';input.setAttribute('aria-label',label);input.checked=values[key]??(['Mostrar área','Indicador central','Caixas','Nomes','Mostrar radar'].includes(label));values[key]=input.checked;input.onchange=()=>{values[key]=input.checked;row.classList.toggle('is-on',input.checked);activeCount();};row.classList.toggle('is-on',input.checked);row.append(input);}
    section.append(row);
   });grid.append(section);
  });host.append(grid);activeCount();
 }
 document.querySelectorAll('[data-module]').forEach(b=>b.onclick=()=>{module=b.dataset.module;tab=Object.keys(models[module])[0];document.querySelectorAll('[data-module]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();});document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>setPalette(b.dataset.color));
 const icons={assist:'M12 3v4m0 10v4M3 12h4m10 0h4M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',visual:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',loot:'m12 3 9 5v8l-9 5-9-5V8l9-5Zm-9 5 9 5 9-5m-9 5v8',radar:'M21 12a9 9 0 1 1-9-9m0 3a6 6 0 1 0 6 6m-6 0 8-8m-8 8v.01',misc:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',settings:'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2'};
 document.querySelectorAll('[data-module]').forEach(b=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',icons[b.dataset.module]);svg.append(path);b.replaceChildren(svg,el('span',b.getAttribute('aria-label')));});render();
})();
