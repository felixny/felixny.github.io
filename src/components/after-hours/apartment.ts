import { destinations } from "./destinations";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { drawMaple } from "./mapleReplay";
import { createMapleModel } from "./mapleModel";
import { drawArcade, newRound, displayHeight, displayWidth } from "./displays";
import { wetWindow } from "./rainWindow";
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
  const [table, chair, daybed, parquetMap, walnutMap, plasterMap, normal, roughness, skyline, environment, groundMap, stoneMap] = await Promise.all([
    loader.loadAsync(assetRoot + "dining_table.glb"),
    loader.loadAsync(assetRoot + "dining_chair_02.glb"),
    loader.loadAsync(assetRoot + "vintage_day_bed.glb"),
    textures.loadAsync(assetRoot + "parquet-diff.webp"),
    textures.loadAsync(assetRoot + "walnut-diff.webp"),
    textures.loadAsync(assetRoot + "plaster-diff.webp"),
    textures.loadAsync(assetRoot + "parquet-normal.webp"),
    textures.loadAsync(assetRoot + "parquet-roughness.webp"),
    textures.loadAsync(assetRoot + "skyline.webp"),
    new RGBELoader().loadAsync(assetRoot + "interior.hdr"),
    textures.loadAsync(assetRoot + "maple-ground.webp"),
    textures.loadAsync(assetRoot + "maple-stone.webp"),
  ]);
  for (const texture of [parquetMap, walnutMap, plasterMap, groundMap, stoneMap]) {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  parquetMap.repeat.set(2.8, 1.9);
  plasterMap.repeat.set(2.15, 1.5);
  const scene = new THREE.Scene();
  environment.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = environment;
  scene.environmentIntensity = 0.44;
  skyline.colorSpace = THREE.SRGBColorSpace;
  for (const map of [normal, roughness]) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.copy(parquetMap.repeat);
    map.anisotropy = parquetMap.anisotropy;
  }
  const room = new THREE.Group();
  scene.add(room);
  const exterior = buildExterior();
  scene.add(exterior.front, exterior.side, exterior.roof);

  const base = material("#29201f");
  const edge = material("#8f603c", 0.52, 0.35);
  const wood = new THREE.MeshStandardMaterial({ map: walnutMap, color: "#b99674", roughness: 0.56 });
  const plaster = new THREE.MeshStandardMaterial({ map: plasterMap, color: "#b9afa0", roughness: 0.85 });
  const ceiling = plane(new THREE.MeshStandardMaterial({color: "#b2a999", map: plasterMap, roughness: .97}), 8.5, 6.14, 0, 3.49, 0);
  ceiling.rotation.x = pi / 2;
  ceiling.visible = false;
  room.add(ceiling);
  const casing = material("#3e2721", 0.5);
  const dark = material("#20242b", 0.54, 0.4);
  const metal = material("#b8a184", 0.3, 0.67);
  const brass = material("#aa7650", 0.35, 0.58);
  room.add(box(base, 8.62, 0.44, 6.29, 0, -0.235, 0, 0.04));
  room.add(box(edge, 8.65, 0.035, 6.32, 0, -0.03, 0, 0.01));
  room.add(box(base, 8.33, 0.15, 6.02, 0, -0.5, 0, 0.025));
  const flooring = plane(new THREE.MeshStandardMaterial({ map: parquetMap, normalMap: normal, normalScale: new THREE.Vector2(.65, .65), roughnessMap: roughness, roughness: 0.85, color: "#d6b39b" }), 8.58, 6.26, 0, 0.103, 0);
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
  const printMap = wallPrint();
  const printOriginal = document.createElement("canvas");
  printOriginal.width=260; printOriginal.height=346;
  printOriginal.getContext("2d")!.drawImage(printMap.image,0,0);
  const framedPrint = plane(new THREE.MeshStandardMaterial({ map: printMap, roughness: 0.9 }), 0.825, 1.1, -4.067, 2.15, -0.32);
  framedPrint.rotation.y = pi / 2;
  room.add(framedPrint);

  const rain = wetWindow(skyline);
  room.add(plane(rain, 4.28, 1.84, 0.48, 2.07, -3.045));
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
  const laptopDisplay = plane(new THREE.MeshBasicMaterial({ map: scratchScreen, toneMapped: false }), 0.485, 0.31, 0, 0.174, 0.012);
  lid.add(laptopDisplay);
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
  const phoneDisplay = plane(new THREE.MeshBasicMaterial({ map: phoneScreen, toneMapped: false }), 0.261, 0.462, 0, 0.257, 0.017);
  phone.add(phoneDisplay);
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
  const receipt = mesh(new THREE.PlaneGeometry(.245,.348,4,16),paper,.40,.005,-.03);
  const sheet=receipt.geometry.getAttribute("position");
  let lastCurl=0;
  function curlReceipt(lift:number){
    if(lastCurl===lift)return;
    lastCurl=lift;
    for(let i=0;i<sheet.count;i++){
      const edge=(sheet.getY(i)+.174)/.348;
      sheet.setZ(i,.10*lift*edge*edge);
    }
    sheet.needsUpdate=true;
    receipt.geometry.computeVertexNormals();
  }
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
  const spines = ["NIGHT DRIVE", "SIDE A", "BLUE HOUR", "STEREO", "LIVE SESSIONS", "NOCTURNE"];
  const sleeveTints = ["#775348", "#817969", "#694b40", "#38424a", "#a99171", "#52635e"];
  const sleeves = spines.map((title, i) => {
    const print = canvasTexture(64, 256, ctx => {
      ctx.fillStyle = sleeveTints[i]; ctx.fillRect(0, 0, 64, 256);
      ctx.fillStyle = "#d4c6ab";
      ctx.fillRect(8, 12, 48, 2); ctx.fillRect(8, 239, 48, 1);
      ctx.translate(26, 223); ctx.rotate(-pi / 2); ctx.font = "17px Georgia"; ctx.fillText(title, 0, 0);
    });
    return new THREE.MeshStandardMaterial({ map: print, roughness: .83 });
  });
  for (let i = 0; i < 45; i++) {
    const object = box(sleeves[i % sleeves.length], 0.036, 0.34 + (i % 4) * 0.006, 0.30, 0.61 + i * 0.056, 0.78, -1.76 - (i % 3) * .012);
    object.rotation.z = i % 9 === 0 ? 0.085 : 0.01;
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
  deck.add(cylinder(dark, .074, .076, .016, .404, .162, .236));
  const transport = cylinder(brass, .062, .064, .031, .404, .184, .236, 40);
  deck.add(transport);
  room.add(deck);

  for (const x of [0.67, 2.82]) {
    room.add(box(wood, 0.5, 0.74, 0.58, x, 1.51, -2.19, 0.04));
    room.add(box(dark, 0.44, 0.66, 0.035, x, 1.51, -1.894, 0.02));
    for (const [y, radius] of [[1.67, 0.092], [1.38, 0.15]]) {
      const cone = new THREE.LatheGeometry([
        new THREE.Vector2(.001, .003), new THREE.Vector2(radius * .36, .003),
        new THREE.Vector2(radius * .81, .026), new THREE.Vector2(radius * .87, .037),
        new THREE.Vector2(radius * .95, .038), new THREE.Vector2(radius, .025),
      ], 40);
      const driver = mesh(cone, material("#424449", .77), x, y, -1.87);
      driver.rotation.x = pi / 2;
      room.add(driver);
      const core = mesh(new THREE.SphereGeometry(radius * .35, 20, 12), dark, x, y, -1.86);
      core.scale.z = .56;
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

  const screenMaps = {
    pulsepoint: phoneScreen, "floating-scratchpad": scratchScreen, inkflow: printMap,
    maple: canvasTexture(560, 350, ctx => drawMaple(ctx, 0)),
    arkanoid: canvasTexture(displayWidth, displayHeight, ctx => drawArcade(ctx, newRound())),
  };
  function phosphor(id: keyof typeof screenMaps) {
    const map = screenMaps[id];
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    return new THREE.MeshPhysicalMaterial({ map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.65,
      roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  }

  // Wall-mounted shelf, folding kickstand and a rubber-armoured field monitor.
  const field = new THREE.Group();
  field.position.set(-2.24, 1.293, -2.69);
  field.scale.setScalar(.86);
  field.rotation.y = 0.13;
  room.add(box(wood, 2.34, 0.072, 1.35, -1.72, 1.25, -2.29, 0.012));
  for (const x of [-2.2, -1.1]) {
    room.add(box(metal, 0.048, 0.43, 0.05, x, 1.04, -2.91));
    room.add(box(metal, 0.048, 0.04, 0.61, x, 1.19, -2.64));
  }
  const enamel = material("#415651", .54, .25);
  field.add(box(dark, .70, .042, .31, 0, .021, 0, .013));
  field.add(box(metal, .14, .36, .10, 0, .18, -.04, .01));
  const monitor = new THREE.Group();
  monitor.position.y = .55;
  monitor.rotation.x = -.12;
  monitor.add(box(enamel, .92, .56, .15, 0, 0, 0, .035));
  monitor.add(box(dark, .83, .49, .025, -.016, .006, .078, .018));
  const traceScreen = plane(phosphor("maple"), .68, .425, -.066, .006, .092);
  monitor.add(traceScreen);
  const dial = new THREE.Group();
  dial.position.set(.351, -.035, .102);
  const dialFace = cylinder(brass, .053, .058, .038, 0, 0, .016, 32);
  dialFace.rotation.x = pi / 2;
  dial.add(dialFace, box(dark, .008, .033, .004, 0, .027, .037));
  monitor.add(dial);
  for (const x of [-.41, .41]) for (const y of [-.23, .23]) {
    const screw = cylinder(metal, .012, .012, .012, x, y, .08, 12);
    screw.rotation.x = pi / 2;
    monitor.add(screw);
  }
  const knurl = new THREE.InstancedMesh(new THREE.BoxGeometry(.006,.011,.022), brass, 26);
  const tooth = new THREE.Object3D();
  for (let i=0;i<26;i++) {
    const a = i * 2 * pi / 26;
    tooth.position.set(Math.sin(a)*.053, Math.cos(a)*.053, .016);
    tooth.rotation.z = -a;
    tooth.updateMatrix();
    knurl.setMatrixAt(i,tooth.matrix);
  }
  dial.add(knurl);
  const playKey = box(brass, .087, .044, .032, .35, -.154, .109, .009);
  monitor.add(playKey);
  const label = canvasTexture(320, 92, ctx => {
    ctx.fillStyle = "#243733"; ctx.fillRect(0,0,320,92);
    ctx.fillStyle = "#dacaa9"; ctx.font = "bold 48px monospace"; ctx.textAlign = "center";
    ctx.fillText("MAPLE",160,65);
  });
  monitor.add(plane(new THREE.MeshStandardMaterial({ map: label }),.105,.031,.35,.168,.094));
  for (let i=0;i<5;i++) monitor.add(box(dark,.068,.006,.006,.35,.091+i*.012,.092));
  const ravine = createMapleModel(wood, groundMap, stoneMap);
  ravine.group.scale.setScalar(.75);
  ravine.group.position.set(-1.60,1.288,-1.99);
  room.add(ravine.group);
  const plaque = canvasTexture(680, 60, ctx => {
    ctx.fillStyle="#47392b";ctx.fillRect(0,0,680,60);ctx.fillStyle="#e9d3a5";
    ctx.textAlign="center";ctx.font="29px Georgia";ctx.fillText("Maple   /   Ravine Crossing",340,40);
  });
  ravine.group.add(plane(new THREE.MeshStandardMaterial({map:plaque, roughness:.45}), .91,.077,0,.061,.457));
  field.add(monitor);
  room.add(field);

  // A freestanding miniature cabinet with a recessed CRT and a sloping control deck.
  const cabinet = new THREE.Group();
  cabinet.position.set(-3.46, .105, 2.28);
  cabinet.rotation.y = .50;
  const lacquer = material("#324e51", .37, .16);
  const lip = material("#d8ac6e", .42, .23);
  const shell = new THREE.Shape();
  shell.moveTo(-.39, 0); shell.lineTo(.42, 0); shell.lineTo(.42, 1.05);
  shell.lineTo(.31, 1.10); shell.lineTo(.13, 1.15); shell.lineTo(-.02, 1.75);
  shell.lineTo(.20, 1.82); shell.lineTo(.14, 2.02); shell.lineTo(-.39, 2.02); shell.closePath();
  const cheek = new THREE.ExtrudeGeometry(shell, { depth: .046, bevelEnabled: true, bevelSegments: 2, bevelSize: .01, bevelThickness: .01 });
  cheek.rotateY(-pi / 2);
  for (const x of [-.49, .53]) cabinet.add(mesh(cheek, wood, x, 0, 0));
  cabinet.add(box(lacquer, 1.0, 1.04, .77, 0, .52, .015, .02));
  cabinet.add(box(dark, .88, .66, .035, 0, .57, .412, .012));
  cabinet.add(box(metal, .13, .23, .027, .24, .73, .435, .012));
  cabinet.add(box(dark, .071, .014, .015, .24, .78, .456));
  cabinet.add(box(lacquer, 1.0, 1.97, .12, 0, 1, -.32));
  const crt = new THREE.Group();
  crt.position.set(0, 1.45, .087);
  crt.rotation.x = -.24;
  crt.add(box(dark, .99, .67, .11, 0, 0, -.037, .035));
  const face = new THREE.PlaneGeometry(.80, .50, 24, 16);
  const vertices = face.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i) / .40;
    const y = vertices.getY(i) / .25;
    vertices.setZ(i, .016 * (1 - x * x) * (1 - y * y));
  }
  face.computeVertexNormals();
  const gameScreen = mesh(face, phosphor("arkanoid"), 0, 0, .021);
  crt.add(gameScreen);
  cabinet.add(crt);
  cabinet.add(box(lip, 1.0, .055, .43, 0, 1.066, .20, .012));
  const joystick = new THREE.Group();
  joystick.position.set(-.26, 1.10, .28);
  cabinet.add(cylinder(dark, .075, .085, .02, -.26, 1.102, .28));
  joystick.add(cylinder(metal, .018, .022, .135, 0, .069, 0));
  joystick.add(mesh(new THREE.SphereGeometry(.059, 24, 16), material("#a13b29", .20), 0, .15, 0));
  cabinet.add(joystick);
  cabinet.add(cylinder(dark, .083, .089, .024, .235, 1.107, .25));
  const startKey = cylinder(material("#d99039", .24), .066, .070, .042, .235, 1.134, .25, 40);
  cabinet.add(startKey);
  const legendMap = canvasTexture(512, 80, ctx => {
    ctx.fillStyle = "#334e4e"; ctx.fillRect(0, 0, 512, 80);
    ctx.fillStyle = "#f4ddac"; ctx.textAlign = "center"; ctx.font = "bold 30px monospace";
    ctx.fillText("◀  MOVE  ▶", 124, 51); ctx.fillText("START / PAUSE", 376, 51);
  });
  cabinet.add(plane(new THREE.MeshStandardMaterial({map: legendMap, roughness: .52}), .91, .096, 0, 1.012, .409));
  cabinet.add(box(lacquer, 1.0, .22, .51, 0, 1.906, -.092, .012));
  const marquee = canvasTexture(448, 82, ctx => {
    ctx.fillStyle = "#e6c591"; ctx.fillRect(0, 0, 448, 82);
    ctx.fillStyle = "#254346"; ctx.textAlign = "center"; ctx.font = "bold 51px Georgia";
    ctx.fillText("ARKANOID", 224, 60);
  });
  cabinet.add(plane(new THREE.MeshBasicMaterial({ map: marquee }), .94, .175, 0, 1.909, .169));
  room.add(cabinet);

  const lampShade = new THREE.MeshStandardMaterial({ color: "#f3bc85", roughness: 0.76, emissive: "#e39448", emissiveIntensity: 0.65 });
  room.add(cylinder(brass, 0.25, 0.27, 0.045, -3.6, 0.132, -2.23));
  room.add(cylinder(brass, 0.036, 0.036, 2.12, -3.6, 1.18, -2.23));
  room.add(cylinder(lampShade, 0.24, 0.42, 0.51, -3.6, 2.35, -2.23, 32));
  const lamp = new THREE.PointLight("#ffae64", 33, 5.1, 2);
  lamp.position.set(-3.55, 2.14, -2.23);
  scene.add(lamp);

  const ambient = new THREE.HemisphereLight("#ccdcfb", "#513322", 1.12);
  const key = new THREE.DirectionalLight("#fce1c2", 2.05);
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

  const contact = new THREE.MeshBasicMaterial({ map: shadowTexture, color: "#382a27", opacity: .48, transparent: true, depthWrite: false });
  for (const [x, z, w, d] of [[-3.46, 2.28, 1.5, 1.25], [-1.82, .05, 2.9, 1.8], [2.04, 2, 3.1, 1.6], [1.84,-2.12, 3.6, 1.4]]) {
    const patch = plane(contact, w, d, x, .118, z);
    patch.rotation.x = -pi / 2;
    room.add(patch);
  }

  const atlasRoot = "/after-hours/travel/";
  const [atlas, ...postcards] = await Promise.all(["atlas", ...destinations.map(d=>d.slug)].map(name=>textures.loadAsync(atlasRoot+name+".webp")));
  for(const map of [atlas,...postcards]){map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;}
  room.add(cylinder(wood,.43,.415,.055,.93,.653,2.76));
  room.add(cylinder(brass,.027,.045,.53,.93,.37,2.76));
  room.add(cylinder(dark,.21,.22,.035,.93,.125,2.76));
  const stand=new THREE.Group();
  stand.position.set(.81,.681,2.77);room.add(stand);
  stand.add(cylinder(wood,.11,.135,.034,0,.017,0));
  stand.add(cylinder(brass,.026,.051,.095,0,.074,0));
  const pivot=new THREE.Group(); pivot.position.y=.301; pivot.rotation.z=-.18;stand.add(pivot);
  const radius=.186;
  const ring=mesh(new THREE.TorusGeometry(.208,.007,10,96),brass,0,0,0);pivot.add(ring);
  pivot.add(cylinder(brass,.009,.009,.433,0,0,0));
  const globe=mesh(new THREE.SphereGeometry(radius,64,48),new THREE.MeshStandardMaterial({map:atlas,roughness:.49}),0,0,0);pivot.add(globe);
  destinations.forEach((d,i)=>{
    const pin=mesh(new THREE.SphereGeometry(.012,16,12),material("#c35a35",.25,.55),0,0,0);
    const longitude=d.longitude*pi/180,latitude=d.latitude*pi/180;
    pin.position.set(Math.cos(latitude)*Math.cos(longitude),Math.sin(latitude),-Math.cos(latitude)*Math.sin(longitude)).multiplyScalar(radius+.007);
    pin.userData.destination=i;globe.add(pin);
  });

  const tray=new THREE.Group();tray.position.set(1.126,.695,2.805);tray.rotation.y=-.19;room.add(tray);
  tray.add(box(wood,.232,.02,.165,0,0,0,.005));
  for(const side of [-1,1])tray.add(box(wood,.012,.044,.17,side*.112,.02,0,.003));
  tray.add(box(wood,.224,.052,.012,0,.022,-.08));
  for(let i=0;i<4;i++)tray.add(box(material(i%2?"#dac59f":"#f1dfb8"),.206,.003,.143,0,.013+i*.004,0));
  const card=new THREE.Group();tray.add(card);
  const postcardStock=material("#f2e2c4");card.add(box(postcardStock,.205,.003,.146,0,0,0));
  const backs=destinations.map(d=>canvasTexture(480,340,ctx=>{
    ctx.fillStyle="#f4e4c9";ctx.fillRect(0,0,480,340);
    ctx.fillStyle="#ab6949";ctx.fillRect(394,24,59,70);
    ctx.fillStyle="#614c3c";ctx.font="18px Georgia";ctx.fillText("PAR AVION",30,48);
    ctx.font="italic 48px Georgia";ctx.fillText(d.city,30,172);ctx.font="26px Georgia";ctx.fillText(d.country,32,228);
  }));
  const faces=postcards.map((photo,i)=>{
    const pair=new THREE.Group();
    const front=plane(new THREE.MeshBasicMaterial({map:photo}),.204,.145,0,.002,0);
    front.rotation.x=-pi/2;
    const reverse=plane(new THREE.MeshBasicMaterial({map:backs[i]}),.204,.145,0,-.002,0);
    reverse.rotation.x=pi/2; reverse.rotation.z=pi;
    pair.add(front,reverse);card.add(pair);return pair;
  });
  const facing=(index:number)=>.22-pi/2-destinations[index].longitude*pi/180;
  globe.rotation.y=facing(0);
  let targetAngle:number|null=globe.rotation.y, speed=0, revision=-1, lift=1;
  let lastMove=0;
  function spinGlobe(delta:number){
    targetAngle=null;
    const now=performance.now();
    speed=delta===0?0:THREE.MathUtils.clamp(delta/Math.max(12,now-lastMove),-.011,.011);
    lastMove=now;globe.rotation.y+=delta;
  }
  function poseGlobe(dt:number,state:{index:number;revision:number;back:boolean}){
    if(state.revision!==revision){
      revision=state.revision;targetAngle=facing(state.index);speed=0;lift=0;
      faces.forEach((face,i)=>{face.visible=i===state.index;});
    }
    if(targetAngle!==null){
      const difference=targetAngle-globe.rotation.y;
      globe.rotation.y+=Math.atan2(Math.sin(difference),Math.cos(difference))*(1-Math.exp(-dt/155));
    }else if(performance.now()-lastMove>40){
      globe.rotation.y+=speed*dt;speed*=Math.exp(-dt/215);
    }
    lift=Math.min(1,lift+dt/450);
    const slide=THREE.MathUtils.smootherstep(lift,0,1);
    card.position.set(0,.034+.064*slide,.052*slide);
    card.rotation.x=.64*slide;
    card.rotation.z=THREE.MathUtils.damp(card.rotation.z,state.back?pi:0,10,dt/1000);
    return lift<1 || Math.abs(speed)>.00003 || Math.abs(card.rotation.z-(state.back?pi:0))>.005 || (targetAngle!==null && Math.abs(Math.sin((targetAngle-globe.rotation.y)/2))>.001);
  }
  poseGlobe(500,{index:0,revision:0,back:false});
  const layout=new THREE.Group(); layout.position.set(3.25,.96,-.78); room.add(layout);
  layout.add(box(wood,1.76,.112,.94,0,0,0,.032));
  for(const x of [-.74,.74])for(const z of [-.34,.34])layout.add(box(dark,.047,.80,.047,x,-.45,z));
  const glazing=new THREE.MeshPhysicalMaterial({color:"#d0e2e6",transparent:true,opacity:.065,roughness:.06,metalness:.25,depthWrite:false});
  const cover=box(glazing,1.72,.43,.89,0,.275,0,.009);
  cover.castShadow=false; layout.add(cover);
  for(const x of [-.85,.85]) for(const z of [-.44,.44])
    layout.add(box(brass,.009,.43,.009,x,.275,z));
  const roadHeight=(t:number)=>.04-.19*Math.sin(t*Math.PI);
  const roadMap=canvasTexture(768,404,ctx=>{
    ctx.fillStyle="#28332e";ctx.fillRect(0,0,768,404);
    let seed=71;
    const noise=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    function stripe(width:number,color:string,dash:number[]){
      ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dash);
      for(let i=0;i<=80;i++){const t=i/80;const x=384+(t-.5)*690,y=202+roadHeight(t)*445;if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
      ctx.stroke();
    }
    stripe(163,"#b9aa8a",[]);stripe(156,"#252c36",[]);stripe(3,"#d9b56b",[23,14]);
    for(let i=0;i<15000;i++){ctx.fillStyle=noise()>.5?"#ffffff15":"#00000022";ctx.fillRect(noise()*768,noise()*404,noise()*3+1,1);}
  });
  const roadway=plane(new THREE.MeshStandardMaterial({map:roadMap,roughness:.22,metalness:.36}),1.72,.905,0,.059,0);
  roadway.rotation.x=-pi/2;layout.add(roadway);
  for(const x of [-.65,0,.65]){
    layout.add(cylinder(dark,.011,.015,.34,x,.23,-.37));
    layout.add(box(metal,.023,.018,.12,x,.399,-.318));
    layout.add(box(new THREE.MeshBasicMaterial({color:"#ffdb9d"}),.054,.014,.055,x,.389,-.27));
    const pool=new THREE.PointLight("#ffc176",.12,.8);pool.position.set(x,.36,-.27);layout.add(pool);
  }
  const driveDial=cylinder(brass,.072,.08,.03,.66,.08,.32,36);layout.add(driveDial);
  driveDial.add(box(dark,.009,.003,.044,0,.016,.029));
  const car=new THREE.Group();layout.add(car);
  const body=new THREE.Group();car.add(body);
  const carPaint=material("#42777c",.18,.65), carGlass=material("#172a33",.11,.75);
  body.add(box(carPaint,.31,.063,.14,0,.066,0,.023));
  body.add(box(carGlass,.153,.051,.119,-.016,.109,0,.022));
  body.add(box(carPaint,.093,.009,.105,-.02,.135,0,.007));
  const brake=new THREE.MeshStandardMaterial({color:"#af271c",emissive:"#ff280b"});
  for(const z of [-.055,.055]){
    body.add(box(brake,.008,.015,.031,-.151,.069,z));
    body.add(box(new THREE.MeshBasicMaterial({color:"#fff1bc"}),.009,.014,.031,.151,.074,z));
    for(const x of [-.094,.093]){
      const wheel=cylinder(dark,.031,.031,.024,x,.032,Math.sign(z)*.066);
      wheel.rotation.x=pi/2;car.add(wheel);
      const hub=cylinder(metal,.017,.017,.002,x,.032,Math.sign(z)*.079);hub.rotation.x=pi/2;car.add(hub);
    }
  }
  const gleam=canvasTexture(96,48,ctx=>{
    ctx.scale(1,.45);const glow=ctx.createRadialGradient(48,52,0,48,52,47);
    glow.addColorStop(0,"rgba(255,224,151,.64)");glow.addColorStop(1,"rgba(255,224,151,0)");
    ctx.fillStyle=glow;ctx.fillRect(0,0,96,108);
  });
  for(const z of [-.054,.054]){
    const reflection=plane(new THREE.MeshBasicMaterial({map:gleam,transparent:true,depthWrite:false}),.30,.067,.245,.003,z);
    reflection.rotation.x=-pi/2;car.add(reflection);
  }
  function poseCar(t:number,brisk:boolean){
    car.position.set((t-.5)*1.52,.061,roadHeight(t)+.068);
    car.rotation.y=Math.atan2(.19*Math.PI*Math.cos(Math.PI*t),1.52);
    body.rotation.x=Math.sin(pi*t)*(brisk?.115:.035);
    brake.emissiveIntensity=t>(brisk?.36:.15)&&t<.58?2.7:.15;
    driveDial.rotation.y=-t*pi*1.6;
  }
  poseCar(.45,false);

  const anchors: Record<ProjectId, THREE.Object3D> = {
    travel: globe, telematics: roadway,
    maple: traceScreen,
    arkanoid: gameScreen,
    evenmint: ledgerPage,
    utamado: record,
    "floating-scratchpad": laptopDisplay,
    pulsepoint: phoneDisplay,
    inkflow: framedPrint,
  };
  const lightTargets: Record<ProjectId, THREE.Vector3> = {
    travel: new THREE.Vector3(.93,.84,2.76), telematics: new THREE.Vector3(3.25,1.19,-.78),
    maple: new THREE.Vector3(-1.65, 2.04, -2.15),
    arkanoid: new THREE.Vector3(-3.46, 2.31, 2.28),
    evenmint: new THREE.Vector3(-1.62, 1.84, 0.24),
    utamado: new THREE.Vector3(2.18, 2.06, -1.79),
    "floating-scratchpad": new THREE.Vector3(3.45, 1.31, 1.35),
    pulsepoint: new THREE.Vector3(0.23, 1.34, 1.46),
    inkflow: new THREE.Vector3(-3.99, 2.47, -0.32),
  };
  const interactables: Record<ProjectId, THREE.Mesh> = {
    travel: box(new THREE.MeshBasicMaterial({visible:false}),.73,.52,.43,.95,.94,2.76),
    telematics: box(new THREE.MeshBasicMaterial({visible:false}),1.73,.43,.91,3.25,1.13,-.78),
    maple: box(new THREE.MeshBasicMaterial({ visible: false }), 2.13, .66, 1.06, -1.65, 1.62, -2.24),
    arkanoid: box(new THREE.MeshBasicMaterial({ visible: false }), 1.05, 2.03, .85, -3.46, 1.12, 2.28),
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

  const hardware = { framedPrint, ledgerPage, receipt, laptopDisplay, phoneDisplay, globe, card, driveDial, gameScreen, joystick, startKey, playKey, dial, traceScreen, transport };
  return { scene, curlReceipt, lid, printOriginal, poseCar, spinGlobe, poseGlobe, ravine, hardware, rain, ceiling, screenMaps, exterior, anchors, lightTargets, interactables, ledger, receipt, writeLedger, record, armPivot, focusLight, lamp };
}
