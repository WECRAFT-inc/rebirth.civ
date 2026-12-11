/* Le Meridian III en 3D : le build réel (assets/meridian*.ship, produit par tools/schem2ship.py)
   ou, à défaut, le modèle de référence Frégate 03. Aucune réaction à la souris en mode vitrine :
   le vaisseau tourne lentement, comme sur une plateforme de présentation. */
import * as THREE from "three";

const cache = {};
const srgb = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };

async function loadShip(url) {
  const r = await fetch(url, { cache: "no-cache" });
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
  for (let i = 0; i < nc; i++) { pal.push([srgb(buf[p]), srgb(buf[p + 1]), srgb(buf[p + 2])]); p += 3; }
  const nq = dv.getUint32(p, true); p += 4;
  const pos = new Float32Array(nq * 12), nor = new Float32Array(nq * 12), col = new Float32Array(nq * 12), idx = new Uint32Array(nq * 6);
  const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (let q = 0; q < nq; q++) {
    const d = u16(), c = u16(), x = u16(), y = u16(), z = u16(), h = u16(), w = u16();
    const ax = d >> 1, plus = (d & 1) === 0;
    let C;
    if (ax === 0) { const X = plus ? x + 1 : x; C = [X, y, z, X, y + h, z, X, y + h, z + w, X, y, z + w]; }
    else if (ax === 1) { const Y = plus ? y + 1 : y; C = [x, Y, z, x + h, Y, z, x + h, Y, z + w, x, Y, z + w]; }
    else { const Z = plus ? z + 1 : z; C = [x, y, Z, x + h, y, Z, x + h, y + w, Z, x, y + w, Z]; }
    const rgb = pal[c] || [0.5, 0.5, 0.5], o = q * 12;
    for (let v = 0; v < 4; v++) {
      pos[o + v * 3] = C[v * 3]; pos[o + v * 3 + 1] = C[v * 3 + 1]; pos[o + v * 3 + 2] = C[v * 3 + 2];
      nor[o + v * 3] = N[d][0]; nor[o + v * 3 + 1] = N[d][1]; nor[o + v * 3 + 2] = N[d][2];
      col[o + v * 3] = rgb[0]; col[o + v * 3 + 1] = rgb[1]; col[o + v * 3 + 2] = rgb[2];
    }
    const b = q * 4, i6 = q * 6;
    if (d === 1 || d === 2 || d === 5) { idx[i6] = b; idx[i6 + 1] = b + 2; idx[i6 + 2] = b + 1; idx[i6 + 3] = b; idx[i6 + 4] = b + 3; idx[i6 + 5] = b + 2; }   // sens des sommets accordé à la normale
    else { idx[i6] = b; idx[i6 + 1] = b + 1; idx[i6 + 2] = b + 2; idx[i6 + 3] = b; idx[i6 + 4] = b + 2; idx[i6 + 5] = b + 3; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.translate(-sx / 2, -sy / 2, -sz / 2);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, side: THREE.FrontSide });
  const grp = new THREE.Group(); grp.add(new THREE.Mesh(g, mat));
  return { object: grp, label: `Build du Meridian III · ${(sx * pas).toLocaleString("fr-FR")} m`, length: sx * pas };
}

async function loadGlb() {
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const loader = new GLTFLoader();
  let gltf;
  try { gltf = await loader.loadAsync("assets/fregate-03.glb"); }
  catch {
    const b64 = (await import("./assets/fregate-03.js")).default;
    gltf = await loader.parseAsync(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer, "");
  }
  gltf.scene.traverse(o => { if (o.isMesh && o.material) o.material.side = THREE.DoubleSide; });
  return { object: gltf.scene, label: "Modèle de référence Frégate 03", length: 0 };
}

function getModel(hd) {
  const key = hd ? "hd" : "sd";
  if (!cache[key]) cache[key] = (hd ? loadShip("assets/meridian-hd.ship").catch(() => loadShip("assets/meridian.ship")) : loadShip("assets/meridian.ship")).catch(() => loadGlb());
  return cache[key];
}

/* opts : interactive (orbite libre), hd, reduced, view, fov, scrollEl (rotation liée au défilement) */
export async function createViewer(el, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  el.append(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(opts.fov || 26, 1, 0.1, 500);
  scene.add(new THREE.HemisphereLight(0xe8eef8, 0x1b2436, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(-5, 10, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd8ff, 0.55); fill.position.set(8, 2, -6); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd9a3, 0.45); rim.position.set(2, -8, -4); scene.add(rim);

  const { object, label } = await getModel(!!opts.hd);
  const ship = object.clone(true);
  const box = new THREE.Box3().setFromObject(ship), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  ship.position.sub(ctr);
  const holder = new THREE.Group(); holder.add(ship); holder.scale.setScalar(10 / Math.max(size.x, size.y, size.z));
  if (size.z > size.x) holder.rotation.y = Math.PI / 2;
  const pivot = new THREE.Group(); pivot.add(holder); scene.add(pivot);

  let controls = null;
  if (opts.interactive) {
    const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
    controls = new OrbitControls(cam, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 3.5; controls.maxDistance = 30; controls.enablePan = false;
    controls.autoRotate = !opts.reduced; controls.autoRotateSpeed = 0.5;
  }
  const VIEWS = { profil: [0, 1.6, 16], trois: [-9.5, 4.6, 11.5], dessus: [0, 16.5, 0.01], proue: [13, 2.5, 3] };
  function setView(name) {
    cam.position.set(...(VIEWS[name] || VIEWS.profil)); cam.lookAt(0, 0, 0);
    if (controls) { controls.target.set(0, 0, 0); controls.update(); }
  }
  setView(opts.view || "profil");

  let run = true, t0 = performance.now(), raf = 0;
  const resize = () => { const r = el.getBoundingClientRect(); renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false); cam.aspect = Math.max(1, r.width) / Math.max(1, r.height); cam.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(el); resize();
  new IntersectionObserver(([e]) => { run = e.isIntersecting; if (run) loop(); }).observe(el);
  function loop() {
    cancelAnimationFrame(raf);
    if (!run) return;
    const t = (performance.now() - t0) / 1000;
    if (controls) controls.update();
    else if (!opts.reduced) {
      const scroll = opts.scrollEl ? Math.min(1, Math.max(0, -opts.scrollEl.getBoundingClientRect().top / innerHeight)) : 0;
      pivot.rotation.y = (opts.baseYaw ?? -0.5) + t * 0.035 + scroll * 0.6;
      pivot.position.y = Math.sin(t * 0.5) * 0.06;
    }
    renderer.render(scene, cam);
    raf = requestAnimationFrame(loop);
  }
  if (opts.reduced && !controls) pivot.rotation.y = opts.baseYaw ?? -0.5;
  loop();
  return { label, setView, setSpin(on) { if (controls) controls.autoRotate = on; } };
}
