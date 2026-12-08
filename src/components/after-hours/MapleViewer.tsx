"use client";

import { useEffect, useRef } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createMapleModel } from "./mapleModel";
import { disposeScene } from "./disposeScene";

export default function MapleViewer({ time }: { time: number }) {
  const mount = useRef<HTMLDivElement>(null);
  const clock = useRef(time);
  const redraw = useRef<() => void>();
  useEffect(() => {
    clock.current = time;
    redraw.current?.();
  }, [time]);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36, 1, 0.035, 18);
    camera.position.set(0.53, 1.22, 2.61);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    const pmrem = new T.PMREMGenerator(renderer);
    const studio = new RoomEnvironment();
    const reflections = pmrem.fromScene(studio);
    studio.dispose();
    pmrem.dispose();
    scene.environment = reflections.texture;
    scene.environmentIntensity = 0.49;
    scene.add(new T.HemisphereLight("#fff1d5", "#61665d", 1.18));
    const key = new T.DirectionalLight("#ffe2be", 2.4);
    key.position.set(-1.9, 3.2, 2.1);
    key.castShadow = true;
    Object.assign(key.shadow.camera, {
      left: -1.65,
      right: 1.65,
      top: 1.55,
      bottom: -1.55,
      far: 9,
    });
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.normalBias = 0.004;
    scene.add(key);
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Ravine miniature. Drag or use left and right arrow keys to rotate.",
    );
    const orbit = new OrbitControls(camera, canvas);
    orbit.target.set(0, 0.33, 0);
    orbit.enablePan = false;
    orbit.enableZoom = false;
    orbit.minPolarAngle = 0.4;
    orbit.maxPolarAngle = 1.49;
    orbit.update();
    let disposed = false;
    let exhibit: ReturnType<typeof createMapleModel> | undefined;
    function paint() {
      if (disposed || !exhibit) return;
      exhibit.pose(clock.current);
      renderer.render(scene, camera);
    }
    const resize = () => {
      const w = host.clientWidth,
        h = host.clientHeight;
      if (w && h) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        paint();
      }
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    function rotate(event: KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const offset = camera.position
        .clone()
        .sub(orbit.target)
        .applyAxisAngle(
          new T.Vector3(0, 1, 0),
          event.key === "ArrowRight" ? 0.15 : -0.15,
        );
      camera.position.copy(orbit.target).add(offset);
      orbit.update();
    }
    orbit.addEventListener("change", paint);
    canvas.addEventListener("keydown", rotate);
    const loader = new T.TextureLoader();
    const maps = [
      "walnut-diff.webp",
      "maple-ground.webp",
      "maple-stone.webp",
    ].map((name) => loader.load("/after-hours/models/" + name, paint));
    for (const map of maps) {
      map.colorSpace = T.SRGBColorSpace;
      map.wrapS = map.wrapT = T.RepeatWrapping;
    }
    const wood = new T.MeshStandardMaterial({ map: maps[0], roughness: 0.56 });
    exhibit = createMapleModel(wood, maps[1], maps[2]);
    scene.add(exhibit.group);
    host.append(canvas);
    resize();
    redraw.current = paint;
    function loseContext() {
      canvas.style.visibility = "hidden";
    }
    canvas.addEventListener("webglcontextlost", loseContext);
    return () => {
      disposed = true;
      redraw.current = undefined;
      ro.disconnect();
      orbit.removeEventListener("change", paint);
      orbit.dispose();
      canvas.removeEventListener("keydown", rotate);
      canvas.removeEventListener("webglcontextlost", loseContext);
      canvas.remove();
      scene.environment = null;
      reflections.dispose();
      disposeScene(scene);
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    };
  }, []);
  return <div className="ah-maple-viewer" ref={mount} />;
}
