"use client";

import { useEffect, useRef, useState } from "react";
import type { DeviceRef } from "./deviceControls";

const levels = [
  1, 0.71, 0.72, 1, 1, 0.48, 1, 0.71, 0.92, 0.91, 0.88, 0.95, 1, 0.94, 0.29, 1,
  1, 1, 0.65, 0.09, 0.0, 0.0, 0.21, 1, 1, 1, 0.26, 0.99, 1, 0.65, 1, 1, 0.8, 1,
  1, 0.72, 0.88, 0.89, 0.45, 1, 1, 0.69, 0.02, 0.0, 0.78, 1, 1, 1, 1, 1, 1,
  0.47, 1, 1, 1, 1, 0.77, 0.97, 1, 1, 1, 0.98, 1, 0.71, 1, 0.6, 1, 1.0, 1, 0.94,
  0.5, 0.0,
];
const question = "What changed after the field trial?";
const answer =
  "We moved the record button to the front. Now you can start an interview without looking down.";

export function RecorderDemo({ controls }: { controls?: DeviceRef }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [summary, setSummary] = useState(false);
  const [error, setError] = useState(false);
  function toggle() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    setError(false);
    void player.play().catch(() => setError(true));
  }
  useEffect(() => {
    if (!controls) return;
    controls.current = {
      project: "recorder",
      toggle,
      level: () => {
        const player = audio.current;
        return player && !player.paused
          ? (levels[Math.floor(player.currentTime * 10)] ?? 0)
          : 0;
      },
    };
    return () => {
      controls.current = null;
    };
  }, [controls]);
  return (
    <div className="ah-demo ah-field-demo">
      <audio
        ref={audio}
        src="/after-hours/field-interview.m4a"
        preload="metadata"
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setEnded(true)}
      />
      <strong>Field interview</strong>
      <meter
        aria-label="Recorded voice level"
        min={0}
        max={1}
        value={playing ? (levels[Math.floor(time * 10)] ?? 0) : 0}
      />
      <button type="button" onClick={toggle}>
        {playing
          ? "Pause interview"
          : ended
            ? "Replay interview"
            : "Play interview"}
      </button>
      {error && (
        <p role="status">
          Audio playback is unavailable. {question} {answer}
        </p>
      )}
      {time > 0 && <p>{question}</p>}
      {time >= 2.27 && <p>{answer}</p>}
      {ended && (
        <button
          type="button"
          aria-expanded={summary}
          onClick={() => setSummary(!summary)}
        >
          Summary
        </button>
      )}
      {summary && (
        <p>
          The field trial led to a front-mounted button for eyes-free recording.
        </p>
      )}
    </div>
  );
}

export function DriveDemo({ controls }: { controls?: DeviceRef }) {
  const [position, setPosition] = useState(0.45);
  const [brisk, setBrisk] = useState(false);
  const seek = (v: number) => setPosition(Math.max(0, Math.min(1, v)));
  useEffect(() => {
    if (!controls) return;
    controls.current = {
      project: "telematics",
      toggle: () => setBrisk((v) => !v),
      seek,
      position: () => position,
      brisk: () => brisk,
    };
    return () => {
      controls.current = null;
    };
  }, [controls, position, brisk]);
  const bend = Math.sin(Math.PI * position);
  return (
    <div className="ah-demo ah-field-demo">
      <strong>Night drive · sample corner</strong>
      <label>
        Driving style{" "}
        <select
          value={brisk ? "late" : "smooth"}
          onChange={(e) => setBrisk(e.target.value === "late")}
        >
          <option value="smooth">Smooth approach</option>
          <option value="late">Late braking</option>
        </select>
      </label>
      <label>
        Trip position{" "}
        <input
          type="range"
          min="0"
          max="100"
          value={Math.round(position * 100)}
          onChange={(e) => seek(Number(e.target.value) / 100)}
        />
      </label>
      <output>
        {Math.round((brisk ? 53 : 39) - bend * (brisk ? 18 : 12))} mph · Sample
        risk {Math.round(16 + bend * (brisk ? 57 : 11))}/100
      </output>
    </div>
  );
}
