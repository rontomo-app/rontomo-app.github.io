(() => {
  'use strict';
  const mobile = matchMedia('(max-width:620px)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-height:600px)');
  // Coordinates from the actual colored text and underline pixels of each capture.
  // [native width, native height, left, top, right, bottom]
  const geometry = {
    light: {note:[2880,1800,48,915,287,958], outline:[2880,1800,48,729,357,771]},
    dark: {note:[2048,1280,624,688,794,718], outline:[2048,1280,624,555,842,584]}
  };
  const demos = [...document.querySelectorAll('.note-demo')];

  const instances = demos.map(demo => {
    const stage = demo.querySelector('.demo-stage');
    const steps = demo.querySelector('.demo-steps');
    const caption = demo.querySelector('.demo-caption');
    const status = demo.querySelector('.demo-status');
    const win = demo.querySelector('.demo-window');
    const hotspot = demo.querySelector('.demo-hotspot');
    const screenshot = win.querySelector('picture img');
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
      const w = win.getBoundingClientRect();
      if (!w.width || !w.height) return;
      let left, top, width, height;
      if (mobile.matches) {
        // Read the actual DOM text box (including fonts, line height and wraps).
        // Step 2 scrolls the mobile body; reverse that translation when measuring.
        const r = mobileLink.getBoundingClientRect();
        const transform = getComputedStyle(content).transform;
        const shiftY = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
        left = r.left - w.left; top = r.top - w.top - shiftY;
        width = r.width; height = r.height;
        if (outline) {
          const d = destination.getBoundingClientRect(), body = mobileBody.getBoundingClientRect();
          demo.style.setProperty('--outline-shift', `${-(d.top - body.top - shiftY - 8)}px`);
        }
      } else {
        // Map the source-pixel box to the actual rendered image area, not the
        // containing figure. This is still correct with object-fit letterboxing.
        const useDark = screenshot.currentSrc.includes('notes-dark-v8') ||
          (!screenshot.currentSrc && dark.matches);
        const [sw, sh, x1, y1, x2, y2] = geometry[useDark?'dark':'light'][outline?'outline':'note'];
        const r = screenshot.getBoundingClientRect();
        const scale = Math.min(r.width/sw, r.height/sh);
        left = r.left - w.left + (r.width - sw*scale)/2 + x1*scale;
        top = r.top - w.top + (r.height - sh*scale)/2 + y1*scale;
        width = (x2-x1)*scale; height = (y2-y1)*scale;
      }
      const pad = 1.5;
      demo.style.setProperty('--link-x', `${left-pad}px`);
      demo.style.setProperty('--link-y', `${top-pad}px`);
      demo.style.setProperty('--link-w', `${width+2*pad}px`);
      demo.style.setProperty('--link-h', `${height+2*pad}px`);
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
      if (n !== 2) measure();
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
    screenshot.addEventListener('load', measure);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(measure);
      observer.observe(stage);
      observer.observe(win);
    }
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
  dark.addEventListener('change', () => { requestAnimationFrame(resize); });
  compact.addEventListener('change', resize);
  schedule();
})();
