(() => {
  'use strict';
  const mobile = matchMedia('(max-width:620px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-height:600px)');
  const demos = [...document.querySelectorAll('.note-demo')];

  const instances = demos.map(demo => {
    const stage = demo.querySelector('.demo-stage');
    const steps = demo.querySelector('.demo-steps');
    const caption = demo.querySelector('.demo-caption');
    const status = demo.querySelector('.demo-status');
    const win = demo.querySelector('.demo-window');
    const hotspot = demo.querySelector('.demo-hotspot');
    const mobileLink = demo.querySelector('.demo-mobile-link');
    const mobileBody = demo.querySelector('.demo-mobile-body');
    const destination = demo.querySelector('.demo-destination');
    const content = demo.querySelector('.demo-mobile-content');
    const next = demo.querySelector('.demo-next');
    const buttons = [...steps.querySelectorAll('button')];
    const outline = demo.dataset.kind === 'outline';
    const labels = outline
      ? ['', '緑色の目次リンクを選択します。', '同じメモ内の見出しへ移動します。']
      : ['', '「文献メモを作る」のリンクを選択します。', 'リンク先の「文献メモを作る」が開きます。'];
    let current = 0;
    let lastScrollStep = -1;
    let manualScrollY = null;

    function measure() {
      demo.style.setProperty('--half-stage', `${stage.offsetHeight / 2}px`);
      if (!mobile.matches) {
        ['--link-x','--link-y','--link-w','--link-h','--outline-shift'].forEach(k => demo.style.removeProperty(k));
        return;
      }
      const w = win.getBoundingClientRect();
      if (!w.width || !w.height) return;
      // offsetTop is independent of the body transform in step 2.
      const left = mobileBody.offsetLeft + mobileLink.offsetLeft;
      const top = mobileBody.offsetTop + mobileLink.offsetTop;
      demo.style.setProperty('--link-x', `${(left - 2) / w.width * 100}%`);
      demo.style.setProperty('--link-y', `${(top - 2) / w.height * 100}%`);
      demo.style.setProperty('--link-w', `${(mobileLink.offsetWidth + 4) / w.width * 100}%`);
      demo.style.setProperty('--link-h', `${(mobileLink.offsetHeight + 4) / w.height * 100}%`);
      if (outline) {
        demo.style.setProperty('--outline-shift', `${-(destination.offsetTop - 8)}px`);
      }
    }

    function setStep(n) {
      const focused = document.activeElement === hotspot;
      current = n;
      demo.dataset.step = String(n);
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
      if (next) next.hidden = n !== 2;
      hotspot.hidden = n === 2;
      status.textContent = labels[n];
      win.querySelector('picture').setAttribute('aria-hidden', String(mobile.matches || n === 2));
      if (focused && n === 2) buttons[2].focus({preventScroll:true});
    }

    function scroll() {
      if (reduced.matches || compact.matches) return;
      if (manualScrollY !== null) {
        if (Math.abs(scrollY - manualScrollY) < 6) return;
        manualScrollY = null;
        lastScrollStep = -1;
      }
      const r = demo.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(stage).top) || 78;
      const travel = Math.max(1, demo.offsetHeight - stage.offsetHeight);
      const progress = (top - r.top) / travel;
      const n = progress >= .68 ? 2 : progress >= .30 ? 1 : 0;
      if (n !== lastScrollStep) {
        lastScrollStep = n;
        setStep(n);
      }
    }

    function manually(n) {
      manualScrollY = scrollY;
      setStep(n);
    }

    demo.classList.add('is-ready');
    steps.hidden = false;
    caption.hidden = false;
    buttons.forEach(b => b.addEventListener('click', () => manually(Number(b.dataset.demoStep))));
    hotspot.addEventListener('click', () => manually(2));
    // Keep the body content fixed to its own coordinate system for mobile hotspots.
    content.style.position = 'relative';
    setStep(0);
    measure();
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage);
    if (document.fonts) document.fonts.ready.then(measure);
    return {scroll, resize: () => { measure(); setStep(current); }};
  });
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      instances.forEach(instance => instance.scroll());
    });
  }
  addEventListener('scroll', schedule, {passive:true});
  function resize() {
    instances.forEach(instance => instance.resize());
    schedule();
  }
  addEventListener('resize', resize, {passive:true});
  reduced.addEventListener('change', resize);
  mobile.addEventListener('change', resize);
  compact.addEventListener('change', resize);
  schedule();
})();
