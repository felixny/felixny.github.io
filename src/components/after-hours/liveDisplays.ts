export function drawFeed(
  ctx: CanvasRenderingContext2D,
  values: number[],
  shift: number,
  running: boolean,
  tick: number,
) {
  ctx.fillStyle = "#151e2b";
  ctx.fillRect(0, 0, 260, 480);
  ctx.fillStyle = "#b5e1cb";
  ctx.font = "bold 30px system-ui";
  ctx.fillText("PulsePoint", 18, 76);
  ctx.font = "16px monospace";
  ctx.fillText("SIMULATED FEED", 19, 111);
  ctx.fillStyle = "#edf5ed";
  ctx.font = "bold 65px system-ui";
  ctx.fillText(String(values[values.length - 1]), 18, 210);
  ctx.save();
  ctx.beginPath();
  ctx.rect(18, 232, 223, 110);
  ctx.clip();
  ctx.strokeStyle = "#354858";
  for (let y = 244; y <= 344; y += 24) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(242, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "#7be3b1";
  ctx.lineWidth = 4;
  ctx.beginPath();
  values.forEach((value, i) => {
    const x = 18 + (i - shift) * 20;
    const y = 365 - value * 1.52;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#304951";
  ctx.fillRect(18, 370, 224, 55);
  ctx.fillStyle = "#def3d9";
  ctx.font = "17px monospace";
  ctx.fillText(running ? "LIVE  /  " + tick : "FEED PAUSED", 31, 404);
}

export function drawNote(
  ctx: CanvasRenderingContext2D,
  draft: string,
  text: string,
  opacity: number,
  overlay: boolean,
  slide: number,
) {
  ctx.fillStyle = "#192331";
  ctx.fillRect(0, 0, 420, 268);
  ctx.fillStyle = "#36475b";
  ctx.fillRect(17, 24, 265, 218);
  ctx.fillStyle = "#c5d2de";
  ctx.font = "bold 19px system-ui";
  ctx.fillText(draft, 32, 59);
  ctx.fillStyle = "#8aa1b2";
  for (let i = 0; i < 6; i++)
    ctx.fillRect(32, 81 + 21 * i, 158 - (i % 3) * 24, 5);
  ctx.save();
  ctx.translate(117 + 24 * slide, 48 - 9 * slide);
  ctx.fillStyle = `rgba(80,53,40,${opacity / 100})`;
  ctx.fillRect(0, 0, 285, 160);
  ctx.fillStyle = "#ffdcad";
  ctx.font = "bold 22px system-ui";
  ctx.fillText("Floating Scratchpad", 12, 32);
  ctx.font = "16px system-ui";
  ctx.fillStyle = "#fff1d9";
  const lines = text
    .split("\n")
    .flatMap((line) => line.match(/.{1,27}(?:\s|$)|.{1,27}/g) ?? [""]);
  lines
    .slice(0, 4)
    .forEach((line, i) => ctx.fillText(line.trim(), 12, 62 + i * 20, 261));
  ctx.font = "12px monospace";
  ctx.fillText(overlay ? "CLICK-THROUGH" : "EDITING", 12, 148);
  ctx.restore();
}
