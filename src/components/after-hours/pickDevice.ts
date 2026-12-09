import { destinations } from "./destinations";
import * as THREE from "three";
import type { createApartment } from "./apartment";
import type { DeviceRef } from "./deviceControls";
import type { ProjectId } from "./projects";

type Hardware = Awaited<ReturnType<typeof createApartment>>["hardware"];
type Part = keyof Hardware;
const parts: Partial<Record<ProjectId, Part[]>> = {
  evenmint: ["ledgerPage","receipt"], pulsepoint: ["phoneDisplay"],
  inkflow: ["framedPrint"], "floating-scratchpad": ["laptopDisplay"],
  travel: ["globe", "card"],
  telematics: ["driveDial"],
  arkanoid: ["startKey", "joystick", "gameScreen"],
  maple: ["playKey", "dial", "traceScreen"],
  utamado: ["transport"],
};

export function bindDeviceControls(
  canvas: HTMLCanvasElement,
  camera: THREE.PerspectiveCamera,
  hardware: Hardware,
  spinGlobe: (delta:number)=>void,
  controls: DeviceRef,
  selected: () => ProjectId | null,
  redraw: () => void,
) {
  const ray = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  const point = new THREE.Vector3();
  const stickCenter = new THREE.Vector3(0, .15, 0);
  const screenLocal = new THREE.Vector3();
  const screenPlane = new THREE.Plane();
  const normal = new THREE.Vector3();
  let grip: { id: number; part: Part; project: ProjectId; origin: number; value: number } | null = null;
  let steer = 0;
  let keyboardControl: ProjectId | null = null;
  let pressTime = -Infinity;
  let pressedKey: "transport" | "playKey" | "startKey" = "startKey";
  const keyRest = { playKey: hardware.playKey.position.z, startKey: hardware.startKey.position.y, transport: hardware.transport.position.y };

  function setRay(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    cursor.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(cursor, camera);
    return rect;
  }

  function pick(event: PointerEvent, project: ProjectId) {
    const available = parts[project] ?? [];
    const rect = setRay(event);
    if(project==="travel") return available.find(part=>ray.intersectObject(hardware[part],true).length>0);
    // Give small physical buttons a finger-sized hit area centered on the projected mesh.
    let nearest: Part | undefined;
    let best = event.pointerType === "touch" ? 24 : 13;
    for (const part of available) {
      if (part === "traceScreen" || part === "gameScreen") continue;
      point.set(0, 0, 0);
      if (part === "joystick") point.copy(stickCenter);
      hardware[part].localToWorld(point).project(camera);
      const distance = Math.hypot((point.x - cursor.x) * rect.width / 2, (point.y - cursor.y) * rect.height / 2);
      if (distance < best) { best = distance; nearest = part; }
    }
    return nearest ?? available.find(part => ray.intersectObject(hardware[part], true).length > 0);
  }

  function moveGrip(event: PointerEvent) {
    const device = controls.current;
    if (!grip || grip.id !== event.pointerId || grip.project !== device?.project) return;
    const rect = setRay(event);
    const delta = (event.clientX - grip.origin) / rect.width;
    if(grip.part==="globe" && device.project==="travel" && event.type==="pointermove"){
      spinGlobe((event.clientX-grip.origin)*.017);
      grip.origin=event.clientX;
    }
    if (grip.part === "joystick" && device.project === "arkanoid") {
      steer = THREE.MathUtils.clamp(delta * 10, -1, 1);
      device.steer(steer);
    }
    if (grip.part === "driveDial" && device.project === "telematics") device.seek(grip.value + delta * 2);
    if (grip.part === "dial" && device.project === "maple") device.seek(grip.value + delta * 2.8);
    if (grip.part === "gameScreen" || grip.part === "traceScreen") {
      const screen = hardware[grip.part];
      screen.getWorldDirection(normal);
      screenPlane.setFromNormalAndCoplanarPoint(normal, screen.getWorldPosition(point));
      if (ray.ray.intersectPlane(screenPlane, screenLocal)) {
        screen.worldToLocal(screenLocal);
        const width = (screen.geometry as THREE.PlaneGeometry).parameters.width;
        const value = THREE.MathUtils.clamp(screenLocal.x / width + .5, 0, 1);
        if (device.project === "maple") device.seek(value);
        if (device.project === "arkanoid") device.point(value);
      }
    }
    redraw();
  }

  function down(event: PointerEvent) {
    const device = controls.current;
    if (!device || device.project !== selected() || grip || event.button !== 0) return;
    const part = pick(event, device.project);
    if (!part) return;
    canvas.focus({ preventScroll: true });
    grip = { id: event.pointerId, part, project: device.project, origin: event.clientX, value: device.project === "maple" || device.project === "telematics" ? device.position() : 0 };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
    if (part === "startKey" || part === "transport" || part === "playKey") {
      pressedKey = part;
      pressTime = performance.now();
      device.toggle();
    }
    if (device.project==="inkflow") {
      const uv=ray.intersectObject(hardware.framedPrint)[0]?.uv;
      device.reveal(uv ? THREE.MathUtils.clamp((uv.x*260-27)/205,0,1) : .5, uv ? THREE.MathUtils.clamp(((1-uv.y)*346-26)/244,0,1) : .5);
    }
    if (device.project==="evenmint" || device.project==="pulsepoint" || device.project==="floating-scratchpad") device.toggle();
    if (device.project==="travel"){
      if(part==="card") device.toggle();
      if(part==="globe"){
        const hit=ray.intersectObject(hardware.globe,true)[0];
        const destination=hit?.object.userData.destination;
        if(typeof destination==="number") device.select(destination);
        else spinGlobe(0);
      }
    }
    moveGrip(event);
  }

  function move(event: PointerEvent) {
    if (grip) return moveGrip(event);
    const project = selected();
    if (project) canvas.style.cursor = pick(event, project) ? "pointer" : "";
  }

  function release() {
    if (!grip) return;
    const id = grip.id;
    grip = null;
    steer = 0;
    if (controls.current?.project === "arkanoid") controls.current.steer(0);
    canvas.style.cursor = "";
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    redraw();
  }

  function keyDown(event: KeyboardEvent) {
    const device = controls.current;
    if (!device || device.project !== selected()) return;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (event.repeat) return;
      if (device.project === "arkanoid" || device.project === "maple" || device.project === "utamado") {
        pressedKey = device.project === "arkanoid" ? "startKey" : device.project === "maple" ? "playKey" : "transport";
        pressTime = performance.now();
      }
      device.toggle();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (!("seek" in device) && device.project !== "arkanoid" && device.project !== "travel") return;
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      if (device.project === "arkanoid") {
        steer = direction;
        keyboardControl = device.project;
        device.steer(steer);
      } else if(device.project==="travel") device.select((device.current().index+direction+destinations.length)%destinations.length);
      else device.seek(device.position() + direction * .01);
    } else return;
    redraw();
  }

  function releaseKeys() {
    if (!keyboardControl) return;
    keyboardControl = null;
    steer = 0;
    if (controls.current?.project === "arkanoid") controls.current.steer(0);
    redraw();
  }

  function keyUp(event: KeyboardEvent) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") releaseKeys();
  }

  function up(event: PointerEvent) {
    if (grip?.id === event.pointerId) release();
  }

  canvas.addEventListener("keydown", keyDown);
  canvas.addEventListener("keyup", keyUp);
  canvas.addEventListener("blur", releaseKeys);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);
  window.addEventListener("blur", release);

  return {
    pose(dt: number, now: number) {
      if (keyboardControl && selected() !== keyboardControl) releaseKeys();
      if (grip && selected() !== grip.project) release();
      const device = controls.current;
      if (device?.project === "maple") hardware.dial.rotation.z = -device.position() * Math.PI * 1.65;
      const stick = hardware.joystick;
      const target = -steer * .48;
      stick.rotation.z = THREE.MathUtils.damp(stick.rotation.z, target, 21, dt / 1000);
      const down = grip?.part === pressedKey || now - pressTime < 125;
      const key = hardware[pressedKey];
      const axis = pressedKey === "playKey" ? "z" : "y";
      const targetDepth = keyRest[pressedKey] - (down ? .021 : 0);
      key.position[axis] = THREE.MathUtils.damp(key.position[axis], targetDepth, 32, dt / 1000);
      return now - pressTime < 150 || Math.abs(key.position[axis] - targetDepth) > .0001 || Math.abs(stick.rotation.z - target) > .001;
    },
    dispose() {
      canvas.removeEventListener("keydown", keyDown);
      canvas.removeEventListener("keyup", keyUp);
      canvas.removeEventListener("blur", releaseKeys);
      releaseKeys();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      window.removeEventListener("blur", release);
      release();
    },
  };
}
