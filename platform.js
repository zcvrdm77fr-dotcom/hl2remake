// Both campaigns share the same selection behaviour. Native links and
// buttons still handle activation, Tab, touch and assistive technology.
(() => {
  const page=document.querySelector('.front');
  const nav=page.querySelector('.service');
  function choose(node){
    if(!node || node.parentElement!==nav)return;
    nav.querySelector('.chosen')?.classList.remove('chosen');
    node.classList.add('chosen');
  }
  nav.addEventListener('focusin',event=>choose(event.target.closest('button,a')));
  nav.addEventListener('pointerover',event=>{
    if(event.pointerType==='mouse')choose(event.target.closest('button,a'));
  });
  nav.addEventListener('pointerleave',()=>choose(nav.contains(document.activeElement)?document.activeElement:nav.firstElementChild));
  document.addEventListener('keydown',event=>{
    if(!page.getClientRects().length||document.querySelector('dialog[open]')||event.altKey||event.metaKey||event.ctrlKey)return;
    const items=[...nav.children].filter(element=>!element.hidden&&!element.disabled);
    if(!items.length)return;
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();
      const i=items.indexOf(nav.querySelector('.chosen'));
      const next=i<0?0:(i+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
      items[next].focus();
    }else if(event.key==='Enter'&&document.activeElement===document.body&&!event.repeat){
      event.preventDefault();nav.querySelector('.chosen')?.click();
    }
  });
  page.querySelectorAll('[data-open]').forEach(button=>{
    button.addEventListener('click',()=>document.getElementById(button.dataset.open).showModal());
  });
  const full=document.getElementById('fullBtn');
  if(!document.fullscreenEnabled)full.hidden=true;
  else if(!page.classList.contains('lost')){
    full.onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      }catch{full.hidden=true}
    };
    document.addEventListener('fullscreenchange',()=>{
      const active=!!document.fullscreenElement;
      document.getElementById('fullIcon').setAttribute('href',active?'#shrink':'#full');
      full.title=active?'Exit fullscreen':'Fullscreen';
      full.setAttribute('aria-label',full.title);
    });
  }

  // The canopy shelters the left-hand side of the platform. Raindrops
  // nearer the camera streak further during the same shutter interval.
  const canvas=page.querySelector('.weather'),ctx=canvas.getContext('2d');
  if(!ctx)return;
  const indoor=page.classList.contains('lost'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let last=0,id=0;
  const particles=Array.from({length:indoor?89:520},()=>({
    x:Math.random(),y:Math.random(),near:Math.random()**2
  }));
  function frame(t){
    id=requestAnimationFrame(frame);
    if(t-last<33)return;
    last=t;
    const w=canvas.width,h=canvas.height;
    ctx.clearRect(0,0,w,h);
    const drift=Math.sin(t*.00062);
    for(const p of particles){
      const k=p.near;
      if(indoor){
        const x=p.x*w+Math.sin(t*.00046+p.y*22)*(6+15*k),y=(p.y+t*.000024*(k+.3))%1*h;
        ctx.fillStyle='rgba(255,230,182,'+(.065+.23*k)+')';
        ctx.fillRect(x,y,1+k,1+k);
      }else{
        const y=(p.y+t*.001*(.36+k))%1.12-.06;
        const x=(p.x+.85-y*.092+.008*drift)%1;
        if(x<.25)continue;
        const length=(.008+.039*k)*h;
        ctx.strokeStyle='rgba(207,221,226,'+(.05+k*.126)+')';
        ctx.lineWidth=.48+.38*k;
        ctx.beginPath();ctx.moveTo(x*w,y*h);ctx.lineTo(x*w-length*.145,y*h+length);ctx.stroke();
      }
    }
  }
  function resize(){
    const scale=Math.min(1,1380/innerWidth);
    canvas.width=innerWidth*scale;canvas.height=innerHeight*scale;
  }
  function refresh(){
    cancelAnimationFrame(id);ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!motion.matches&&!document.hidden&&page.getClientRects().length)id=requestAnimationFrame(frame);
  }
  resize();refresh();
  new MutationObserver(refresh).observe(page,{attributes:true,attributeFilter:['class','hidden']});
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',refresh);
  motion.addEventListener('change',refresh);
})();
