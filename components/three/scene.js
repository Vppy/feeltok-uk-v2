// Interactive 3D Cute Translucent Jelly Emotion Characters Scene
// Rendered on Home (/), Login (/auth), and Registration (/auth?join=1)

const EMOTIONS = [
  {
    key: "happy",
    label: "Happy",
    mood: "Warm & bright",
    color: 0xf4c76b,
    emissive: 0xffb84d,
    attenuation: 0xf5b942,
    dot: "#F4C76B",
    shape: "happy",
  },
  {
    key: "love",
    label: "Love",
    mood: "Heart full",
    color: 0xf29aa7,
    emissive: 0xff6b8b,
    attenuation: 0xe87388,
    dot: "#F29AA7",
    shape: "love",
  },
  {
    key: "calm",
    label: "Calm",
    mood: "Soft & steady",
    color: 0xe9d8c8,
    emissive: 0xd9c3ae,
    attenuation: 0xd6bfa8,
    dot: "#E2CBB5",
    shape: "calm",
  },
  {
    key: "sad",
    label: "Sad",
    mood: "Needs a hug",
    color: 0xf2e8e1,
    emissive: 0xd9c2b8,
    attenuation: 0xdac7be,
    dot: "#DFC8BE",
    shape: "sad",
  },
  {
    key: "excited",
    label: "Excited",
    mood: "Sparkling joy",
    color: 0xf8d99a,
    emissive: 0xffca63,
    attenuation: 0xf4bd58,
    dot: "#F8D99A",
    shape: "excited",
  },
  {
    key: "angry",
    label: "Angry",
    mood: "Letting off steam",
    color: 0xd96b45,
    emissive: 0xff5a26,
    attenuation: 0xc94a24,
    dot: "#D96B45",
    shape: "angry",
  },
];

function createStudioEnvironment(THREE, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xfff6ec);

  const addPanel = (color, intensity, pos, rot, scale) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    envScene.add(mesh);
  };

  addPanel(0xffffff, 2.8, [-4, 5, 5], [0.5, 0.6, 0], [6, 4, 1]);
  addPanel(0xffdfc4, 2.0, [5, 3, 4], [0.3, -0.7, 0], [5, 5, 1]);
  addPanel(0xffc8c8, 1.6, [0, 6, -4], [1.2, 0, 0], [8, 4, 1]);
  addPanel(0xffe8d6, 1.2, [0, -5, 2], [-1.3, 0, 0], [10, 6, 1]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  envScene.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return rt;
}

function createHeartGeometry(THREE, scale = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, 0.25 * scale);
  s.bezierCurveTo(0, 0.45 * scale, -0.35 * scale, 0.45 * scale, -0.35 * scale, 0.15 * scale);
  s.bezierCurveTo(-0.35 * scale, -0.1 * scale, 0, -0.25 * scale, 0, -0.4 * scale);
  s.bezierCurveTo(0, -0.25 * scale, 0.35 * scale, -0.1 * scale, 0.35 * scale, 0.15 * scale);
  s.bezierCurveTo(0.35 * scale, 0.45 * scale, 0, 0.45 * scale, 0, 0.25 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.12 * scale,
    bevelEnabled: true,
    bevelThickness: 0.04 * scale,
    bevelSize: 0.04 * scale,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createTeardropGeometry(THREE) {
  const pts = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = -0.58 + t * 1.28;
    const r =
      t < 0.35
        ? Math.sin((t / 0.35) * (Math.PI / 2)) * 0.52
        : Math.pow(Math.cos(((t - 0.35) / 0.65) * (Math.PI / 2)), 1.35) * 0.52;
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  return new THREE.LatheGeometry(pts, 36);
}

function createBellBlobGeometry(THREE) {
  const pts = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = -0.5 + t * 1.05;
    const r =
      t < 0.22
        ? Math.sin((t / 0.22) * (Math.PI / 2)) * 0.58
        : 0.58 * Math.pow(Math.cos(((t - 0.22) / 0.78) * (Math.PI / 2)), 0.75);
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  return new THREE.LatheGeometry(pts, 36);
}

function buildEmotionCharacter(THREE, spec) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const jellyMat = new THREE.MeshPhysicalMaterial({
    color: spec.color,
    roughness: 0.14,
    metalness: 0.0,
    transmission: 0.56,
    thickness: 0.95,
    ior: 1.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    attenuationColor: new THREE.Color(spec.attenuation),
    attenuationDistance: 1.35,
    iridescence: 0.22,
    iridescenceIOR: 1.3,
    envMapIntensity: 1.35,
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x2a1a1d,
    roughness: 0.25,
    metalness: 0.05,
  });

  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const blushMat = new THREE.MeshStandardMaterial({
    color: spec.shape === "angry" ? 0xff7b4d : 0xff8fa3,
    emissive: spec.shape === "angry" ? 0xff5a26 : 0xff6b8b,
    emissiveIntensity: spec.shape === "angry" ? 0.55 : 0.28,
    roughness: 0.4,
    transparent: true,
    opacity: spec.shape === "angry" ? 0.88 : 0.65,
  });

  let bodyGeo;
  if (spec.shape === "sad") {
    bodyGeo = createTeardropGeometry(THREE);
  } else if (spec.shape === "calm") {
    bodyGeo = createBellBlobGeometry(THREE);
  } else {
    bodyGeo = new THREE.SphereGeometry(0.55, 36, 28);
    bodyGeo.scale(1.06, 0.95, 0.96);
  }

  const body = new THREE.Mesh(bodyGeo, jellyMat);
  body.userData.emotionKey = spec.key;
  bodyGroup.add(body);

  const coreMat = new THREE.MeshStandardMaterial({
    color: spec.emissive,
    emissive: spec.emissive,
    emissiveIntensity: spec.shape === "angry" ? 1.15 : 0.65,
    roughness: 0.4,
    transparent: true,
    opacity: spec.shape === "angry" ? 0.72 : 0.48,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), coreMat);
  core.position.set(0, -0.05, -0.02);
  bodyGroup.add(core);

  if (spec.shape !== "sad" && spec.shape !== "calm") {
    const limbGeo = new THREE.CapsuleGeometry(0.085, 0.14, 8, 14);
    const leftArm = new THREE.Mesh(limbGeo, jellyMat);
    const rightArm = new THREE.Mesh(limbGeo, jellyMat);
    if (spec.shape === "excited") {
      leftArm.position.set(-0.54, 0.16, 0.06);
      leftArm.rotation.z = 0.95;
      rightArm.position.set(0.54, 0.16, 0.06);
      rightArm.rotation.z = -0.95;
    } else {
      leftArm.position.set(-0.55, -0.04, 0.08);
      leftArm.rotation.z = 0.65;
      rightArm.position.set(0.55, -0.04, 0.08);
      rightArm.rotation.z = -0.65;
    }
    bodyGroup.add(leftArm, rightArm);

    const footGeo = new THREE.SphereGeometry(0.11, 16, 12);
    footGeo.scale(1, 0.8, 1.2);
    const leftFoot = new THREE.Mesh(footGeo, jellyMat);
    leftFoot.position.set(-0.22, -0.5, 0.1);
    const rightFoot = new THREE.Mesh(footGeo, jellyMat);
    rightFoot.position.set(0.22, -0.5, 0.1);
    bodyGroup.add(leftFoot, rightFoot);
  }

  const face = new THREE.Group();
  face.position.set(0, spec.shape === "sad" ? -0.08 : 0.06, spec.shape === "sad" ? 0.46 : 0.49);
  bodyGroup.add(face);

  if (spec.shape === "happy") {
    const arcGeo = new THREE.TorusGeometry(0.075, 0.022, 10, 18, Math.PI);
    const eyeL = new THREE.Mesh(arcGeo, darkMat);
    eyeL.position.set(-0.17, 0.06, 0.02);
    const eyeR = new THREE.Mesh(arcGeo, darkMat);
    eyeR.position.set(0.17, 0.06, 0.02);
    face.add(eyeL, eyeR);

    const mouthGeo = new THREE.TorusGeometry(0.08, 0.022, 10, 18, Math.PI);
    const mouth = new THREE.Mesh(mouthGeo, darkMat);
    mouth.rotation.z = Math.PI;
    mouth.position.set(0, -0.04, 0.02);
    face.add(mouth);
  } else if (spec.shape === "love") {
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xff4d79,
      emissive: 0xff4d79,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const heartGeo = createHeartGeometry(THREE, 0.25);
    const heartL = new THREE.Mesh(heartGeo, heartMat);
    heartL.position.set(-0.16, 0.07, 0.03);
    const heartR = new THREE.Mesh(heartGeo, heartMat);
    heartR.position.set(0.16, 0.07, 0.03);
    face.add(heartL, heartR);

    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.018, 10, 16, Math.PI),
      darkMat
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.05, 0.02);
    face.add(smile);
  } else if (spec.shape === "calm") {
    const lidGeo = new THREE.TorusGeometry(0.075, 0.019, 10, 18, Math.PI);
    const lidL = new THREE.Mesh(lidGeo, darkMat);
    lidL.rotation.z = Math.PI;
    lidL.position.set(-0.17, 0.07, 0.02);
    const lidR = new THREE.Mesh(lidGeo, darkMat);
    lidR.rotation.z = Math.PI;
    lidR.position.set(0.17, 0.07, 0.02);
    face.add(lidL, lidR);

    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.015, 8, 14, Math.PI),
      darkMat
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.06, 0.02);
    face.add(smile);

    const bubbleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.85,
      roughness: 0.05,
      ior: 1.3,
    });
    [
      [-0.22, -0.2, 0.14, 0.045],
      [0.2, 0.22, 0.1, 0.038],
      [0.05, -0.28, -0.1, 0.05],
    ].forEach(([bx, by, bz, br]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), bubbleMat);
      b.position.set(bx, by, bz);
      bodyGroup.add(b);
    });
  } else if (spec.shape === "sad") {
    const eyeGeo = new THREE.SphereGeometry(0.068, 18, 16);
    const eyeL = new THREE.Mesh(eyeGeo, darkMat);
    eyeL.position.set(-0.14, 0.05, 0.01);
    const eyeR = new THREE.Mesh(eyeGeo, darkMat);
    eyeR.position.set(0.14, 0.05, 0.01);

    const glintGeo = new THREE.SphereGeometry(0.022, 10, 8);
    const glintL = new THREE.Mesh(glintGeo, shineMat);
    glintL.position.set(-0.12, 0.08, 0.068);
    const glintR = new THREE.Mesh(glintGeo, shineMat);
    glintR.position.set(0.16, 0.08, 0.068);
    face.add(eyeL, eyeR, glintL, glintR);

    const pout = new THREE.Mesh(
      new THREE.TorusGeometry(0.045, 0.016, 8, 14, Math.PI),
      darkMat
    );
    pout.position.set(0, -0.09, 0.02);
    face.add(pout);
  } else if (spec.shape === "excited") {
    const eyeGeo = new THREE.SphereGeometry(0.065, 18, 16);
    const eyeL = new THREE.Mesh(eyeGeo, darkMat);
    eyeL.position.set(-0.16, 0.07, 0.02);
    const eyeR = new THREE.Mesh(eyeGeo, darkMat);
    eyeR.position.set(0.16, 0.07, 0.02);

    const glintGeo = new THREE.SphereGeometry(0.024, 10, 8);
    const glintL = new THREE.Mesh(glintGeo, shineMat);
    glintL.position.set(-0.14, 0.1, 0.075);
    const glintR = new THREE.Mesh(glintGeo, shineMat);
    glintR.position.set(0.18, 0.1, 0.075);
    face.add(eyeL, eyeR, glintL, glintR);

    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), darkMat);
    mouth.scale.set(1.15, 0.95, 0.5);
    mouth.position.set(0, -0.05, 0.02);
    face.add(mouth);

    const sparkleGroup = new THREE.Group();
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffc857,
      emissiveIntensity: 1.1,
      roughness: 0.15,
    });
    const starGeo = new THREE.OctahedronGeometry(0.052, 0);
    [
      [-0.72, 0.42, 0.18],
      [0.72, 0.36, 0.22],
      [-0.64, -0.32, 0.28],
      [0.68, -0.26, -0.18],
    ].forEach(([sx, sy, sz], idx) => {
      const star = new THREE.Mesh(starGeo, starMat);
      star.position.set(sx, sy, sz);
      star.scale.setScalar(idx % 2 === 0 ? 1 : 0.72);
      sparkleGroup.add(star);
    });
    bodyGroup.add(sparkleGroup);
    root.userData.sparkleGroup = sparkleGroup;
  } else if (spec.shape === "angry") {
    const eyeGeo = new THREE.SphereGeometry(0.056, 16, 14);
    const eyeL = new THREE.Mesh(eyeGeo, darkMat);
    eyeL.position.set(-0.16, 0.05, 0.02);
    const eyeR = new THREE.Mesh(eyeGeo, darkMat);
    eyeR.position.set(0.16, 0.05, 0.02);

    const browGeo = new THREE.CapsuleGeometry(0.018, 0.1, 6, 10);
    const browL = new THREE.Mesh(browGeo, darkMat);
    browL.position.set(-0.16, 0.14, 0.04);
    browL.rotation.z = -1.2;
    const browR = new THREE.Mesh(browGeo, darkMat);
    browR.position.set(0.16, 0.14, 0.04);
    browR.rotation.z = 1.2;

    const frown = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.017, 8, 14, Math.PI),
      darkMat
    );
    frown.position.set(0, -0.07, 0.02);
    face.add(eyeL, eyeR, browL, browR, frown);
  }

  const cheekRadius = spec.shape === "angry" ? 0.095 : 0.068;
  const cheekGeo = new THREE.SphereGeometry(cheekRadius, 14, 12);
  cheekGeo.scale(1.15, 0.85, 0.55);
  const cheekL = new THREE.Mesh(cheekGeo, blushMat);
  cheekL.position.set(-0.26, -0.04, 0.01);
  const cheekR = new THREE.Mesh(cheekGeo, blushMat);
  cheekR.position.set(0.26, -0.04, 0.01);
  face.add(cheekL, cheekR);

  root.traverse((obj) => {
    if (obj.isMesh) obj.userData.emotionKey = spec.key;
  });

  root.userData.spec = spec;
  root.userData.bodyGroup = bodyGroup;
  root.userData.bounce = 0;
  return root;
}

export function mountOrbScene(container, THREE, options = {}) {
  let renderer, scene, camera, raf, observer, resizeObs, envRT;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    return () => {};
  }

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const canvas = renderer.domElement;
  Object.assign(canvas.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    zIndex: "2",
  });
  container.prepend(canvas);

  const fallback = container.querySelector(".orb-fallback");
  if (fallback) fallback.style.display = "none";

  scene = new THREE.Scene();
  envRT = createStudioEnvironment(THREE, renderer);
  scene.environment = envRT.texture;

  const w0 = container.clientWidth || 1;
  const h0 = container.clientHeight || 1;
  camera = new THREE.PerspectiveCamera(36, w0 / h0, 0.1, 100);
  camera.position.set(0, 0.15, 7.6);

  scene.add(new THREE.AmbientLight(0xfff6ed, 1.0));
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc49a84, 1.15));

  const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.2);
  keyLight.position.set(-3.5, 5, 6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffb5a7, 1.65);
  rimLight.position.set(4, 2.5, -4);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffd7b0, 14, 20);
  fillLight.position.set(0, 1.2, 4.5);
  scene.add(fillLight);

  const ringGroup = new THREE.Group();
  scene.add(ringGroup);

  const moteGeo = new THREE.OctahedronGeometry(0.032, 0);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xf4c76b,
    transparent: true,
    opacity: 0.65,
  });
  const motes = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    const a = (i / 16) * Math.PI * 2;
    const rad = 1.6 + (i % 3) * 0.75;
    m.position.set(Math.cos(a) * rad, ((i % 5) - 2) * 0.45, Math.sin(a) * rad);
    m.userData = { baseY: m.position.y, speed: 0.8 + (i % 4) * 0.25, phase: i * 0.9 };
    ringGroup.add(m);
    motes.push(m);
  }

  const characters = EMOTIONS.map((spec, i) => {
    const char = buildEmotionCharacter(THREE, spec);
    char.userData.index = i;
    char.userData.baseAngle = (i / EMOTIONS.length) * Math.PI * 2;
    ringGroup.add(char);
    return char;
  });

  const hud = document.createElement("div");
  hud.className = "emotion-hud";
  const hudButtons = EMOTIONS.map((spec, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "emotion-hud-btn" + (idx === 0 ? " active" : "");
    btn.innerHTML = `<span class="emotion-hud-dot" style="background:${spec.dot}"></span><span>${spec.label}</span>`;
    btn.title = `${spec.label} — ${spec.mood}`;
    btn.addEventListener("pointerdown", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      focusEmotion(idx, true);
    });
    hud.appendChild(btn);
    return btn;
  });
  container.appendChild(hud);

  let activeIdx = 0;
  let hoveredIdx = -1;
  let orbitAngle = 0;
  let targetOrbitAngle = 0;
  let orbitVelocity = 0;
  let tiltX = 0.14;
  let targetTiltX = 0.14;
  let pointerX = 0;
  let pointerY = 0;
  let isDragging = false;
  let lastDragX = 0;
  let lastDragY = 0;
  let dragDistance = 0;
  let visible = true;
  let frame = 0;
  const reduced = !!options.reduced;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  function setActiveHud(idx) {
    if (activeIdx === idx && hudButtons[idx]?.classList.contains("active")) return;
    activeIdx = idx;
    hudButtons.forEach((b, i) => b.classList.toggle("active", i === idx));
  }

  function focusEmotion(idx, bounce = true) {
    const base = characters[idx].userData.baseAngle;
    const desired = Math.PI / 2 - base;
    const twoPi = Math.PI * 2;
    const diff = ((((desired - targetOrbitAngle) % twoPi) + twoPi + Math.PI) % twoPi) - Math.PI;
    targetOrbitAngle += diff;
    orbitVelocity = 0;
    if (bounce) characters[idx].userData.bounce = 1.0;
    setActiveHud(idx);
  }

  function updateHover(clientX, clientY) {
    const r = container.getBoundingClientRect();
    if (!r.width || !r.height) return;
    pointerX = ((clientX - r.left) / r.width - 0.5) * 2;
    pointerY = -((clientY - r.top) / r.height - 0.5) * 2;
    pointerNDC.set(pointerX, pointerY);

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(characters, true);
    if (hits.length > 0) {
      const key = hits[0].object.userData.emotionKey;
      hoveredIdx = EMOTIONS.findIndex((e) => e.key === key);
      container.style.cursor = isDragging ? "grabbing" : "pointer";
    } else {
      hoveredIdx = -1;
      container.style.cursor = isDragging ? "grabbing" : "grab";
    }
  }

  function onPointerDown(e) {
    isDragging = true;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    dragDistance = 0;
    container.classList.add("is-dragging");
    container.style.cursor = "grabbing";
    try {
      container.setPointerCapture(e.pointerId);
    } catch {}
  }

  function onPointerMove(e) {
    if (isDragging) {
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      dragDistance += Math.hypot(dx, dy);
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      targetOrbitAngle += dx * 0.0085;
      orbitVelocity = dx * 0.0055;
      targetTiltX = Math.max(-0.32, Math.min(0.48, targetTiltX + dy * 0.0035));
    }
    updateHover(e.clientX, e.clientY);
  }

  function onPointerUp(e) {
    if (!isDragging) return;
    isDragging = false;
    container.classList.remove("is-dragging");
    try {
      container.releasePointerCapture(e.pointerId);
    } catch {}

    if (dragDistance < 7) {
      updateHover(e.clientX, e.clientY);
      if (hoveredIdx >= 0) {
        focusEmotion(hoveredIdx, true);
      }
    }
  }

  function onPointerLeave() {
    hoveredIdx = -1;
    pointerX = 0;
    pointerY = 0;
    if (!isDragging) container.style.cursor = "grab";
  }

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 480 ? 9.2 : w < 700 ? 8.3 : 7.6;
    camera.updateProjectionMatrix();
  }

  observer = new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
  });
  observer.observe(container);

  if (typeof ResizeObserver !== "undefined") {
    resizeObs = new ResizeObserver(() => resize());
    resizeObs.observe(container);
  }

  function draw() {
    if (visible && !document.hidden) {
      frame++;
      const t = frame * 0.016;

      if (!isDragging) {
        if (!reduced && hoveredIdx < 0) {
          targetOrbitAngle += 0.0042;
        }
        targetOrbitAngle += orbitVelocity;
        orbitVelocity *= 0.92;
        targetTiltX += (0.14 - targetTiltX) * 0.03;
      }

      orbitAngle += (targetOrbitAngle - orbitAngle) * 0.11;
      tiltX += (targetTiltX - tiltX) * 0.1;

      ringGroup.rotation.x = tiltX + pointerY * 0.06;
      ringGroup.rotation.y = pointerX * 0.08;

      const rx = 2.15;
      const rz = 1.65;
      let frontIdx = 0;
      let maxZ = -Infinity;

      characters.forEach((char, idx) => {
        const a = char.userData.baseAngle + orbitAngle;
        const x = Math.cos(a) * rx;
        const z = Math.sin(a) * rz;
        const bob = reduced ? 0 : Math.sin(t * 1.9 + idx * 1.1) * 0.11;

        char.position.set(x, bob, z);

        if (z > maxZ) {
          maxZ = z;
          frontIdx = idx;
        }

        let bounceScaleX = 1;
        let bounceScaleY = 1;
        if (char.userData.bounce > 0.01) {
          const b = char.userData.bounce;
          const wave = Math.sin((1 - b) * Math.PI * 3.5) * b;
          bounceScaleY = 1 + wave * 0.24;
          bounceScaleX = 1 - wave * 0.14;
          char.userData.bounce *= 0.91;
        } else {
          char.userData.bounce = 0;
        }

        const depthScale = 0.78 + ((z + rz) / (2 * rz)) * 0.42;
        const isHovered = idx === hoveredIdx;
        const targetScale = depthScale * (isHovered ? 1.18 : 1.0);
        const cur = char.scale.x / (char.userData.lastBounceX || 1);
        const nextBase = cur + (targetScale - cur) * 0.14;
        char.userData.lastBounceX = bounceScaleX;

        char.scale.set(
          nextBase * bounceScaleX,
          nextBase * bounceScaleY,
          nextBase * bounceScaleX
        );

        const lookYaw = Math.atan2(-x, 5.5) * 0.35 + pointerX * (isHovered ? 0.35 : 0.14);
        const lookPitch = -pointerY * (isHovered ? 0.22 : 0.08);
        char.rotation.y += (lookYaw - char.rotation.y) * 0.12;
        char.rotation.x += (lookPitch - char.rotation.x) * 0.12;

        if (char.userData.sparkleGroup && !reduced) {
          char.userData.sparkleGroup.rotation.y = t * 1.3;
          char.userData.sparkleGroup.rotation.z = Math.sin(t) * 0.18;
        }
      });

      if (!isDragging && Math.abs(orbitVelocity) < 0.002) {
        setActiveHud(frontIdx);
      }

      if (!reduced) {
        motes.forEach((m) => {
          m.position.y = m.userData.baseY + Math.sin(t * m.userData.speed + m.userData.phase) * 0.14;
          m.rotation.y += 0.015;
          m.rotation.x += 0.01;
        });
      }

      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  container.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  container.addEventListener("pointerleave", onPointerLeave);
  draw();

  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    resizeObs?.disconnect();
    window.removeEventListener("resize", resize);
    container.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    container.removeEventListener("pointerleave", onPointerLeave);
    scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) {
        Array.isArray(o.material)
          ? o.material.forEach((m) => m.dispose())
          : o.material.dispose();
      }
    });
    envRT?.dispose();
    renderer.dispose();
    canvas.remove();
    hud.remove();
    if (fallback) fallback.style.display = "";
  };
}
