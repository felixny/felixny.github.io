"use client";

import { useEffect, useState } from "react";
import type { DeviceRef } from "./deviceControls";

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
