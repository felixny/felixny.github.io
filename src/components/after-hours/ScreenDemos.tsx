"use client";

import { useEffect, useRef, useState } from "react";
import { advanceRound, displayHeight, displayWidth, drawArcade, drawMaple, newRound } from "./displays";

export type ScreenUpdate = (source: HTMLCanvasElement) => void;

export function MapleDemo({ update }: { update?: ScreenUpdate }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [time, setTime] = useState(0);
  useEffect(() => {
    const screen = canvas.current;
    const ctx = screen?.getContext("2d");
    if (ctx && screen) { drawMaple(ctx, time); update?.(screen); }
  }, [time, update]);
  return <div className="ah-demo ah-device-demo">
    <canvas ref={canvas} width={displayWidth} height={displayHeight} aria-label="Illustrative position trace across three platforms" />
    <label>Replay position <input type="range" min="0" max="10" step="0.1" value={time} aria-valuetext={time.toFixed(1) + " seconds"} onChange={e => setTime(Number(e.target.value))} /></label>
    <small>Scrub through ten seconds of sample tracking data.</small>
  </div>;
}

export function ArcadeDemo({ update }: { update?: ScreenUpdate }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef(newRound());
  const [status, setStatus] = useState(game.current.status);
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
      for (let step = 0; step < 4; step++) advanceRound(state, elapsed / 4);
      drawArcade(ctx!, state);
      update?.(screen!);
      if (state.status === "playing") frame = requestAnimationFrame(tick);
      else setStatus(state.status);
    }
    tick(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [status, update]);
  function move(x: number) {
    game.current.paddle = Math.max(32, Math.min(368, x));
  }
  return <div className="ah-demo ah-device-demo">
    <canvas ref={canvas} width={displayWidth} height={displayHeight} tabIndex={0} aria-label="Brick breaker. Move the paddle with the arrow keys or drag on the screen."
      onKeyDown={e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault(); move(game.current.paddle + (e.key === "ArrowLeft" ? -19 : 19));
      }}
      onPointerMove={e => { const b = e.currentTarget.getBoundingClientRect(); move((e.clientX - b.left) / b.width * displayWidth); }}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); const b = e.currentTarget.getBoundingClientRect(); move((e.clientX - b.left) / b.width * displayWidth); }} />
    <button className="ah-text-link" type="button" onClick={() => {
      if (status === "playing") game.current.status = "ready";
      else { if (status === "lost" || status === "won") game.current = newRound(); game.current.status = "playing"; canvas.current?.focus({preventScroll:true}); }
      setStatus(game.current.status);
    }}>{status === "playing" ? "Pause game" : status === "lost" || status === "won" ? "Play again" : "Play game"}</button>
    <small aria-live="polite">{status === "lost" ? "Ball lost. Take another turn." : status === "won" ? "All bricks cleared." : "Move the paddle with your pointer or arrow keys."}</small>
  </div>;
}
