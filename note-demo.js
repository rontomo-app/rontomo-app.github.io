(() => {
  'use strict';
  const demo = document.getElementById('note-demo');
  if (!demo) return;
  const stage = demo.querySelector('.demo-stage');
  const steps = demo.querySelector('.demo-steps');
  const caption = demo.querySelector('.demo-caption');
  const status = demo.querySelector('.demo-status');
  const hotspot = demo.querySelector('.demo-hotspot');
  const next = demo.querySelector('.demo-next');
  const mobileLink = demo.querySelector('.demo-mobile-link');
  const win = demo.querySelector('.demo-window');
  const buttons = [...steps.querySelectorAll('button')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:620px)');
  const labels = ['下へスクロールするか、青いリンクをクリックしてください。','「文献メモを作る」のリンクを選択します。','リンク先の「文献メモを作る」が開きます。'];
  let current = 0, lastScrollStep = -1, queued = false;
  function positionHotspot() {
    if (!mobile.matches) { ['left','top','width','height'].forEach(k => hotspot.style.removeProperty(k)); return; }
    const r = mobileLink.getBoundingClientRect(), w = win.getBoundingClientRect();
    Object.assign(hotspot.style,{left: `${r.left-w.left-2}px`, top: `${r.top-w.top-2}px`,width:`${r.width+4}px`,height:`${r.height+4}px`});
    demo.style.setProperty('--link-x',`${(r.left-w.left)/w.width*100}%`);
    demo.style.setProperty('--link-y',`${(r.top-w.top)/w.height*100}%`);
    demo.style.setProperty('--link-w',`${r.width/w.width*100}%`);
    demo.style.setProperty('--link-h',`${r.height/w.height*100}%`);
  }
  function clearMobilePosition(){ if(!mobile.matches) ['--link-x','--link-y','--link-w','--link-h'].forEach(k=>demo.style.removeProperty(k)); positionHotspot(); }
  function setStep(n) {
    const wasFocused = document.activeElement === hotspot;
    current=n; demo.dataset.step=String(n);
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed', String(i===n)));
    next.hidden=n!==2; hotspot.hidden=n===2; status.textContent=labels[n];
    win.querySelector('picture').setAttribute('aria-hidden',String(n===2 || mobile.matches));
    win.querySelector('.demo-mobile').setAttribute('aria-hidden',String(n===2 || !mobile.matches));
    if(n===2 && wasFocused) buttons[2].focus({preventScroll:true});
  }
  function onScroll() {
    queued=false;
    if(reduced.matches || innerHeight<=600) return;
    const r=demo.getBoundingClientRect();
    const top=parseFloat(getComputedStyle(stage).top)||78;
    const travel=Math.max(1,demo.offsetHeight-stage.offsetHeight);
    const p=(top-r.top)/travel;
    const n=p>=.68?2:p>=.30?1:0;
    if(n!==lastScrollStep){lastScrollStep=n;setStep(n);}
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(onScroll);}}
  demo.classList.add('is-ready'); steps.hidden=false; caption.hidden=false; hotspot.hidden=false;
  buttons.forEach(b=>b.addEventListener('click',()=>setStep(Number(b.dataset.demoStep))));
  hotspot.addEventListener('click',()=>setStep(2));
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',()=>{clearMobilePosition();setStep(current);schedule();},{passive:true});
  reduced.addEventListener('change',schedule);
  if(document.fonts) document.fonts.ready.then(clearMobilePosition);
  clearMobilePosition(); setStep(0); schedule();
})();
