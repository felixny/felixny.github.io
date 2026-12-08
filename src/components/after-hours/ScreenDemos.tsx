"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { DeviceRef } from "./deviceControls";
import { advanceRound, displayHeight, displayWidth, drawArcade, newRound } from "./displays";

import { drawMaple, landmarks, takeLength } from "./mapleReplay";

const MapleViewer = dynamic(() => import("./MapleViewer"), { ssr: false, loading: () => <div className="ah-maple-viewer" /> });

export type ScreenUpdate = (source: HTMLCanvasElement) => void;

export function MapleDemo({ update, controls }: { update?: ScreenUpdate; controls?: DeviceRef }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [time, setTime] = useState(0);
  const clock = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const seek = useCallback((position: number) => {
    setPlaying(false);
    clock.current = Math.max(0, Math.min(takeLength, position * takeLength));
    setTime(clock.current);
  }, []);
  const toggle = useCallback(() => {
    if (clock.current >= takeLength) { clock.current = 0; setTime(0); }
    setPlaying(value => !value);
  }, []);
  useImperativeHandle(controls, () => ({
    project: "maple" as const, seek, toggle, position: () => clock.current / takeLength,
  }), [seek, toggle]);
  useEffect(() => {
    if (!controls || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    setPlaying(true);
  }, [controls]);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = 0;
    function tick(now: number) {
      const elapsed = now - last;
      if (elapsed >= 1000 / 30) {
        last = now;
        clock.current = Math.min(takeLength, clock.current + Math.min(elapsed, 150) * speed / 1000);
        setTime(clock.current);
      }
      if (clock.current < takeLength) frame = requestAnimationFrame(tick);
      else setPlaying(false);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]);
  useEffect(() => {
    const screen = canvas.current;
    const ctx = screen?.getContext("2d");
    if (ctx && screen) { drawMaple(ctx, time); update?.(screen); }
  }, [time, update]);
  return <div className="ah-demo ah-device-demo ah-maple-replay">
    {!controls && <MapleViewer time={time} />}
    <canvas ref={canvas} width={560} height={350} aria-label="Elevation profile of a sample ravine crossing" />
    <div className="ah-maple-transport">
      <button type="button" className="ah-text-link" onClick={toggle}>{playing ? "Pause replay" : time >= takeLength ? "Replay crossing" : "Play crossing"}</button>
      <label>Speed <select value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value={1}>1×</option><option value={0.5}>½×</option></select></label>
    </div>
    <label>Time <input type="range" min={0} max={takeLength} step={.01} value={time} aria-valuetext={time.toFixed(2) + " seconds"} onChange={e => seek(Number(e.target.value) / takeLength)} /><output>{time.toFixed(2)} s</output></label>
    <div className="ah-maple-chapters" aria-label="Inspect a moment">
      {landmarks.map(mark => <button type="button" key={mark.name} onClick={() => seek(mark.time / takeLength)}>{mark.name}</button>)}
    </div>
    <small>Illustrative replay · 10 seconds</small>
  </div>;
}

export function ArcadeDemo({ update, controls }: { update?: ScreenUpdate; controls?: DeviceRef }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef(newRound());
  const [status, setStatus] = useState(game.current.status);
  const axis = useRef(0);
  const [revision, redraw] = useState(0);

  function toggle() {
    if (game.current.status === "playing") game.current.status = "ready";
    else {
      if (game.current.status === "lost" || game.current.status === "won") game.current = newRound();
      game.current.status = "playing";
    }
    setStatus(game.current.status);
  }

  function move(x: number) {
    game.current.paddle = Math.max(32, Math.min(368, x));
    if (game.current.status !== "playing") redraw(value => value + 1);
  }

  useImperativeHandle(controls, () => ({
    project: "arkanoid" as const,
    toggle,
    steer: (value: number) => { axis.current = value; },
    point: (position: number) => move(position * displayWidth),
  }), []);

  useEffect(() => {
    const screen = canvas.current;
    const ctx = screen?.getContext("2d");
    if (!screen || !ctx) return;
    let frame = 0;
    let last = 0;
    function tick(now: number) {
      const state = game.current;
      const elapsed = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (state.status === "playing") move(state.paddle + axis.current * elapsed * 310);
      for (let step = 0; step < 4; step++) advanceRound(state, elapsed / 4);
      drawArcade(ctx!, state);
      update?.(screen!);
      if (state.status === "playing") frame = requestAnimationFrame(tick);
      else setStatus(state.status);
    }
    tick(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [status, revision, update]);
  return <div className="ah-demo ah-device-demo">
    <canvas ref={canvas} width={displayWidth} height={displayHeight} tabIndex={0} aria-label="Brick breaker. Move the paddle with the arrow keys or drag on the screen."
      onKeyDown={e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault(); move(game.current.paddle + (e.key === "ArrowLeft" ? -19 : 19));
      }}
      onPointerMove={e => { const b = e.currentTarget.getBoundingClientRect(); move((e.clientX - b.left) / b.width * displayWidth); }}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); const b = e.currentTarget.getBoundingClientRect(); move((e.clientX - b.left) / b.width * displayWidth); }} />
    <button className="ah-text-link" type="button" onClick={toggle}
      onKeyDown={event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(game.current.paddle + (event.key === "ArrowLeft" ? -19 : 19));
      }}>{status === "playing" ? "Pause game" : status === "lost" || status === "won" ? "Play again" : "Play game"}</button>
    <small aria-live="polite">{status === "lost" ? "Ball lost. Take another turn." : status === "won" ? "All bricks cleared." : "Use the arrow keys to steer."}</small>
  </div>;
}
