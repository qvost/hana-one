import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { editions, type Edition } from "./state";

const tau = Math.PI * 2;
function rounded(w: number, h: number, r: number) {
  const path = new T.Shape();
  const x = w / 2 - r,
    y = h / 2 - r;
  path.moveTo(x + r, -y);
  path.lineTo(x + r, y);
  path.absarc(x, y, r, 0, tau / 4);
  path.lineTo(-x, y + r);
  path.absarc(-x, y, r, tau / 4, tau / 2);
  path.lineTo(-x - r, -y);
  path.absarc(-x, -y, r, tau / 2, tau * 0.75);
  path.lineTo(x, -y - r);
  path.absarc(x, -y, r, tau * 0.75, tau);
  return path;
}
function petalShape() {
  const p = new T.Shape();
  p.moveTo(-1, 12);
  p.bezierCurveTo(-26, 29, -52, 55, -50, 90);
  p.bezierCurveTo(-48, 121, -29, 149, -7, 155);
  p.lineTo(0, 142);
  p.lineTo(9, 155);
  p.bezierCurveTo(33, 147, 49, 118, 48, 89);
  p.bezierCurveTo(47, 55, 22, 27, 5, 12);
  p.bezierCurveTo(3, 9, 1, 9, -1, 12);
  return p;
}
function cast(path: T.Shape, depth: number, bevel: number) {
  const geometry = new T.ExtrudeGeometry(path, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 8,
    curveSegments: 16,
  });
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  const solid = mergeVertices(geometry, 0.001);
  solid.computeVertexNormals();
  geometry.dispose();
  return solid;
}
function texture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
// A studio reflection for a glazed surface, sampled by the view-space normal.
function glaze(edition: Edition) {
  const finish = editions[edition];
  return texture(256, 256, (c) => {
    const field = c.createLinearGradient(0, 10, 216, 214);
    field.addColorStop(0, "white");
    field.addColorStop(0.28, finish.light);
    field.addColorStop(0.51, finish.body);
    field.addColorStop(0.9, finish.shade);
    field.addColorStop(1, finish.light);
    c.fillStyle = field;
    c.fillRect(0, 0, 256, 256);
    const rim = c.createRadialGradient(128, 128, 74, 128, 128, 129);
    rim.addColorStop(0, "#40042100");
    rim.addColorStop(0.83, "#35001438");
    rim.addColorStop(1, "#fff3e7ba");
    c.fillStyle = rim;
    c.fillRect(0, 0, 256, 256);
    c.translate(39, 73);
    c.rotate(0.59);
    for (const [x, y, r, s, alpha] of [
      [0, 0, 5, 60, 0.95],
      [38, -39, 15, 96, 0.52],
      [168, 4, 8, 54, 0.38],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(r, s);
      const glow = c.createRadialGradient(0, 0, 0.01, 0, 0, 1);
      glow.addColorStop(0, "white");
      glow.addColorStop(1, "#ffffff00");
      c.globalAlpha = alpha;
      c.fillStyle = glow;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
  });
}
function perforations() {
  const tex = texture(64, 64, (c) => {
    c.fillStyle = "white";
    c.fillRect(0, 0, 64, 64);
    for (const v of [16, 48]) {
      c.beginPath();
      c.arc(v, v + 3, 11, 0, tau);
      c.fillStyle = "#fff";
      c.fill();
      c.beginPath();
      c.arc(v, v, 11, 0, tau);
      c.fillStyle = "#352432";
      c.fill();
    }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(1 / 5.15, 1 / 4.45);
  tex.anisotropy = 4;
  return tex;
}
function inscribe(text: string) {
  return texture(512, 128, (c) => {
    c.font = "500 84px sans-serif";
    c.textAlign = "center";
    c.fillStyle = "white";
    c.fillText(text, 256, 94);
  });
}

export function buildSpeaker() {
  const scene = new T.Scene(),
    root = new T.Group(),
    cover = new T.Group(),
    housing = new T.Group(),
    driver = new T.Group(),
    coil = new T.Group();
  scene.add(root);
  root.add(cover, driver, coil, housing);
  const light = new T.DirectionalLight(0xfff6f2, 2.1);
  light.position.set(-4, 7, 5);
  const bounce = new T.DirectionalLight(0xffcfc9, 1.7);
  bounce.position.set(3, 2, -6);
  scene.add(light, bounce, new T.HemisphereLight(0xfff3ee, 0xf2c7d4, 1.65));
  const caps = {
    sakura: glaze("sakura"),
    chalk: glaze("chalk"),
    dusk: glaze("dusk"),
  };
  const ceramic = new T.MeshMatcapMaterial({ matcap: caps.sakura });
  const metal = new T.MeshPhongMaterial({
    color: 0xe2b78c,
    shininess: 48,
    specular: 0xffebcc,
  });
  const dark = new T.MeshPhongMaterial({
    color: 0x39202c,
    shininess: 20,
    specular: 0x452234,
  });
  const inset = new T.MeshPhongMaterial({
    color: 0x59283b,
    shininess: 22,
    specular: 0x32111c,
  });
  const rubber = new T.MeshPhongMaterial({
    color: 0x241c25,
    shininess: 12,
    specular: 0x2c1f2b,
  });
  const rose = new T.MeshPhongMaterial({
    color: 0xb76150,
    specular: 0xffbb95,
    shininess: 36,
  });
  const led = new T.MeshBasicMaterial({ color: 0xffdea2 });
  const fabric = perforations();
  function part(
    parent: T.Group,
    geometry: T.BufferGeometry,
    material: T.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function repeat(
    parent: T.Group,
    geometry: T.BufferGeometry,
    material: T.Material,
    count: number,
    at: (index: number) => [number, number, number],
  ) {
    const copies = new T.InstancedMesh(geometry, material, count);
    const matrix = new T.Matrix4();
    for (let i = 0; i < count; i++)
      copies.setMatrixAt(i, matrix.makeTranslation(...at(i)));
    parent.add(copies);
  }
  function disc(
    parent: T.Group,
    r: number,
    d: number,
    z: number,
    mat: T.Material,
  ) {
    const m = part(parent, new T.CylinderGeometry(r, r, d, 80), mat, 0, 0, z);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function band(
    parent: T.Group,
    r: number,
    d: number,
    z: number,
    mat: T.Material,
  ) {
    return part(parent, new T.TorusGeometry(r, d, 12, 80), mat, 0, 0, z);
  }
  part(housing, cast(rounded(300, 408, 113), 92, 29), ceramic, 0, 0, -59);
  part(housing, cast(rounded(322, 430, 124), 4, 12), inset, 0, 0, 58);
  const panel = cast(rounded(330, 438, 127), 8, 14);
  const pos = panel.getAttribute("position"),
    norm = panel.getAttribute("normal");
  // A slight convexity catches the softbox across the otherwise flat face.
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) < 7) continue;
    const n = new T.Vector3(
      norm.getX(i) + pos.getX(i) * 0.00165,
      norm.getY(i) + pos.getY(i) * 0.0014,
      norm.getZ(i),
    ).normalize();
    norm.setXYZ(i, n.x, n.y, n.z);
  }
  part(cover, panel, ceramic, 0, 0, 85);
  // Recessed sockets and anodized dial.
  for (const sign of [-1, 1]) {
    part(
      housing,
      new T.CylinderGeometry(18, 16, 75, 40),
      metal,
      sign * 99,
      -224,
      22,
    );
    part(
      housing,
      new T.CylinderGeometry(16, 16, 5, 40),
      rubber,
      sign * 99,
      -261,
      22,
    );
  }
  part(housing, new T.CylinderGeometry(32, 33, 7, 64), inset, 0, 235, -13);
  const dial = new T.Group();
  dial.position.set(0, 249, -13);
  housing.add(dial);
  part(dial, new T.CylinderGeometry(28, 28, 23, 72), metal);
  part(dial, new T.CylinderGeometry(26, 28, 2, 72), metal, 0, 12, 0);
  part(dial, new T.BoxGeometry(2, 1, 15), dark, 0, 13, 18);
  const ridgeGeometry = new T.CylinderGeometry(0.72, 0.72, 19, 5);
  repeat(dial, ridgeGeometry, metal, 64, (i) => [
    28 * Math.cos((tau * i) / 64),
    0,
    28 * Math.sin((tau * i) / 64),
  ]);
  const brand = new T.MeshBasicMaterial({
    transparent: true,
    map: inscribe("h a n a"),
    opacity: 0.84,
  });
  part(cover, new T.PlaneGeometry(85, 21), brand, 0, -184, 107.4);
  part(cover, new T.SphereGeometry(4, 20, 14), led, 0, -148, 107);
  part(cover, new T.SphereGeometry(6, 32, 16), metal, 0, 0, 107);
  const shape = petalShape(),
    rim = cast(shape, 1, 2),
    face = new T.ShapeGeometry(shape, 24);
  const petals = Array.from({ length: 5 }, (_, i) => {
    const piece = new T.Group();
    cover.add(piece);
    piece.rotation.z = (-i * tau) / 5;
    piece.scale.x = 0.89;
    const grille = new T.MeshPhongMaterial({
      map: fabric,
      color: 0x902d52,
      specular: 0x4e2734,
      shininess: 27,
    });
    part(piece, rim, inset, 0, 0, 107);
    part(piece, face, grille, 0, 0, 110.2);
    return { piece, grille };
  });
  const vent = new T.MeshPhongMaterial({ map: fabric });
  const rear = new T.Shape();
  rear.absarc(0, 0, 105, 0, tau);
  part(housing, new T.ShapeGeometry(rear, 52), vent, 0, 0, -88.2).rotation.y =
    Math.PI;
  band(housing, 106, 3, -88, metal);
  part(housing, new T.PlaneGeometry(90, 22), brand, 0, 151, -88.5).rotation.y =
    Math.PI;
  part(housing, cast(rounded(49, 17, 8), 2, 1), metal, 0, -161, -91);
  part(housing, cast(rounded(41, 11, 5), 3, 1), rubber, 0, -161, -92);
  part(housing, new T.BoxGeometry(28, 2, 2), metal, 0, -161, -94);
  repeat(housing, new T.SphereGeometry(5, 20, 12), metal, 4, (i) => [
    i % 2 ? 121 : -121,
    i < 2 ? -125 : 125,
    -87,
  ]);
  // The driver and voice coil sit behind the faceplate until it opens.
  disc(housing, 138, 12, 69, dark);
  disc(housing, 120, 13, 71, rubber);
  band(housing, 129, 4, 76, metal);
  disc(coil, 69, 34, 48, dark);
  repeat(coil, new T.TorusGeometry(69, 2.5, 10, 80), rose, 9, (i) => [
    0,
    0,
    31 + i * 4.4,
  ]);
  disc(coil, 62, 6, 66, metal);
  disc(driver, 137, 13, 56, dark);
  band(driver, 129, 6, 64, metal);
  band(driver, 110, 14, 65, rubber);
  const cone = new T.LatheGeometry(
    [new T.Vector2(0, 37), new T.Vector2(42, 39), new T.Vector2(100, 72)],
    72,
  );
  const coneMat = new T.MeshPhongMaterial({
    color: 0x743146,
    side: T.DoubleSide,
  });
  part(driver, cone, coneMat).rotation.x = Math.PI / 2;
  const dome = part(driver, new T.SphereGeometry(48, 56, 32), metal, 0, 0, 49);
  dome.scale.z = 0.64;
  repeat(driver, new T.SphereGeometry(3, 12, 10), rubber, 8, (i) => [
    129 * Math.cos((tau * i) / 8),
    129 * Math.sin((tau * i) / 8),
    69,
  ]);
  for (const z of [67, 78]) band(driver, 95, 2, z, rose);
  const resources = new Set<
    T.Material | T.BufferGeometry | T.Texture | T.InstancedMesh
  >([...Object.values(caps), fabric, brand.map!]);
  root.traverse((m) => {
    if (m instanceof T.Mesh) {
      if (m instanceof T.InstancedMesh) resources.add(m);
      resources.add(m.geometry);
      resources.add(m.material);
    }
  });
  function finish(edition: Edition) {
    ceramic.matcap = caps[edition];
    const colors = editions[edition];
    inset.color.set(colors.shade).multiplyScalar(0.57);
    led.color.set(colors.led);
    brand.color.set(edition === "dusk" ? "#f1cdbc" : colors.grille);
    vent.color.set(colors.grille);
    for (const { grille } of petals)
      grille.color.set(colors.grille).multiplyScalar(1.18);
  }
  function expand(t: number) {
    driver.visible = coil.visible = t > 0.001;
    cover.position.z = t * 244;
    driver.position.z = t * 120;
    coil.position.z = -t * 35;
    housing.position.z = -t * 244;
  }
  return {
    scene,
    root,
    cover,
    petals,
    dial,
    finish,
    expand,
    dispose() {
      for (const resource of resources) resource.dispose();
    },
  };
}
