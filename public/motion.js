(() => {
  const reduced = window.nvMotion;
  const art=document.querySelectorAll(".pulse-figure,#nv-security h2,.nv-transmitter,.nv-partner-star,body > footer");
  if(art.length&&"IntersectionObserver" in window){
    const visible=new Set();
    const updateArt=()=>{
      let enabled=!document.hidden&&!reduced.matches;
      try{enabled=enabled&&localStorage.getItem("novak-ghost-motion")!=="off"}catch{}
      for(const el of art){
        el.classList.toggle("nv-animating",enabled&&visible.has(el));
        if(el.classList.contains("pulse-figure"))el.parentElement.classList.toggle("nv-still",!enabled);
      }
    };
    const observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries)if(isIntersecting)visible.add(target);else visible.delete(target);
      updateArt();
    });
    art.forEach(el=>observer.observe(el));
    document.addEventListener("visibilitychange",updateArt);
    document.addEventListener("nv-ghost-change",updateArt);
    reduced.addEventListener("change",updateArt);
    window.addEventListener("storage",updateArt);
  }
  const sections = document.querySelectorAll('main .section-heading, .steps > div, .launch-card, .faq-heading, .preview-shell');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!reduced.matches) entry.target.classList.add('motion-reveal');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    sections.forEach(section => observer.observe(section));
  }
  
  // Mantém a aba atual visível mesmo quando a barra rola horizontalmente.
  const bar=document.querySelector('.store-subnav');
  if(bar){
    const active=Array.from(bar.querySelectorAll('a')).find(a=>a.pathname===location.pathname);
    if(active){
      active.setAttribute('aria-current','page');
      bar.scrollLeft+=active.getBoundingClientRect().left-bar.getBoundingClientRect().left-(bar.clientWidth-active.offsetWidth)/2;
    }
  }
  const home=document.querySelector('.cosmos');
  if(home&&!document.querySelector('.space-scene')){
    const backdrop=document.createElement('div');
    backdrop.className='space-scene';backdrop.setAttribute('aria-hidden','true');
    const sphere=document.createElement('div');sphere.className='black-hole';
    backdrop.append(sphere);document.body.prepend(backdrop);
  }
  const scene = document.querySelector('.space-scene');
  if (!scene) return;
  const sky = document.createElement('div');
  sky.className = 'meteor-sky';
  sky.setAttribute('aria-hidden','true');
  for (let i=0;i<3;i++) sky.append(document.createElement('i'));
  document.body.append(sky);
  const pauseSky = () => {
    sky.classList.toggle('paused',document.hidden);
    scene.classList.toggle('paused',document.hidden);
  };
  const orb=scene.querySelector('.black-hole');
  if(orb){
    let pending=false;
    function position(){
      pending=false;
      const progress=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);
      orb.style.setProperty('--orbit-y',reduced.matches?'0vh':(13*Math.sin(progress*6.283)+8)+'vh');
    }
    addEventListener('scroll',()=>{if(!pending&&!reduced.matches){pending=true;requestAnimationFrame(position)}},{passive:true});
    reduced.addEventListener('change',position);position();
  }
  const launch=document.querySelector('.launch-card');
  if(launch)new IntersectionObserver(([entry])=>launch.classList.toggle('on-screen',entry.isIntersecting)).observe(launch);
  document.addEventListener('visibilitychange',pauseSky);
  pauseSky();
  const canvas = document.createElement('canvas');
  canvas.className = 'sky-stars';
  canvas.setAttribute('aria-hidden','true');
  scene.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const stars = Array.from({length: (navigator.hardwareConcurrency||4)<=4||innerWidth<760?55:130}, () => ({
    x:Math.random(), y:Math.random(), radius:.35+Math.random()*.85, phase:Math.random()*6.28
  }));
  let width, height, timer, pointer=null, inView=true;
  const fine=matchMedia('(pointer:fine)');
  let pendingPoint=null,pointFrame=0;
  function samplePoint(){
    pointFrame=0;
    if(!pendingPoint||!inView||document.hidden||reduced.matches)return;
    const rect=scene.getBoundingClientRect();
    pointer={x:pendingPoint.x-rect.left,y:pendingPoint.y-rect.top};
  }
  addEventListener('pointermove',e=>{
    if(!inView||document.hidden||reduced.matches||!fine.matches)return;
    pendingPoint={x:e.clientX,y:e.clientY};
    if(!pointFrame)pointFrame=requestAnimationFrame(samplePoint);
  },{passive:true});
  document.addEventListener('pointerleave',()=>{pendingPoint=pointer=null});
  let streak=null, nextPaint=0;
  function comet(t){
    const age=(t-streak.start)/980;
    if(age>=1){streak=null;return}
    const dist=Math.min(width*.24,235);
    const x=streak.x+streak.direction*dist*(1-(1-age)**2);
    const y=streak.y-dist*.53*age;
    const length=dist*.6*Math.sin(Math.PI*age);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(streak.direction,1);
    ctx.rotate(-.48);
    ctx.globalAlpha=Math.sin(Math.PI*age)*.86;
    const tail=ctx.createLinearGradient(-length,0,0,0);
    tail.addColorStop(0,'#9358ed00');tail.addColorStop(.75,'#c082ffb3');tail.addColorStop(1,'#f5ecff');
    ctx.fillStyle=tail;ctx.beginPath();ctx.moveTo(-length,0);ctx.lineTo(0,-1.2);ctx.lineTo(0,1.2);ctx.fill();
    const flare=ctx.createRadialGradient(0,0,0,0,0,14);
    flare.addColorStop(0,'#fff');flare.addColorStop(.16,'#e9caff');flare.addColorStop(1,'#9852ff00');
    ctx.fillStyle=flare;ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  function schedule(){
    if(!inView||reduced.matches||document.hidden)return;
    timer=setTimeout(()=>{nextPaint=requestAnimationFrame(()=>{paint();schedule()})},streak?16:100);
  }
  addEventListener('pointerup',e=>{
    if(!e.isPrimary||e.button!==0||!inView||document.hidden||reduced.matches||streak)return;
    if(e.target.closest('button,a,input,label,textarea,select,details,dialog,form,nav,header,.cosmos,[contenteditable],.engine'))return;
    if(!e.target.matches('body,main,section,footer,.footer-top,.portal-heading,.nv-guide-grid'))return;
    const rect=scene.getBoundingClientRect();
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    streak={x,y,start:performance.now(),direction:x>width*.6?-1:1};
    clearTimeout(timer);cancelAnimationFrame(nextPaint);schedule();
  },{passive:true});
  function paint() {
    ctx.clearRect(0,0,width,height);
    if(streak)comet(performance.now());
    const t = reduced.matches ? 0 : performance.now()/7000;
    for (const star of stars) {
      ctx.fillStyle = 'rgba(222,213,239,'+(.35+.22*Math.sin(t+star.phase))+')';
      ctx.beginPath();
      ctx.arc((star.x*width+t*star.radius)%width,star.y*height,star.radius,0,2*Math.PI);
      ctx.fill();
      if(pointer&&!reduced.matches){const x=(star.x*width+t*star.radius)%width,y=star.y*height,d=Math.hypot(pointer.x-x,pointer.y-y);
        if(d<115){ctx.strokeStyle='rgba(183,149,217,'+(.23*(1-d/115))+')';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(pointer.x,pointer.y);ctx.stroke();}}
    }
  }
  function resize() {
    width = Math.max(1,scene.clientWidth);
    height = Math.max(1,scene.clientHeight);
    const scale = Math.min(devicePixelRatio||1,2,Math.sqrt(3840000/(width*height)));
    const w=Math.max(1,Math.floor(width*scale)),h=Math.max(1,Math.floor(height*scale));
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    ctx.setTransform(w/width,0,0,h/height,0,0);
    paint();
  }
  function updateMotion() {
    clearTimeout(timer);cancelAnimationFrame(nextPaint);
    if(document.hidden||!inView||reduced.matches)streak=pointer=pendingPoint=null;
    if(document.hidden||!inView)return;
    schedule();
    paint();
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    if (!inView) pointer=null;
    updateMotion();
  }).observe(scene);
  resize(); updateMotion();
  let resizeFrame=0;
  window.addEventListener('resize',()=>{
    if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;resize()});
  });
  reduced.addEventListener('change',updateMotion);
  document.addEventListener('visibilitychange',updateMotion);
})();

// Órbitas em perspectiva em torno da luz nas mãos.
(() => {
 const figure=document.querySelector(".astral");
 if(!figure)return;
 const canvas=figure.querySelector("canvas"),ctx=canvas?.getContext("2d");
 const reduce=window.nvMotion;
 const parent=figure.parentElement;
 const compact=matchMedia("(pointer: coarse)").matches;
 const particles=Array.from({length:compact?34:70},(_,i)=>({
   a:i*2.4,r:55+Math.random()*115,s:.35+Math.random()*.65,size:1+Math.random()*2.3
 }));
 let frame=0,last=0,visible=false,x=0,y=0,lookX=0,lookY=0;
 const veil=parent.classList.contains("veil");
 const halo=parent.querySelector(".nv-halo");
 let impulse=-Infinity,energy=0;
 if(halo)parent.addEventListener("pointerdown",e=>{
   if(!enabled||reduce.matches||!visible||e.target.closest("a,button"))return;
   const now=performance.now();
   if(now-impulse>1600)impulse=now;
 });
 function streams(t,power){
   ctx.save();
   ctx.globalCompositeOperation="lighter";
   ctx.translate(515+lookX*13,730+lookY*9+Math.sin(t*1.65)*7);
   for(const side of [-1,1]){
     ctx.save();
     ctx.scale(side,1);
     const span=side===1?152:112;
     const height=side===1?-111:52;
     const wave=t*1.45+side;
     const beam=ctx.createLinearGradient(0,0,span,height);
     beam.addColorStop(0,"#f6dbff");
     beam.addColorStop(.48,side===1?"#ad88ff":"#e797ff");
     beam.addColorStop(1,"#9065ff00");
     ctx.strokeStyle=beam;
     for(let n=0;n<(compact?3:5);n++){
       ctx.beginPath();
       ctx.moveTo(0,0);
       ctx.bezierCurveTo(35,42*Math.sin(wave+n*.6),span*.54,height+48*Math.cos(wave*1.4+n*.46),span,height);
       ctx.lineWidth=n===0?8:1.6;
       ctx.globalAlpha=(n===0 ? .09 : .46)*power;
       ctx.stroke();
     }
     ctx.restore();
   }
   ctx.restore();
 }
 function core(t){
   const age=(t*1000-impulse)/1600;
   const pulse=age>=0&&age<1?Math.sin(Math.PI*Math.sqrt(age))*(1-age):0;
   const power=.5+.14*Math.cos(t*2.2)+energy*.22+pulse*.27;
   streams(t,power+.3);
   ctx.save();
   ctx.globalCompositeOperation="lighter";
   ctx.translate(515+lookX*13,730+lookY*9+Math.sin(t*1.65)*7);
   ctx.rotate(-.18+.12*Math.sin(t*.59));
   ctx.globalAlpha=power;
   const glow=ctx.createRadialGradient(0,0,0,0,0,105);
   glow.addColorStop(0,"#fff");glow.addColorStop(.11,"#ffebff");glow.addColorStop(.35,"#b064ffb0");glow.addColorStop(1,"#6520ff00");
   ctx.fillStyle=glow;ctx.fillRect(-105,-105,210,210);
   ctx.scale(1+pulse*.72,1);
   for(const length of [172,68]){
     const flare=ctx.createLinearGradient(-length,0,length,0);
     flare.addColorStop(0,"#8245ff00");flare.addColorStop(.5,"#fcf1ff");flare.addColorStop(1,"#8245ff00");
     ctx.fillStyle=flare;
     ctx.beginPath();ctx.moveTo(-length,0);ctx.lineTo(0,3);ctx.lineTo(length,0);ctx.lineTo(0,-3);ctx.fill();
     ctx.rotate(Math.PI/2);
   }
   ctx.restore();
   if(age>=0&&age<1){
     ctx.save();ctx.translate(515,730);ctx.globalAlpha=.78*(1-age);
     ctx.fillStyle="#f3caff";
     for(let n=0;n<42;n++){
       const a=n*2.4,r=30+(1-(1-age)**3)*(90+n*5);
       ctx.save();ctx.rotate(a);ctx.fillRect(r,0,4+18*(1-age),2);ctx.restore();
     }
     ctx.restore();
   }
 }
 const key="novak-ghost-motion";
 let enabled=true;
 try{enabled=localStorage.getItem(key)!=="off"}catch{}
 const mode=document.createElement("button");
 mode.type="button";mode.className="ghost-switch";
 mode.textContent="Animação do Ghost";mode.setAttribute("aria-label",mode.textContent);
 window.addEventListener('storage',event=>{
   if(event.key!==key&&event.key!==null)return;
   enabled=event.newValue!=='off';
   update();
 });
 mode.onclick=()=>{enabled=!enabled;try{localStorage.setItem(key,enabled?"on":"off")}catch{}document.dispatchEvent(new Event("nv-ghost-change"));update()};
 parent.append(mode);
 function light(t){
   lookX+=(x-lookX)*.11;lookY+=(y-lookY)*.11;
   ctx.save();ctx.globalCompositeOperation="lighter";
   ctx.save();
   if(veil){
     ctx.translate(500,293);
     const glow=ctx.createRadialGradient(0,0,0,0,0,64);
     glow.addColorStop(0,"#f1dfff");glow.addColorStop(.28,"#b875ff99");glow.addColorStop(1,"#702fff00");
     ctx.globalAlpha=.55+.25*Math.sin(t*1.9);
     ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,64,0,Math.PI*2);ctx.fill();
   }else{
     // Follow each eye's angle. Transparent edges stay inside the ellipse.
     for(const [cx,cy,angle] of [[428,244,.29],[544,223,-.55]]){
       ctx.save();
       ctx.translate(cx+lookX*3,cy+lookY*2);
       ctx.rotate(angle);ctx.scale(1,.52);
       const halo=ctx.createRadialGradient(0,0,0,0,0,49);
       halo.addColorStop(0,'#d0acff88');
       halo.addColorStop(.55,'#8856ed45');
       halo.addColorStop(1,'#8856ed00');
       ctx.globalAlpha=.54+.18*Math.sin(t*1.65);
       ctx.fillStyle=halo;
       ctx.beginPath();ctx.arc(0,0,49,0,Math.PI*2);ctx.fill();
       ctx.restore();
     }
   }
   ctx.restore();
   ctx.translate(veil?509:515,veil?819:730);
   for(let i=0;i<3;i++){
     const phase=(t*.29+i/3)%1;
     ctx.globalAlpha=.6*(1-phase)**2;
     ctx.strokeStyle="#e6adff";ctx.lineWidth=3-phase*2;
     ctx.beginPath();ctx.ellipse(0,0,35+phase*230,22+phase*81,-.36,0,Math.PI*2);ctx.stroke();
   }
   ctx.restore();
 }
 if(canvas&&ctx){
   const size=compact?640:1000;
   canvas.width=canvas.height=size;
   ctx.scale(size/1000,size/1000);
 }
 function draw(ms){
   frame=requestAnimationFrame(draw);
   if(ms-last<(compact?40:24))return;
   last=ms;
   const t=ms*.001;
   ctx.clearRect(0,0,1000,1000);
   ctx.save();
   light(t);
   if(halo)core(t);
   ctx.translate(veil?509:515,veil?819:730);
   ctx.rotate(-.32+.22*Math.sin(t*.73)+x*.22);
   ctx.globalCompositeOperation="lighter";
   const tilt=.35+.13*Math.cos(t)+y*.14;
   for(const p of particles){
     const angle=p.a+t*p.s,z=Math.sin(angle);
     ctx.globalAlpha=.54+.42*z;
     ctx.beginPath();
     ctx.arc(Math.cos(angle)*p.r,z*p.r*tilt+12*Math.sin(t+p.a),p.size*(1+z*.38),0,Math.PI*2);
     ctx.fillStyle="#ecdaff";ctx.fill();
   }
   for(let j=0;j<2;j++){
     const a=t*(1.45+j*.22)+Math.PI*j,r=109+j*40;
     for(let k=0;k<45;k++){
       const b=a-k*.04;
       ctx.globalAlpha=(1-k/45)**2;
       ctx.beginPath();ctx.ellipse(0,0,r,r*tilt,0,b-.043,b);
       ctx.lineWidth=k===0?6:1.65;ctx.strokeStyle=k===0?"white":"#ce94ff";ctx.stroke();
     }
   }
   ctx.restore();
 }
 function update(){
   cancelAnimationFrame(frame);
   mode.hidden=reduce.matches;
   mode.setAttribute("aria-pressed",String(enabled&&!reduce.matches));
   const active=visible&&enabled&&!document.hidden&&!reduce.matches;
   figure.classList.toggle("paused",!active);
   if(active&&ctx)frame=requestAnimationFrame(draw);
   else ctx?.clearRect(0,0,1000,1000);
   if(!active){lookX=lookY=0;impulse=-Infinity;move(0,0)}
 }
 function move(a,b){
   x=a;y=b;
   energy=Math.max(0,1-Math.hypot(a*1.8,(b-.46)*1.4));
   halo?.style.setProperty("--hx",-a*15+"px");
   halo?.style.setProperty("--hy",-b*10+"px");
   figure.style.setProperty("--dx",x*12+"px");
   figure.style.setProperty("--dy",y*7+"px");
 }
 if(!compact){
   parent.addEventListener("pointermove",e=>{
     if(!enabled||reduce.matches||!visible)return;
     const rect=parent.getBoundingClientRect();
     move(2*(e.clientX-rect.left)/rect.width-1,2*(e.clientY-rect.top)/rect.height-1);
   });
   parent.addEventListener("pointerleave",()=>move(0,0));
 }
 if("IntersectionObserver" in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(parent);
 else {visible=true;update()}
 document.addEventListener("visibilitychange",update);
 reduce.addEventListener("change",update);
})();
