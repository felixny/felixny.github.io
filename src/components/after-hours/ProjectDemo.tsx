"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { ArrowRight, Headphones, Pause, Play, ReceiptText } from "lucide-react";
import type { DeviceRef } from "./deviceControls";
import type { ProjectId } from "./projects";
import { ArcadeDemo, MapleDemo, type ScreenUpdate } from "./ScreenDemos";
import { InkFlowDemo, PulsePointDemo } from "./AndroidDemos";
import { drawNote } from "./liveDisplays";
import type { DisplayProps } from "./AndroidDemos";
import { formatCents, initialLedger, settleSample, type LedgerInput } from "./settlement";

function EvenmintDemo({ controls, onLedgerChange }: { controls?:DeviceRef; onLedgerChange?: (input: LedgerInput) => void }) {
  const [input, setInput] = useState(initialLedger);
  const { total, shares } = settleSample(input);

  useImperativeHandle(controls,()=>({project:"evenmint" as const,toggle:()=>update({...input,applyCredit:!input.applyCredit})}));

  function update(next: LedgerInput) {
    setInput(next);
    onLedgerChange?.(next);
  }

  return (
    <div className="ah-demo">
      <div className="ah-demo-header">
        <span><ReceiptText size={15} aria-hidden /> Sample household</span>
        <strong>{formatCents(total)}</strong>
      </div>
      <div className="ah-demo-controls">
        <label>
          <span>People</span>
          <select value={input.count} onChange={(event) => update({ ...input, count: Number(event.target.value) })}>
            {[2, 3, 4].map((number) => <option key={number} value={number}>{number}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={input.applyCredit} onChange={(event) => update({ ...input, applyCredit: event.target.checked })} /> Apply $40 credit</label>
      </div>
      <dl className="ah-split" aria-label="Amount owed per person" aria-live="polite">
        {shares.map(({ name, amount }) => (
          <div key={name}><dt>{name}</dt><dd>{formatCents(amount)}</dd></div>
        ))}
      </dl>
    </div>
  );
}

const sampleDuration = 16;
const lines = [
  { time: 0, text: "Rain on the window" },
  { time: 4, text: "A little light across the room" },
  { time: 8, text: "The city hums below us" },
  { time: 12, text: "We let the evening take its time" },
];

function formatTime(seconds: number) {
  return `0:${Math.floor(seconds).toString().padStart(2, "0")}`;
}

function UtamadoDemo({ controls, onPlayingChange }: { controls?: DeviceRef; onPlayingChange?: (playing: boolean) => void }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const currentLine = lines.reduce((current, line) => (line.time <= time ? line : current), lines[0]);

  useImperativeHandle(controls, () => ({ project: "utamado" as const, toggle: togglePlayback }));

  async function togglePlayback() {
    const player = audio.current;
    if (!player) return;
    setError("");
    if (!player.paused) {
      player.pause();
      return;
    }
    try {
      if (player.ended) player.currentTime = 0;
      await player.play();
    } catch {
      setError("Audio couldn’t play. You can still scrub the sample lyrics.");
    }
  }

  return (
    <div className="ah-demo">
      <div className="ah-demo-header">
        <span><Headphones size={15} aria-hidden /> Blue Hour</span>
        <small>Instrumental sample</small>
      </div>
      <audio
        ref={audio}
        preload="none"
        src="/after-hours/blue-hour.m4a"
        onTimeUpdate={(event) => setTime(Math.min(event.currentTarget.currentTime, sampleDuration))}
        onPlay={() => { setPlaying(true); onPlayingChange?.(true); }}
        onPause={() => { setPlaying(false); onPlayingChange?.(false); }}
        onEnded={() => { setPlaying(false); onPlayingChange?.(false); }}
        onError={() => setError("Audio couldn’t load. You can still scrub the sample lyrics.")}
      />
      <p className="ah-lyric" aria-live="polite">{currentLine.text}</p>
      <div className="ah-playback">
        <button type="button" className="ah-play" aria-label={playing ? "Pause sample" : "Play sample"} onClick={togglePlayback}>
          {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
        </button>
        <input
          type="range"
          aria-label="Seek through sample lyrics"
          aria-valuetext={`${formatTime(time)} of ${formatTime(sampleDuration)}`}
          min={0}
          max={sampleDuration}
          step={0.05}
          value={time}
          onChange={(event) => {
            const nextTime = Number(event.target.value);
            setTime(nextTime);
            if (audio.current) audio.current.currentTime = nextTime;
          }}
        />
        <span>{formatTime(time)}</span>
      </div>
      {error && <p className="ah-audio-error" role="status">{error}</p>}
    </div>
  );
}

import { TravelDemo } from "./TravelDemo";
import { DriveDemo } from "./FieldDemos";

type Props = {
  controls?: DeviceRef;
  project: ProjectId;
  onScreenUpdate?: ScreenUpdate;
  onPlayingChange?: (playing: boolean) => void;
  onLedgerChange?: (input: LedgerInput) => void;
};

const draftPages = ["Opening paragraph", "Main ideas", "Final review"];

function ScratchpadDemo({controls,update}:DisplayProps) {
  const screen=useRef<HTMLCanvasElement|null>(null);
  const noteOffset=useRef(0);
  const [clickThrough, setClickThrough] = useState(false);
  const [opacity, setOpacity] = useState(74);
  const [page, setPage] = useState(0);
  const [note, setNote] = useState("Keep the example short.\nCheck the final draft for links.");

  useImperativeHandle(controls,()=>({project:"floating-scratchpad" as const,toggle:()=>setClickThrough(v=>!v)}));
  useEffect(()=>{
    if(!update)return;
    const canvas=screen.current ?? document.createElement("canvas");
    if(!screen.current){canvas.width=420;canvas.height=268;screen.current=canvas;}
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    const from=noteOffset.current,to=Number(clickThrough),start=performance.now();
    let frame=0;
    function paint(now:number){
      const t=Math.min(1,(now-start)/340);
      noteOffset.current=from+(to-from)*(1-(1-t)**3);
      drawNote(ctx!,draftPages[page],note,opacity,clickThrough,noteOffset.current);
      update!(canvas);
      if(from!==to && t<1)frame=requestAnimationFrame(paint);
    }
    paint(start);
    return ()=>cancelAnimationFrame(frame);
  },[update,page,note,opacity,clickThrough]);

  return (
    <div className="ah-demo ah-scratch-demo">
      <div className="ah-demo-header">
        <span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/after-hours/scratchpad-icon.webp" width={19} height={19} alt="" />
          Floating Scratchpad
        </span>
        <small>Browser sample</small>
      </div>
      <div className="ah-demo-controls ah-scratch-controls">
        <label><input type="checkbox" checked={clickThrough} onChange={(event) => setClickThrough(event.target.checked)} /> Click through</label>
        <label>Opacity <input type="range" min={20} max={100} value={opacity} aria-valuetext={`${opacity}%`} onChange={(event) => setOpacity(Number(event.target.value))} /></label>
      </div>
      <div className="ah-scratch-desktop" data-pass-through={clickThrough}>
        <p className="ah-scratch-draft" aria-live="polite">Draft {page + 1} of {draftPages.length} · {draftPages[page]}</p>
        <div className="ah-scratch-document" aria-hidden="true"><i /><i /><i /></div>
        <button className="ah-scratch-next" type="button" tabIndex={clickThrough ? 0 : -1} onClick={() => setPage((value) => (value + 1) % draftPages.length)}>
          Next draft <ArrowRight size={13} aria-hidden />
        </button>
        <div className="ah-scratch-note" style={{ backgroundColor: `rgb(39 29 22 / ${opacity}%)` }}>
          <span>Floating note</span>
          <textarea aria-label="Sample floating note" rows={2} value={note} readOnly={clickThrough} tabIndex={clickThrough ? -1 : 0} onChange={(event) => setNote(event.target.value)} />
        </div>
      </div>
      <p className="ah-scratch-hint">Enable click-through, then click <strong>Next draft</strong> beneath the note.</p>
    </div>
  );
}

export default function ProjectDemo({ controls, project, onPlayingChange, onLedgerChange, onScreenUpdate }: Props) {
  if (project === "travel") return <TravelDemo controls={controls} />;
  if (project === "telematics") return <DriveDemo controls={controls} />;
  if (project === "evenmint") return <EvenmintDemo controls={controls} onLedgerChange={onLedgerChange} />;
  if (project === "utamado") return <UtamadoDemo controls={controls} onPlayingChange={onPlayingChange} />;
  if (project === "pulsepoint") return <PulsePointDemo controls={controls} update={onScreenUpdate} />;
  if (project === "inkflow") return <InkFlowDemo controls={controls} update={onScreenUpdate} />;
  if (project === "maple") return <MapleDemo controls={controls} update={onScreenUpdate} />;
  if (project === "arkanoid") return <ArcadeDemo controls={controls} update={onScreenUpdate} />;
  return <ScratchpadDemo controls={controls} update={onScreenUpdate} />;
}
