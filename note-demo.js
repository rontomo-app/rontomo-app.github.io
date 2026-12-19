(() => {
  'use strict';
  const mobile = matchMedia('(max-width:620px)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-height:600px)');
  // Coordinates from the actual colored text and underline pixels of each capture.
  // [native width, native height, left, top, right, bottom]
  const geometry = {
    light: [2880,1800,48,915,287,958],
    dark: [2048,1280,624,688,794,718]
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
    const content = demo.querySelector('.demo-mobile-content');
    const next = demo.querySelector('.demo-next');
    const buttons = [...steps.querySelectorAll('button')];
    const outline = demo.dataset.kind === 'outline';
    const outlineBody = outline ? demo.querySelector('.outline-body') : null;
    const outlineContent = outline ? demo.querySelector('.outline-content') : null;
    const outlineLinks = outline ? [...demo.querySelectorAll('.outline-link')] : [];
    const defaultLink = outlineLinks.find(link => link.dataset.jump === 'discussion');
    let activeLink = defaultLink;
    function updateThumb() {
      if (!outline) return;
      const view = outlineBody.clientHeight;
      const total = outlineBody.scrollHeight;
      if (total <= 0) return;
      const size = Math.max(6, Math.min(100, view/total*100));
      const progress = Math.max(0, Math.min(1, outlineBody.scrollTop/Math.max(1,total-view)));
      demo.style.setProperty('--thumb-size', `${size}%`);
      demo.style.setProperty('--thumb-top', `${progress*(100-size)}%`);
    }
    function jumpTo(link, animate) {
      if (!outline || !link) return;
      const destination = outlineContent.querySelector(`[data-section="${link.dataset.jump}"]`);
      if (!destination) return;
      const pad = parseFloat(getComputedStyle(outlineContent).paddingTop) || 0;
      const target = destination.getBoundingClientRect().top -
        outlineBody.getBoundingClientRect().top + outlineBody.scrollTop - pad;
      outlineBody.scrollTo({top:Math.max(0,target),behavior:animate && !reduced.matches?'smooth':'auto'});
    }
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
      if (outline) {
        // Both desktop and mobile use the exact same real document text.
        const bottomSpace = Math.max(12, outlineBody.clientHeight-18);
        outlineContent.style.setProperty('--outline-bottom-space', `${bottomSpace}px`);
        const r = (activeLink || defaultLink).getBoundingClientRect();
        left = r.left - w.left; top = r.top - w.top + outlineBody.scrollTop;
        width = r.width; height = r.height;
        updateThumb();
      } else if (mobile.matches) {
        // Read the actual DOM text box (including fonts, line height and wraps).
        // Step 2 scrolls the mobile body; reverse that translation when measuring.
        const r = mobileLink.getBoundingClientRect();
        const transform = getComputedStyle(content).transform;
        const shiftY = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
        left = r.left - w.left; top = r.top - w.top - shiftY;
        width = r.width; height = r.height;
      } else {
        // Map the source-pixel box to the actual rendered image area, not the
        // containing figure. This is still correct with object-fit letterboxing.
        const useDark = screenshot.currentSrc.includes('notes-dark-v8') ||
          (!screenshot.currentSrc && dark.matches);
        const [sw, sh, x1, y1, x2, y2] = geometry[useDark?'dark':'light'];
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

    function setStep(n, animate = true) {
      const focused = document.activeElement === hotspot;
      current = n;
      demo.dataset.step = String(n);
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
      if (next) next.hidden = n !== 2;
      hotspot.hidden = n === 2;
      status.textContent = labels[n];
      win.querySelector('picture').setAttribute('aria-hidden', String(mobile.matches || n === 2));
      if (outline) {
        if (n === 2) jumpTo(activeLink, animate);
        else {
          activeLink = defaultLink;
          outlineBody.scrollTo({top:0,behavior:'auto'});
        }
        updateThumb();
      }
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
        if (outline) activeLink = defaultLink;
        setStep(n);
      }
    }

    function manually(n, link = defaultLink) {
      manualScrollY = scrollY;
      if (outline && n === 2) activeLink = link;
      setStep(n);
    }

    demo.classList.add('is-ready');
    steps.hidden = false;
    caption.hidden = false;
    buttons.forEach(b => b.addEventListener('click', () => manually(Number(b.dataset.demoStep))));
    hotspot.addEventListener('click', () => manually(2));
    // Keep the body content fixed to its own coordinate system for mobile hotspots.
    if (content) content.style.position = 'relative';
    if (outline) {
      // Actual TOC entries are also clickable; the auto demo selects the final heading.
      hotspot.setAttribute('aria-hidden','true');
      hotspot.tabIndex = -1;
      outlineLinks.forEach(link => link.addEventListener('click', () => {
        manually(2,link);
        const heading = outlineContent.querySelector(`[data-section="${link.dataset.jump}"]`);
        if (heading) heading.focus({preventScroll:true});
      }));
      outlineBody.addEventListener('scroll',updateThumb,{passive:true});
    }
    setStep(0);
    measure();
    screenshot.addEventListener('load', measure);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(measure);
      observer.observe(stage);
      observer.observe(win);
    }
    if (document.fonts) document.fonts.ready.then(() => {measure(); if(outline && current===2) jumpTo(activeLink,false);});
    return {scroll, resize: () => { measure(); setStep(current,false); }};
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
