// Original ten-second portfolio take. The monitor and the miniature sample the same coordinates.
export const takeLength = 10;
export const landmarks = [
  { name: "Footbridge", time: 3.4 },
  { name: "Jump apex", time: 6.35 },
  { name: "Lookout", time: 9.6 },
];

export function crossing(time: number) {
  const t = Math.max(0, Math.min(takeLength, time));
  let x: number;
  let y: number;
  let jump = 0;
  if (t < 2) {
    x = -0.83 + (0.51 * t) / 2;
    y = 0.25;
  } else if (t < 4.8) {
    const u = (t - 2) / 2.8;
    x = -0.32 + 0.48 * u;
    y = bridgeHeight(u);
  } else if (t < 5.8) {
    x = 0.16 + 0.15 * (t - 4.8);
    y = 0.255;
  } else if (t < 6.9) {
    const u = (t - 5.8) / 1.1;
    x = 0.31 + 0.23 * u;
    jump = 4 * u * (1 - u);
    y = 0.255 + 0.085 * u + 0.205 * jump;
  } else {
    const u = Math.min(1, (t - 6.9) / 2.7);
    x = 0.54 + 0.3 * (u - Math.sin(u * 2 * Math.PI) * 0.1);
    y = 0.34;
  }
  return {
    x,
    y,
    jump,
    z: 0.105,
    stage:
      t < 2
        ? "Approach"
        : t < 4.8
          ? "Footbridge"
          : t < 5.8
            ? "Takeoff"
            : t < 6.9
              ? "Airborne"
              : t < 9.6
                ? "East ridge"
                : "Lookout",
  };
}

export function bridgeHeight(u: number) {
  return 0.25 + 0.005 * u - 0.039 * Math.sin(Math.PI * u);
}

export function drawMaple(ctx: CanvasRenderingContext2D, time: number) {
  const { x, y, stage } = crossing(time);
  const width = ctx.canvas.width,
    height = ctx.canvas.height;
  ctx.save();
  ctx.scale(width / 560, height / 350);
  ctx.fillStyle = "#121e23";
  ctx.fillRect(0, 0, 560, 350);
  ctx.font = "bold 23px monospace";
  ctx.fillStyle = "#eadfc5";
  ctx.fillText("RAVINE CROSSING", 22, 37);
  ctx.textAlign = "right";
  ctx.fillStyle = "#df9f65";
  ctx.fillText(time.toFixed(2) + " s", 537, 37);
  ctx.textAlign = "left";
  ctx.strokeStyle = "#324346";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 28; i < 545; i += 32) {
    ctx.moveTo(i, 57);
    ctx.lineTo(i, 265);
  }
  for (let i = 68; i < 265; i += 28) {
    ctx.moveTo(20, i);
    ctx.lineTo(540, i);
  }
  ctx.stroke();
  const px = (v: number) => 280 + v * 253;
  const py = (v: number) => 256 - v * 311;
  // Elevation section through the walkable surfaces.
  ctx.beginPath();
  ctx.moveTo(20, 263);
  for (const [u, v] of [
    [-1, 0.25],
    [-0.32, 0.25],
    [-0.36, 0.12],
    [-0.27, 0.085],
    [0.08, 0.08],
    [0.16, 0.255],
    [0.32, 0.255],
    [0.37, 0.08],
    [0.46, 0.095],
    [0.54, 0.34],
    [1, 0.34],
  ])
    ctx.lineTo(px(u), py(v));
  ctx.lineTo(540, 263);
  ctx.closePath();
  ctx.fillStyle = "#334b47";
  ctx.fill();
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = "#92aaa0";
  ctx.lineWidth = 2;
  function path(end: number) {
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const p = crossing((end * i) / 100);
      if (i === 0) ctx.moveTo(px(p.x), py(p.y) - 5);
      else ctx.lineTo(px(p.x), py(p.y) - 5);
    }
    ctx.stroke();
  }
  path(takeLength);
  ctx.setLineDash([]);
  ctx.strokeStyle = "#e8ac6c";
  ctx.lineWidth = 3;
  path(time);
  ctx.beginPath();
  ctx.arc(px(x), py(y) - 5, 6, 0, 2 * Math.PI);
  ctx.fillStyle = "#ffdf9c";
  ctx.fill();
  ctx.strokeStyle = "#f3bc765c";
  ctx.beginPath();
  ctx.arc(px(x), py(y) - 5, 13, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "#e3ddce";
  ctx.font = "bold 20px monospace";
  ctx.fillText(stage.toUpperCase(), 22, 305);
  ctx.font = "15px monospace";
  ctx.fillStyle = "#aec7bb";
  ctx.textAlign = "right";
  ctx.fillText(
    "SAMPLE  " + String(Math.round(time * 30)).padStart(3, "0") + " / 300",
    538,
    305,
  );
  ctx.fillStyle = "#586659";
  ctx.fillRect(22, 323, 516, 3);
  ctx.fillStyle = "#dc9f67";
  ctx.fillRect(22, 323, (516 * time) / takeLength, 3);
  ctx.restore();
}
