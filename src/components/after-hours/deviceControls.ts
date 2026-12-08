import type { MutableRefObject } from "react";

// Each demo owns its state. Picking an object invokes the same controls as its accessible UI.
export type DeviceControls =
  | { project: "recorder"; toggle(): void; level(): number }
  | { project: "telematics"; toggle(): void; seek(value: number): void; position(): number; brisk(): boolean }
  | { project: "arkanoid"; toggle(): void; steer(axis: number): void; point(position: number): void }
  | { project: "maple"; toggle(): void; seek(position: number): void; position(): number }
  | { project: "utamado"; toggle(): void };

export type DeviceRef = MutableRefObject<DeviceControls | null>;
