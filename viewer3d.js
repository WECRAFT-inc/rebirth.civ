/* Vaisseau en 3D : le build réel (assets/meridian.ship, produit par tools/schem2ship.py)
   ou, à défaut, le modèle de référence Frégate 03 (assets/fregate-03.glb). */
import * as THREE from "three";

let modelPromise = null;

async function loadShip() {
  const r = await fetch("assets/meridian.ship", { cache: "no-cache" });
  if (!r.ok) throw new Error("pas de build");
  let buf = new Uint8Array(await r.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) {
    const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
    buf = new Uint8Array(await new Response(ds).arrayBuffer());
  }
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (String.fromCharCode(buf[0], buf[1], buf[2], buf[3]) !== "RBSH") throw new Error("format inconnu");
  let p = 4;
  const u16 = () => { const v = dv.getUint16(p, true); p += 2; return v; };
  u16(); const pas = u16(), sx = u16(), sy = u16(), sz = u16(), nc = u16();
  const pal = [];
  for (let i = 0; i < nc; i++) { pal.push([buf[p] / 255, buf[p + 1] / 255, buf[p + 2] / 255]); p += 3; }
  const nq = dv.getUint32(p, true); p += 4;
  const pos = new Float32Array(nq * 12), nor = new Float32Array(nq * 12), col = new Float32Array(nq * 12), idx = new Uint32Array(nq * 6);
  const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const shade = [0.92, 0.82, 1.0, 0.62, 0.88, 0.76];
  for (let q = 0; q < nq; q++) {
    const d = u16(), c = u16(), x = u16(), y = u16(), z = u16(), h = u16(), w = u16();
    const ax = d >> 1, plus = (d & 1) === 0;
    let corners;
    if (ax === 0) { const X = plus ? x + 1 : x; corners = [[X, y, z], [X, y + h, z], [X, y + h, z + w], [X, y, z + w]]; }
    else if (ax === 1) { const Y = plus ? y + 1 : y; corners = [[x, Y, z], [x + h, Y, z], [x + h, Y, z + w], [x, Y, z + w]]; }
    else { const Z = plus ? z + 1 : z; corners = [[x, y, Z], [x + h, y, Z], [x + h, y + w, Z], [x, y + w, Z]]; }
    const k = shade[d], rgb = pal[c] || [0.6, 0.6, 0.6];
    for (let v = 0; v < 4; v++) {
      const o = (q * 4 + v) * 3;
      pos[o] = corners[v][0]; pos[o + 1] = corners[v][1]; pos[o + 2] = corners[v][2];
      nor[o] = N[d][0]; nor[o + 1] = N[d][1]; nor[o + 2] = N[d][2];
      col[o] = rgb[0] * k; col[o + 1] = rgb[1] * k; col[o + 2] = rgb[2] * k;
    }
    const b = q * 4, i6 = q * 6;
    idx[i6] = b; idx[i6 + 1] = b + 1; idx[i6 + 2] = b + 2; idx[i6 + 3] = b; idx[i6 + 4] = b + 2; idx[i6 + 5] = b + 3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.translate(-sx / 2, -sy / 2, -sz / 2);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.12, side: THREE.DoubleSide }));
  const grp = new THREE.Group(); grp.add(m);
  return { object: grp, label: `Build Meridian · ${sx * pas} blocs de long` };
}

async function loadGlb() {
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const loader = new GLTFLoader();
  let gltf;
  try { gltf = await loader.loadAsync("assets/fregate-03.glb"); }
  catch {   // aperçu hébergé sans .glb : modèle embarqué en base64
    const b64 = (await import("./assets/fregate-03.js")).default;
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    gltf = await loader.parseAsync(bin.buffer, "");
  }
  const obj = gltf.scene;
  obj.traverse(o => { if (o.isMesh && o.material) { o.material.side = THREE.DoubleSide; } });
  return { object: obj, label: "Modèle de référence Frégate 03" };
}

function getModel() {
  if (!modelPromise) modelPromise = loadShip().catch(() => loadGlb());
  return modelPromise;
}

export async function createViewer(el, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  el.append(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(opts.fov || 28, 1, 0.1, 500);
  scene.add(new THREE.HemisphereLight(0xcfe2ff, 0x2a1c10, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-6, 9, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc784, 2.2); rim.position.set(6, -5, -8); scene.add(rim);
  const cy = new THREE.DirectionalLight(0x7fe3ff, 0.9); cy.position.set(10, 2, 4); scene.add(cy);

  const { object, label } = await getModel();
  const ship = object.clone(true);
  const box = new THREE.Box3().setFromObject(ship), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const L = Math.max(size.x, size.y, size.z);
  ship.position.sub(ctr); const s = 10 / L; const holder = new THREE.Group(); holder.add(ship); holder.scale.setScalar(s);
  // le grand axe du vaisseau en x
  if (size.z > size.x) holder.rotation.y = Math.PI / 2;
  const pivot = new THREE.Group(); pivot.add(holder); scene.add(pivot);
  if (opts.tilt != null) pivot.rotation.z = opts.tilt;

  let controls = null;
  if (opts.interactive) {
    const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
    controls = new OrbitControls(cam, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 4; controls.maxDistance = 30; controls.enablePan = false;
    controls.autoRotate = !opts.reduced; controls.autoRotateSpeed = 0.6;
  }
  const VIEWS = { profil: [0, 1.2, 16.5], trois: [-10, 5.5, 11.5], dessus: [0, 16, 0.01] };
  function setView(name) {
    const v = VIEWS[name] || VIEWS.profil;
    cam.position.set(...v); cam.lookAt(0, 0, 0);
    if (controls) { controls.target.set(0, 0, 0); controls.update(); }
  }
  setView(opts.view || "profil");
  if (opts.offset) cam.setViewOffset(1, 1, 0, 0, 1, 1);

  let w = 0, h = 0, mx = 0, my = 0, run = true, t0 = performance.now();
  function size_() {
    const r = el.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size_); ro.observe(el); size_();
  if (!opts.interactive) addEventListener("pointermove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  const io = new IntersectionObserver(([e]) => { run = e.isIntersecting; if (run) loop(); }, { threshold: 0 });
  io.observe(el);
  let raf = 0;
  function loop() {
    cancelAnimationFrame(raf);
    if (!run) return;
    const t = (performance.now() - t0) / 1000;
    if (controls) controls.update();
    else if (!opts.reduced) {
      pivot.rotation.y = -0.55 + Math.sin(t * 0.12) * 0.32 + mx * 0.25;
      pivot.rotation.x = 0.12 + my * 0.12;
      pivot.position.y = Math.sin(t * 0.6) * 0.08;
    }
    renderer.render(scene, cam);
    raf = requestAnimationFrame(loop);
  }
  if (opts.reduced && !controls) { pivot.rotation.y = -0.55; pivot.rotation.x = 0.12; }
  loop();
  return {
    label, setView,
    setSpin(on) { if (controls) controls.autoRotate = on; },
    canvas: renderer.domElement,
  };
}
