// 垣内菜乃花 低多边形 3D 试做
// 单位约等于米，身高 1.66
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const C = {
  hair: 0x34303a,
  hairDark: 0x231f27,
  skin: 0xf8e6df,
  jacket: 0x2f2a2b,
  skirt: 0x2c2829,
  collarWhite: 0xf2edec,
  button: 0x8a7a6c,
  ribbon: 0xf0c060,
  sock: 0xf2edec,
  shoe: 0x231e1e,
  bag: 0xa89282,
  bagDark: 0x8e7a6c,
  metal: 0xb9bcbf,
  glasses: 0xc9cdd2,
  outline: 0x1a1719,
};

// ---------- 渲染器 ----------
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
camera.position.set(0.35, 1.05, 4.4);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.86, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 1.2;
controls.maxDistance = 7;
controls.autoRotate = true;
controls.autoRotateSpeed = 1.2;
controls.update();
controls.addEventListener('start', () => (controls.autoRotate = false));

scene.add(new THREE.HemisphereLight(0xffffff, 0x9aaeb4, 2.0));
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(1.5, 3, 2.5);
scene.add(sun);
const back = new THREE.DirectionalLight(0xdfe8ff, 0.6);
back.position.set(-2, 1, -2);
scene.add(back);

// 三阶色调的卡通渐变
const gradTex = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]), 3, 1);
gradTex.minFilter = gradTex.magFilter = THREE.NearestFilter;
gradTex.needsUpdate = true;

const matCache = {};
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.map && matCache[key]) return matCache[key];
  const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts });
  if (!opts.map) matCache[key] = m;
  return m;
}

// 描边：法线外扩的背面
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { thickness: { value: 0.0045 }, color: { value: new THREE.Color(C.outline) } },
  vertexShader: `uniform float thickness;
    void main(){ vec3 p = position + normal * thickness;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
  fragmentShader: `uniform vec3 color; void main(){ gl_FragColor = vec4(color,1.0); }`,
  side: THREE.BackSide,
});

function mesh(geo, material, { outline = true, parent = root } = {}) {
  const m = new THREE.Mesh(geo, material);
  if (outline) {
    const g2 = geo.clone();
    g2.deleteAttribute('uv');
    const o = new THREE.Mesh(mergeNormals(g2), outlineMat);
    m.add(o);
  }
  parent.add(m);
  return m;
}
// 合并重复顶点的法线，让描边不断开
function mergeNormals(geo) {
  const pos = geo.attributes.position;
  const map = new Map();
  const n = new THREE.Vector3();
  geo.computeVertexNormals();
  const nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
    if (!map.has(k)) map.set(k, new THREE.Vector3());
    map.get(k).add(n.fromBufferAttribute(nor, i));
  }
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
    const v = map.get(k).clone().normalize();
    nor.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}

const UP = new THREE.Vector3(0, 1, 0);
// 两点之间的锥台：a 端半径 ra，b 端半径 rb
function limb(a, b, ra, rb, material, { seg = 6, parent, outline = true, squash = 1 } = {}) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(rb, ra, len, seg, 1);
  if (squash !== 1) geo.scale(1, 1, squash);
  const m = mesh(geo, material, { parent, outline });
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  return m;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const root = new THREE.Group();
scene.add(root);

// ---------- 鞋子与袜子 ----------
function loafer(x) {
  const g = new THREE.BoxGeometry(0.085, 0.055, 0.17, 2, 1, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const t = (pz + 0.085) / 0.17; // 0 后跟 → 1 鞋尖
    if (t > 0.6) px *= 1 - (t - 0.6) * 0.7;
    if (py > 0 && t > 0.5) py -= (t - 0.5) * 0.04;
    if (pz > 0.08) pz -= Math.abs(px) * 0.4;
    p.setXYZ(i, px, py, pz);
  }
  const s = mesh(g, mat(C.shoe));
  s.position.set(x, 0.028, 0.03);
  const sole = mesh(new THREE.BoxGeometry(0.088, 0.012, 0.172), mat(0x141111), { outline: false });
  sole.position.set(x, 0.006, 0.03);
  const strap = mesh(new THREE.BoxGeometry(0.08, 0.012, 0.022), mat(0x3a3333));
  strap.position.set(x, 0.05, 0.06);
  strap.rotation.x = -0.35;
}
loafer(-0.075);
loafer(0.075);

for (const s of [-1, 1]) {
  const x = 0.075 * s;
  limb(V(x, 0.04, 0), V(x, 0.18, 0), 0.034, 0.046, mat(C.sock));
  limb(V(x, 0.18, 0), V(x, 0.34, 0), 0.046, 0.048, mat(C.sock));
  // 袜口螺纹
  const rib = mesh(new THREE.CylinderGeometry(0.051, 0.051, 0.03, 8), mat(0xe2dcda), { outline: false });
  rib.position.set(x, 0.325, 0);
  // 腿
  limb(V(x, 0.33, 0), V(x * 0.95, 0.56, 0), 0.042, 0.047, mat(C.skin));
  limb(V(x * 0.95, 0.56, 0), V(x * 0.9, 0.95, 0), 0.047, 0.062, mat(C.skin));
}

// ---------- 百褶裙 ----------
{
  const seg = 28;
  const g = new THREE.CylinderGeometry(0.13, 0.185, 0.26, seg, 1, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const ang = Math.atan2(p.getX(i), p.getZ(i));
    const idx = Math.round(((ang + Math.PI) / (Math.PI * 2)) * seg);
    const k = idx % 2 === 0 ? 1.0 : (p.getY(i) < 0 ? 1.1 : 1.04);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k * 0.82);
  }
  const sk = mesh(g, mat(C.skirt, { side: THREE.DoubleSide }));
  sk.position.y = 0.89;
}

// ---------- 上身：立领制服 ----------
{
  const g = new THREE.CylinderGeometry(0.135, 0.142, 0.34, 8, 2);
  g.scale(1, 1, 0.68);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // 胸口稍微隆起、腰身稍微收窄
    const y = p.getY(i);
    if (y > -0.05 && y < 0.15 && p.getZ(i) > 0) p.setZ(i, p.getZ(i) * 1.12);
    if (Math.abs(y) < 0.01) p.setX(i, p.getX(i) * 0.9);
  }
  const t = mesh(g, mat(C.jacket));
  t.position.y = 1.15;

  // 肩膀
  for (const s of [-1, 1]) {
    const sh = mesh(new THREE.IcosahedronGeometry(0.06, 0), mat(C.jacket));
    sh.position.set(0.135 * s, 1.29, 0);
    sh.scale.set(1.1, 0.8, 1);
  }
  // 门襟上的纽扣
  for (const y of [1.28, 1.2, 1.12, 1.04]) {
    const b = mesh(new THREE.SphereGeometry(0.009, 6, 4), mat(C.button), { outline: false });
    b.position.set(0, y, 0.118 * (y > 1.1 && y < 1.25 ? 1.06 : 1.0));
  }
  // 门襟线
  const placket = mesh(new THREE.BoxGeometry(0.004, 0.33, 0.004), mat(0x1c1819), { outline: false });
  placket.position.set(0.012, 1.15, 0.116);
  // 胸前口袋
  const pocket = mesh(new THREE.BoxGeometry(0.05, 0.004, 0.004), mat(0x1c1819), { outline: false });
  pocket.position.set(0.075, 1.2, 0.118);
  pocket.rotation.y = 0.35;

  // 立领
  const col = mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.065, 8, 1, true), mat(C.jacket, { side: THREE.DoubleSide }));
  col.position.y = 1.36;
  const rim = mesh(new THREE.TorusGeometry(0.057, 0.0045, 4, 10), mat(C.collarWhite), { outline: false });
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.395;
  for (const s of [-1, 1]) {
    const pin = mesh(new THREE.OctahedronGeometry(0.006, 0), mat(C.metal), { outline: false });
    pin.position.set(0.022 * s, 1.365, 0.06);
  }
  // 脖子
  limb(V(0, 1.33, 0), V(0, 1.45, 0.005), 0.036, 0.034, mat(C.skin), { outline: false });
}

// ---------- 手臂 ----------
const RIGHT = -1; // 她的右手在画面左侧
function arm(s, elbow, wrist, handRot) {
  const sh = V(0.165 * s, 1.29, 0);
  limb(sh, elbow, 0.048, 0.042, mat(C.jacket));
  limb(elbow, wrist, 0.042, 0.04, mat(C.jacket));
  // 袖口
  const cuffDir = new THREE.Vector3().subVectors(wrist, elbow).normalize();
  limb(wrist.clone().addScaledVector(cuffDir, -0.04), wrist, 0.042, 0.043, mat(C.jacket));
  // 手
  const hg = new THREE.BoxGeometry(0.04, 0.085, 0.06, 1, 2, 1);
  const hp = hg.attributes.position;
  for (let i = 0; i < hp.count; i++) if (hp.getY(i) < 0) { hp.setZ(i, hp.getZ(i) * 0.75); hp.setX(i, hp.getX(i) * 0.8); }
  const hand = mesh(hg, mat(C.skin));
  hand.position.copy(wrist).addScaledVector(cuffDir, 0.045);
  hand.quaternion.setFromUnitVectors(UP, cuffDir.clone().negate());
  hand.rotateY(handRot);
  return hand;
}
arm(RIGHT, V(-0.2, 1.04, 0.01), V(-0.215, 0.83, 0.04), 0);
arm(1, V(0.19, 1.04, -0.03), V(0.2, 0.83, -0.06), 0.3);

// ---------- 书包 ----------
{
  const bag = new THREE.Group();
  root.add(bag);
  bag.position.set(-0.27, 0.6, 0.06);
  bag.rotation.y = 0.15;
  const body = mesh(new THREE.BoxGeometry(0.33, 0.24, 0.085), mat(C.bag), { parent: bag });
  // 翻盖
  const flap = mesh(new THREE.BoxGeometry(0.335, 0.14, 0.01), mat(0xb39d8d), { parent: bag });
  flap.position.set(0, 0.05, 0.047);
  // 两条皮带与扣环
  for (const s of [-1, 1]) {
    const strap = mesh(new THREE.BoxGeometry(0.03, 0.245, 0.008), mat(C.bagDark), { parent: bag, outline: false });
    strap.position.set(0.1 * s, 0, 0.053);
    const buckle = mesh(new THREE.TorusGeometry(0.018, 0.0035, 3, 4), mat(C.metal), { parent: bag, outline: false });
    buckle.position.set(0.1 * s, 0.0, 0.058);
    buckle.rotation.z = Math.PI / 4;
  }
  // 提手
  const handle = mesh(new THREE.TorusGeometry(0.045, 0.008, 4, 8, Math.PI), mat(0x8f8a86), { parent: bag });
  handle.position.set(0.06, 0.12, 0);
  // 花纹与兔子挂件（画在贴图上）
  const flower = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.04), new THREE.MeshBasicMaterial({ map: flowerTex(), transparent: true }));
  flower.position.set(0, 0.015, 0.0535);
  bag.add(flower);
  const rabbit = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshBasicMaterial({ map: rabbitTex(), transparent: true, side: THREE.DoubleSide }));
  rabbit.position.set(0.07, -0.045, 0.066);
  rabbit.rotation.z = -0.15;
  bag.add(rabbit);
}

// ---------- 头部 ----------
const head = new THREE.Group();
root.add(head);
head.position.set(0, 1.535, 0.01);
head.rotation.set(0.1, 0, 0.07);
const HR = 0.118;
{
  const g = new THREE.SphereGeometry(HR, 12, 10);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i) * 1.08, z = p.getZ(i);
    if (y < 0) {
      // 下巴收尖
      const t = -y / (HR * 1.08);
      x *= 1 - 0.38 * t * t;
      z *= 1 - 0.15 * t;
      if (z > 0) z += 0.02 * t;
    }
    p.setXYZ(i, x, y, z);
    // 正面平面投影的 UV，脸画在贴图上
    uv.setXY(i, 0.5 + x / 0.27, 0.5 + y / 0.27);
  }
  const face = mesh(g, new THREE.MeshBasicMaterial({ map: faceTex() }), { parent: head });
  // 耳朵
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.IcosahedronGeometry(0.03, 0), mat(C.skin), { parent: head });
    e.position.set(0.112 * s, -0.012, -0.005);
    e.scale.set(0.45, 1, 0.8);
  }
}

// ---------- 头发 ----------
const hairM = mat(C.hair);
{
  // 头顶
  const cap = mesh(new THREE.SphereGeometry(HR * 1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), hairM, { parent: head });
  cap.position.set(0, 0.012, -0.004);
  cap.scale.set(1, 1.08, 1.04);
  // 后脑
  const backH = mesh(new THREE.SphereGeometry(HR * 1.1, 12, 8, Math.PI, Math.PI, 0, Math.PI * 0.78), hairM, { parent: head });
  backH.position.set(0, 0.012, -0.008);
  backH.scale.set(1, 1.08, 1.04);

  // 刘海：一排尖尖的发束
  const bangs = [
    [-0.098, 0.1, -0.035], [-0.068, 0.075, 0.012], [-0.04, 0.08, 0.004], [-0.012, 0.085, -0.008],
    [0.016, 0.078, 0.01], [0.044, 0.08, 0.002], [0.072, 0.072, 0.014], [0.1, 0.1, -0.03],
  ];
  for (const [x, len, tipY] of bangs) {
    const g = new THREE.ConeGeometry(0.024, len, 4);
    g.scale(1, 1, 0.4);
    g.rotateX(Math.PI); // 尖端朝下
    const b = mesh(g, hairM, { parent: head });
    const zFront = Math.sqrt(Math.max(HR * HR * 1.25 - x * x, 0.0001));
    b.position.set(x, tipY + len / 2, zFront * 0.97);
    b.rotation.y = Math.atan2(x, zFront);
    b.rotation.x = -0.12;
    b.rotation.z = -x * 0.8;
  }
  // 鬓角细发
  for (const s of [-1, 1]) {
    const g = new THREE.ConeGeometry(0.014, 0.11, 4);
    g.rotateX(Math.PI);
    const b = mesh(g, hairM, { parent: head });
    b.position.set(0.098 * s, -0.035, 0.05);
    b.rotation.z = 0.08 * s;
  }
  // 呆毛
  {
    const g = new THREE.ConeGeometry(0.008, 0.07, 3);
    const a = mesh(g, hairM, { parent: head });
    a.position.set(0.02, 0.15, -0.01);
    a.rotation.set(-0.5, 0, -0.6);
  }
}

// 双马尾（在世界坐标里，从耳后垂到腰）
for (const s of [-1, 1]) {
  const tie = V(0.1 * s, 1.47, -0.07);
  const pts = [tie, V(0.15 * s, 1.34, -0.045), V(0.19 * s, 1.17, -0.03), V(0.21 * s, 1.02, -0.02), V(0.215 * s, 0.9, -0.01)];
  const radii = [0.022, 0.03, 0.028, 0.02, 0.004];
  for (let i = 0; i < pts.length - 1; i++) limb(pts[i], pts[i + 1], radii[i], radii[i + 1], hairM, { seg: 5, squash: 0.7 });
  // 发梢散开的几缕
  for (const [dx, dz, l] of [[0.03, 0.01, 0.12], [-0.025, 0.015, 0.1], [0.0, -0.02, 0.14]]) {
    const a = pts[3].clone().add(V(0, 0.02, 0));
    limb(a, V(a.x + dx * s, a.y - l, a.z + dz), 0.016, 0.003, hairM, { seg: 4 });
  }
  // 蝴蝶结
  const bow = new THREE.Group();
  root.add(bow);
  bow.position.copy(tie).add(V(0.012 * s, 0, 0.01));
  bow.rotation.y = s * 0.7;
  bow.scale.setScalar(1.3);
  for (const d of [-1, 1]) {
    const g = new THREE.ConeGeometry(0.03, 0.06, 3);
    g.scale(1, 1, 0.3);
    g.rotateZ((d * Math.PI) / 2);
    const w = mesh(g, mat(C.ribbon), { parent: bow });
    w.position.set(-0.03 * d, 0.01, 0);
    w.rotation.z = d * 0.25;
    const tail = mesh(new THREE.BoxGeometry(0.014, 0.06, 0.004), mat(C.ribbon), { parent: bow });
    tail.position.set(0.012 * d, -0.035, 0.002);
    tail.rotation.z = d * 0.3;
  }
  const knot = mesh(new THREE.BoxGeometry(0.018, 0.02, 0.014), mat(0xe0a845), { parent: bow });
}

// ---------- 圆眼镜 ----------
{
  const gm = new THREE.MeshBasicMaterial({ color: C.glasses });
  const g = new THREE.Group();
  head.add(g);
  g.rotation.z = -0.04;
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0022, 4, 18), gm);
    ring.position.set(0.046 * s, -0.016, 0.112);
    ring.rotation.y = 0.18 * s;
    g.add(ring);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.11, 3), gm);
    arm.position.set(0.1 * s, -0.008, 0.055);
    arm.rotation.set(Math.PI / 2, 0, 0);
    arm.rotation.z = 0;
    arm.rotation.y = 0.25 * s;
    g.add(arm);
    // 镜片反光
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.031, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 }));
    lens.position.copy(ring.position);
    lens.rotation.y = ring.rotation.y;
    g.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.034, 3), gm);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, -0.008, 0.12);
  g.add(bridge);
}

// 地面影子
{
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(20,30,34,0.35)');
  gr.addColorStop(1, 'rgba(20,30,34,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 128, 128);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.001;
  root.add(sh);
}

// ---------- 贴图 ----------
function faceTex() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#f8e6df';
  g.fillRect(0, 0, S, S);
  // 世界坐标 (x,y) → 画布像素；贴图覆盖 ±0.135
  const px = (x) => (0.5 + x / 0.27) * S;
  const py = (y) => (0.5 - y / 0.27) * S;
  // 腮红
  for (const s of [-1, 1]) {
    const gr = g.createRadialGradient(px(0.062 * s), py(-0.042), 0, px(0.062 * s), py(-0.042), 34);
    gr.addColorStop(0, 'rgba(240,160,160,0.45)');
    gr.addColorStop(1, 'rgba(240,160,160,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
  }
  // 鼻尖的小红点
  g.fillStyle = 'rgba(232,150,150,0.8)';
  g.beginPath();
  g.ellipse(px(0), py(-0.04), 9, 8, 0, 0, Math.PI * 2);
  g.fill();
  // 眼睛：半眯的温和眼神
  for (const s of [-1, 1]) {
    const cx = px(0.045 * s), cy = py(-0.016);
    const w = 54, h = 44;
    g.save();
    g.beginPath();
    g.moveTo(cx - w, cy + 2);
    g.quadraticCurveTo(cx, cy - h * 0.55, cx + w, cy - 2 * s * -1);
    g.quadraticCurveTo(cx, cy + h * 0.95, cx - w, cy + 2);
    g.closePath();
    g.fillStyle = '#ffffff';
    g.fill();
    g.clip();
    // 虹膜
    const ig = g.createLinearGradient(0, cy - h, 0, cy + h);
    ig.addColorStop(0, '#3e4a3f');
    ig.addColorStop(1, '#8a9a84');
    g.fillStyle = ig;
    g.beginPath();
    g.ellipse(cx + 3 * -s, cy + 7, 31, 37, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2a302b';
    g.beginPath();
    g.ellipse(cx + 3 * -s, cy + 6, 13, 17, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath();
    g.ellipse(cx - 8 * s + 3 * -s, cy - 4, 6, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
    // 上眼睑
    g.strokeStyle = '#231d22';
    g.lineCap = 'round';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(cx - w * 1.05 * s, cy + 6 * (s > 0 ? 1 : 0.2));
    g.quadraticCurveTo(cx - 2 * s, cy - h * 0.6, cx + w * 1.08 * s, cy + (s > 0 ? -2 : 6));
    g.stroke();
    // 眼尾睫毛
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(cx + w * 1.0 * s, cy - 2);
    g.lineTo(cx + w * 1.3 * s, cy - 12);
    g.stroke();
    // 下眼睑
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(80,60,60,0.7)';
    g.beginPath();
    g.moveTo(cx - w * 0.5, cy + h * 0.72);
    g.quadraticCurveTo(cx, cy + h * 0.82, cx + w * 0.5, cy + h * 0.72);
    g.stroke();
  }
  // 嘴巴：浅浅的微笑
  g.strokeStyle = '#6b4246';
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(px(-0.017), py(-0.068));
  g.quadraticCurveTo(px(0), py(-0.077), px(0.017), py(-0.066));
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function flowerTex() {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 80;
  const g = c.getContext('2d');
  g.fillStyle = '#f3cf8f';
  g.translate(110, 40);
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i * Math.PI) / 4);
    g.beginPath();
    g.ellipse(0, -16, 6, 15, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(52 * s, 0, 20, 7, 0.3 * s, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(86 * s, 0, 12, 5, -0.3 * s, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function rabbitTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#f2a5ad';
  g.strokeStyle = '#d9808b';
  g.lineWidth = 3;
  const blob = (x, y, rx, ry, r = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); g.fill(); g.stroke(); };
  blob(58, 42, 13, 32, -0.15);
  blob(98, 42, 13, 32, 0.15);
  blob(80, 102, 50, 42);
  g.fillStyle = '#4a3436';
  g.fillRect(62, 96, 4, 12);
  g.fillRect(94, 96, 4, 12);
  g.strokeStyle = '#4a3436';
  g.beginPath();
  g.moveTo(72, 116);
  g.lineTo(76, 112);
  g.lineTo(80, 116);
  g.lineTo(84, 112);
  g.lineTo(88, 116);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- 循环 ----------
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
window.__face = () => { controls.autoRotate = false; controls.target.set(0, 1.5, 0); camera.position.set(0.0, 1.52, 1.0); controls.update(); };
window.__setView = (az) => {
  controls.autoRotate = false;
  const d = camera.position.distanceTo(controls.target);
  camera.position.set(Math.sin(az) * d, camera.position.y, Math.cos(az) * d);
  controls.update();
};
