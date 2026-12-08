"use client";

import { useEffect, useRef, type RefObject } from "react";
import { ChevronLeft, ChevronRight, Film, RotateCcw, SkipForward } from "lucide-react";
import * as THREE from "three";
import { createApartment, disposeApartment } from "./apartment";
import { projectIds, type ProjectId } from "./projects";
import type { LedgerInput } from "./settlement";

const views = {
  wide: { yaw: 0.68, pitch: 1.01, distance: 15.6, target: [0, 1.23, 0] },
  evenmint: { yaw: 0.31, pitch: 0.84, distance: 3.68, target: [-1.58, 1.09, 0.18] },
  utamado: { yaw: 0.31, pitch: 1.05, distance: 3.59, target: [1.95, 1.51, -1.98] },
  "floating-scratchpad": { yaw: 0.43, pitch: 1.11, distance: 2.05, target: [3.37, 0.79, 1.20] },
  pulsepoint: { yaw: 0.36, pitch: 1.15, distance: 1.22, target: [0.22, 0.87, 1.40] },
  inkflow: { yaw: 1.31, pitch: 1.40, distance: 2.14, target: [-4.05, 2.12, -0.31] },
} as const;

const openingLength = 2050;
const exteriorView = { yaw: 0.41, pitch: 1.22, height: 1.69, zoom: 0.97 };

type Props = {
  focus: ProjectId | null;
  playing: boolean;
  ledgerInput: LedgerInput;
  stage: RefObject<HTMLDivElement>;
  onSelect: (project: ProjectId) => void;
};

export default function RoomScene({ focus, playing, ledgerInput, stage, onSelect }: Props) {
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
    selection.current = focus;
    audioPlaying.current = playing;
    ledgerValues.current = ledgerInput;
    selectProject.current = onSelect;
    redraw.current?.();
  }, [focus, playing, ledgerInput, onSelect]);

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
        disposeApartment(apartment.scene);
        return;
      }

      const { scene, exterior, anchors, interactables, ledger, receipt, writeLedger, record, armPivot, focusLight, lamp } = apartment;
      const hitTargets = projectIds.map((project) => interactables[project]);
      const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 65);
      const position = new THREE.Spherical(views.wide.distance, views.wide.pitch, views.wide.yaw);
      const aim = new THREE.Vector3(...views.wide.target);
      const nextAim = new THREE.Vector3();
      const projected = new THREE.Vector3();
      const ray = new THREE.Raycaster();
      const cursor = new THREE.Vector2();
      const canvas = surface.domElement;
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
      let activeFocus: ProjectId | null = null;
      let pointer: { id: number; x: number; y: number; moved: boolean } | null = null;
      let resize: ResizeObserver | undefined;

      function schedule() {
        if (frame === null) frame = requestAnimationFrame(render);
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
        lamp.intensity = 3 + 30 * THREE.MathUtils.smoothstep(progress, 0.29, 0.87);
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
        const yaw = project ? view.yaw : THREE.MathUtils.lerp(exteriorView.yaw, orbitYaw, swing);
        const pitch = project ? view.pitch : THREE.MathUtils.lerp(exteriorView.pitch, orbitPitch, swing);
        const distance = project ? view.distance * Math.max(1, 0.87 / camera.aspect) : wideDistance * THREE.MathUtils.lerp(exteriorView.zoom, 1, swing);
        const [targetX, targetY, targetZ] = view.target;
        nextAim.set(targetX, project ? targetY : THREE.MathUtils.lerp(exteriorView.height, targetY, swing), targetZ);
        const fraction = opening ? 1 : 1 - Math.exp(-dt / 132);
        position.theta = THREE.MathUtils.lerp(position.theta, yaw, fraction);
        position.phi = THREE.MathUtils.lerp(position.phi, pitch, fraction);
        position.radius = THREE.MathUtils.lerp(position.radius, distance, fraction);
        aim.lerp(nextAim, fraction);
        camera.position.setFromSpherical(position).add(aim);
        camera.lookAt(aim);

        if (activeFocus !== project) {
          activeFocus = project;
          if (project) {
            focusLight.position.copy(anchors[project]).add(new THREE.Vector3(0, 0.7, 0.35));
            focusLight.color.set(project === "utamado" || project === "pulsepoint" ? "#a4bfff" : "#ffcf9d");
          }
        }
        const lift = project === "evenmint" ? 1.39 : 1.29;
        ledger.position.y = THREE.MathUtils.lerp(ledger.position.y, lift, fraction);
        ledger.rotation.x = THREE.MathUtils.lerp(ledger.rotation.x, project === "evenmint" ? -0.13 : 0, fraction);
        if (printed !== ledgerValues.current) {
          printed = ledgerValues.current;
          writeLedger(printed);
          if (project === "evenmint") receiptChangedAt = now;
        }
        const paperMotion = Math.min(1, (now - receiptChangedAt) / 425);
        const nudge = project === "evenmint" ? Math.sin(paperMotion * Math.PI) : 0;
        receipt.position.y = 0.005 + 0.11 * nudge;
        receipt.rotation.z = -0.42 + 0.18 * nudge;
        focusLight.intensity = THREE.MathUtils.lerp(focusLight.intensity, project ? 5.4 : 0, fraction);
        const spinning = project === "utamado" && audioPlaying.current;
        const targetSpeed = spinning ? 0.0035 : 0;
        const armAngle = spinning ? -0.51 : 0.19;
        recordSpeed = THREE.MathUtils.lerp(recordSpeed, targetSpeed, fraction);
        if (!spinning && recordSpeed < 0.00007) recordSpeed = 0;
        record.rotation.y += Math.min(dt, 50) * recordSpeed;
        armPivot.rotation.y = THREE.MathUtils.lerp(armPivot.rotation.y, armAngle, fraction);
        armPivot.rotation.z = THREE.MathUtils.lerp(armPivot.rotation.z, spinning ? 0.095 : 0, fraction);

        surface.render(scene, camera);
        if (!project && position.radius > wideDistance * 0.80) {
          for (const id of projectIds) {
            projected.copy(anchors[id]).project(camera);
            const x = THREE.MathUtils.clamp((projected.x + 1) * 50, 18, 82);
            const y = THREE.MathUtils.clamp((1 - projected.y) * 50, 14, 78);
            room.style.setProperty(`--${id}-x`, `${x}%`);
            room.style.setProperty(`--${id}-y`, `${y}%`);
          }
        }
        const remaining = Math.abs(position.theta - yaw) + Math.abs(position.phi - pitch) +
          Math.abs(position.radius - distance) + aim.distanceTo(nextAim) + Math.abs(ledger.position.y - lift) +
          Math.abs(armPivot.rotation.y - armAngle) + recordSpeed * 10;
        if (opening || spinning || paperMotion < 1 || remaining > 0.001) schedule();
        else last = 0;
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

      teardown = () => {
        if (frame !== null) cancelAnimationFrame(frame);
        resize?.disconnect();
        canvas.removeEventListener("webglcontextlost", loseContext);
        canvas.removeEventListener("pointerdown", startDrag);
        canvas.removeEventListener("pointermove", moveDrag);
        canvas.removeEventListener("pointerup", endDrag);
        canvas.removeEventListener("pointercancel", endDrag);
        canvas.remove();
        delete room.dataset.live;
        delete room.dataset.opening;
        for (const id of projectIds) {
          room.style.removeProperty(`--${id}-x`);
          room.style.removeProperty(`--${id}-y`);
        }
        redraw.current = undefined;
        reset.current = undefined;
        turn.current = undefined;
        playOpening.current = undefined;
        disposeApartment(scene);
        surface.dispose();
        if (!surface.getContext().isContextLost()) surface.forceContextLoss();
        renderer = undefined;
      };

      redraw.current = schedule;
      turn.current = (delta) => {
        finishOpening();
        orbitYaw = THREE.MathUtils.clamp(orbitYaw + delta, -0.42, 1.34);
        schedule();
      };
      reset.current = () => {
        finishOpening();
        orbitYaw = views.wide.yaw;
        orbitPitch = views.wide.pitch;
        position.theta = orbitYaw;
        position.phi = orbitPitch;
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
  }, [stage]);

  return (
    <>
      <div className="ah-room-canvas" ref={mount} aria-hidden="true" />
      {!focus && (
        <button className="ah-room-opening" type="button" onClick={() => playOpening.current?.()}>
          <span className="ah-replay"><Film size={14} aria-hidden /> Replay opening</span>
          <span className="ah-skip-opening"><SkipForward size={14} aria-hidden /> Skip opening</span>
        </button>
      )}
      {!focus && (
        <div className="ah-room-controls" aria-label="Room camera">
          <button type="button" aria-label="Rotate room left" onClick={() => turn.current?.(0.32)}><ChevronLeft size={18} aria-hidden /></button>
          <button type="button" aria-label="Reset room angle" onClick={() => reset.current?.()}><RotateCcw size={15} aria-hidden /></button>
          <button type="button" aria-label="Rotate room right" onClick={() => turn.current?.(-0.32)}><ChevronRight size={18} aria-hidden /></button>
          <span>Drag to orbit</span>
        </div>
      )}
    </>
  );
}
