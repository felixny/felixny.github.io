import type { MutableRefObject } from "react";

// Each demo owns its state. Picking an object invokes the same controls as its accessible UI.
export type DeviceControls =
  | { project: "evenmint" | "floating-scratchpad" | "pulsepoint"; toggle(): void }
  | { project: "inkflow"; toggle(): void; reveal(x:number,y:number):void }
  | { project: "travel"; toggle(): void; select(index: number): void; current(): {index:number; revision:number; back:boolean} }
  | { project: "telematics"; toggle(): void; seek(value: number): void; position(): number; brisk(): boolean }
  | { project: "arkanoid"; toggle(): void; steer(axis: number): void; point(position: number): void }
  | { project: "maple"; toggle(): void; seek(position: number): void; position(): number }
  | { project: "utamado"; toggle(): void };

export type DeviceRef = MutableRefObject<DeviceControls | null>;
