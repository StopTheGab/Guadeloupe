(() => {
  "use strict";

  /* ---------- Config ---------- */
  const IS_MOBILE = window.matchMedia("(max-width: 768px)").matches;
  const FRAME_DIR = IS_MOBILE ? "frames_mobile" : "frames";
  const FRAME_COUNT = IS_MOBILE ? 121 : 243;
  const FRAME_PAD = 4;
  const IMAGE_SCALE = 0.86;
  /* Scenic drone footage (not a product reveal): let it play across almost
     the whole scroll so the journey keeps moving — the sunset drifting into
     dusk mirrors the content arc — instead of freezing at the halfway mark. */
  const FRAME_SPEED = 1.18;

  function framePath(i) {
    return `${FRAME_DIR}/frame_${String(i + 1).padStart(FRAME_PAD, "0")}.webp`;
  }

  /* ---------- Word-split hero heading ---------- */
  const heroHeadingEl = document.getElementById("hero-heading");
  if (heroHeadingEl) {
    const words = heroHeadingEl.textContent.trim().split(/\s+/);
    heroHeadingEl.innerHTML = words
      .map((w) => `<span class="word"><span>${w}</span></span>`)
      .join(" ");
  }

  /* ---------- Canvas setup ---------- */
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const canvasWrap = document.getElementById("canvas-wrap");
  const heroSection = document.getElementById("hero");
  const darkOverlay = document.getElementById("dark-overlay");
  const loader = document.getElementById("loader");
  const loaderBar = document.getElementById("loader-bar");
  const loaderPercent = document.getElementById("loader-percent");
  const scrollContainer = document.getElementById("scroll-container");

  let bgColor = "#0e2a28";
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function sampleBgColor(img) {
    try {
      const sw = 4, sh = 4;
      const tmp = document.createElement("canvas");
      tmp.width = sw; tmp.height = sh;
      const tctx = tmp.getContext("2d");
      tctx.drawImage(img, 0, 0, sw, sh);
      const d = tctx.getImageData(0, 0, sw, sh).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
      bgColor = `rgb(${r},${g},${b})`;
    } catch (e) { /* canvas tainted or empty — keep previous color */ }
  }

  function drawFrame(index) {
    const img = frames[index];
    if (!img || !img.complete || !img.naturalWidth) return;
    const cw = canvas.width, ch = canvas.height;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
    const dw = iw * scale, dh = ih * scale;
    const dx = (cw - dw) / 2, dy = (ch - dh) / 2;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  /* ---------- Two-phase frame preloader ---------- */
  const frames = new Array(FRAME_COUNT);
  let loadedCount = 0;
  let currentFrame = -1;

  function updateLoaderUI() {
    const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
    loaderBar.style.width = pct + "%";
    loaderPercent.textContent = pct + "%";
  }

  function loadFrame(i, onDone) {
    const img = new Image();
    img.onload = () => {
      loadedCount++;
      if (i % 20 === 0) sampleBgColor(img);
      updateLoaderUI();
      if (onDone) onDone();
    };
    img.onerror = () => {
      loadedCount++;
      updateLoaderUI();
      if (onDone) onDone();
    };
    img.src = framePath(i);
    frames[i] = img;
  }

  function preload() {
    const fastCount = Math.min(10, FRAME_COUNT);
    let fastLoaded = 0;
    for (let i = 0; i < fastCount; i++) {
      loadFrame(i, () => {
        fastLoaded++;
        if (fastLoaded === fastCount) {
          drawFrame(0);
          loadRemaining(fastCount);
        }
      });
    }
  }

  function loadRemaining(start) {
    let pending = FRAME_COUNT - start;
    if (pending <= 0) { hideLoader(); return; }
    for (let i = start; i < FRAME_COUNT; i++) {
      loadFrame(i, () => {
        pending--;
        if (pending === 0) hideLoader();
      });
    }
  }

  function hideLoader() {
    loader.classList.add("is-hidden");
    initAll();
  }

  /* ---------- Lenis smooth scroll ---------- */
  let lenis;
  function initLenis() {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Frame-to-scroll binding ---------- */
  function initFrameScrub() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
        const index = Math.min(Math.floor(accelerated * FRAME_COUNT), FRAME_COUNT - 1);
        if (index !== currentFrame) {
          currentFrame = index;
          requestAnimationFrame(() => drawFrame(currentFrame));
        }
      }
    });
  }

  /* ---------- Circle-wipe hero reveal ---------- */
  function initHeroTransition() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        heroSection.style.opacity = Math.max(0, 1 - p * 15);
        heroSection.style.pointerEvents = p > 0.05 ? "none" : "auto";
        const wipeProgress = Math.min(1, Math.max(0, (p - 0.01) / 0.06));
        const radius = wipeProgress * 75;
        canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
      }
    });
  }

  /* ---------- Dark overlay ----------
     Two layers of darkening:
       1. Every transition gap dims the whole frame (~0.5) so the coral
          marquee reads dramatically and each chapter break feels intentional.
       2. The stats section gets a strong veil (0.9) for the centred counters. */
  function initDarkOverlay() {
    const ranges = getSectionRanges();
    const statsSection = document.querySelector(".section-stats");
    const sEnter = parseFloat(statsSection.dataset.enter) / 100;
    const sLeave = parseFloat(statsSection.dataset.leave) / 100;
    const statsFade = 0.045;
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        if (p < 0.05) { darkOverlay.style.opacity = 0; return; }

        const gap = gapOpacity(p, ranges, MARQUEE_FADE);
        let overlay = gap * 0.52;

        let statsO = 0;
        if (p >= sEnter - statsFade && p <= sEnter) statsO = ((p - (sEnter - statsFade)) / statsFade) * 0.9;
        else if (p > sEnter && p < sLeave) statsO = 0.9;
        else if (p >= sLeave && p <= sLeave + statsFade) statsO = 0.9 * (1 - (p - sLeave) / statsFade);

        darkOverlay.style.opacity = Math.max(overlay, statsO);
      }
    });
  }

  /* ---------- Marquee ---------- */
  /* The marquee is a real, always-running ticker: a continuous infinite
     loop drives the text across the screen regardless of scroll, so it
     visibly drifts even when the page is still. Scroll position only
     controls when it fades in/out — it appears in the transition gaps
     between sections, punctuating each chapter, and lingers across the
     whole gap rather than flashing past. */
  function getSectionRanges() {
    return Array.from(document.querySelectorAll(".scroll-section")).map((s) => ({
      enter: parseFloat(s.dataset.enter) / 100,
      leave: parseFloat(s.dataset.leave) / 100
    }));
  }

  function gapOpacity(p, ranges, fadeRange) {
    let opacity = 1;
    for (const r of ranges) {
      let factor = 1;
      if (p >= r.enter && p <= r.leave) factor = 0;
      else if (p < r.enter && p >= r.enter - fadeRange) factor = (r.enter - p) / fadeRange;
      else if (p > r.leave && p <= r.leave + fadeRange) factor = (p - r.leave) / fadeRange;
      opacity = Math.min(opacity, factor);
    }
    return opacity;
  }

  const MARQUEE_FADE = 0.028;

  function initMarquee() {
    const ranges = getSectionRanges();
    document.querySelectorAll(".marquee-wrap").forEach((el) => {
      const track = el.querySelector(".marquee-track");
      // Continuous, scroll-independent loop. Two identical halves make the
      // -50% translate seamless, so the ticker never visibly resets.
      gsap.to(track, { xPercent: -50, duration: 24, ease: "none", repeat: -1 });

      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          if (p < 0.06) { el.style.opacity = 0; return; }
          el.style.opacity = Math.min(1, Math.max(0, gapOpacity(p, ranges, MARQUEE_FADE)));
        }
      });
    });
  }

  /* ---------- Section entrance animation system ---------- */
  function setupSectionAnimation(section) {
    const type = section.dataset.animation;
    const persist = section.dataset.persist === "true";
    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;
    const mid = (enter + leave) / 2;
    /* "mid" is expressed in ScrollTrigger progress space, which maps to
       scrollY = containerTop + progress * (containerHeight - viewportHeight).
       A CSS top:%, by contrast, is a fraction of the container's FULL height.
       For tall containers those two scales diverge enough to push a section
       past its own leave point before it's ever centered in view, so the
       midpoint must be converted into pixels using the scrollable range. */
    const containerHeightPx = scrollContainer.offsetHeight;
    const viewportHeightPx = window.innerHeight;
    const topPx = mid * (containerHeightPx - viewportHeightPx) + viewportHeightPx / 2;
    section.style.top = `${topPx}px`;
    section.style.transform = "translateY(-50%)";

    const children = section.querySelectorAll(
      ".section-label, .section-heading, .section-body, .section-note, .cta-button, .stat"
    );

    const tl = gsap.timeline({ paused: true });
    switch (type) {
      case "fade-up":
        tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
        break;
      case "slide-left":
        tl.from(children, { x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
        break;
      case "slide-right":
        tl.from(children, { x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
        break;
      case "scale-up":
        tl.from(children, { scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: "power2.out" });
        break;
      case "rotate-in":
        tl.from(children, { y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out" });
        break;
      case "stagger-up":
        tl.from(children, { y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: "power3.out" });
        break;
      case "clip-reveal":
        tl.from(children, { clipPath: "inset(100% 0 0 0)", opacity: 0, stagger: 0.15, duration: 1.2, ease: "power4.inOut" });
        break;
      default:
        tl.from(children, { opacity: 0, duration: 0.6 });
    }

    let entered = false;
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        const within = p >= enter && p <= leave;
        if (within && !entered) {
          entered = true;
          tl.play();
        } else if (!within && entered && !persist) {
          if (p < enter) { entered = false; tl.reverse(); }
        }
        if (persist && p >= enter && !entered) { entered = true; tl.play(); }
      }
    });
  }

  function initSectionAnimations() {
    document.querySelectorAll(".scroll-section").forEach(setupSectionAnimation);
  }

  /* ---------- Counters ---------- */
  function initCounters() {
    document.querySelectorAll(".stat-number").forEach((el) => {
      const target = parseFloat(el.dataset.value);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      gsap.to(el, {
        textContent: target,
        duration: 2,
        ease: "power1.out",
        snap: { textContent: decimals === 0 ? 1 : 0.01 },
        modifiers: {
          textContent: (v) => Math.round(parseFloat(v)).toLocaleString("fr-FR")
        },
        scrollTrigger: {
          trigger: el.closest(".scroll-section"),
          start: "top 75%",
          toggleActions: "play none none none"
        }
      });
    });
  }

  /* ---------- Hero word-stagger entrance on load ---------- */
  function playHeroIntro() {
    gsap.timeline()
      .from(".hero-label", { y: 20, opacity: 0, duration: 0.7, ease: "power3.out" })
      .from(".hero-heading .word span", { y: "110%", opacity: 0, duration: 0.9, stagger: 0.08, ease: "power4.out" }, "-=0.35")
      .from(".hero-tagline", { y: 16, opacity: 0, duration: 0.7, ease: "power3.out" }, "-=0.45")
      .from(".scroll-indicator", { opacity: 0, duration: 0.6 }, "-=0.3");
  }

  /* ---------- Boot ---------- */
  function initAll() {
    gsap.registerPlugin(ScrollTrigger);
    initLenis();
    initFrameScrub();
    initHeroTransition();
    initDarkOverlay();
    initMarquee();
    initSectionAnimations();
    initCounters();
    playHeroIntro();
    ScrollTrigger.refresh();
  }

  preload();
})();
