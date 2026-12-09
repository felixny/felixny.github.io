"use client";

import { useEffect, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { ChevronLeft, ChevronRight, DoorOpen, Film, RotateCcw, SkipForward } from "lucide-react";
import * as THREE from "three";
import { disposeScene } from "./disposeScene";
import { createApartment } from "./apartment";
import { projectIds, type ProjectId } from "./projects";
import { bindDeviceControls } from "./pickDevice";
import type { DeviceRef } from "./deviceControls";
import type { LedgerInput } from "./settlement";

const views = {
  travel: { yaw: .22, pitch: 1.08, distance: 1.20, target: [.93,.89,2.76] },
  telematics: { yaw: .36, pitch: .94, distance: 2.08, target: [3.25,1.10,-.78] },
  wide: { yaw: 0.68, pitch: 1.01, distance: 15.6, target: [0, 1.23, 0] },
  evenmint: { yaw: 0.31, pitch: 0.84, distance: 3.68, target: [-1.58, 1.09, 0.18] },
  utamado: { yaw: 0.19, pitch: 0.72, distance: 1.98, target: [1.77, 1.34, -2.06] },
  "floating-scratchpad": { yaw: 0.43, pitch: 1.11, distance: 2.05, target: [3.37, 0.79, 1.20] },
  pulsepoint: { yaw: 0.36, pitch: 1.15, distance: 1.22, target: [0.22, 0.87, 1.40] },
  maple: { yaw: 0.16, pitch: 1.13, distance: 2.50, target: [-1.69, 1.62, -2.15] },
  arkanoid: { yaw: 0.50, pitch: 1.22, distance: 1.70, target: [-3.40, 1.58, 2.43] },
  inkflow: { yaw: 1.31, pitch: 1.40, distance: 2.14, target: [-4.05, 2.12, -0.31] },
} as const;

const openingLength = 2850;
const exteriorView = { yaw: 0.41, pitch: 1.22, height: 1.69, zoom: 0.97 };

type Props = {
  controls: DeviceRef;
  display: RefObject<HTMLCanvasElement>;
  repaint: MutableRefObject<(() => void) | null>;
  focus: ProjectId | null;
  playing: boolean;
  ledgerInput: LedgerInput;
  stage: RefObject<HTMLDivElement>;
  onSelect: (project: ProjectId) => void;
};

export default function RoomScene({ focus, playing, ledgerInput, stage, onSelect, display, repaint, controls }: Props) {
  const [inside, setInside] = useState(false);
  const [following, setFollowing] = useState(false);
  const followView = useRef(false);
  useEffect(() => {
    followView.current = following && focus === "maple";
    if (focus !== "maple") setFollowing(false);
    redraw.current?.();
  }, [following, focus]);
  const insideView = useRef(false);
  const mount = useRef<HTMLDivElement>(null);
  const selection = useRef(focus);
  const audioPlaying = useRef(playing);
  const ledgerValues = useRef(ledgerInput);
  const selectProject = useRef(onSelect);
  const redraw = useRef<() => void>();
  const turn = useRef<(delta: number) => void>();
  const reset = useRef<() => void>();
  const playOpening = useRef<() => void>();

  useEffect(() => {
    insideView.current = inside;
    selection.current = focus;
    audioPlaying.current = playing;
    ledgerValues.current = ledgerInput;
    selectProject.current = onSelect;
    redraw.current?.();
  }, [focus, playing, ledgerInput, onSelect, inside]);

  useEffect(() => {
    const container = mount.current;
    const room = stage.current;
    if (!container || !room) return;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | undefined;
    let teardown: (() => void) | undefined;

    async function init(container: HTMLElement, room: HTMLElement) {
      const surface = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer = surface;
      surface.outputColorSpace = THREE.SRGBColorSpace;
      surface.toneMapping = THREE.ACESFilmicToneMapping;
      surface.toneMappingExposure = 1.04;
      surface.localClippingEnabled = true;
      surface.shadowMap.enabled = true;
      surface.shadowMap.type = THREE.PCFShadowMap;
      surface.shadowMap.autoUpdate = false;
      surface.shadowMap.needsUpdate = true;
      const apartment = await createApartment(surface);
      if (disposed) {
        disposeScene(apartment.scene);
        return;
      }

      const { scene, exterior, anchors, interactables, receipt, writeLedger, record, armPivot, focusLight, lamp } = apartment;
      const hitTargets = projectIds.map((project) => interactables[project]);
      let displayDirty = true;
      let idleTimer: ReturnType<typeof setTimeout> | undefined;
      let visible = true;
      const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 65);
      const position = new THREE.Spherical(views.wide.distance, views.wide.pitch, views.wide.yaw);
      const aim = new THREE.Vector3(...views.wide.target);
      const nextAim = new THREE.Vector3();
      const projected = new THREE.Vector3();
      const ray = new THREE.Raycaster();
      const cursor = new THREE.Vector2();
      const canvas = surface.domElement;
      const device = bindDeviceControls(canvas, camera, apartment.hardware, apartment.spinGlobe, controls, () => selection.current, schedule);
      let orbitYaw: number = views.wide.yaw;
      let orbitPitch: number = views.wide.pitch;
      let wideDistance: number = views.wide.distance;
      let frame: number | null = null;
      let last = 0;
      let openingStarted: number | null = performance.now();
      let exteriorProgress = -1;
      let printed = ledgerValues.current;
      let receiptChangedAt = -Infinity;
      let recordSpeed = 0;
      let cueProgress = 0;
      let wasInside = false;
      let wasFollowing = false;
      let headYaw = 0;
      let headPitch = 0;
      const seat = new THREE.Vector3(2.73, 1.75, 2.81);
      let activeFocus: ProjectId | null = null;
      const startAim = new THREE.Vector3();
      const startPose = new THREE.Spherical();
      let travelStarted = -Infinity;
      let pointer: { id: number; x: number; y: number; moved: boolean } | null = null;
      let resize: ResizeObserver | undefined;

      function schedule() {
        clearTimeout(idleTimer);
        if (visible && !document.hidden && frame === null) frame = requestAnimationFrame(render);
      }

      function poseExterior(progress: number) {
        if (progress === exteriorProgress) return;
        exteriorProgress = progress;
        exterior.front.visible = progress < 0.79;
        exterior.side.visible = progress < 0.87;
        exterior.roof.visible = progress < 0.62;
        exterior.front.position.y = 0.104 - 3.43 * THREE.MathUtils.smoothstep(progress, 0.16, 0.79);
        exterior.side.position.y = 0.104 - 3.43 * THREE.MathUtils.smoothstep(progress, 0.26, 0.87);
        exterior.roof.position.y = 3.48 + 2.28 * THREE.MathUtils.smoothstep(progress, 0.04, 0.59);
        for (const surface of exterior.roofMaterials) surface.opacity = 1 - THREE.MathUtils.smoothstep(progress, 0.22, 0.62);
        lamp.intensity = 3 + 21 * THREE.MathUtils.smoothstep(progress, 0.29, 0.87);
      }

      function openingProgress(now: number, project: ProjectId | null) {
        if (openingStarted === null) return 1;
        const progress = project ? 1 : Math.min(1, (now - openingStarted) / openingLength);
        if (progress >= 1) {
          openingStarted = null;
          delete room.dataset.opening;
        }
        return progress;
      }

      function render(now: number) {
        frame = null;
        const dt = last ? Math.min(now - last, 140) : 16;
        last = now;
        const project = selection.current;
        const progress = openingProgress(now, project);
        const opening = progress < 1;
        poseExterior(progress);
        const view = views[project ?? "wide"];
        const swing = THREE.MathUtils.smoothstep(progress, 0.04, 0.97);
        let yaw = project ? view.yaw : THREE.MathUtils.lerp(exteriorView.yaw, orbitYaw, swing);
        let pitch = project ? view.pitch : THREE.MathUtils.lerp(exteriorView.pitch, orbitPitch, swing);
        let distance = project ? view.distance * Math.max(1, 0.87 / camera.aspect) : wideDistance * THREE.MathUtils.lerp(exteriorView.zoom, 1, swing);
        const [targetX, targetY, targetZ] = view.target;
        nextAim.set(targetX, project ? targetY : THREE.MathUtils.lerp(exteriorView.height, targetY, swing), targetZ);
        const follow = project === "maple" && followView.current;
        if (project === "maple" && controls.current?.project === "maple") {
          apartment.ravine.pose(controls.current.position() * 10);
          if (follow) {
            apartment.ravine.walker.getWorldPosition(nextAim);
            nextAim.y += .09;
            yaw = -.18; pitch = 1.27;
            distance = .92 * Math.max(1, .92 / camera.aspect);
          }
        }
        const seated = !project && insideView.current;
        if (seated) room.dataset.inside = "true";
        else delete room.dataset.inside;
        if (seated) {
          yaw = .53 + headYaw;
          pitch = 1.50 + headPitch;
          distance = 4.85;
          nextAim.setFromSphericalCoords(distance, pitch, yaw).multiplyScalar(-1).add(seat);
        }
        const changedView = wasInside !== seated || activeFocus !== project || wasFollowing !== follow;
        wasFollowing = follow;
        wasInside = seated;
        if (changedView) {
          startAim.copy(aim);
          startPose.copy(position);
          travelStarted = now;
          displayDirty = true;
        }
        const travel = Math.min(1, (now - travelStarted) / 1150);
        const ease = THREE.MathUtils.smootherstep(travel, 0, 1);
        const fraction = opening ? 1 : 1 - Math.exp(-dt / 132);
        if (travel < 1 && !opening) {
          // Separate the pan and dolly slightly, keeping clearance over the furniture.
          aim.lerpVectors(startAim, nextAim, ease);
          aim.y += Math.sin(ease * Math.PI) * .25;
          position.theta = THREE.MathUtils.lerp(startPose.theta, yaw, ease);
          position.phi = THREE.MathUtils.lerp(startPose.phi, pitch, ease);
          position.radius = THREE.MathUtils.lerp(startPose.radius, distance, THREE.MathUtils.smootherstep(travel, .06, 1));
        } else {
          position.theta = THREE.MathUtils.lerp(position.theta, yaw, fraction);
          position.phi = THREE.MathUtils.lerp(position.phi, pitch, fraction);
          position.radius = THREE.MathUtils.lerp(position.radius, distance, fraction);
          aim.lerp(nextAim, fraction);
        }
        camera.position.setFromSpherical(position).add(aim);
        if (seated && travel === 1) camera.position.copy(seat);
        camera.lookAt(aim);
        apartment.ceiling.visible = seated && camera.position.y < 3.35 && Math.abs(camera.position.x) < 4.2 && Math.abs(camera.position.z) < 3.03;

        if (activeFocus !== project) {
          if(activeFocus==="inkflow"){
            const map=apartment.screenMaps.inkflow;
            (map.image as HTMLCanvasElement).getContext("2d")?.drawImage(apartment.printOriginal,0,0);
            map.needsUpdate=true;
          }
          activeFocus = project;
          const instruction = project === "travel" ? "Travel globe. Arrow keys choose a destination. Space flips the postcard."
            : project === "telematics" ? "Night drive. Drag the brass dial or use the arrow keys to scrub. Press Space to change driving style."
            : project === "arkanoid" ? "Arcade cabinet. Space to play or pause. Hold the arrow keys to steer."
            : project === "maple" ? "Maple replay. Space plays or pauses. Arrow keys scrub through the crossing."
            : project === "utamado" ? "Turntable. Press Space to play or pause."
            : project === "inkflow" ? "Tap the framed print or press Space to spread ink."
            : project === "pulsepoint" ? "Tap the phone or press Space to pause or resume its feed."
            : project === "evenmint" ? "Tap the ledger or press Space to apply or remove the credit."
            : project === "floating-scratchpad" ? "Tap the laptop or press Space to toggle click-through." : "";
          canvas.tabIndex = instruction ? 0 : -1;
          if (instruction) canvas.setAttribute("aria-label", instruction);
          else canvas.removeAttribute("aria-label");
          if (project) {
            focusLight.position.copy(apartment.lightTargets[project]).add(new THREE.Vector3(0, 0.7, 0.35));
            focusLight.color.set(project === "utamado" || project === "pulsepoint" ? "#a4bfff" : "#ffcf9d");
          }
        }
        if (printed !== ledgerValues.current) {
          printed = ledgerValues.current;
          writeLedger(printed);
          if (project === "evenmint") receiptChangedAt = now;
        }
        const paperMotion = Math.min(1, (now - receiptChangedAt) / 425);
        const nudge = project === "evenmint" ? Math.sin(paperMotion * Math.PI) : 0;
        apartment.curlReceipt(nudge);
        receipt.position.y = 0.005 + 0.014 * nudge;
        receipt.rotation.z = -0.42 + 0.18 * nudge;
        focusLight.intensity = THREE.MathUtils.lerp(focusLight.intensity, project === "maple" ? 1.65 : project ? 5.4 : 0, fraction);
        const spinning = project === "utamado" && audioPlaying.current;
        const targetSpeed = spinning ? Math.PI * 2 / 1800 : 0; // 33⅓ rpm, radians per millisecond.
        cueProgress = THREE.MathUtils.clamp(cueProgress + (spinning ? dt : -dt) / 820, 0, 1);
        const armAngle = THREE.MathUtils.lerp(.19, -.51, THREE.MathUtils.smootherstep(cueProgress, .16, .82));
        recordSpeed = THREE.MathUtils.lerp(recordSpeed, targetSpeed, fraction);
        if (!spinning && recordSpeed < 0.00007) recordSpeed = 0;
        record.rotation.y -= dt * recordSpeed;
        armPivot.rotation.y = THREE.MathUtils.lerp(armPivot.rotation.y, armAngle, fraction);
        const raised = THREE.MathUtils.smoothstep(cueProgress, 0, .18) * (1 - THREE.MathUtils.smoothstep(cueProgress, .78, 1));
        armPivot.rotation.x = -.12 * raised + .093 * THREE.MathUtils.smoothstep(cueProgress, .79, 1);

        if (displayDirty && display.current && (project === "arkanoid" || project === "maple" || project === "pulsepoint" || project === "inkflow" || project === "floating-scratchpad")) {
          const map = apartment.screenMaps[project];
          const ctx=(map.image as HTMLCanvasElement).getContext("2d");
          if (project==="inkflow") {
            ctx?.drawImage(apartment.printOriginal,0,0);
            ctx?.drawImage(display.current,27,26,205,244);
          } else ctx?.drawImage(display.current,0,0);
          map.needsUpdate = true;
          displayDirty = false;
        }
        const deviceState = controls.current;
        if (project === "telematics" && deviceState?.project === project) apartment.poseCar(deviceState.position(), deviceState.brisk());
        const globeMoving = project === "travel" && deviceState?.project === project && apartment.poseGlobe(dt, deviceState.current());
        const lidAngle = project === "floating-scratchpad" ? -.40 : -.19;
        apartment.lid.rotation.x = THREE.MathUtils.damp(apartment.lid.rotation.x,lidAngle,5,dt/1000);
        const hardwareMoving = device.pose(dt, now);
        apartment.rain.uniforms.seconds.value = now / 1000;
        surface.render(scene, camera);
        const overview = !project && !seated && !opening && travel === 1;
        if (overview) {
          for (const id of projectIds) {
            anchors[id].getWorldPosition(projected).project(camera);
            const x = (projected.x + 1) * 50;
            const y = (1 - projected.y) * 50;
            room.style.setProperty(`--${id}-x`, `${x}%`);
            room.style.setProperty(`--${id}-y`, `${y}%`);
          }
        }
        room.toggleAttribute("data-overview", overview);
        const remaining = Math.abs(position.theta - yaw) + Math.abs(position.phi - pitch) +
          Math.abs(position.radius - distance) + aim.distanceTo(nextAim) +
          Math.abs(armPivot.rotation.y - armAngle) + recordSpeed * 10;
        if (Math.abs(apartment.lid.rotation.x-lidAngle)>.001 || globeMoving || hardwareMoving || travel < 1 || opening || spinning || cueProgress > 0 || paperMotion < 1 || remaining > 0.001) schedule();
        else {
          last = 0;
          if (!project || project === "travel" || project === "telematics" || project === "maple" || project === "utamado") idleTimer = setTimeout(schedule, 90);
        }
      }

      function measure() {
        const { clientWidth: width, clientHeight: height } = room;
        if (!width || !height) return;
        camera.aspect = width / height;
        wideDistance = views.wide.distance * Math.max(1, 1.16 / camera.aspect);
        camera.updateProjectionMatrix();
        surface.setPixelRatio(Math.min(window.devicePixelRatio, 1.6, Math.sqrt(2400000 / (width * height))));
        surface.setSize(width, height, false);
        schedule();
      }

      function hit(event: PointerEvent): ProjectId | undefined {
        if (openingStarted !== null) return undefined;
        const bounds = canvas.getBoundingClientRect();
        cursor.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
        ray.setFromCamera(cursor, camera);
        return ray.intersectObjects(hitTargets, false)[0]?.object.userData.project as ProjectId | undefined;
      }

      function startDrag(event: PointerEvent) {
        if (selection.current || event.button !== 0 || pointer) return;
        const skip = openingStarted !== null;
        if (skip) finishOpening();
        pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: skip };
        canvas.setPointerCapture(event.pointerId);
      }

      function moveDrag(event: PointerEvent) {
        if (selection.current) return;
        if (!pointer || pointer.id !== event.pointerId) {
          canvas.style.cursor = !selection.current && hit(event) ? "pointer" : "";
          return;
        }
        const dx = event.clientX - pointer.x;
        const dy = event.clientY - pointer.y;
        if (!pointer.moved && Math.hypot(dx, dy) < 5) return;
        pointer.moved = true;
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        canvas.style.cursor = "grabbing";
        if (insideView.current) {
          headYaw = THREE.MathUtils.clamp(headYaw + dx * .0035, -.95, .85);
          headPitch = THREE.MathUtils.clamp(headPitch - dy * .0025, -.38, .32);
          schedule();
          return;
        }
        orbitYaw = THREE.MathUtils.clamp(orbitYaw - dx * 0.007, -0.42, 1.34);
        if (event.pointerType !== "touch") orbitPitch = THREE.MathUtils.clamp(orbitPitch - dy * 0.005, 0.68, 1.26);
        schedule();
      }

      function endDrag(event: PointerEvent) {
        if (pointer?.id !== event.pointerId) return;
        if (!pointer.moved && event.type === "pointerup") {
          const project = hit(event);
          if (project) selectProject.current(project);
        }
        pointer = null;
        canvas.style.cursor = "";
        if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      }

      function loseContext() {
        teardown?.();
        teardown = undefined;
      }

      function finishOpening() {
        openingStarted = null;
        delete room.dataset.opening;
        schedule();
      }

      const visibility = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      });
      visibility.observe(room);
      document.addEventListener("visibilitychange", schedule);
      repaint.current = () => { displayDirty = true; schedule(); };
      teardown = () => {
        device.dispose();
        clearTimeout(idleTimer);
        visibility.disconnect();
        document.removeEventListener("visibilitychange", schedule);
        repaint.current = null;
        if (frame !== null) cancelAnimationFrame(frame);
        resize?.disconnect();
        canvas.removeEventListener("webglcontextlost", loseContext);
        canvas.removeEventListener("pointerdown", startDrag);
        canvas.removeEventListener("pointermove", moveDrag);
        canvas.removeEventListener("pointerup", endDrag);
        canvas.removeEventListener("pointercancel", endDrag);
        canvas.remove();
        delete room.dataset.live;
        delete room.dataset.overview;
        delete room.dataset.inside;
        delete room.dataset.opening;
        for (const id of projectIds) {
          room.style.removeProperty(`--${id}-x`);
          room.style.removeProperty(`--${id}-y`);
        }
        redraw.current = undefined;
        reset.current = undefined;
        turn.current = undefined;
        playOpening.current = undefined;
        disposeScene(scene);
        surface.dispose();
        if (!surface.getContext().isContextLost()) surface.forceContextLoss();
        renderer = undefined;
      };

      redraw.current = schedule;
      turn.current = (delta) => {
        finishOpening();
        if (insideView.current) headYaw = THREE.MathUtils.clamp(headYaw + delta, -.95, .85);
        else orbitYaw = THREE.MathUtils.clamp(orbitYaw + delta, -0.42, 1.34);
        schedule();
      };
      reset.current = () => {
        finishOpening();
        headYaw = headPitch = 0;
        orbitYaw = views.wide.yaw;
        orbitPitch = views.wide.pitch;
        schedule();
      };
      playOpening.current = () => {
        if (openingStarted !== null) {
          finishOpening();
          return;
        }
        orbitYaw = views.wide.yaw;
        orbitPitch = views.wide.pitch;
        openingStarted = performance.now();
        room.dataset.opening = "true";
        schedule();
      };

      resize = new ResizeObserver(measure);
      resize.observe(room);
      canvas.addEventListener("webglcontextlost", loseContext);
      canvas.addEventListener("pointerdown", startDrag);
      canvas.addEventListener("pointermove", moveDrag);
      canvas.addEventListener("pointerup", endDrag);
      canvas.addEventListener("pointercancel", endDrag);
      container.append(canvas);
      measure();
      position.radius = wideDistance;
      if (frame !== null) cancelAnimationFrame(frame);
      room.dataset.opening = "true";
      writeLedger(printed);
      render(performance.now());
      room.dataset.live = "true";
    }

    void init(container, room).catch(() => {
      teardown?.();
      teardown = undefined;
      renderer?.dispose();
      renderer = undefined;
    });
    return () => {
      disposed = true;
      teardown?.();
      renderer?.dispose();
    };
  }, [stage, display, repaint, controls]);

  return (
    <>
      <div className="ah-room-canvas" ref={mount} aria-hidden={!focus} />
      {focus === "maple" && <button className="ah-maple-camera" type="button" aria-pressed={following} onClick={() => setFollowing(value => !value)}>
        {following ? "Show whole model" : "Follow hiker"}
      </button>}
      {!focus && !inside && (
        <button className="ah-room-opening" type="button" onClick={() => playOpening.current?.()}>
          <span className="ah-replay"><Film size={14} aria-hidden /> Replay opening</span>
          <span className="ah-skip-opening"><SkipForward size={14} aria-hidden /> Skip opening</span>
        </button>
      )}
      {!focus && (
        <div className="ah-room-controls" aria-label="Room camera">
          <button className="ah-view-switch" type="button" aria-pressed={inside} onClick={() => {
            if (stage.current?.dataset.opening) playOpening.current?.();
            setInside(value => !value);
          }}><DoorOpen size={15} aria-hidden /> {inside ? "Room overview" : "Step inside"}</button>
          <button type="button" aria-label="Rotate room left" onClick={() => turn.current?.(0.32)}><ChevronLeft size={18} aria-hidden /></button>
          <button type="button" aria-label="Reset room angle" onClick={() => reset.current?.()}><RotateCcw size={15} aria-hidden /></button>
          <button type="button" aria-label="Rotate room right" onClick={() => turn.current?.(-0.32)}><ChevronRight size={18} aria-hidden /></button>
          <span>{inside ? "Drag to look" : "Drag to orbit"}</span>
        </div>
      )}
    </>
  );
}
