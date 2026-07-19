/* ============================================
   StrydeSync — Kinetic Interaction Engine
   ============================================ */

(() => {
  "use strict";

  // ---------- State ----------
  const state = {
    accent: "#ff2d55",
    accentRgb: "255, 45, 85",
    shoeIndex: 0,
    isLoaded: false,
  };

  const shoes = (window.StrydeCatalog || []).slice(0, 5).map((p) => ({
    color: p.color,
    name: p.name,
    price: `$${p.price}`,
    img: p.images[0],
    id: p.id,
  }));

  // Fallback if catalog not loaded
  if (!shoes.length) {
    shoes.push(
      { color: "#ff2d55", name: "Pulse Crimson", price: "$189", img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=80" },
      { color: "#00d4ff", name: "Aero Cyan", price: "$210", img: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=900&q=80" },
      { color: "#a855f7", name: "Void Violet", price: "$199", img: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=900&q=80" },
      { color: "#22c55e", name: "Forest Flux", price: "$175", img: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=900&q=80" },
      { color: "#f59e0b", name: "Solar Gold", price: "$225", img: "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=900&q=80" }
    );
  }

  // ---------- Utils ----------
  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    const full =
      h.length === 3
        ? h
            .split("")
            .map((c) => c + c)
            .join("")
        : h;
    const n = parseInt(full, 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  }

  function setAccent(color, { toastMsg, silent } = {}) {
    if (!color) return;
    const changed = state.accent !== color;
    state.accent = color;
    state.accentRgb = hexToRgb(color);
    const root = document.documentElement;
    root.style.setProperty("--accent", color);
    root.style.setProperty("--accent-rgb", state.accentRgb);

    // Soft accent-2 (lighten)
    root.style.setProperty("--accent-2", lighten(color, 25));

    // Sync strip active state
    document.querySelectorAll(".strip-item").forEach((el) => {
      el.classList.toggle("active", el.dataset.color === color);
    });

    // WebGL shoe color sync
    window.StrydeShoe3D?.setColor?.(color);

    // Rim light if present
    if (toastMsg) showToast(toastMsg);
  }

  // Expose for modules (showToast assigned after declaration)
  window.setAccent = setAccent;

  function lighten(hex, percent) {
    const h = hex.replace("#", "");
    const full =
      h.length === 3
        ? h
            .split("")
            .map((c) => c + c)
            .join("")
        : h;
    let r = parseInt(full.slice(0, 2), 16);
    let g = parseInt(full.slice(2, 4), 16);
    let b = parseInt(full.slice(4, 6), 16);
    r = Math.min(255, Math.round(r + (255 - r) * (percent / 100)));
    g = Math.min(255, Math.round(g + (255 - g) * (percent / 100)));
    b = Math.min(255, Math.round(b + (255 - b) * (percent / 100)));
    return `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 2200);
  }
  window.showToast = showToast;

  // ---------- Loader ----------
  function runLoader() {
    return new Promise((resolve) => {
      const progress = document.getElementById("loaderProgress");
      const count = document.getElementById("loaderCount");
      const loader = document.getElementById("loader");
      let p = 0;

      const tick = () => {
        p += Math.random() * 12 + 4;
        if (p > 100) p = 100;
        if (progress) progress.style.width = `${p}%`;
        if (count) count.textContent = `${Math.floor(p)}%`;
        if (p < 100) {
          requestAnimationFrame(() => setTimeout(tick, 40 + Math.random() * 60));
        } else {
          exitLoader(loader, resolve);
        }
      };
      tick();
    });
  }

  function exitLoader(loader, resolve) {
    if (typeof gsap === "undefined") {
      loader.style.display = "none";
      resolve();
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        loader.style.display = "none";
        state.isLoaded = true;
        resolve();
      },
    });

    tl.to(".loader-inner", {
      opacity: 0,
      y: -30,
      duration: 0.4,
      ease: "power2.in",
    })
      .to(
        ".loader-block",
        {
          scaleY: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: "power4.inOut",
        },
        "-=0.1"
      );
  }

  // ---------- Custom Cursor (delegated for dynamic UI) ----------
  function initCursor() {
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const cursor = document.getElementById("cursor");
    const label = cursor?.querySelector(".cursor-label");
    if (!cursor) return;

    let mx = 0,
      my = 0,
      cx = 0,
      cy = 0;

    const hoverSel =
      "a, button, .product-card, .drop-card, .strip-item, .stage-dot, .webgl-stage, .webgl-swatch, .pdp-swatch, .pdp-size, .pdp-thumb, .cart-line-remove, .shoe-card";

    window.addEventListener("mousemove", (e) => {
      mx = e.clientX;
      my = e.clientY;
    });

    const loop = () => {
      cx += (mx - cx) * 0.18;
      cy += (my - cy) * 0.18;
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    };
    loop();

    document.addEventListener("mouseover", (e) => {
      const el = e.target.closest(hoverSel);
      if (!el) return;
      cursor.classList.add("is-hover");
      if (label) label.textContent = el.dataset.cursor || "";
    });

    document.addEventListener("mouseout", (e) => {
      const el = e.target.closest(hoverSel);
      if (!el) return;
      const to = e.relatedTarget;
      if (to && el.contains(to)) return;
      // still over another hover target?
      if (to && to.closest && to.closest(hoverSel)) {
        const next = to.closest(hoverSel);
        if (label) label.textContent = next.dataset.cursor || "";
        return;
      }
      cursor.classList.remove("is-hover");
      if (label) label.textContent = "";
    });

    window.addEventListener("mousedown", () => cursor.classList.add("is-click"));
    window.addEventListener("mouseup", () => cursor.classList.remove("is-click"));
  }

  // ---------- Magnetic buttons (delegated) ----------
  function initMagnetic() {
    if (!window.matchMedia("(pointer: fine)").matches) return;

    document.addEventListener("mousemove", (e) => {
      const el = e.target.closest("[data-magnetic]");
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.25}px, ${y * 0.25}px)`;
    });

    document.addEventListener("mouseout", (e) => {
      const el = e.target.closest("[data-magnetic]");
      if (!el) return;
      if (e.relatedTarget && el.contains(e.relatedTarget)) return;
      el.style.transform = "";
      el.style.transition = "transform 0.5s cubic-bezier(0.16,1,0.3,1)";
      setTimeout(() => {
        el.style.transition = "";
      }, 500);
    });
  }

  // ---------- Particles ----------
  function initParticles() {
    const container = document.getElementById("particles");
    if (!container) return;
    for (let i = 0; i < 24; i++) {
      const p = document.createElement("div");
      p.className = "particle";
      p.style.left = `${Math.random() * 100}%`;
      p.style.animationDuration = `${4 + Math.random() * 8}s`;
      p.style.animationDelay = `${Math.random() * 5}s`;
      p.style.width = p.style.height = `${2 + Math.random() * 4}px`;
      p.style.opacity = String(0.3 + Math.random() * 0.5);
      container.appendChild(p);
    }
  }

  // ---------- Hero shoe carousel ----------
  function initShoeCarousel() {
    const cards = document.querySelectorAll(".shoe-card");
    const dotsWrap = document.getElementById("stageDots");
    const nameEl = document.getElementById("stageName");
    const priceEl = document.getElementById("stagePrice");
    const prev = document.getElementById("stagePrev");
    const next = document.getElementById("stageNext");

    if (!cards.length) return;

    // Build dots
    if (dotsWrap) {
      shoes.forEach((_, i) => {
        const d = document.createElement("button");
        d.className = `stage-dot${i === 0 ? " active" : ""}`;
        d.setAttribute("aria-label", `Show shoe ${i + 1}`);
        d.addEventListener("click", () => goTo(i));
        dotsWrap.appendChild(d);
      });
    }

    function goTo(index) {
      const len = cards.length;
      state.shoeIndex = ((index % len) + len) % len;

      cards.forEach((c, i) => {
        c.classList.toggle("active", i === state.shoeIndex);
      });

      document.querySelectorAll(".stage-dot").forEach((d, i) => {
        d.classList.toggle("active", i === state.shoeIndex);
      });

      const shoe = shoes[state.shoeIndex];
      if (nameEl) {
        if (typeof gsap !== "undefined") {
          gsap.fromTo(
            nameEl,
            { y: 12, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.4, ease: "power2.out" }
          );
        }
        nameEl.textContent = shoe.name;
      }
      if (priceEl) priceEl.textContent = shoe.price;

      setAccent(shoe.color);
      window.StrydeSound?.colorSync?.();

      // Animate active shoe
      const active = cards[state.shoeIndex];
      if (active && typeof gsap !== "undefined") {
        gsap.fromTo(
          active.querySelector("img"),
          { scale: 0.85, rotateY: -40, opacity: 0.5 },
          { scale: 1, rotateY: -12, opacity: 1, duration: 0.7, ease: "power3.out" }
        );
      }
    }

    prev?.addEventListener("click", () => {
      window.StrydeSound?.click?.();
      goTo(state.shoeIndex - 1);
    });
    next?.addEventListener("click", () => {
      window.StrydeSound?.click?.();
      goTo(state.shoeIndex + 1);
    });

    // Auto-rotate
    let auto = setInterval(() => goTo(state.shoeIndex + 1), 5000);
    const stage = document.getElementById("heroStage");
    stage?.addEventListener("mouseenter", () => clearInterval(auto));
    stage?.addEventListener("mouseleave", () => {
      auto = setInterval(() => goTo(state.shoeIndex + 1), 5000);
    });

    // Keyboard
    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") goTo(state.shoeIndex - 1);
      if (e.key === "ArrowRight") goTo(state.shoeIndex + 1);
    });

    // Touch swipe support
    let touchStartX = 0;
    stage?.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    stage?.addEventListener("touchend", (e) => {
      const touchEndX = e.changedTouches[0].screenX;
      if (touchEndX < touchStartX - 50) goTo(state.shoeIndex + 1);
      if (touchEndX > touchStartX + 50) goTo(state.shoeIndex - 1);
    }, { passive: true });

    // 3D tilt on active shoe
    const orbit = document.getElementById("stageOrbit");
    orbit?.addEventListener("mousemove", (e) => {
      const active = document.querySelector(".shoe-card.active img");
      if (!active) return;
      const r = orbit.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      active.style.transform = `rotateY(${-12 + x * 30}deg) rotateX(${8 - y * 20}deg) translateY(${y * -10}px) scale(1.02)`;
      active.style.animation = "none";
    });
    orbit?.addEventListener("mouseleave", () => {
      const active = document.querySelector(".shoe-card.active img");
      if (!active) return;
      active.style.transform = "";
      active.style.animation = "";
    });
  }

  // ---------- Color strip ----------
  function initColorStrip() {
    document.querySelectorAll(".strip-item").forEach((item, i) => {
      item.addEventListener("click", () => {
        const color = item.dataset.color;
        setAccent(color, { toastMsg: `Color synced · ${item.querySelector("span")?.textContent || ""}` });
        window.StrydeSound?.colorSync?.();

        // Jump hero shoe to matching color if possible
        const match = shoes.findIndex((s) => s.color === color);
        if (match >= 0) {
          document.querySelectorAll(".shoe-card").forEach((c, idx) => {
            c.classList.toggle("active", idx === match);
          });
          document.querySelectorAll(".stage-dot").forEach((d, idx) => {
            d.classList.toggle("active", idx === match);
          });
          state.shoeIndex = match;
          const nameEl = document.getElementById("stageName");
          const priceEl = document.getElementById("stagePrice");
          if (nameEl) nameEl.textContent = shoes[match].name;
          if (priceEl) priceEl.textContent = shoes[match].price;
        }

        // Flash ambient
        if (typeof gsap !== "undefined") {
          gsap.fromTo(
            ".blob",
            { scale: 0.8, opacity: 0.15 },
            { scale: 1, opacity: 0.35, duration: 0.8, stagger: 0.05, ease: "power2.out" }
          );
        }
      });

      // Mark first active
      if (i === 0) item.classList.add("active");
    });
  }

  // ---------- Product cards color + 3D tilt ----------
  function initProductCards() {
    const grid = document.getElementById("collectionGrid");
    if (!grid) return;

    // Event delegation for dynamically rendered cards
    grid.addEventListener("mouseover", (e) => {
      const card = e.target.closest(".product-card");
      if (card?.dataset.color) setAccent(card.dataset.color, { silent: true });
    });

    grid.addEventListener("mousemove", (e) => {
      const card = e.target.closest(".product-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-6px)`;
    });

    grid.addEventListener("mouseleave", () => {
      grid.querySelectorAll(".product-card").forEach((c) => {
        c.style.transform = "";
      });
    });

    grid.addEventListener(
      "mouseout",
      (e) => {
        const card = e.target.closest(".product-card");
        if (card && !card.contains(e.relatedTarget)) card.style.transform = "";
      },
      true
    );

    // Drop cards
    document.querySelectorAll(".drop-card").forEach((card) => {
      card.addEventListener("mouseenter", () => {
        if (card.dataset.color) setAccent(card.dataset.color, { silent: true });
      });
    });
  }

  // ---------- Sound toggle ----------
  function initSound() {
    const sound = window.StrydeSound;
    if (!sound) return;
    const enabled = sound.restore();
    updateSoundUI(enabled);

    const btn = document.getElementById("soundToggle");
    btn?.addEventListener("click", () => {
      sound.unlock();
      const on = sound.toggle();
      updateSoundUI(on);
      if (on) sound.click();
      showToast(on ? "Sound on — kinetic audio live" : "Sound muted");
    });

    // Unlock audio on first gesture
    const unlock = () => {
      sound.unlock();
      window.removeEventListener("pointerdown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
  }

  function updateSoundUI(on) {
    const btn = document.getElementById("soundToggle");
    if (!btn) return;
    btn.classList.toggle("is-on", on);
    btn.title = on ? "Sound (on)" : "Sound (off)";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    const onIcon = btn.querySelector(".icon-sound-on");
    const offIcon = btn.querySelector(".icon-sound-off");
    if (onIcon) onIcon.hidden = !on;
    if (offIcon) offIcon.hidden = on;
  }

  // ---------- Smooth scroll (Lenis) + GSAP ----------
  function initScroll() {
    if (typeof gsap === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    let lenis = null;
    const LenisCtor = typeof Lenis !== "undefined" ? Lenis : window.Lenis;
    if (typeof LenisCtor === "function") {
      try {
        lenis = new LenisCtor({
          duration: 1.2,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });

        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add((time) => {
          lenis.raf(time * 1000);
        });
        gsap.ticker.lagSmoothing(0);
      } catch (err) {
        console.warn("Lenis init skipped:", err);
        lenis = null;
      }
    }

    // Nav scroll state
    const nav = document.getElementById("nav");
    ScrollTrigger.create({
      start: 80,
      onUpdate: (self) => {
        nav?.classList.toggle("scrolled", self.scroll() > 80);
      },
    });

    // Hero intro
    const heroTl = gsap.timeline({ defaults: { ease: "power4.out" } });
    heroTl
      .to(".hero-title .word", {
        y: 0,
        duration: 1.1,
        stagger: 0.12,
      })
      .from(
        ".hero-eyebrow",
        { opacity: 0, y: 20, duration: 0.6 },
        "-=0.8"
      )
      .from(
        ".hero-sub",
        { opacity: 0, y: 24, duration: 0.7 },
        "-=0.5"
      )
      .from(
        ".hero-actions",
        { opacity: 0, y: 20, duration: 0.6 },
        "-=0.4"
      )
      .from(
        ".hero-stage",
        { opacity: 0, scale: 0.9, duration: 1, ease: "power3.out" },
        "-=0.9"
      )
      .from(
        ".hero-stats .stat",
        { opacity: 0, y: 16, stagger: 0.1, duration: 0.5 },
        "-=0.5"
      );

    // Section titles reveal
    document.querySelectorAll(".section-title .reveal-text, .story-title, .cta-title span").forEach((el) => {
      gsap.from(el, {
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
        },
        y: 60,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
      });
    });

    // Product cards stagger
    gsap.from(".product-card", {
      scrollTrigger: {
        trigger: "#collectionGrid",
        start: "top 80%",
      },
      y: 80,
      opacity: 0,
      rotateX: 15,
      stagger: 0.1,
      duration: 0.8,
      ease: "power3.out",
    });

    // Experience scroll film
    const layers = gsap.utils.toArray(".exp-layer");
    const expBar = document.getElementById("expBar");

    if (layers.length) {
      const expTl = gsap.timeline({
        scrollTrigger: {
          trigger: ".experience",
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          onUpdate: (self) => {
            if (expBar) expBar.style.width = `${self.progress * 100}%`;
          },
        },
      });

      layers.forEach((layer, i) => {
        if (i === 0) {
          expTl.to(layer, { scale: 1, opacity: 1, duration: 1 }, 0);
          expTl.to(layer, { opacity: 0, scale: 1.05, duration: 1 }, 1);
        } else if (i === layers.length - 1) {
          expTl.fromTo(
            layer,
            { opacity: 0, scale: 1.2 },
            { opacity: 1, scale: 1, duration: 1 },
            i
          );
        } else {
          expTl.fromTo(
            layer,
            { opacity: 0, scale: 1.2 },
            { opacity: 1, scale: 1, duration: 1 },
            i
          );
          expTl.to(layer, { opacity: 0, scale: 1.05, duration: 1 }, i + 1);
        }
      });

      // Float shoes parallax
      gsap.to(".fs1", {
        scrollTrigger: { trigger: ".experience", scrub: 1 },
        y: -200,
        x: 80,
        rotate: 25,
        ease: "none",
      });
      gsap.to(".fs2", {
        scrollTrigger: { trigger: ".experience", scrub: 1 },
        y: 150,
        x: -60,
        rotate: -20,
        ease: "none",
      });
      gsap.to(".fs3", {
        scrollTrigger: { trigger: ".experience", scrub: 1 },
        y: -100,
        x: 40,
        rotate: 15,
        ease: "none",
      });

      gsap.from(".exp-title .exp-line", {
        scrollTrigger: {
          trigger: ".experience",
          start: "top 60%",
        },
        y: 80,
        opacity: 0,
        stagger: 0.15,
        duration: 1,
        ease: "power3.out",
      });
    }

    // Horizontal drops scroll
    const track = document.getElementById("dropsTrack");
    if (track) {
      const getScroll = () => track.scrollWidth - window.innerWidth + 80;

      gsap.to(track, {
        x: () => -getScroll(),
        ease: "none",
        scrollTrigger: {
          trigger: ".drops",
          start: "top top",
          end: () => `+=${getScroll()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });
    }

    // Story images
    gsap.from(".si", {
      scrollTrigger: {
        trigger: ".story",
        start: "top 70%",
      },
      y: 100,
      opacity: 0,
      stagger: 0.15,
      duration: 1,
      ease: "power3.out",
    });

    // Band scale
    gsap.from(".band", {
      scrollTrigger: {
        trigger: ".band",
        start: "top 90%",
      },
      scaleX: 0.8,
      opacity: 0.5,
      duration: 0.8,
      ease: "power2.out",
    });

    // CTA
    gsap.from(".cta-shoes img", {
      scrollTrigger: {
        trigger: ".final-cta",
        start: "top 75%",
      },
      y: 60,
      opacity: 0,
      stagger: 0.12,
      duration: 0.8,
      ease: "back.out(1.4)",
    });

    // Parallax ambient blobs slightly
    gsap.to(".blob-1", {
      scrollTrigger: { scrub: 1.5 },
      y: 200,
      x: -100,
    });
    gsap.to(".blob-2", {
      scrollTrigger: { scrub: 1.5 },
      y: -150,
      x: 80,
    });

    // Showcase entrance
    gsap.from(".webgl-stage", {
      scrollTrigger: {
        trigger: ".showcase",
        start: "top 70%",
      },
      scale: 0.8,
      opacity: 0,
      duration: 1.2,
      ease: "power3.out",
    });

    gsap.from(".feature-list li", {
      scrollTrigger: {
        trigger: ".feature-list",
        start: "top 85%",
      },
      x: -40,
      opacity: 0,
      stagger: 0.1,
      duration: 0.6,
      ease: "power2.out",
    });

    return lenis;
  }

  // ---------- Nav burger (simple) ----------
  function initNav() {
    const burger = document.getElementById("navBurger");
    const links = document.querySelector(".nav-links");
    burger?.addEventListener("click", () => {
      if (!links) return;
      const open = links.classList.toggle("mobile-open");
      if (open) {
        links.style.display = "flex";
        links.style.position = "fixed";
        links.style.inset = "0";
        links.style.background = "rgba(5,5,7,0.96)";
        links.style.flexDirection = "column";
        links.style.alignItems = "center";
        links.style.justifyContent = "center";
        links.style.gap = "2rem";
        links.style.fontSize = "1.5rem";
        links.style.zIndex = "99";
      } else {
        links.removeAttribute("style");
      }
    });

    document.querySelectorAll(".nav-links a").forEach((a) => {
      a.addEventListener("click", () => {
        if (links?.classList.contains("mobile-open")) {
          links.classList.remove("mobile-open");
          links.removeAttribute("style");
        }
      });
    });
  }

  // ---------- Form ----------
  function initForm() {
    document.getElementById("ctaForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = e.target.querySelector("input");
      if (input?.value) {
        window.StrydeSound?.success?.();
        showToast("You're on the list. Stay ready.");
        input.value = "";
      }
    });
  }

  // ---------- Drop cards → PDP ----------
  function initDrops() {
    const catalog = window.StrydeCatalog || [];
    document.querySelectorAll(".drop-card").forEach((card, i) => {
      const product = catalog[i];
      if (product) {
        card.dataset.id = product.id;
        card.dataset.cursor = "VIEW";
      }
      card.addEventListener("click", () => {
        if (!card.dataset.id) return;
        window.StrydeSound?.click?.();
        window.StrydeProduct?.open?.(card.dataset.id);
      });
    });
  }

  // ---------- Boot ----------
  async function boot() {
    setAccent("#ff2d55");
    initSound();
    window.StrydeCartUI?.init?.();
    window.StrydeProduct?.init?.();
    initCursor();
    initMagnetic();
    initParticles();
    initShoeCarousel();
    initColorStrip();
    initProductCards();
    initDrops();
    initNav();
    initForm();

    await runLoader();
    initScroll();
    // Init WebGL after layout is ready
    requestAnimationFrame(() => {
      window.StrydeShoe3D?.init?.();
      window.StrydeShoe3D?.setColor?.(state.accent);
      window.dispatchEvent(new Event("resize"));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
