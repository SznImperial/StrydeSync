/* StrydeSync — procedural Three.js sneaker */
window.StrydeShoe3D = (() => {
  let renderer, scene, camera, shoeGroup, accentMats = [];
  let animationId = null;
  let dragging = false;
  let prevX = 0;
  let prevY = 0;
  let targetRotY = 0.6;
  let targetRotX = 0.25;
  let rotY = 0.6;
  let rotX = 0.25;
  let autoSpin = true;
  let accentColor = null;

  function hexColor(hex) {
    return new THREE.Color(hex);
  }

  function makeMat(color, opts = {}) {
    const mat = new THREE.MeshStandardMaterial({
      color: hexColor(color),
      roughness: opts.roughness ?? 0.45,
      metalness: opts.metalness ?? 0.15,
      emissive: hexColor(opts.emissive || "#000000"),
      emissiveIntensity: opts.emissiveIntensity || 0,
    });
    if (opts.accent) accentMats.push(mat);
    return mat;
  }

  function buildShoe() {
    const group = new THREE.Group();
    accentMats = [];

    // Outsole
    const soleGeo = new THREE.BoxGeometry(2.4, 0.18, 1.05, 2, 1, 2);
    soleGeo.translate(0.05, 0, 0);
    const sole = new THREE.Mesh(soleGeo, makeMat("#1a1a1e", { roughness: 0.85, metalness: 0.05 }));
    sole.position.y = 0.05;
    group.add(sole);

    // Midsole foam (accent)
    const midGeo = new THREE.BoxGeometry(2.35, 0.28, 1.0, 2, 1, 2);
    const mid = new THREE.Mesh(
      midGeo,
      makeMat("#ff2d55", { roughness: 0.55, metalness: 0.08, accent: true, emissive: "#ff2d55", emissiveIntensity: 0.12 })
    );
    mid.position.set(0.02, 0.28, 0);
    group.add(mid);

    // Toe bumper
    const toe = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makeMat("#f4f4f5", { roughness: 0.4, metalness: 0.1 })
    );
    toe.scale.set(1.35, 0.75, 1.15);
    toe.position.set(0.95, 0.48, 0);
    toe.rotation.z = -0.15;
    group.add(toe);

    // Upper body
    const upper = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62),
      makeMat("#ff2d55", { roughness: 0.5, metalness: 0.12, accent: true })
    );
    upper.scale.set(1.55, 0.85, 0.95);
    upper.position.set(-0.05, 0.55, 0);
    group.add(upper);

    // Heel counter
    const heel = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.7, 0.95),
      makeMat("#111114", { roughness: 0.4, metalness: 0.25 })
    );
    heel.position.set(-0.95, 0.65, 0);
    heel.rotation.z = 0.12;
    group.add(heel);

    // Collar / opening
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.08, 12, 32),
      makeMat("#0a0a0c", { roughness: 0.6, metalness: 0.1 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = 0.35;
    collar.position.set(-0.55, 0.95, 0);
    collar.scale.set(1.1, 0.9, 1);
    group.add(collar);

    // Tongue
    const tongue = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.12, 0.55),
      makeMat("#ff2d55", { roughness: 0.5, accent: true })
    );
    tongue.position.set(-0.15, 0.95, 0);
    tongue.rotation.z = -0.4;
    group.add(tongue);

    // Laces
    const laceMat = makeMat("#ffffff", { roughness: 0.35, metalness: 0.05 });
    for (let i = 0; i < 5; i++) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.55), laceMat);
      lace.position.set(0.15 - i * 0.16, 0.82 + i * 0.02, 0);
      lace.rotation.z = -0.35;
      group.add(lace);
    }

    // Side swoosh / accent stripe
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.08, 0.04),
      makeMat("#ffffff", { roughness: 0.3, metalness: 0.4, emissive: "#ffffff", emissiveIntensity: 0.15 })
    );
    stripe.position.set(0.1, 0.55, 0.48);
    stripe.rotation.y = 0.05;
    stripe.rotation.z = -0.15;
    group.add(stripe);

    const stripe2 = stripe.clone();
    stripe2.position.z = -0.48;
    group.add(stripe2);

    // Air unit window (accent glow)
    const air = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.16, 0.08),
      makeMat("#ff2d55", {
        roughness: 0.2,
        metalness: 0.6,
        accent: true,
        emissive: "#ff2d55",
        emissiveIntensity: 0.45,
      })
    );
    air.position.set(-0.35, 0.28, 0.48);
    group.add(air);

    // Ground shadow disc
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.2, 48),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.01;
    group.add(shadow);

    // Floating particles around shoe
    const pGeo = new THREE.BufferGeometry();
    const count = 60;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 4;
      positions[i * 3 + 1] = Math.random() * 2.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: hexColor("#ff2d55"),
      size: 0.04,
      transparent: true,
      opacity: 0.7,
    });
    accentMats.push(pMat);
    const points = new THREE.Points(pGeo, pMat);
    points.name = "particles";
    group.add(points);

    group.position.y = -0.2;
    group.scale.setScalar(1.15);
    return group;
  }

  function setColor(hex) {
    if (typeof THREE === "undefined" || !hex) return;
    try {
      accentColor = hexColor(hex);
    } catch (_) {
      return;
    }
    accentMats.forEach((mat) => {
      if (mat.color) mat.color.copy(accentColor);
      if (mat.emissive && mat.emissiveIntensity > 0) {
        mat.emissive.copy(accentColor);
      }
    });
    // Sync rim light (scene may not exist yet if called before init)
    if (scene) {
      const rim = scene.getObjectByName("rim");
      if (rim && rim.color) rim.color.copy(accentColor);
    }
  }

  function onPointerDown(e) {
    dragging = true;
    autoSpin = false;
    prevX = e.clientX ?? e.touches?.[0]?.clientX;
    prevY = e.clientY ?? e.touches?.[0]?.clientY;
    window.StrydeSound?.whoosh();
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const x = e.clientX ?? e.touches?.[0]?.clientX;
    const y = e.clientY ?? e.touches?.[0]?.clientY;
    const dx = x - prevX;
    const dy = y - prevY;
    targetRotY += dx * 0.01;
    targetRotX += dy * 0.008;
    targetRotX = Math.max(-0.8, Math.min(0.9, targetRotX));
    prevX = x;
    prevY = y;
  }

  function onPointerUp() {
    dragging = false;
    setTimeout(() => {
      autoSpin = true;
    }, 2500);
  }

  function onWheel(e) {
    e.preventDefault();
    if (!camera) return;
    camera.position.z = Math.max(3.2, Math.min(7, camera.position.z + e.deltaY * 0.005));
  }

  function animate() {
    animationId = requestAnimationFrame(animate);
    if (!shoeGroup || !renderer || !scene || !camera) return;

    if (autoSpin && !dragging) targetRotY += 0.006;

    rotY += (targetRotY - rotY) * 0.08;
    rotX += (targetRotX - rotX) * 0.08;
    shoeGroup.rotation.y = rotY;
    shoeGroup.rotation.x = rotX;

    const particles = shoeGroup.getObjectByName("particles");
    if (particles) {
      particles.rotation.y += 0.002;
      const pos = particles.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + 0.004;
        if (y > 2.5) y = 0;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  function resize() {
    const canvas = document.getElementById("shoeCanvas");
    const stage = document.getElementById("webglStage");
    if (!canvas || !renderer || !camera || !stage) return;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function init() {
    const canvas = document.getElementById("shoeCanvas");
    const stage = document.getElementById("webglStage");
    const fallback = document.getElementById("webglFallback");

    if (!canvas || !stage || typeof THREE === "undefined") {
      if (fallback) fallback.hidden = false;
      if (canvas) canvas.hidden = true;
      return null;
    }

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch (err) {
      console.warn("WebGL failed", err);
      if (fallback) fallback.hidden = false;
      canvas.hidden = true;
      return null;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0.9, 4.8);

    // Lights
    const amb = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(amb);

    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(4, 6, 5);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xff2d55, 0.65);
    rim.position.set(-4, 2, -3);
    rim.name = "rim";
    scene.add(rim);

    const fill = new THREE.PointLight(0x00d4ff, 0.35, 12);
    fill.position.set(-2, 1, 3);
    scene.add(fill);

    shoeGroup = buildShoe();
    scene.add(shoeGroup);

    // Color swatches under showcase
    const swatchWrap = document.getElementById("webglSwatches");
    if (swatchWrap && window.StrydeCatalog) {
      swatchWrap.innerHTML = window.StrydeCatalog.map(
        (p) =>
          `<button type="button" class="webgl-swatch" data-color="${p.color}" style="--c:${p.color}" title="${p.name}" aria-label="${p.name}"></button>`
      ).join("");
      swatchWrap.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-color]");
        if (!btn) return;
        setColor(btn.dataset.color);
        window.setAccent?.(btn.dataset.color);
        window.StrydeSound?.colorSync();
        document.querySelectorAll(".webgl-swatch").forEach((s) => s.classList.toggle("active", s === btn));
      });
      swatchWrap.querySelector(".webgl-swatch")?.classList.add("active");
    }

    // Interaction
    stage.addEventListener("mousedown", onPointerDown);
    window.addEventListener("mousemove", onPointerMove);
    window.addEventListener("mouseup", onPointerUp);
    stage.addEventListener("touchstart", onPointerDown, { passive: true });
    window.addEventListener("touchmove", onPointerMove, { passive: true });
    window.addEventListener("touchend", onPointerUp);
    stage.addEventListener("wheel", onWheel, { passive: false });

    window.addEventListener("resize", resize);
    resize();
    animate();

    // React to global accent changes via MutationObserver on CSS var is heavy —
    // app.js will call setColor directly. Also poll accent lightly.
    return { setColor, resize };
  }

  function destroy() {
    if (animationId) cancelAnimationFrame(animationId);
    if (stage) {
      stage.removeEventListener("mousedown", onPointerDown);
      stage.removeEventListener("touchstart", onPointerDown);
      stage.removeEventListener("wheel", onWheel);
    }
    window.removeEventListener("mousemove", onPointerMove);
    window.removeEventListener("mouseup", onPointerUp);
    window.removeEventListener("touchmove", onPointerMove);
    window.removeEventListener("touchend", onPointerUp);
    window.removeEventListener("resize", resize);

    if (scene) {
      scene.traverse((object) => {
        if (object.isMesh) {
          if (object.geometry) object.geometry.dispose();
          if (object.material) {
            if (Array.isArray(object.material)) {
              object.material.forEach((m) => m.dispose());
            } else {
              object.material.dispose();
            }
          }
        }
      });
    }
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss();
    }
    scene = null;
    camera = null;
    renderer = null;
    shoeGroup = null;
  }

  return { init, setColor, destroy };
})();
