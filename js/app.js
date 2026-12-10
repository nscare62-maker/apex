/* ===== APEXORA.TECH 3D SCROLL APPLICATION ===== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rs = n => '₹' + Number(n).toLocaleString('en-IN');
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = matchMedia('(hover: none)').matches;

  let toastTimer = null;
  function showToast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ===== 0. LOADING EVENT ("A" EMBLEM PRELOADER) ===== */
  function initLoader(anchorPromise) {
    const loader = $('#pageLoader');
    const bar = $('#loaderBarFill');
    const pctEl = $('#loaderPct');
    if (!loader) {
      document.body.classList.remove('loading');
      return;
    }

    const startTime = performance.now();
    let pct = 12;
    let dismissed = false;

    const setProgress = val => {
      pct = Math.max(pct, Math.min(100, Math.round(val)));
      if (bar) bar.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `LOADING ${pct}%`;
    };

    const finish = () => {
      if (dismissed) return;
      dismissed = true;
      setProgress(100);
      setTimeout(() => {
        loader.classList.add('done');
        document.body.classList.remove('loading');
        setTimeout(() => loader.remove(), 700);
      }, 220);
    };

    const tickTimer = setInterval(() => {
      if (pct < 88) setProgress(pct + 6);
    }, 85);

    const winReady = document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise(res => addEventListener('load', res, { once: true }));

    Promise.all([winReady, anchorPromise]).then(() => {
      clearInterval(tickTimer);
      const elapsed = performance.now() - startTime;
      const wait = Math.max(0, 720 - elapsed);
      setTimeout(finish, wait);
    });

    // Safety fallback so offline/slow assets never block the site
    setTimeout(() => {
      clearInterval(tickTimer);
      finish();
    }, 2400);
  }

  /* ===== 1. GLOBAL CLICK EVENT EFFECTS & RIPPLE BURSTS ===== */
  function spawnClickBurst(x, y) {
    const layer = $('#clickFxLayer');
    if (!layer || prefersReduced) return;

    const ripple = document.createElement('span');
    ripple.className = 'click-ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    layer.appendChild(ripple);

    for (let i = 0; i < 6; i++) {
      const spark = document.createElement('span');
      const angle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
      const dist = 24 + Math.random() * 22;
      spark.className = i % 2 === 0 ? 'click-spark' : 'click-spark alt';
      spark.style.left = `${x}px`;
      spark.style.top = `${y}px`;
      spark.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      spark.style.setProperty('--dy', `${(Math.sin(angle) * dist).toFixed(1)}px`);
      spark.addEventListener('animationend', () => spark.remove(), { once: true });
      layer.appendChild(spark);
    }
  }

  function initClickEvents() {
    document.addEventListener('click', e => {
      if (e.clientX || e.clientY) {
        spawnClickBurst(e.clientX, e.clientY);
      }

      const targetEl = e.target && typeof e.target.closest === 'function' ? e.target : e.target?.parentElement;
      if (!targetEl) return;

      const copyBtn = targetEl.closest('[data-copy]');
      if (copyBtn) {
        const txt = copyBtn.dataset.copy;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(txt).then(() => showToast(`Copied ${txt}`)).catch(() => showToast(txt));
        } else {
          showToast(txt);
        }
        return;
      }

      const selTrigger = targetEl.closest('[data-select-service]');
      if (selTrigger) {
        preselectContact(selTrigger.dataset.selectService);
      }
    });
  }

  /* ===== 2. PREMIUM ELEGANT AURORA + 3D BOKEH DEPTH BACKDROP (NO GRID LINES) ===== */
  function initBg3d() {
    const canvas = $('#bg3d');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1;
    let mx = 0, my = 0, tx = 0, ty = 0, scrollRatio = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener('resize', resize, { passive: true });

    const count = prefersReduced ? 18 : 44;
    const orbs = Array.from({ length: count }, (_, i) => ({
      x: (Math.random() - 0.5) * 2.2,
      y: (Math.random() - 0.5) * 1.9,
      z: Math.random() * 1.45 + 0.2,
      r: i % 6 === 0 ? Math.random() * 12 + 8 : Math.random() * 2.4 + 0.8,
      soft: i % 6 === 0,
      phase: Math.random() * Math.PI * 2,
      c: i % 5 === 0 ? '244,63,94' : (i % 3 === 0 ? '56,189,248' : '226,232,240')
    }));

    if (!isTouch && !prefersReduced) {
      addEventListener('pointermove', e => {
        tx = (e.clientX / window.innerWidth - 0.5) * 0.22;
        ty = (e.clientY / window.innerHeight - 0.5) * 0.16;
      }, { passive: true });
    }

    let t = 0;
    const draw = () => {
      t += 0.008;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;

      const docH = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      scrollRatio = window.scrollY / docH;

      ctx.clearRect(0, 0, w, h);

      // Volumetric drifting silk aurora glows (zero grid lines)
      const auroras = [
        {
          cx: w * (0.28 + Math.sin(t * 0.55) * 0.12 - mx * 0.35),
          cy: h * (0.26 + Math.cos(t * 0.42) * 0.08 - scrollRatio * 0.18 - my * 0.35),
          rad: Math.max(w, h) * 0.58,
          inner: 'rgba(14, 116, 144, 0.22)',
          mid: 'rgba(34, 211, 238, 0.07)'
        },
        {
          cx: w * (0.76 + Math.cos(t * 0.48) * 0.11 + mx * 0.3),
          cy: h * (0.68 + Math.sin(t * 0.36) * 0.09 - scrollRatio * 0.12 + my * 0.25),
          rad: Math.max(w, h) * 0.54,
          inner: 'rgba(159, 18, 57, 0.17)',
          mid: 'rgba(225, 29, 72, 0.05)'
        },
        {
          cx: w * (0.52 + Math.sin(t * 0.32 + 1.4) * 0.14),
          cy: h * (0.48 + Math.cos(t * 0.28) * 0.10),
          rad: Math.max(w, h) * 0.64,
          inner: 'rgba(30, 58, 138, 0.16)',
          mid: 'rgba(56, 189, 248, 0.04)'
        }
      ];

      for (const a of auroras) {
        const g = ctx.createRadialGradient(a.cx, a.cy, 0, a.cx, a.cy, a.rad);
        g.addColorStop(0, a.inner);
        g.addColorStop(0.45, a.mid);
        g.addColorStop(1, 'rgba(4, 6, 11, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // Elegant floating 3D bokeh light spheres & fine stardust
      const fov = Math.min(w, h) * 0.9;
      for (const p of orbs) {
        if (!prefersReduced) {
          p.z -= 0.00085;
          if (p.z <= 0.18) p.z = 1.65;
        }
        const driftX = Math.sin(t + p.phase) * 0.025;
        const driftY = Math.cos(t * 0.8 + p.phase) * 0.02;
        const px = (p.x + driftX - mx * 0.55) / p.z;
        const py = (p.y + driftY - my * 0.55 - scrollRatio * 0.28) / p.z;
        const sx = w * 0.5 + px * fov * 0.5;
        const sy = h * 0.5 + py * fov * 0.5;
        if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) continue;

        const alpha = clamp((1.65 - p.z) * (p.soft ? 0.16 : 0.45), 0.04, p.soft ? 0.22 : 0.62);
        const size = p.r / p.z;

        if (p.soft) {
          const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, size * 2.6);
          halo.addColorStop(0, `rgba(${p.c},${alpha.toFixed(2)})`);
          halo.addColorStop(0.5, `rgba(${p.c},${(alpha * 0.35).toFixed(2)})`);
          halo.addColorStop(1, `rgba(${p.c},0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(sx, sy, size * 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(${p.c},${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.min(size, 2.8), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReduced) requestAnimationFrame(draw);
    };
    draw();
  }

  /* ===== 3. NAVIGATION, SCROLL PROGRESS & REVEAL OBSERVER ===== */
  function initNav() {
    const nav = $('#topNav');
    const rail = $('#scroll-progress');
    const burger = $('#burger');
    const mm = $('#mobileMenu');
    const links = $$('.nav-link');
    const mLinks = $$('.mobile-menu a[data-sec]');
    const sections = ['services', 'pricing', 'team', 'contact'].map(id => $('#' + id)).filter(Boolean);

    burger.addEventListener('click', () => {
      const open = mm.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });

    $$('.mobile-menu a').forEach(a => {
      a.addEventListener('click', () => {
        mm.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });

    const onScroll = () => {
      const y = window.scrollY;
      const docH = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      rail.style.width = `${clamp((y / docH) * 100, 0, 100).toFixed(2)}%`;
      nav.classList.toggle('scrolled', y > 24);

      let current = sections[0]?.id || 'services';
      const probe = y + innerHeight * 0.34;
      for (const sec of sections) {
        if (sec.offsetTop <= probe) current = sec.id;
      }
      links.forEach(a => a.classList.toggle('active', a.dataset.sec === current));
      mLinks.forEach(a => a.classList.toggle('active', a.dataset.sec === current));
    };

    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initReveals() {
    const els = $$('.reveal-3d');
    if (!('IntersectionObserver' in window) || prefersReduced) {
      els.forEach(el => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(el => io.observe(el));
  }

  function bind3DTilt(selector = '.card-3d, .team-card') {
    if (isTouch || prefersReduced) return;
    $$(selector).forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        const ry = (x - 0.5) * 9;
        const rx = (0.5 - y) * 9;
        card.style.setProperty('--tilt-x', `${rx.toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${ry.toFixed(2)}deg`);
        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      });
    });
  }

  /* ===== 4. FULL-SCREEN 3D SCROLL VIDEO THEATER (NO SIDE CARD) ===== */
  const VIDEO_STAGES = [
    { range: [0, 0.19], chapter: -1, tag: '00 // IMAGINE. INNOVATE. INSPIRE.' },
    { range: [0.19, 0.44], chapter: 0, tag: '01 // WEB DEVELOPMENT' },
    { range: [0.44, 0.67], chapter: 1, tag: '02 // ANDROID & iOS APP DEV' },
    { range: [0.67, 0.77], chapter: 2, tag: '03 // APK DEPLOYMENT' },
    { range: [0.77, 0.90], chapter: 3, tag: '04 // 2D & 3D GAME DEVELOPMENT' },
    { range: [0.90, 1.01], chapter: 4, tag: '05 // APEXORA.TECH FINALE' }
  ];

  function initScrollTheater() {
    const theater = $('#videoStage');
    const viewport3d = $('#viewport3d');
    const canvas = $('#videoCanvas');
    const heroOverlay = $('#heroOverlay');
    const startTourBtn = $('#startScrollTourBtn');
    const progressFill = $('#videoProgressFill');
    const hudStageTag = $('#hudStageTag');
    const hudTime = $('#hudTimecode');
    const chapterPills = $$('.chapter-pill');

    if (!theater || !canvas) return Promise.resolve();
    const ctx = canvas.getContext('2d');
    const TOTAL_FRAMES = 492;
    const DURATION = 41.0;
    const frames = new Array(TOTAL_FRAMES);
    const loaded = new Array(TOTAL_FRAMES).fill(false);

    let targetFrame = 0;
    let currentFrame = 0;
    let lastDrawn = -1;
    let activeStageIdx = -1;
    let chapterJumpUntil = 0;

    const frameUrl = idx => `assets/frames/frame_${String(idx + 1).padStart(3, '0')}.webp`;

    const drawNearest = idx => {
      let best = -1;
      if (loaded[idx]) {
        best = idx;
      } else {
        for (let d = 1; d < TOTAL_FRAMES; d++) {
          if (idx - d >= 0 && loaded[idx - d]) { best = idx - d; break; }
          if (idx + d < TOTAL_FRAMES && loaded[idx + d]) { best = idx + d; break; }
        }
      }
      if (best !== -1 && best !== lastDrawn && frames[best]) {
        ctx.drawImage(frames[best], 0, 0, canvas.width, canvas.height);
        lastDrawn = best;
      }
    };

    const loadFrame = idx => new Promise(resolve => {
      if (frames[idx]) return resolve();
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        loaded[idx] = true;
        if (lastDrawn === -1 || Math.abs(idx - Math.round(currentFrame)) <= 3) {
          drawNearest(Math.round(currentFrame));
        }
        resolve();
      };
      img.onerror = () => resolve();
      img.src = frameUrl(idx);
      frames[idx] = img;
    });

    // Priority preload frame 0 + key anchor checkpoints, then stream remaining frames in gentle batches
    const anchorIndices = [0];
    for (let i = 40; i < TOTAL_FRAMES; i += 40) anchorIndices.push(i);
    anchorIndices.push(TOTAL_FRAMES - 1);

    const anchorPromise = Promise.all(anchorIndices.map(loadFrame)).then(() => {
      let cursor = 0;
      const batchSize = 24;
      const pump = () => {
        const end = Math.min(TOTAL_FRAMES, cursor + batchSize);
        for (; cursor < end; cursor++) loadFrame(cursor);
        if (cursor < TOTAL_FRAMES) setTimeout(pump, 35);
      };
      setTimeout(pump, 40);
    });

    const updateHUD = progress => {
      let stageIdx = 0;
      for (let i = 0; i < VIDEO_STAGES.length; i++) {
        const [a, b] = VIDEO_STAGES[i].range;
        if (progress >= a && progress < b) { stageIdx = i; break; }
      }
      if (progress >= 0.90) stageIdx = VIDEO_STAGES.length - 1;

      const sec = clamp(progress * DURATION, 0, DURATION);
      if (progressFill) progressFill.style.width = `${(progress * 100).toFixed(2)}%`;
      if (hudTime) hudTime.textContent = `00:${sec.toFixed(1).padStart(4, '0')} / 00:41.0`;

      // Smoothly dissolve opening hero overlay once scrolling begins
      if (heroOverlay) {
        const heroOp = clamp(1 - progress / 0.06, 0, 1);
        const heroTy = clamp(progress / 0.06, 0, 1) * -36;
        const heroSc = 1 - clamp(progress / 0.06, 0, 1) * 0.04;
        heroOverlay.style.setProperty('--hero-op', heroOp.toFixed(3));
        heroOverlay.style.setProperty('--hero-ty', `${heroTy.toFixed(1)}px`);
        heroOverlay.style.setProperty('--hero-sc', heroSc.toFixed(3));
        heroOverlay.classList.toggle('faded', heroOp <= 0.05);
      }

      if (stageIdx !== activeStageIdx) {
        activeStageIdx = stageIdx;
        const st = VIDEO_STAGES[stageIdx];
        if (hudStageTag) hudStageTag.textContent = st.tag;
        chapterPills.forEach(p => {
          p.classList.toggle('active', Number(p.dataset.chapter) === st.chapter);
        });
      }
    };

    const getScrollProgress = () => {
      const rect = theater.getBoundingClientRect();
      const totalScroll = Math.max(1, theater.offsetHeight - innerHeight);
      return clamp(-rect.top / totalScroll, 0, 1);
    };

    const tick = () => {
      const progress = getScrollProgress();
      targetFrame = progress * (TOTAL_FRAMES - 1);
      if (prefersReduced) {
        currentFrame = targetFrame;
      } else {
        const diff = targetFrame - currentFrame;
        let step = diff * 0.06;
        // Cap max manual scroll step so details remain crisp & easy to read even on fast wheel flicks
        if (performance.now() > chapterJumpUntil) {
          step = clamp(step, -1.5, 1.5);
        }
        currentFrame += step;
        if (Math.abs(targetFrame - currentFrame) < 0.04) currentFrame = targetFrame;
      }

      const norm = currentFrame / (TOTAL_FRAMES - 1);
      drawNearest(Math.round(currentFrame));
      updateHUD(norm);

      if (!prefersReduced) {
        const sc = 1 + Math.sin(norm * Math.PI) * 0.015;
        canvas.style.setProperty('--stage-sc', sc.toFixed(4));
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    const chapterTargets = [0.37, 0.63, 0.72, 0.85, 0.96];
    const jumpToChapter = cIdx => {
      chapterJumpUntil = performance.now() + 1400;
      const ratio = chapterTargets[cIdx] ?? 0.22;
      const totalScroll = Math.max(1, theater.offsetHeight - innerHeight);
      const top = theater.getBoundingClientRect().top + window.scrollY + ratio * totalScroll;
      window.scrollTo({ top, behavior: 'smooth' });
    };

    chapterPills.forEach(btn => {
      btn.addEventListener('click', () => jumpToChapter(Number(btn.dataset.chapter)));
    });

    if (startTourBtn) {
      startTourBtn.addEventListener('click', () => jumpToChapter(0));
    }

    // Click anywhere directly on full-screen stage cycles to next chapter
    if (viewport3d) {
      viewport3d.addEventListener('click', () => {
        const currentChapter = VIDEO_STAGES[Math.max(0, activeStageIdx)]?.chapter ?? -1;
        const nextChapter = currentChapter < 4 ? currentChapter + 1 : 0;
        jumpToChapter(nextChapter);
        const targetStage = VIDEO_STAGES.find(s => s.chapter === nextChapter);
        if (targetStage) showToast(targetStage.tag);
      });
    }

    return anchorPromise;
  }

  /* ===== 5. CORE VIDEO SERVICES GRID ===== */
  const CORE_SERVICES = [
    {
      tag: '01 // WEB DEVELOPMENT',
      title: 'Web Development',
      img: 'assets/frames/frame_192.webp',
      desc: 'High-converting landing pages, corporate sites, e-commerce stores, custom dashboards, and full-stack SaaS web applications built with modern architecture.',
      chips: ['Landing Pages', 'Business & Institutional', 'E-Commerce', 'SaaS & Dashboards', 'API Integration'],
      price: 'From ₹2,999',
      select: 'Web Development'
    },
    {
      tag: '02 // MOBILE APP DEV',
      title: 'Mobile App Development',
      img: 'assets/frames/frame_322.webp',
      desc: 'Smooth, intuitive Android & iOS applications featuring modern UI components, secure user login, real-time APIs, and responsive cloud backends.',
      chips: ['Android & iOS', 'React Native / Flutter', 'Secure Auth & DB', 'Push & Cloud Sync'],
      price: 'From ₹14,999',
      select: 'Mobile App Development'
    },
    {
      tag: '03 // APK PACKAGING & DEPLOYMENT',
      title: 'APK Packaging & Deployment',
      img: 'assets/frames/frame_354.webp',
      desc: 'Rapid Website-to-App engineering that wraps your live responsive platform in a native Android container with custom icon, splash screen, and tested APK delivery.',
      chips: ['Website-to-App', 'Launcher Icon & Splash', 'Responsive WebView', 'Signed APK Build'],
      price: 'From ₹4,999',
      select: 'APK Packaging & Deployment'
    },
    {
      tag: '04 // GAME DEVELOPMENT',
      title: 'Game Development',
      img: 'assets/frames/frame_420.webp',
      desc: 'Full-scale interactive 2D, 3D, and WebGL games complete with character mechanics, custom worlds, game HUDs, minimaps, and multi-platform controller support.',
      chips: ['2D & 3D Worlds', 'RPG / Arcade Mechanics', 'Interactive HUD & FX', 'WebGL / Mobile APK'],
      price: 'From ₹9,999',
      select: 'Game Development'
    }
  ];

  function renderCoreServices() {
    const el = $('#coreServicesContainer');
    if (!el) return;
    el.innerHTML = CORE_SERVICES.map(s => `
      <article class="vservice-card card-3d reveal-3d">
        <div class="vservice-media">
          <span class="vservice-tag">${esc(s.tag)}</span>
          <img src="${s.img}" alt="${esc(s.title)} showcase frame" loading="lazy">
        </div>
        <div class="vservice-body">
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.desc)}</p>
          <div class="chip-list">
            ${s.chips.map(c => `<span class="chip">${esc(c)}</span>`).join('')}
          </div>
          <div class="vservice-foot">
            <span>${esc(s.price)}</span>
            <a class="btn btn-glass btn-sm" href="#pricing" data-select-service="${esc(s.select)}">View Price Details</a>
          </div>
        </div>
      </article>
    `).join('');
  }

  /* ===== 6. SECTION 2: FEATURED PRICING + FULL CATALOG ===== */
  const PRICING_PLANS = [
    {
      badge: 'WEB',
      title: 'Web Development',
      sub: 'Responsive websites, e-commerce & full-stack SaaS portals.',
      price: 2999,
      tiers: [
        ['1-Page Landing Page', '₹2,999'],
        ['Business Website (4–6 pages)', '₹6,999'],
        ['E-Commerce Storefront', '₹15,999'],
        ['Custom Web App / SaaS', '₹24,999']
      ],
      features: [
        'Mobile, tablet & desktop responsive UI',
        'Clean SEO structure & social metadata',
        'Contact form or backend API integration',
        'Deployment & handover documentation'
      ],
      service: 'Web Development',
      featured: false
    },
    {
      badge: 'MOST POPULAR',
      title: 'Mobile App Dev',
      sub: 'Dedicated mobile apps for Android & iOS with backend APIs.',
      price: 14999,
      tiers: [
        ['Core Business Mobile App', '₹14,999'],
        ['API & Cloud Database Sync', 'Included'],
        ['Custom Auth & Dashboard', 'Scope-based']
      ],
      features: [
        'Custom mobile screens & smooth navigation',
        'Login, role access & REST API connection',
        'Multi-device testing on target phones',
        'Release APK / app build delivery'
      ],
      service: 'Mobile App Development',
      featured: true
    },
    {
      badge: 'FAST LAUNCH',
      title: 'APK Packaging',
      sub: 'Seamless Website-to-App conversion & Android deployment.',
      price: 4999,
      tiers: [
        ['Website-to-App APK', '₹4,999'],
        ['Custom Icon & Splash', 'Included'],
        ['Android Device QA', 'Included']
      ],
      features: [
        'Native Android WebView wrapper',
        'Branded launcher icon & splash screen',
        'Synced automatically with live website',
        'Install-ready tested APK delivery'
      ],
      service: 'APK Packaging & Deployment',
      featured: false
    },
    {
      badge: 'IMMERSIVE 3D',
      title: 'Game Development',
      sub: 'Interactive 2D, 3D & WebGL games with rich worlds and HUDs.',
      price: 9999,
      tiers: [
        ['2D / WebGL Interactive Game', '₹9,999'],
        ['3D / Unity Mobile Game', '₹24,999'],
        ['Full-Scale Custom / Multiplayer', '₹49,999+']
      ],
      features: [
        'Custom characters, environments & physics',
        'Health bars, minimaps & controller UI',
        'Sound effects, particles & 60fps tuning',
        'WebGL, Android APK or Desktop export'
      ],
      service: 'Game Development',
      featured: false
    }
  ];

  function renderPricing() {
    const grid = $('#featuredPricingGrid');
    if (!grid) return;
    grid.innerHTML = PRICING_PLANS.map(p => `
      <article class="price-card card-3d reveal-3d${p.featured ? ' featured' : ''}">
        <span class="price-badge">${esc(p.badge)}</span>
        <div>
          <h3>${esc(p.title)}</h3>
          <p class="price-sub">${esc(p.sub)}</p>
        </div>
        <div class="price-amount">
          <small>Starting at</small>
          <strong>${rs(p.price)}</strong>
        </div>
        <div class="price-tiers">
          ${p.tiers.map(t => `<div class="tier-row"><span>${esc(t[0])}</span><b>${esc(t[1])}</b></div>`).join('')}
        </div>
        <ul class="price-features">
          ${p.features.map(f => `<li>${esc(f)}</li>`).join('')}
        </ul>
        <a class="btn ${p.featured ? 'btn-primary' : 'btn-glass'}" href="#contact" data-select-service="${esc(p.service)}">
          <span>Choose ${esc(p.title)}</span>
        </a>
      </article>
    `).join('');
  }

  function initCatalog() {
    const toggleBtn = $('#toggleCatalogBtn');
    const body = $('#catalogBody');
    const tabsEl = $('#catalogTabs');
    const gridEl = $('#catalogGrid');
    const searchEl = $('#catalogSearch');
    const dlg = $('#detailDialog');

    if (!toggleBtn || !body || typeof CATS === 'undefined') return;

    let activeTab = 'sw';
    let query = '';
    const tabs = [
      { id: 'sw', label: 'Software & Web Systems', count: CATS[0].items.length },
      { id: 'cv', label: 'Canva Creative Designs', count: CATS[1].items.length },
      { id: 'gal', label: 'Live Portfolio Builds', count: GAL.length }
    ];

    const renderTabs = () => {
      tabsEl.innerHTML = tabs.map(t => `
        <button class="tab" type="button" role="tab" data-tab="${t.id}" aria-selected="${t.id === activeTab}">
          ${esc(t.label)}<small>${t.count}</small>
        </button>
      `).join('');
      $$('.tab', tabsEl).forEach(btn => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.tab;
          renderTabs();
          renderGrid();
        });
      });
    };

    const openDetail = (cat, item) => {
      const n = INFO[cat.id];
      const fn = x => {
        const p = String(x).split('::');
        return `<span>${esc(p[0])}${p[1] ? `<small>${esc(p[1])}</small>` : ''}</span>`;
      };
      const arch = item.f
        ? `<div class="flow">${item.f.map(fn).join('<i>→</i>')}</div><p>${esc(item.a)}</p>${item.roles ? `<p style="margin-top:8px"><b>Typical user roles:</b> ${esc(item.roles)}</p>` : ''}`
        : `<div class="flow">${['Your brief', 'APEXORA.TECH team', 'Canva', 'Delivery'].map(x => `<span>${x}</span>`).join('<i>→</i>')}</div>`;

      const li = arr => `<ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;

      $('#dlgTitle').textContent = `${item.no}. ${item.n}`;
      $('#dlgBody').innerHTML = `
        <div class="dlg-meta">
          <div><small>Starting price</small><b>${rs(item.p)}</b></div>
          <div><small>Service No.</small><b>#${item.no}</b></div>
          <div><small>Category</small><b>${esc(cat.name)}</b></div>
        </div>
        ${item.img ? `<div class="bigs">${[item.img, ...(item.imgs || [])].map(s => `<img src="${s}" alt="${esc(item.n)}">`).join('')}</div>` : ''}
        <h4>Project Overview</h4><p>${esc(item.ov || item.d)}</p>
        <h4>Project Requirements</h4>${li(item.req || n.req)}
        <h4>Working Architecture</h4>${arch}
        <h4>Step-by-Step Workflow</h4><ol>${(item.flow || n.flow).map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <h4>Technologies or Tools Used</h4><p>${esc(item.tools || n.tools)}</p>
        <h4>Deliverables</h4>${li(item.w || ['Finished ' + item.n.toLowerCase() + ' as agreed', 'Final files or product delivered to you'])}
        ${item.bx ? `<h4>Confirm Separately</h4><p>${esc(item.bx)}</p>` : item.b ? `<h4>Confirm Separately</h4><p>${esc(item.b)}. Add these to the scope before work starts.</p>` : ''}
        <h4>Estimated Completion Time</h4><p>${item.time ? esc(item.time) : esc(cat.time + '.')}</p>
        <p style="margin-top:24px"><a class="btn btn-primary" href="#contact" id="dlgEnquireBtn">Start This Project</a></p>
      `;

      $('#dlgEnquireBtn').addEventListener('click', () => {
        dlg.close();
        preselectContact(cat.id === 'cv' ? 'Canva Designs' : 'Software Projects', `Interested in #${item.no} ${item.n} (Starting at ${rs(item.p)}).`);
      });

      dlg.showModal();
      dlg.scrollTop = 0;
    };

    const renderGrid = () => {
      const q = query.trim().toLowerCase();
      if (activeTab === 'gal') {
        const list = GAL.filter(g => !q || g.n.toLowerCase().includes(q));
        gridEl.innerHTML = list.map(g => `
          <a class="cat-card card-3d" href="${g.u}" target="_blank" rel="noopener" style="text-decoration:none">
            <div class="cat-thumb"><img src="${g.img}" alt="${esc(g.n)}" loading="lazy"></div>
            <div class="cat-body">
              <h4>${esc(g.n)}</h4>
              <p>${esc(g.d)}</p>
              <div class="cat-foot">
                <div><small>Category</small><strong>Live Build</strong></div>
                <span class="cat-btn">Visit ↗</span>
              </div>
            </div>
          </a>
        `).join('');
        bind3DTilt('#catalogGrid .cat-card');
        return;
      }

      const cat = CATS.find(c => c.id === activeTab);
      const list = cat.items.filter(it => !q || it.n.toLowerCase().includes(q) || it.d.toLowerCase().includes(q));
      if (!list.length) {
        gridEl.innerHTML = `<p style="color:var(--tx2);grid-column:1/-1">No matching services found for "${esc(query)}".</p>`;
        return;
      }
      gridEl.innerHTML = list.map(it => {
        const idx = cat.items.indexOf(it);
        return `
          <article class="cat-card card-3d">
            ${it.img ? `<div class="cat-thumb"><img src="${it.img}" alt="${esc(it.n)}" loading="lazy"></div>` : ''}
            <div class="cat-body">
              ${!it.img && it.ic != null ? `<div class="cat-icon">${ico(it.ic)}</div>` : ''}
              <h4><span>#${it.no}</span> ${esc(it.n)}</h4>
              <p>${esc(it.d)}</p>
              <div class="cat-foot">
                <div><small>Starting at</small><strong>${rs(it.p)}</strong></div>
                <button class="cat-btn" type="button" data-idx="${idx}">Details</button>
              </div>
            </div>
          </article>
        `;
      }).join('');

      $$('.cat-btn[data-idx]', gridEl).forEach(btn => {
        btn.addEventListener('click', () => openDetail(cat, cat.items[Number(btn.dataset.idx)]));
      });
      bind3DTilt('#catalogGrid .cat-card');
    };

    toggleBtn.addEventListener('click', () => {
      const open = body.hidden;
      body.hidden = !open;
      toggleBtn.setAttribute('aria-expanded', String(open));
      toggleBtn.querySelector('span').textContent = open ? 'Hide Full Service Catalog' : 'Explore All 100+ Service Prices';
      if (open && !tabsEl.innerHTML) {
        renderTabs();
        renderGrid();
      }
    });

    searchEl.addEventListener('input', e => {
      query = e.target.value;
      renderGrid();
    });

    $('#dlgClose').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }

  /* ===== 7. SECTION 3: EMPLOYEE DETAILS (EXACT UNCHANGED DATA) ===== */
  function renderTeam() {
    const container = $('#teamContainer');
    const dlg = $('#detailDialog');
    if (!container || typeof OFFICIALS === 'undefined') return;

    const cardHTML = (o, i) => `
      <figure class="team-card reveal-3d" data-emp="${i}" tabindex="0" role="button" aria-label="View profile for ${esc(o.name)}">
        <div class="team-photo-wrap">
          <img src="${A.off[i]}" alt="${esc(o.name)} – ${esc(o.role)}" width="560" height="700" loading="lazy">
        </div>
        <figcaption class="team-info">
          <span class="team-role">${esc(o.role)}</span>
          <h3>${esc(o.name)}</h3>
          ${o.degree ? `<p class="team-degree">${esc(o.degree)}</p>` : ''}
          ${(o.instagram || o.email) ? `
            <div class="team-links">
              ${o.instagram ? `<a class="team-link-chip" href="https://instagram.com/${esc(o.instagram)}" target="_blank" rel="noopener">@${esc(o.instagram)}</a>` : ''}
              ${o.email ? `<a class="team-link-chip" href="mailto:${esc(o.email)}" title="${esc(o.email)}">Email</a>` : ''}
            </div>
          ` : ''}
        </figcaption>
      </figure>
    `;

    container.innerHTML = ['m', 'f'].map(g => `
      <div class="team-row">
        ${OFFICIALS.map((o, i) => (o.g === g ? cardHTML(o, i) : '')).join('')}
      </div>
    `).join('');

    const openEmployeeModal = idx => {
      const o = OFFICIALS[idx];
      if (!o || !dlg) return;
      $('#dlgTitle').textContent = o.name;
      $('#dlgBody').innerHTML = `
        <div class="emp-profile">
          <img src="${A.off[idx]}" alt="${esc(o.name)}">
          <div>
            <span class="team-role">${esc(o.role)}</span>
            <h3 style="font-size:26px;margin-top:4px">${esc(o.name)}</h3>
            <dl>
              <dt>Company</dt><dd>APEXORA.TECH</dd>
              <dt>Designation</dt><dd>${esc(o.role)}</dd>
              ${o.degree ? `<dt>Qualification</dt><dd>${esc(o.degree)}</dd>` : ''}
              ${o.instagram ? `<dt>Instagram</dt><dd><a href="https://instagram.com/${esc(o.instagram)}" target="_blank" rel="noopener" style="color:var(--cyan)">@${esc(o.instagram)}</a></dd>` : ''}
              ${o.email ? `<dt>Email</dt><dd><a href="mailto:${esc(o.email)}" style="color:var(--cyan)">${esc(o.email)}</a></dd>` : ''}
            </dl>
          </div>
        </div>
      `;
      dlg.showModal();
    };

    $$('.team-card', container).forEach(card => {
      card.addEventListener('click', e => {
        if (e.target && typeof e.target.closest === 'function' && e.target.closest('a')) return;
        openEmployeeModal(Number(card.dataset.emp));
      });
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openEmployeeModal(Number(card.dataset.emp));
        }
      });
    });
  }

  /* ===== 8. SECTION 4: CONTACT PAGE + EMAILJS ===== */
  function preselectContact(serviceName, note) {
    const sel = $('#contactServiceSelect');
    const desc = $('#contactDesc');
    if (sel && serviceName) {
      const opt = [...sel.options].find(o => o.value === serviceName);
      if (opt) sel.value = serviceName;
    }
    if (desc && note && !desc.value.trim()) {
      desc.value = note;
    }
  }

  function renderContact() {
    const cards = $('#contactCards');
    const footerContact = $('#footerContact');
    const year = $('#yearSpan');
    if (year) year.textContent = new Date().getFullYear();

    if (cards && typeof CONFIG !== 'undefined') {
      cards.innerHTML = `
        <div class="contact-card card-3d reveal-3d">
          <div class="contact-icon">${ico(12)}</div>
          <small>Phone Numbers</small>
          ${CONFIG.phones.map(p => `<a href="tel:+91${p.replace(/\D/g, '')}">${esc(p)}</a>`).join('')}
          <button type="button" class="copy-chip" data-copy="${esc(CONFIG.phones[0])}">Copy Primary</button>
        </div>
        <div class="contact-card card-3d reveal-3d">
          <div class="contact-icon">${ico(14)}</div>
          <small>Official Email</small>
          <a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a>
          <button type="button" class="copy-chip" data-copy="${esc(CONFIG.email)}">Copy Email</button>
        </div>
        <div class="contact-card card-3d reveal-3d">
          <div class="contact-icon">${ico(13)}</div>
          <small>Instagram</small>
          <a href="https://instagram.com/${esc(CONFIG.instagram)}" target="_blank" rel="noopener">@${esc(CONFIG.instagram)}</a>
        </div>
        <div class="contact-card card-3d reveal-3d">
          <div class="contact-icon">${ico(15)}</div>
          <small>Location</small>
          <a href="${esc(CONFIG.mapUrl)}" target="_blank" rel="noopener">${esc(CONFIG.location)}</a>
        </div>
      `;
    }

    if (footerContact && typeof CONFIG !== 'undefined') {
      footerContact.insertAdjacentHTML('beforeend',
        CONFIG.phones.map(p => `<a href="tel:+91${p.replace(/\D/g, '')}">${esc(p)}</a>`).join('') +
        `<a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a>` +
        `<a href="https://instagram.com/${esc(CONFIG.instagram)}" target="_blank" rel="noopener">@${esc(CONFIG.instagram)}</a>` +
        `<a href="${esc(CONFIG.mapUrl)}" target="_blank" rel="noopener">${esc(CONFIG.location)}</a>`
      );
    }
  }

  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;
    const status = $('#contactStatus');
    const btn = $('#contactSubmitBtn');

    form.addEventListener('submit', e => {
      e.preventDefault();
      const val = n => form[n].value.trim();
      const rules = {
        name: val('name').length >= 2,
        email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email')),
        phone: /^\+?[\d\s-]{7,16}$/.test(val('phone')),
        service: !!val('service'),
        desc: val('desc').length >= 10
      };
      const msgs = {
        name: 'Enter your full name.',
        email: 'Enter a valid email address.',
        phone: 'Enter a valid phone number.',
        service: 'Select a service.',
        desc: 'Describe your project in at least 10 characters.'
      };

      let firstBad = null;
      for (const k in rules) {
        const field = form[k];
        const errEl = field.parentElement.querySelector('.err');
        if (errEl) errEl.textContent = rules[k] ? '' : msgs[k];
        if (!rules[k] && !firstBad) firstBad = field;
      }
      if (firstBad) {
        firstBad.focus();
        return;
      }

      if (typeof emailjs === 'undefined' || !EMAILJS.publicKey) {
        status.style.color = 'var(--crimson-bright)';
        status.textContent = `Email sending isn't available offline. Please reach us directly at ${CONFIG.email}.`;
        return;
      }
      if (btn.disabled) return;

      const params = {
        customer_name: val('name'),
        customer_email: val('email'),
        customer_phone: val('phone'),
        service_required: val('service'),
        project_description: val('desc')
      };

      btn.disabled = true;
      const origHTML = btn.innerHTML;
      btn.innerHTML = '<span class="ef-spin"></span><span>Sending…</span>';
      status.style.color = 'var(--cyan)';
      status.textContent = '';

      Promise.all([
        emailjs.send(EMAILJS.service, EMAILJS.companyTpl, params),
        emailjs.send(EMAILJS.service, EMAILJS.customerTpl, params)
      ]).then(() => {
        status.style.color = 'var(--cyan)';
        status.textContent = `Thank you, ${params.customer_name}! Your inquiry has been received and a confirmation email is on its way to ${params.customer_email}.`;
        form.reset();
        showToast('Inquiry Sent!');
      }).catch(err => {
        console.error('EmailJS send failed:', err);
        status.style.color = 'var(--crimson-bright)';
        status.textContent = `Could not send right now. Please email us directly at ${CONFIG.email}.`;
      }).finally(() => {
        btn.disabled = false;
        btn.innerHTML = origHTML;
      });
    });
  }

  /* ===== 9. ZENVIX PARTNER ROUTE (PRESERVED WITH GALLERY PREV/NEXT) ===== */
  function initZenvix() {
    const zx = $('#zx');
    if (!zx || typeof ZX === 'undefined') return;

    const zlogo = c => `<img class="${c}" src="${ZX.logo}" alt="ZENVIX logo">`;
    const hd = t => `<div class="zhd"><h2>${t}</h2><span class="zrule"></span></div>`;
    const zph = ZX.phones.map(p => `<a href="tel:+91${p}">${p}</a>`).join(' <span style="opacity:.5">/</span> ');

    zx.innerHTML = `
      <div class="zt"><a class="zback" href="#contact">← Back to APEXORA.TECH</a><span class="zbrand">ZENVIX</span></div>
      <header class="zh"><div class="zw">${zlogo('zlogo')}<h1 class="zn">ZENVIX</h1><p class="zsub">Business Associate of APEXORA.TECH</p></div></header>
      <div class="zs"><div class="zw">${hd('ABOUT ZENVIX')}<p class="zabout">${esc(ZX.about)}</p></div></div>
      <div class="zs"><div class="zw">${hd('OUR SERVICES')}<div class="zgrid">${ZSV.map((s, i) => {
        const p = ZP[i];
        return `<button class="zc zsv" data-s="${i}" type="button"><div class="zim"><img src="${p[0].src}" alt="${esc(p[0].title)}" loading="lazy"></div><div class="zcb"><div class="zic">${zi(s[1])}</div><div><h3>${esc(s[0])}</h3><span class="zmore">${p.length > 1 ? p.length + ' photos' : 'View photo'}</span></div></div></button>`;
      }).join('')}</div></div></div>
      <div class="zs"><div class="zw">${hd('ROBOTIC ARM')}<div class="zgrid">${RA.map((r, i) => `
        <button class="zc zsv" data-r="${i}" type="button"><div class="zim"><img src="${r.src}" alt="${esc(r.title)}" loading="lazy"></div><div class="zcb"><div class="zic">${zi(RAI)}</div><div><h3>${esc(r.title)}</h3><span class="zmore">View photo</span></div></div></button>`).join('')}</div></div></div>
      <div class="zs"><div class="zw">${hd('OUR GALLERY')}<div class="zg">${zg}</div></div></div>
      <div class="zs"><div class="zw">${hd('GET IN TOUCH')}<div class="zcg">
        <div class="zc"><h3>Phone</h3>${zph}</div>
        <div class="zc"><h3>Instagram</h3><a href="https://instagram.com/${ZX.instagram}" target="_blank" rel="noopener">@${ZX.instagram}</a></div>
        <div class="zc"><h3>Email</h3><a href="mailto:${ZX.email}">${ZX.email}</a></div>
        <div class="zc"><h3>Location</h3><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ZX.location)}" target="_blank" rel="noopener">${ZX.location}</a></div>
      </div></div></div>
      <footer class="zf"><a class="zback" href="#contact">← Back to APEXORA.TECH</a><div style="margin-top:14px">ZENVIX · Business Associate of APEXORA.TECH</div></footer>
    `;

    const zxl = document.createElement('dialog');
    zxl.id = 'zxl';
    zxl.innerHTML = '<button class="zxc" aria-label="Close">×</button><button class="zxn zxp" aria-label="Previous photo">‹</button><button class="zxn zxx" aria-label="Next photo">›</button><img alt=""><p style="margin:12px 0 0;color:#e8c963;font:600 18px Space Grotesk,sans-serif"></p>';
    document.body.append(zxl);

    let zList = [], zIndex = 0;
    const zshow = () => {
      const g = zList[zIndex];
      zxl.querySelector('img').src = g.src;
      zxl.querySelector('img').alt = g.title;
      zxl.querySelector('p').textContent = g.title + (zList.length > 1 ? ` (${zIndex + 1}/${zList.length})` : '');
      $$('.zxn', zxl).forEach(b => { b.hidden = zList.length < 2; });
    };
    const zstep = d => { zIndex = (zIndex + d + zList.length) % zList.length; zshow(); };
    const zopen = (list, i = 0) => { zList = list; zIndex = i; zshow(); zxl.showModal(); };

    zxl.querySelector('.zxc').addEventListener('click', () => zxl.close());
    zxl.querySelector('.zxp').addEventListener('click', () => zstep(-1));
    zxl.querySelector('.zxx').addEventListener('click', () => zstep(1));
    zxl.addEventListener('click', e => { if (e.target === zxl) zxl.close(); });
    zxl.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') zstep(-1);
      if (e.key === 'ArrowRight') zstep(1);
    });
    $$('#zx .zsv[data-s]').forEach(b => b.addEventListener('click', () => zopen(ZP[+b.dataset.s])));
    $$('#zx .zsv[data-r]').forEach(b => b.addEventListener('click', () => zopen(RA, +b.dataset.r)));
    $$('#zx .zgi[data-i]').forEach(b => b.addEventListener('click', () => zopen(ZX.gallery, +b.dataset.i)));

    const baseTitle = document.title;
    const route = () => {
      const on = location.hash === '#zenvix';
      zx.hidden = !on;
      document.body.classList.toggle('zxo', on);
      document.title = on ? 'ZENVIX – Business Associate of APEXORA.TECH' : baseTitle;
      if (on) { zx.scrollTop = 0; zx.focus({ preventScroll: true }); }
    };
    addEventListener('hashchange', route);
    route();
    addEventListener('keydown', e => {
      const dlg = $('#detailDialog');
      if (e.key === 'Escape' && !zx.hidden && !zxl.open && (!dlg || !dlg.open)) {
        location.hash = '#contact';
      }
    });
  }

  /* ===== INITIALIZE ===== */
  initBg3d();
  initNav();
  initClickEvents();
  const anchorPromise = initScrollTheater();
  initLoader(anchorPromise);
  renderCoreServices();
  renderPricing();
  initCatalog();
  renderTeam();
  renderContact();
  initContactForm();
  initZenvix();
  initReveals();
  bind3DTilt();
})();
