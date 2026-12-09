"use client";

import { useEffect, useImperativeHandle, useRef, useState, type MouseEvent } from "react";
import { Activity, Droplet, Pause, Play } from "lucide-react";

import type { DeviceRef } from "./deviceControls";
import type { ScreenUpdate } from "./ScreenDemos";
import { drawFeed } from "./liveDisplays";

const seed = [31, 36, 27, 41, 39, 52, 43, 61, 55, 68, 59, 72];

export type DisplayProps = { controls?: DeviceRef; update?: ScreenUpdate };
export function PulsePointDemo({controls,update}:DisplayProps) {
  const display=useRef<HTMLCanvasElement|null>(null);
  const previous=useRef(seed[0]);
  const [values, setValues] = useState(seed);
  const [playing, setPlaying] = useState(false);
  const [sampling, setSampling] = useState(false);
  const [tick, setTick] = useState(0);
  const step = useRef(0);

  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      step.current += 1;
      if (sampling && step.current % 3 !== 0) return;
      const index = step.current;
      const value = Math.round(57 + Math.sin(index * 0.22) * 15 + Math.sin(index) * 8);
      setValues((current) => [...current.slice(1), value]);
      setTick(index);
    }, 300);
    return () => window.clearInterval(timer);
  }, [playing, sampling]);

  useImperativeHandle(controls,()=>({project:"pulsepoint" as const,toggle:()=>setPlaying(p=>!p)}));
  useEffect(()=>{
    if(!update)return;
    const canvas=display.current ?? document.createElement("canvas");
    if(!display.current){canvas.width=260;canvas.height=480;display.current=canvas;}
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    const strip=[previous.current,...values];previous.current=values[0];
    const start=performance.now();
    let frame=0;
    function paint(now:number){
      const shift=playing && tick ? Math.min(1,(now-start)/180) : 1;
      drawFeed(ctx!,strip,shift,playing,tick);update!(canvas);
      if(shift<1)frame=requestAnimationFrame(paint);
    }
    paint(start);
    return ()=>cancelAnimationFrame(frame);
  },[values,playing,tick,update]);


  return (
    <div className="ah-demo ah-pulse-demo">
      <div className="ah-demo-header"><span><Activity size={15} aria-hidden /> Simulated feed</span><small>Browser sample</small></div>
      <div className="ah-pulse-readout">
        <div><small>Points</small><strong>{values[values.length - 1]}</strong></div>
        <div className="ah-pulse-bars" aria-hidden="true">
          {values.map((value, index) => <i key={index} style={{ height: `${value}%` }} />)}
        </div>
      </div>
      <div className="ah-demo-controls ah-pulse-controls">
        <button className="ah-play" type="button" aria-label={playing ? "Pause feed" : "Play feed"} onClick={() => setPlaying(!playing)}>
          {playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
        </button>
        <label><input type="checkbox" checked={sampling} onChange={(event) => setSampling(event.target.checked)} /> Sample updates</label>
        <output aria-live="off" aria-label="Displayed tick">Tick {tick}</output>
      </div>
      <p className="ah-android-hint">The feed emits every 300 ms. Sampling displays every third update.</p>
    </div>
  );
}

const width = 240;
const height = 136;

export function InkFlowDemo({controls,update}:DisplayProps) {
  const mask = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);

  useEffect(() => {
    const context = mask.current?.getContext("2d");
    if (context) {
      context.fillStyle = "#d9c4a5";
      context.fillRect(0, 0, width, height);
      if(mask.current)update?.(mask.current);
    }
    return () => cancelAnimationFrame(frame.current);
  }, [update]);

  function spread(x:number,y:number) {
    const context = mask.current?.getContext("2d");
    if (!context) return;
    cancelAnimationFrame(frame.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      context.clearRect(0, 0, width, height);
      if(mask.current)update?.(mask.current);
      return;
    }
    const originX=x*width, originY=y*height;
    const pixels = context.createImageData(width, height);
    const edge = new Float32Array(width * height);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = y * width + x;
        const dx = x - originX;
        const dy = y - originY;
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        edge[index] = distance + distance * 0.17 * Math.sin(angle * 6 + distance / 23) +
          7 * Math.sin(x * 0.14 + y * 0.19) + 4 * Math.sin(x * 0.38 - y * 0.29);
        pixels.data[index * 4] = 217;
        pixels.data[index * 4 + 1] = 196;
        pixels.data[index * 4 + 2] = 165;
      }
    }
    const farthest = Math.max(originX, width - originX);
    const lowest = Math.max(originY, height - originY);
    const radius = 21 + 1.19 * Math.hypot(farthest, lowest);
    const start = performance.now();
    function draw(now: number) {
      if (!context) return;
      const progress = Math.min(1, (now - start) / 1150);
      const spread = radius * (1 - (1 - progress) ** 1.45);
      for (let index = 0; index < edge.length; index += 1) {
        pixels.data[index * 4 + 3] = 255 * Math.min(1, Math.max(0, (edge[index] - spread) / 11));
      }
      context.putImageData(pixels, 0, 0);
      if(mask.current)update?.(mask.current);
      if (progress < 1) frame.current = requestAnimationFrame(draw);
    }
    frame.current = requestAnimationFrame(draw);
  }

  useImperativeHandle(controls,()=>({project:"inkflow" as const,toggle:()=>spread(.5,.5),reveal:spread}));
  function reveal(event:MouseEvent<HTMLButtonElement>){
    const box=event.currentTarget.getBoundingClientRect();
    spread(event.detail?(event.clientX-box.left)/box.width:.5,event.detail?(event.clientY-box.top)/box.height:.5);
  }

  return (
    <div className="ah-demo ah-ink-demo">
      <div className="ah-demo-header"><span><Droplet size={15} aria-hidden /> Ink reveal</span><small>Browser interpretation</small></div>
      <button className="ah-ink-art" type="button" aria-label="Reveal the print with ink" onClick={reveal}>
        <span aria-hidden="true" className="ah-ink-sun" />
        <span aria-hidden="true" className="ah-ink-peaks" />
        <canvas ref={mask} width={width} height={height} aria-hidden="true" />
      </button>
      <p className="ah-android-hint">Tap the print to spread the ink from that point.</p>
    </div>
  );
}
