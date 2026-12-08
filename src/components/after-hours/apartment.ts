import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ProjectId } from "./projects";
import { formatCents, initialLedger, settleSample, type LedgerInput } from "./settlement";

const assetRoot = "/after-hours/models/";
const pi = Math.PI;

function material(color: string, roughness = 0.76, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(geometry: THREE.BufferGeometry, surface: THREE.Material, x: number, y: number, z: number) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

function box(surface: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, bevel = 0) {
  const shape = bevel ? new RoundedBoxGeometry(w, h, d, 2, bevel) : new THREE.BoxGeometry(w, h, d);
  return mesh(shape, surface, x, y, z);
}

function cylinder(surface: THREE.Material, top: number, bottom: number, height: number, x: number, y: number, z: number, segments = 24) {
  return mesh(new THREE.CylinderGeometry(top, bottom, height, segments), surface, x, y, z);
}

function plane(surface: THREE.Material, width: number, height: number, x: number, y: number, z: number) {
  const object = mesh(new THREE.PlaneGeometry(width, height), surface, x, y, z);
  object.castShadow = false;
  return object;
}

function canvasTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Cannot create room detail textures");
  draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function cityTexture() {
  const rand = random(283);
  return canvasTexture(768, 416, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 416);
    sky.addColorStop(0, "#142642");
    sky.addColorStop(1, "#405b72");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 768, 416);
    for (let layer = 0; layer < 3; layer += 1) {
      for (let x = -17; x < 780;) {
        const w = 16 + Math.floor(rand() * 57);
        const top = 132 + rand() * 185 - layer * 17;
        ctx.fillStyle = ["#33495e", "#202d3b", "#17202f"][layer];
        ctx.fillRect(x, top, w, 416 - top);
        ctx.fillRect(x + w * 0.2, top - 8, w * 0.6, 9);
        for (let row = top + 13; row < 416; row += 13) {
          for (let col = x + 5; col < x + w - 5; col += 9) {
            if (rand() < 0.61) continue;
            ctx.fillStyle = rand() > 0.73 ? "#ddb481" : "#516b79";
            ctx.fillRect(col, row, 3, 5);
          }
        }
        x += w + 3;
      }
    }
    ctx.lineWidth = 1;
    for (let i = 0; i < 230; i += 1) {
      const x = rand() * 768;
      const y = rand() * 416;
      ctx.strokeStyle = `rgba(184,210,232,${0.08 + rand() * 0.24})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2, y + 2 + rand() * 22);
      ctx.stroke();
    }
  });
}

function drawLedger(ctx: CanvasRenderingContext2D, input: LedgerInput) {
  const { total, shares } = settleSample(input);
  ctx.fillStyle = "#f0e1c9";
  ctx.fillRect(0, 0, 400, 512);
  ctx.fillStyle = "#223d35";
  ctx.font = "bold 36px Georgia";
  ctx.fillText("evenmint", 38, 77);
  ctx.font = "14px monospace";
  ctx.fillText("HOUSEHOLD LEDGER", 39, 106);
  ctx.strokeStyle = "#a38f76";
  ctx.beginPath();
  ctx.moveTo(37, 126);
  ctx.lineTo(363, 126);
  ctx.stroke();
  ctx.font = "18px monospace";
  shares.forEach(({ name, amount }, index) => {
    const y = 168 + index * 40;
    ctx.textAlign = "left";
    ctx.fillText(name, 39, y);
    ctx.textAlign = "right";
    ctx.fillText(formatCents(amount), 361, y);
  });
  ctx.textAlign = "left";
  ctx.fillText(input.applyCredit ? "INCLUDES $40 CREDIT" : "SAMPLE HOUSEHOLD", 39, 353);
  ctx.fillStyle = "#2c5043";
  ctx.fillRect(39, 385, 322, 53);
  ctx.fillStyle = "#f4edde";
  ctx.font = "bold 20px monospace";
  ctx.fillText("TOTAL", 52, 419);
  ctx.textAlign = "right";
  ctx.fillText(formatCents(total), 348, 419);
  ctx.textAlign = "left";
}

function buildExterior() {
  const plasterLine = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.095);
  const brickMap = canvasTexture(672, 384, (ctx) => {
    const rand = random(671);
    ctx.fillStyle = "#473731";
    ctx.fillRect(0, 0, 672, 384);
    for (let row = 0; row < 16; row += 1) {
      for (let x = row % 2 ? -42 : 0; x < 672; x += 84) {
        const hue = Math.floor(10 + rand() * 12);
        const light = Math.floor(19 + rand() * 13);
        ctx.fillStyle = `hsl(${hue} 38% ${light}%)`;
        ctx.fillRect(x + 1, row * 24 + 1, 81, 21);
      }
    }
    for (let i = 0; i < 15500; i += 1) {
      ctx.fillStyle = i % 2 ? "#ebc29c24" : "#160a0932";
      ctx.fillRect(rand() * 672, rand() * 384, 2, 1);
    }
  });
  const brick = new THREE.MeshStandardMaterial({ map: brickMap, roughness: 0.93 });
  const brownstone = material("#92766a", 0.9);
  const timber = material("#291e20", 0.56);
  const door = material("#364c48", 0.56);
  const hardware = material("#b39264", 0.29, 0.58);
  const windowMap = canvasTexture(160, 240, (ctx) => {
    const light = ctx.createRadialGradient(83, 180, 6, 83, 180, 160);
    light.addColorStop(0, "#ffdcaa");
    light.addColorStop(0.52, "#c88244");
    light.addColorStop(1, "#623b2d");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 160, 240);
    for (let x = 2; x < 160; x += 7) {
      ctx.fillStyle = x % 2 ? "#68452e31" : "#ffdd9e4a";
      ctx.fillRect(x, 0, 3, 240);
    }
  });
  const glass = new THREE.MeshBasicMaterial({ map: windowMap, color: "#ffe3be", toneMapped: false });

  function windowBay(parent: THREE.Group, x: number, w: number, h: number, y: number) {
    parent.add(box(brownstone, w + 0.20, h + 0.19, 0.15, x, y, 0.105, 0.024));
    parent.add(box(timber, w + 0.05, h + 0.05, 0.12, x, y, 0.178, 0.012));
    parent.add(plane(glass, w - 0.055, h - 0.055, x, y, 0.242));
    parent.add(box(timber, 0.036, h, 0.033, x, y, 0.261));
    parent.add(box(timber, w, 0.042, 0.033, x, y, 0.261));
    parent.add(box(brownstone, w + 0.35, 0.12, 0.29, x, y - h / 2 - 0.12, 0.182, 0.022));
    parent.add(box(brownstone, w + 0.30, 0.09, 0.24, x, y + h / 2 + 0.13, 0.163, 0.020));
  }

  function wall(width: number) {
    const group = new THREE.Group();
    group.add(box(brick, width, 3.28, 0.19, 0, 1.64, 0));
    group.add(box(brownstone, width + 0.10, 0.20, 0.29, 0, 0.21, 0.024));
    group.add(box(brownstone, width + 0.19, 0.12, 0.33, 0, 3.22, 0.04, 0.016));
    group.add(box(timber, width + 0.24, 0.07, 0.35, 0, 3.31, 0.05, 0.019));
    return group;
  }

  const front = wall(8.53);
  front.position.set(0, 0.104, 3.025);
  for (const x of [-2.88, -1.29, 0.3]) windowBay(front, x, 0.92, 1.68, 1.89);
  front.add(box(brownstone, 1.39, 2.63, 0.24, 2.51, 1.45, 0.13, 0.027));
  front.add(box(timber, 1.18, 2.41, 0.15, 2.51, 1.43, 0.239, 0.020));
  front.add(box(door, 1.06, 2.11, 0.065, 2.51, 1.27, 0.334, 0.012));
  front.add(plane(glass, 0.93, 0.22, 2.51, 2.458, 0.329));
  for (const y of [0.80, 1.58]) front.add(box(timber, 0.77, 0.55, 0.036, 2.51, y, 0.375, 0.014));
  front.add(box(hardware, 0.035, 0.23, 0.08, 2.91, 1.23, 0.391, 0.009));
  front.add(box(brownstone, 1.59, 0.17, 0.39, 2.51, 0.126, 0.24, 0.022));

  const side = wall(6.10);
  side.position.set(4.15, 0.104, -0.02);
  side.rotation.y = pi / 2;
  for (const x of [-1.54, 0.10, 1.62]) windowBay(side, x, 0.92, 1.58, 1.90);

  for (const surface of [brick, brownstone, timber, door, hardware, glass]) surface.clippingPlanes = [plasterLine];
  for (const wallGroup of [front, side]) wallGroup.traverse((object) => {
    if (object instanceof THREE.Mesh) object.castShadow = false;
  });

  const roofing = material("#363238", 0.83);
  const roofTrim = material("#5f4c45", 0.69);
  const roof = new THREE.Group();
  roof.add(box(roofing, 8.84, 0.19, 6.47, 0, 0.10, 0, 0.035));
  roof.add(box(roofTrim, 8.89, 0.085, 6.52, 0, 0.238, 0, 0.025));
  roof.add(box(roofing, 8.58, 0.134, 6.24, 0, 0.31, 0, 0.015));
  roof.add(box(roofTrim, 0.75, 0.58, 0.61, -2.91, 0.61, -1.68, 0.02));
  roof.add(box(roofing, 0.89, 0.10, 0.74, -2.91, 0.94, -1.68, 0.018));
  roof.traverse((object) => {
    if (object instanceof THREE.Mesh) object.castShadow = false;
  });
  for (const surface of [roofing, roofTrim]) {
    surface.transparent = true;
    surface.depthWrite = false;
  }
  return { front, side, roof, roofMaterials: [roofing, roofTrim] };
}

function rugTexture() {
  const rand = random(18);
  return canvasTexture(504, 368, (ctx) => {
    ctx.fillStyle = "#733d33";
    ctx.fillRect(0, 0, 504, 368);
    ctx.strokeStyle = "#b98257";
    ctx.lineWidth = 5;
    for (const border of [10, 24, 34]) ctx.strokeRect(border, border, 504 - border * 2, 368 - border * 2);
    for (let y = 57; y < 346; y += 38) {
      for (let x = 55; x < 475; x += 42) {
        ctx.strokeStyle = (x + y) % 3 ? "#bb875d" : "#342b2b";
        ctx.beginPath();
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x + 12, y);
        ctx.lineTo(x, y + 12);
        ctx.lineTo(x - 12, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    for (let i = 0; i < 23000; i += 1) {
      ctx.fillStyle = i % 2 ? "#e9c4a534" : "#16191637";
      ctx.fillRect(rand() * 504, rand() * 368, 2, 1);
    }
  });
}

function wallPrint() {
  return canvasTexture(260, 346, (ctx) => {
    ctx.fillStyle = "#d9c5a6";
    ctx.fillRect(0, 0, 260, 346);
    ctx.fillStyle = "#24374f";
    ctx.fillRect(27, 26, 205, 244);
    ctx.fillStyle = "#cd8252";
    ctx.beginPath();
    ctx.arc(153, 104, 46, 0, 2 * pi);
    ctx.fill();
    ctx.fillStyle = "#151e2c";
    ctx.beginPath();
    ctx.moveTo(27, 249);
    ctx.lineTo(106, 168);
    ctx.lineTo(147, 208);
    ctx.lineTo(188, 172);
    ctx.lineTo(232, 227);
    ctx.lineTo(232, 270);
    ctx.lineTo(27, 270);
    ctx.fill();
    ctx.fillStyle = "#29313b";
    ctx.font = "17px Georgia";
    ctx.fillText("BLUE HOUR", 28, 310);
  });
}

function addPlant(group: THREE.Group, x: number, z: number) {
  const terra = material("#9f5037");
  const soil = material("#292018");
  group.add(cylinder(terra, 0.32, 0.23, 0.43, x, 0.28, z));
  group.add(cylinder(terra, 0.34, 0.34, 0.075, x, 0.48, z));
  group.add(cylinder(soil, 0.30, 0.30, 0.035, x, 0.52, z));
  const foliage = ["#395039", "#4e6838", "#526749"].map((color) => material(color, 0.53));
  const stemMaterial = material("#637541");
  const leaf = new THREE.SphereGeometry(1, 14, 8);
  const center = new THREE.Vector3(x, 0.5, z);
  const rand = random(12);
  for (let index = 0; index < 17; index += 1) {
    const angle = index * 2.39996;
    const radius = 0.25 + rand() * 0.43;
    const end = new THREE.Vector3(x + Math.cos(angle) * radius, 0.76 + rand() * 0.72, z + Math.sin(angle) * radius);
    const stem = new THREE.LineCurve3(center.clone(), end);
    group.add(mesh(new THREE.TubeGeometry(stem, 4, 0.012, 4), stemMaterial, 0, 0, 0));
    const shape = mesh(leaf, foliage[index % 3], end.x, end.y, end.z);
    shape.scale.set(0.14, 0.024, 0.25 + rand() * 0.1);
    shape.rotation.set(-0.22 - rand() * 0.46, angle, 0.28);
    group.add(shape);
  }
}

function mountModel(source: THREE.Object3D, room: THREE.Group, height: number, x: number, z: number, turn = 0) {
  const model = source.clone();
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = height / (bounds.max.y - bounds.min.y);
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  model.scale.setScalar(scale);
  model.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  const furniture = new THREE.Group();
  furniture.add(model);
  furniture.position.set(x, 0.105, z);
  furniture.rotation.y = turn;
  room.add(furniture);
}

export async function createApartment(renderer: THREE.WebGLRenderer) {
  const loader = new GLTFLoader();
  const textures = new THREE.TextureLoader();
  const [table, chair, daybed, parquetMap, walnutMap, plasterMap] = await Promise.all([
    loader.loadAsync(assetRoot + "dining_table.glb"),
    loader.loadAsync(assetRoot + "dining_chair_02.glb"),
    loader.loadAsync(assetRoot + "vintage_day_bed.glb"),
    textures.loadAsync(assetRoot + "parquet-diff.webp"),
    textures.loadAsync(assetRoot + "walnut-diff.webp"),
    textures.loadAsync(assetRoot + "plaster-diff.webp"),
  ]);
  for (const texture of [parquetMap, walnutMap, plasterMap]) {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  parquetMap.repeat.set(2.8, 1.9);
  plasterMap.repeat.set(1.35, 1);
  const scene = new THREE.Scene();
  const room = new THREE.Group();
  scene.add(room);
  const exterior = buildExterior();
  scene.add(exterior.front, exterior.side, exterior.roof);

  const base = material("#29201f");
  const edge = material("#8f603c", 0.52, 0.35);
  const wood = new THREE.MeshStandardMaterial({ map: walnutMap, color: "#b99674", roughness: 0.56 });
  const plaster = new THREE.MeshStandardMaterial({ map: plasterMap, color: "#b9afa0", roughness: 0.85 });
  const casing = material("#3e2721", 0.5);
  const dark = material("#20242b", 0.54, 0.4);
  const metal = material("#b8a184", 0.3, 0.67);
  const brass = material("#aa7650", 0.35, 0.58);
  room.add(box(base, 8.62, 0.44, 6.29, 0, -0.235, 0, 0.04));
  room.add(box(edge, 8.65, 0.035, 6.32, 0, -0.03, 0, 0.01));
  room.add(box(base, 8.33, 0.15, 6.02, 0, -0.5, 0, 0.025));
  const flooring = plane(new THREE.MeshStandardMaterial({ map: parquetMap, roughness: 0.55, color: "#d6b39b" }), 8.58, 6.26, 0, 0.103, 0);
  flooring.rotation.x = -pi / 2;
  room.add(flooring);
  room.add(box(plaster, 0.18, 3.3, 6.16, -4.25, 1.76, -0.035));
  room.add(box(plaster, 2.5, 3.3, 0.18, -2.91, 1.76, -3.04));
  room.add(box(plaster, 1.67, 3.3, 0.18, 3.22, 1.76, -3.04));
  room.add(box(plaster, 4.29, 1.04, 0.18, 0.48, 0.63, -3.04));
  room.add(box(plaster, 4.29, 0.44, 0.18, 0.48, 3.19, -3.04));
  room.add(box(casing, 8.58, 0.12, 0.28, -0.04, 3.46, -3.04, 0.014));
  room.add(box(casing, 0.25, 0.12, 6.25, -4.25, 3.46, -0.04, 0.014));
  room.add(box(casing, 0.09, 0.23, 6.03, -4.13, 0.22, 0));
  room.add(box(casing, 8.33, 0.23, 0.09, 0, 0.22, -2.91));
  room.add(box(wood, 0.065, 1.2, 0.93, -4.105, 2.15, -0.32, 0.013));
  const framedPrint = plane(new THREE.MeshStandardMaterial({ map: wallPrint(), roughness: 0.9 }), 0.825, 1.1, -4.067, 2.15, -0.32);
  framedPrint.rotation.y = pi / 2;
  room.add(framedPrint);

  const view = plane(new THREE.MeshBasicMaterial({ map: cityTexture(), color: "#bdceec" }), 4.28, 1.84, 0.48, 2.07, -3.145);
  room.add(view);
  const glass = plane(new THREE.MeshPhysicalMaterial({ color: "#54749c", metalness: 0.18, roughness: 0.11, transparent: true, opacity: 0.14, depthWrite: false }), 4.26, 1.82, 0.48, 2.07, -2.99);
  room.add(glass);
  for (const x of [-1.64, -0.27, 1.19, 2.59]) room.add(box(casing, 0.09, 1.92, 0.13, x, 2.06, -2.94, 0.014));
  for (const y of [1.17, 1.83, 2.98]) room.add(box(casing, 4.39, 0.075, 0.14, 0.48, y, -2.94, 0.009));
  room.add(box(wood, 4.52, 0.09, 0.35, 0.48, 1.12, -2.86, 0.023));

  const rug = plane(new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 0.93 }), 4.0, 3.15, 1.52, 0.114, 0.57);
  rug.rotation.x = -pi / 2;
  rug.rotation.z = -0.06;
  room.add(rug);

  mountModel(table.scene, room, 1.17, -1.82, 0.05, pi / 2);
  mountModel(chair.scene, room, 1.28, -3.20, 0.44, pi / 2);
  mountModel(chair.scene, room, 1.28, -1.47, 1.83, 0.08);
  mountModel(daybed.scene, room, 1.05, 2.04, 2.0);
  addPlant(room, 3.59, -2.3);
  room.add(cylinder(wood, 0.32, 0.32, 0.075, 3.47, 0.66, 1.35));
  room.add(cylinder(brass, 0.037, 0.065, 0.53, 3.47, 0.37, 1.35));
  room.add(cylinder(wood, 0.23, 0.24, 0.075, 3.47, 0.14, 1.35));
  const laptop = new THREE.Group();
  laptop.position.set(3.47, 0.706, 1.35);
  laptop.rotation.y = 0.40;
  laptop.add(box(metal, 0.53, 0.027, 0.355, 0, 0.015, 0, 0.012));
  laptop.add(box(dark, 0.453, 0.006, 0.17, 0, 0.031, -0.025, 0.006));
  laptop.add(box(brass, 0.132, 0.002, 0.077, 0, 0.033, 0.109, 0.005));
  const lid = new THREE.Group();
  lid.position.set(0, 0.029, -0.164);
  lid.rotation.x = -0.19;
  lid.add(box(dark, 0.522, 0.345, 0.019, 0, 0.168, 0, 0.012));
  const scratchScreen = canvasTexture(420, 268, (context) => {
    context.fillStyle = "#192331";
    context.fillRect(0, 0, 420, 268);
    context.fillStyle = "#334357";
    context.fillRect(17, 26, 252, 213);
    context.fillStyle = "#8aa1b2";
    for (let row = 0; row < 6; row += 1) context.fillRect(35, 67 + row * 21, 167 - (row % 3) * 24, 5);
    context.fillStyle = "#684e3d";
    context.fillRect(143, 52, 254, 153);
    context.fillStyle = "#ffdab0";
    context.font = "bold 23px system-ui";
    context.fillText("Floating Scratchpad", 158, 88);
    context.font = "17px system-ui";
    context.fillText("Keep the example short.", 158, 128);
    context.fillText("Check the draft for links.", 158, 157);
  });
  lid.add(plane(new THREE.MeshBasicMaterial({ map: scratchScreen, toneMapped: false }), 0.485, 0.31, 0, 0.174, 0.012));
  laptop.add(lid);
  room.add(laptop);

  const phoneX = 0.23;
  const phoneZ = 1.46;
  room.add(cylinder(wood, 0.34, 0.34, 0.065, phoneX, 0.62, phoneZ));
  room.add(cylinder(brass, 0.047, 0.06, 0.50, phoneX, 0.34, phoneZ));
  room.add(cylinder(wood, 0.22, 0.23, 0.07, phoneX, 0.14, phoneZ));
  const phone = new THREE.Group();
  phone.position.set(phoneX, 0.658, phoneZ - 0.05);
  phone.rotation.set(-0.17, 0.32, 0.02);
  phone.add(box(dark, 0.292, 0.507, 0.031, 0, 0.257, 0, 0.015));
  const phoneScreen = canvasTexture(260, 480, (ctx) => {
    ctx.fillStyle = "#171d2d";
    ctx.fillRect(0, 0, 260, 480);
    ctx.fillStyle = "#b6ddc6";
    ctx.font = "bold 30px system-ui";
    ctx.fillText("PulsePoint", 20, 95);
    ctx.font = "17px system-ui";
    ctx.fillText("SIMULATED FEED", 21, 130);
    ctx.fillStyle = "#edf4e9";
    ctx.font = "bold 59px system-ui";
    ctx.fillText("72", 20, 214);
    ctx.strokeStyle = "#7be3b1";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(20, 335);
    [312, 331, 282, 304, 263, 285, 247, 261].forEach((y, index) => ctx.lineTo(47 + index * 27, y));
    ctx.stroke();
    ctx.fillStyle = "#334758";
    ctx.fillRect(20, 370, 220, 57);
    ctx.fillStyle = "#d1e4dd";
    ctx.font = "17px system-ui";
    ctx.fillText("Live updates", 33, 404);
  });
  phone.add(plane(new THREE.MeshBasicMaterial({ map: phoneScreen, toneMapped: false }), 0.261, 0.462, 0, 0.257, 0.017));
  room.add(phone);

  // The ledger and turntable are independent objects and receive their own hit targets.
  const ledger = new THREE.Group();
  ledger.position.set(-1.63, 1.29, 0.16);
  ledger.rotation.y = 0.11;
  const ledgerMap = canvasTexture(400, 512, (context) => drawLedger(context, initialLedger));
  const paper = new THREE.MeshStandardMaterial({ map: ledgerMap, color: "#fbefd9", roughness: 0.91 });
  ledger.add(box(material("#35443b"), 0.56, 0.032, 0.73, 0, 0, 0, 0.014));
  ledger.add(box(material("#cbbb9c"), 0.525, 0.035, 0.686, 0, 0.024, 0, 0.006));
  const ledgerPage = plane(paper, 0.521, 0.682, 0, 0.043, 0);
  ledgerPage.rotation.x = -pi / 2;
  ledger.add(ledgerPage);
  const receipt = plane(paper, 0.245, 0.348, 0.40, 0.005, -0.03);
  receipt.rotation.set(-pi / 2, 0, -0.42);
  ledger.add(receipt);
  room.add(ledger);
  const mug = cylinder(material("#b17b58", 0.45), 0.105, 0.078, 0.19, -2.11, 1.377, -0.22);
  room.add(mug);
  room.add(mesh(new THREE.TorusGeometry(0.075, 0.018, 10, 22), mug.material, -2.235, 1.383, -0.22));
  room.add(cylinder(material("#553c2e"), 0.088, 0.088, 0.005, -2.11, 1.474, -0.22));

  const stereoX = 1.84;
  const stereoZ = -2.12;
  room.add(box(wood, 2.98, 0.103, 0.91, stereoX, 1.09, stereoZ, 0.025));
  room.add(box(wood, 2.94, 0.48, 0.78, stereoX, 0.78, stereoZ - 0.05, 0.025));
  room.add(box(casing, 2.7, 0.36, 0.02, stereoX, 0.78, stereoZ + 0.35));
  for (const x of [0.59, 3.09]) room.add(box(wood, 0.13, 0.57, 0.65, x, 0.38, stereoZ, 0.017));
  const colors = ["#b5704c", "#9a8c74", "#6c2c27", "#2e3c43", "#c4a078", "#678269"];
  const sleeves = colors.map((color) => material(color));
  for (let i = 0; i < 30; i += 1) {
    const object = box(sleeves[i % sleeves.length], 0.045, 0.32 + (i % 4) * 0.008, 0.33, 0.59 + i * 0.081, 0.77, -1.736);
    object.rotation.z = i % 7 === 0 ? 0.105 : 0.01;
    room.add(object);
  }

  const deck = new THREE.Group();
  deck.position.set(1.72, 1.145, -2.06);
  deck.add(box(wood, 1.08, 0.13, 0.70, 0, 0.065, 0, 0.028));
  deck.add(box(metal, 1.035, 0.037, 0.66, 0, 0.139, 0, 0.012));
  deck.add(cylinder(dark, 0.282, 0.282, 0.043, -0.106, 0.173, 0));
  const record = new THREE.Group();
  record.position.set(-0.106, 0.199, 0);
  record.add(cylinder(material("#1b1b20", 0.27, 0.22), 0.263, 0.263, 0.007, 0, 0, 0, 72));
  const groove = material("#444049", 0.27, 0.16);
  for (let radius = 0.11; radius <= 0.255; radius += 0.013) {
    const ring = mesh(new THREE.TorusGeometry(radius, 0.0016, 6, 64), groove, 0, 0.005, 0);
    ring.rotation.x = -pi / 2;
    record.add(ring);
  }
  record.add(cylinder(material("#ba6b46"), 0.105, 0.105, 0.003, 0, 0.005, 0));
  record.add(box(material("#efc48e"), 0.025, 0.003, 0.057, 0.027, 0.008, 0.053));
  deck.add(record, cylinder(metal, 0.012, 0.012, 0.028, -0.106, 0.203, 0));
  const armPivot = new THREE.Group();
  armPivot.position.set(0.4, 0.18, -0.24);
  const armTube = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.065, 0.05),
    new THREE.Vector3(-0.04, 0.068, 0.284),
    new THREE.Vector3(-0.12, 0.054, 0.358),
  ]);
  armPivot.add(mesh(new THREE.TubeGeometry(armTube, 20, 0.014, 8), brass, 0, 0, 0));
  armPivot.add(box(dark, 0.095, 0.035, 0.044, -0.14, 0.056, 0.379, 0.009));
  deck.add(armPivot);
  deck.add(cylinder(brass, 0.041, 0.041, 0.026, 0.409, 0.16, 0.24));
  room.add(deck);

  for (const x of [0.67, 2.82]) {
    room.add(box(wood, 0.5, 0.74, 0.58, x, 1.51, -2.19, 0.04));
    room.add(box(dark, 0.44, 0.66, 0.035, x, 1.51, -1.894, 0.02));
    for (const [y, radius] of [[1.67, 0.092], [1.38, 0.15]]) {
      const driver = cylinder(material("#555963", 0.53, 0.28), radius, radius, 0.021, x, y, -1.87);
      driver.rotation.x = pi / 2;
      room.add(driver);
      const core = cylinder(dark, radius * 0.49, radius * 0.49, 0.036, x, y, -1.851);
      core.rotation.x = pi / 2;
      room.add(core);
    }
  }

  const headset = new THREE.Group();
  headset.position.set(2.40, 1.17, -1.888);
  headset.rotation.y = -0.20;
  headset.add(cylinder(dark, 0.19, 0.21, 0.037, 0, 0.018, 0));
  headset.add(cylinder(brass, 0.027, 0.033, 0.59, 0, 0.30, 0));
  const arc = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.205, 0.33, 0),
    new THREE.Vector3(-0.195, 0.51, 0),
    new THREE.Vector3(0, 0.68, 0),
    new THREE.Vector3(0.195, 0.51, 0),
    new THREE.Vector3(0.205, 0.33, 0),
  ]);
  headset.add(mesh(new THREE.TubeGeometry(arc, 32, 0.025, 12), dark, 0, 0, 0));
  for (const side of [-1, 1]) {
    const cup = cylinder(dark, 0.105, 0.11, 0.068, side * 0.203, 0.328, 0);
    cup.rotation.z = pi / 2;
    headset.add(cup);
    const cushion = mesh(new THREE.TorusGeometry(0.083, 0.024, 10, 20), material("#514942"), side * 0.168, 0.328, 0);
    cushion.rotation.y = pi / 2;
    headset.add(cushion);
  }
  room.add(headset);

  const lampShade = new THREE.MeshStandardMaterial({ color: "#f3bc85", roughness: 0.76, emissive: "#e39448", emissiveIntensity: 0.65 });
  room.add(cylinder(brass, 0.25, 0.27, 0.045, -3.6, 0.132, -2.23));
  room.add(cylinder(brass, 0.036, 0.036, 2.12, -3.6, 1.18, -2.23));
  room.add(cylinder(lampShade, 0.24, 0.42, 0.51, -3.6, 2.35, -2.23, 32));
  const lamp = new THREE.PointLight("#ffae64", 33, 5.1, 2);
  lamp.position.set(-3.55, 2.14, -2.23);
  scene.add(lamp);

  const ambient = new THREE.HemisphereLight("#ccdcfb", "#513322", 2.00);
  const key = new THREE.DirectionalLight("#fce1c2", 2.65);
  key.position.set(1.5, 8, 6.7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -7;
  key.shadow.camera.right = 7;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -6;
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = 0.025;
  const rim = new THREE.DirectionalLight("#718fdc", 1.5);
  rim.position.set(5, 6, -6);
  scene.add(ambient, key, rim);

  const focusLight = new THREE.PointLight("#ffcf9d", 0, 3.6, 2);
  scene.add(focusLight);

  const shadowTexture = canvasTexture(128, 128, (ctx) => {
    const falloff = ctx.createRadialGradient(64, 64, 2, 64, 64, 63);
    falloff.addColorStop(0, "rgba(0,0,0,0.79)");
    falloff.addColorStop(0.45, "rgba(0,0,0,0.67)");
    falloff.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, 128, 128);
  });
  const shadow = plane(new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }), 15.5, 12, 0, -0.68, 0.2);
  shadow.rotation.x = -pi / 2;
  scene.add(shadow);

  const anchors: Record<ProjectId, THREE.Vector3> = {
    evenmint: new THREE.Vector3(-1.62, 1.84, 0.24),
    utamado: new THREE.Vector3(2.18, 2.06, -1.79),
    "floating-scratchpad": new THREE.Vector3(3.45, 1.31, 1.35),
    pulsepoint: new THREE.Vector3(0.23, 1.34, 1.46),
    inkflow: new THREE.Vector3(-3.99, 2.47, -0.32),
  };
  const interactables: Record<ProjectId, THREE.Mesh> = {
    evenmint: box(new THREE.MeshBasicMaterial({ visible: false }), 1.35, 0.32, 0.9, -1.44, 1.4, 0.18),
    utamado: box(new THREE.MeshBasicMaterial({ visible: false }), 1.78, 0.73, 0.76, 2.03, 1.46, -1.99),
    "floating-scratchpad": box(new THREE.MeshBasicMaterial({ visible: false }), 0.72, 0.50, 0.61, 3.47, 0.90, 1.35),
    pulsepoint: box(new THREE.MeshBasicMaterial({ visible: false }), 0.54, 0.62, 0.48, 0.23, 0.93, 1.42),
    inkflow: box(new THREE.MeshBasicMaterial({ visible: false }), 0.18, 1.22, 0.95, -4.02, 2.15, -0.32),
  };
  for (const id of Object.keys(interactables) as ProjectId[]) {
    const target = interactables[id];
    target.castShadow = false;
    target.userData.project = id;
    room.add(target);
  }

  function writeLedger(input: LedgerInput) {
    const context = (ledgerMap.image as HTMLCanvasElement).getContext("2d");
    if (!context) return;
    drawLedger(context, input);
    ledgerMap.needsUpdate = true;
  }

  return { scene, exterior, anchors, interactables, ledger, receipt, writeLedger, record, armPivot, focusLight, lamp };
}

export function disposeApartment(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      geometries.add(object.geometry);
      const surfaces = Array.isArray(object.material) ? object.material : [object.material];
      for (const surface of surfaces) materials.add(surface);
    }
    if (object instanceof THREE.Light && "shadow" in object) {
      (object as THREE.DirectionalLight).shadow.dispose();
    }
  });
  materials.forEach((surface) => {
    for (const value of Object.values(surface)) {
      if (value instanceof THREE.Texture) textures.add(value);
    }
    surface.dispose();
  });
  textures.forEach((texture) => texture.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}
