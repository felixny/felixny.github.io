import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bridgeHeight, crossing } from "./mapleReplay";

// Dimensions are shared with the replay profile. Static scenery is batched by material.
export function createMapleModel(
  wood: T.MeshStandardMaterial,
  groundMap: T.Texture,
  stoneMap: T.Texture,
) {
  const group = new T.Group(),
    scenery = new T.Group();
  let seed = 817;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const surface = (color: string, roughness = 0.88, metalness = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const rock = new T.MeshStandardMaterial({ map: stoneMap, roughness: 0.92 }),
    shale = new T.MeshStandardMaterial({
      map: stoneMap,
      color: "#aaa398",
      roughness: 0.81,
    }),
    grass = surface("#80814c");
  const bark = surface("#54463a"),
    rope = surface("#ad8c59"),
    brass = surface("#ba945e", 0.33, 0.62);
  const plank = surface("#986e49"),
    dark = surface("#333533");
  const geoBox = new T.BoxGeometry(1, 1, 1),
    stone = new T.IcosahedronGeometry(1, 0);
  function shape(
    parent: T.Object3D,
    geometry: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    const obj = new T.Mesh(geometry, material);
    obj.position.set(x, y, z);
    obj.scale.set(sx, sy, sz);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  function rod(
    parent: T.Object3D,
    a: T.Vector3,
    b: T.Vector3,
    r: number,
    mat: T.Material,
    top = r,
  ) {
    const d = b.clone().sub(a);
    const mesh = shape(
      parent,
      new T.CylinderGeometry(top, r, d.length(), 7),
      mat,
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      (a.z + b.z) / 2,
    );
    mesh.quaternion.setFromUnitVectors(vec(0, 1, 0), d.normalize());
    return mesh;
  }
  shape(
    scenery,
    new RoundedBoxGeometry(2.12, 0.115, 0.91, 3, 0.034),
    wood,
    0,
    0.058,
    0,
  );
  shape(
    scenery,
    new RoundedBoxGeometry(2.095, 0.012, 0.89, 2, 0.006),
    brass,
    0,
    0.113,
    0,
  );

  // Broken strata rise from the stream bed. The trail stays level where the boots land.
  const moss = new T.MeshStandardMaterial({
    map: groundMap,
    vertexColors: true,
    roughness: 0.96,
    side: T.DoubleSide,
  });
  const cliff = new T.MeshStandardMaterial({
    map: stoneMap,
    bumpMap: stoneMap,
    bumpScale: 0.009,
    vertexColors: true,
    roughness: 0.84,
    side: T.DoubleSide,
  });
  function bank(lo: number, hi: number, h: number) {
    const nx = 12,
      nz = 12,
      points: number[] = [],
      colors: number[] = [],
      uv: number[] = [];
    let side = false;
    const palette = new T.Color();
    const grid: T.Vector3[][] = [];
    for (let j = 0; j <= nz; j++) {
      const z = -0.42 + (0.84 * j) / nz;
      grid[j] = [];
      for (let i = 0; i <= nx; i++) {
        const fade = Math.min(1, Math.max(0, Math.abs(z - 0.105) - 0.032) * 4);
        const edge = i === 0 || i === nx;
        const x =
          lo +
          ((hi - lo) * i) / nx +
          (random() - 0.5) * (edge ? 0.09 : 0.019) * fade;
        grid[j].push(vec(x, h + (random() - 0.4) * 0.034 * fade, z));
      }
    }
    function triangle(a: T.Vector3, b: T.Vector3, c: T.Vector3, tint: string) {
      palette.set(tint).multiplyScalar(0.94 + random() * 0.09);
      for (const v of [a, b, c]) {
        points.push(v.x, v.y, v.z);
        colors.push(palette.r, palette.g, palette.b);
        uv.push(
          side ? (v.x + v.z) * 2.4 : v.x * 2.4,
          side ? v.y * 3.1 : v.z * 2.4,
        );
      }
    }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = grid[j][i],
          b = grid[j][i + 1],
          c = grid[j + 1][i],
          d = grid[j + 1][i + 1];
        const trail = Math.abs((a.z + c.z) / 2 - 0.105) < 0.09;
        triangle(a, c, b, trail ? "#fae2b8" : "#b7c29a");
        triangle(b, c, d, trail ? "#f5deb6" : "#bdc5a2");
      }
    const topCount = points.length / 3;
    side = true;
    const outline = [
      ...grid[0],
      ...grid.slice(1).map((row) => row[nx]),
      ...grid[nz].slice(0, nx).reverse(),
      ...grid
        .slice(1, nz)
        .reverse()
        .map((row) => row[0]),
    ];
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i],
        b = outline[(i + 1) % outline.length];
      const ma = vec(a.x * 0.993, (a.y + 0.115) / 2, a.z * 0.95),
        mb = vec(b.x * 0.993, (b.y + 0.115) / 2, b.z * 0.95);
      const ba = vec(a.x, 0.115, a.z),
        bb = vec(b.x, 0.115, b.z);
      triangle(a, b, ma, "#dfd9cc");
      triangle(ma, b, mb, "#c9c6b8");
      triangle(ma, mb, ba, "#aeb8ac");
      triangle(ba, mb, bb, "#b6b6ad");
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.addGroup(0, topCount, 0);
    geo.addGroup(topCount, points.length / 3 - topCount, 1);
    const terrain = new T.Mesh(geo, [moss, cliff]);
    terrain.castShadow = terrain.receiveShadow = true;
    group.add(terrain);
  }
  bank(-1.02, -0.32, 0.25);
  bank(0.16, 0.32, 0.255);
  bank(0.54, 1.02, 0.34);
  const normalBytes = new Uint8Array(128 * 128 * 4);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const k = (y * 128 + x) * 4,
        u = (x * Math.PI) / 64,
        v = (y * Math.PI) / 64;
      normalBytes[k] =
        128 +
        32 * Math.cos(u * 3 + v * 6 + Math.sin(u * 2)) +
        18 * Math.sin(u * 8 - v * 3);
      normalBytes[k + 1] =
        128 +
        48 * Math.cos(v * 9 + Math.sin(u * 3)) +
        13 * Math.sin(u * 2 + v * 11);
      normalBytes[k + 2] = 235;
      normalBytes[k + 3] = 255;
    }
  const waterNormal = new T.DataTexture(normalBytes, 128, 128, T.RGBAFormat);
  waterNormal.wrapS = waterNormal.wrapT = T.RepeatWrapping;
  waterNormal.repeat.set(2.4, 1.1);
  waterNormal.magFilter = waterNormal.minFilter = T.LinearFilter;
  waterNormal.needsUpdate = true;
  const water = new T.MeshPhysicalMaterial({
    color: "#294a46",
    roughness: 0.19,
    metalness: 0.22,
    clearcoat: 0.85,
    normalMap: waterNormal,
    normalScale: new T.Vector2(0.6, 0.6),
  });
  const stream = shape(
    group,
    new T.PlaneGeometry(2.025, 0.83),
    water,
    0,
    0.14,
    0,
  );
  stream.rotation.x = -Math.PI / 2;
  stream.castShadow = false;
  const rippleMat = surface("#789388", 0.42);
  const ripples = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 3),
    rippleMat,
    27,
  );
  const scratch = new T.Object3D();
  const waveStarts = Array.from({ length: 27 }, (_, i) => ({
    x: i % 3 === 0 ? 0.35 + random() * 0.16 : -0.29 + random() * 0.42,
    z: random(),
    w: 0.006 + random() * 0.013,
  }));
  group.add(ripples);
  for (let i = 0; i < 82; i++) {
    const x = random() * 1.99 - 0.995,
      z = random() * 0.8 - 0.4;
    const h =
      x < -0.32
        ? 0.25
        : x > 0.54
          ? 0.34
          : x >= 0.16 && x < 0.32
            ? 0.255
            : 0.138;
    if (Math.abs(z - 0.105) < 0.09 && h > 0.14) continue;
    const r = 0.01 + random() * 0.033;
    const pebble = shape(
      scenery,
      stone,
      i % 4 === 0 ? grass : i % 2 === 0 ? rock : shale,
      x,
      h,
      z,
      r * 1.6,
      r * 0.58,
      r,
    );
    pebble.rotation.y = random() * 6;
  }
  const boards = new T.InstancedMesh(geoBox, plank, 16);
  boards.castShadow = boards.receiveShadow = true;
  group.add(boards);
  const skew = Array.from({ length: 16 }, () => (random() - 0.5) * 0.08);
  for (const z of [0.014, 0.196]) {
    for (const x of [-0.33, 0.17])
      rod(scenery, vec(x, 0.21, z), vec(x, 0.376, z), 0.009, bark);
    const route = Array.from({ length: 13 }, (_, i) =>
      vec(
        -0.33 + (0.5 * i) / 12,
        0.371 - 0.047 * Math.sin((Math.PI * i) / 12),
        z,
      ),
    );
    shape(
      scenery,
      new T.TubeGeometry(new T.CatmullRomCurve3(route), 20, 0.0045, 5, false),
      rope,
      0,
      0,
      0,
    );
    for (let i = 1; i < 8; i++) {
      const u = i / 8;
      rod(
        scenery,
        vec(-0.32 + 0.48 * u, bridgeHeight(u), z),
        vec(-0.32 + 0.48 * u, 0.371 - 0.047 * Math.sin(Math.PI * u), z),
        0.0026,
        rope,
      );
    }
  }

  // Cut-leaf silhouettes let light through the crowns, including at the closest camera angle.
  const leafShape = new T.Shape();
  [
    [0, -0.65],
    [0.12, -0.29],
    [0.55, -0.32],
    [0.39, -0.08],
    [0.74, 0.17],
    [0.43, 0.19],
    [0.5, 0.51],
    [0.18, 0.31],
    [0, 0.86],
    [-0.2, 0.3],
    [-0.49, 0.52],
    [-0.43, 0.19],
    [-0.74, 0.16],
    [-0.39, -0.07],
    [-0.55, -0.31],
    [-0.12, -0.28],
  ].forEach(([x, y], i) =>
    i ? leafShape.lineTo(x, y) : leafShape.moveTo(x, y),
  );
  leafShape.closePath();
  const leafGeo = new T.ShapeGeometry(leafShape);
  const leafPos = leafGeo.getAttribute("position");
  const shades: number[] = [];
  for (let i = 0; i < leafPos.count; i++) {
    const x = leafPos.getX(i),
      y = leafPos.getY(i);
    leafPos.setZ(i, Math.abs(x) * 0.21 - y * y * 0.13);
    const tint = 0.72 + 0.19 * y + 0.08 * x;
    shades.push(tint + 0.06, tint, tint - 0.04);
  }
  leafGeo.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  leafGeo.computeVertexNormals();
  const leafMaterial = new T.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: 0.85,
    side: T.DoubleSide,
  });
  const leafCount = 1840,
    leaves = new T.InstancedMesh(leafGeo, leafMaterial, leafCount);
  const autumn = [
    "#af4230",
    "#d26a30",
    "#a73523",
    "#d78a3a",
    "#81533b",
    "#b95825",
  ];
  let n = 0;
  function maple(x: number, y: number, z: number, h: number, count: number) {
    const base = vec(x, y, z),
      fork = vec(x + 0.028, y + h * 0.54, z - 0.014);
    rod(scenery, base, fork, h * 0.057, bark, h * 0.03);
    for (let j = 0; j < 7; j++) {
      const angle = j * 2.4,
        center = vec(
          x + Math.cos(angle) * h * 0.21,
          y + h * (0.66 + random() * 0.25),
          z + Math.sin(angle) * h * 0.23,
        );
      rod(scenery, fork, center, h * 0.024, bark, h * 0.009);
      for (let i = j; i < count; i += 7) {
        const a = random() * Math.PI * 2,
          v = random() * 2 - 1,
          r = h * 0.26 * Math.cbrt(random()),
          latitude = Math.sqrt(1 - v * v);
        scratch.position.set(
          center.x + r * latitude * Math.cos(a),
          center.y + r * v * 0.75,
          center.z + r * latitude * Math.sin(a),
        );
        scratch.rotation.set(
          (random() - 0.5) * 2.3,
          random() * 6,
          random() * 6,
        );
        scratch.scale.setScalar(h * (0.035 + random() * 0.043));
        scratch.updateMatrix();
        leaves.setMatrixAt(n, scratch.matrix);
        leaves.setColorAt(
          n++,
          new T.Color(autumn[Math.floor(random() * autumn.length)]),
        );
      }
    }
  }
  maple(-0.37, 0.25, -0.26, 0.57, 800);
  maple(0.82, 0.34, -0.23, 0.54, 800);
  maple(-0.92, 0.25, 0.28, 0.26, 240);
  leaves.castShadow = leaves.receiveShadow = true;
  group.add(leaves);

  // A human silhouette, with separate shoulder and hip joints for the walk and leap.
  const walker = new T.Group();
  const coat = surface("#e6a33e"),
    cloth = surface("#363f4b"),
    boots = surface("#322d29"),
    pack = surface("#4e7567"),
    skin = surface("#bf8767");
  const sphere = new T.SphereGeometry(1, 12, 9);
  shape(walker, sphere, coat, 0, 0.128, 0, 0.036, 0.055, 0.04);
  shape(walker, sphere, skin, 0.008, 0.203, 0, 0.027, 0.034, 0.028);
  shape(walker, sphere, coat, 0.004, 0.221, 0, 0.031, 0.021, 0.031);
  shape(walker, sphere, coat, 0.029, 0.216, 0, 0.034, 0.006, 0.031);
  shape(walker, sphere, coat, -0.015, 0.163, 0, 0.032, 0.018, 0.039);
  shape(walker, sphere, pack, -0.048, 0.163, 0, 0.019, 0.015, 0.036);
  shape(walker, geoBox, pack, -0.038, 0.143, 0, 0.034, 0.068, 0.06);
  // Brim, chin, pack webbing and elbows remain visible in the tracking close-up.
  shape(walker, sphere, skin, 0.032, 0.199, 0, 0.009, 0.009, 0.01);
  for (const side of [-1, 1]) {
    shape(
      walker,
      sphere,
      boots,
      0.03,
      0.205,
      side * 0.015,
      0.003,
      0.003,
      0.003,
    );
    rod(
      walker,
      vec(-0.017, 0.174, side * 0.03),
      vec(0.021, 0.12, side * 0.031),
      0.0038,
      pack,
    );
  }
  function limb(z: number, arm: boolean) {
    const joint = new T.Group(),
      hinge = new T.Group();
    joint.position.set(0, arm ? 0.164 : 0.09, z);
    const length = arm ? 0.033 : 0.04;
    rod(
      joint,
      vec(0, 0, 0),
      vec(0, -length, 0),
      arm ? 0.012 : 0.015,
      arm ? coat : cloth,
    );
    hinge.position.y = -length;
    rod(
      hinge,
      vec(0, 0, 0),
      vec(0, -length * 0.85, 0),
      arm ? 0.01 : 0.012,
      arm ? coat : cloth,
    );
    shape(
      hinge,
      sphere,
      arm ? skin : boots,
      0.007,
      -length * 0.91,
      0,
      arm ? 0.012 : 0.021,
      0.01,
      0.012,
    );
    joint.add(hinge);
    walker.add(joint);
    return { joint, hinge };
  }
  const legs = [limb(-0.019, false), limb(0.019, false)],
    arms = [limb(-0.04, true), limb(0.04, true)];
  group.add(walker);

  // Bake the repeated solid pieces, keeping the articulated figure and water separate.
  scenery.updateMatrixWorld(true);
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  scenery.children.forEach((obj) => {
    const m = obj as T.Mesh<T.BufferGeometry, T.Material>;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    for (const key of Object.keys(g.attributes))
      if (key !== "position" && key !== "normal" && key !== "uv")
        g.deleteAttribute(key);
    const batch = batches.get(m.material) ?? [];
    batch.push(g);
    batches.set(m.material, batch);
  });
  batches.forEach((geos, mat) => {
    const merged = mergeGeometries(geos);
    shape(group, merged, mat, 0, 0, 0);
    geos.forEach((g) => g.dispose());
  });
  new Set(scenery.children.map((obj) => (obj as T.Mesh).geometry)).forEach(
    (g) => {
      if (g !== geoBox) g.dispose();
    },
  );

  let previousTime = -1;
  function pose(time: number) {
    if (previousTime === time) return;
    previousTime = time;
    const p = crossing(time);
    const step =
      Math.sin(time * 11) *
      0.54 *
      (1 - T.MathUtils.smoothstep(time, 9.1, 9.6)) *
      (1 - p.jump);
    const compress = Math.max(
      0,
      1 - Math.abs(time - 5.64) / 0.16,
      1 - Math.abs(time - 7.02) / 0.16,
    );
    const onBridge = time >= 2 && time <= 4.8;
    const weight = onBridge
      ? 0.012 * Math.sin((Math.PI * (time - 2)) / 2.8)
      : 0;
    for (let i = 0; i < 16; i++) {
      const u = (i + 0.5) / 16,
        x = -0.32 + u * 0.48;
      const dip = weight * Math.exp(-Math.pow((x - p.x) / 0.133, 2));
      scratch.position.set(x, bridgeHeight(u) - 0.012 - dip, 0.105);
      scratch.rotation.set(0, skew[i], 0);
      scratch.scale.set(0.028, 0.024, 0.175);
      scratch.updateMatrix();
      boards.setMatrixAt(i, scratch.matrix);
    }
    boards.instanceMatrix.needsUpdate = true;
    walker.position.set(
      p.x,
      p.y - 0.004 - weight + 0.006 * Math.abs(step) - 0.014 * compress,
      p.z,
    );
    walker.rotation.z = -0.14 * p.jump - 0.11 * compress;
    legs.forEach(({ joint, hinge }, i) => {
      const stride = i ? -step : step;
      joint.rotation.z = stride + (i ? -0.24 : 0.99) * p.jump + 0.43 * compress;
      hinge.rotation.z =
        -0.16 -
        0.55 * Math.max(0, stride) -
        (i ? 0.74 : 0.96) * p.jump -
        0.64 * compress;
    });
    arms.forEach(({ joint, hinge }, i) => {
      joint.rotation.z =
        (i ? step : -step) + (i ? 0.63 : 0.85) * p.jump - 0.46 * compress;
      hinge.rotation.z = 0.42 + 0.22 * p.jump;
    });
    waterNormal.offset.y = -time * 0.095;
    waveStarts.forEach((v, i) => {
      scratch.position.set(
        v.x,
        0.142,
        ((v.z + time * 0.22) % 1) * 0.81 - 0.405,
      );
      scratch.rotation.set(0, 0.18 * Math.sin(i), 0);
      scratch.scale.set(v.w, 0.001, 0.003);
      scratch.updateMatrix();
      ripples.setMatrixAt(i, scratch.matrix);
    });
    ripples.instanceMatrix.needsUpdate = true;
  }
  pose(0);
  return { group, pose, walker };
}
