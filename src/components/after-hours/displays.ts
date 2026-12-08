export const displayWidth = 400;
export const displayHeight = 250;

export function newRound() {
  return { x: 200, y: 171, vx: 82, vy: -122, paddle: 200, bricks: Array<boolean>(24).fill(true), status: "ready" as "ready" | "playing" | "lost" | "won" };
}

export function advanceRound(game: ReturnType<typeof newRound>, dt: number) {
  if (game.status !== "playing") return;
  const oldY = game.y;
  game.x += game.vx * dt;
  game.y += game.vy * dt;
  if (game.x <= 5 || game.x >= 395) {
    game.x = Math.max(5, Math.min(395, game.x));
    game.vx = game.x === 5 ? Math.abs(game.vx) : -Math.abs(game.vx);
  }
  if (game.y <= 5) { game.y = 5; game.vy = Math.abs(game.vy); }
  if (oldY <= 215 && game.y >= 215 && Math.abs(game.x - game.paddle) <= 37) {
    game.y = 215;
    const angle = (game.x - game.paddle) / 38;
    game.vx = 157 * Math.sin(angle);
    game.vy = -157 * Math.cos(angle);
  }
  for (let i = 0; i < 24; i++) {
    const x = 13 + i % 8 * 47, y = 32 + Math.floor(i / 8) * 19;
    if (!game.bricks[i] || game.x < x - 4 || game.x > x + 46 || game.y < y - 4 || game.y > y + 18) continue;
    game.bricks[i] = false;
    if (oldY <= y - 4 || oldY >= y + 18) game.vy *= -1;
    else game.vx *= -1;
    if (!game.bricks.includes(true)) game.status = "won";
    break;
  }
  if (game.y > displayHeight + 5) game.status = "lost";
}

export function drawArcade(ctx: CanvasRenderingContext2D, game: ReturnType<typeof newRound>) {
  ctx.fillStyle = "#101827";
  ctx.fillRect(0, 0, displayWidth, displayHeight);
  const cleared = game.bricks.filter(brick => !brick).length;
  ctx.fillStyle = "#abc9c2";
  ctx.font = "bold 13px monospace";
  ctx.fillText("1UP  " + String(cleared * 100).padStart(5, "0"), 13, 20);
  const colors = ["#d27d65", "#e4ad6d", "#78bbb4"];
  game.bricks.forEach((on, i) => {
    if (!on) return;
    const x = 13 + i % 8 * 47, y = 32 + Math.floor(i / 8) * 19;
    ctx.fillStyle = colors[Math.floor(i / 8)];
    ctx.fillRect(x, y, 42, 14);
    ctx.fillStyle = "#ffffff42";
    ctx.fillRect(x, y, 42, 2);
  });
  ctx.fillStyle = "#f4e8c5";
  ctx.fillRect(game.paddle - 32, 220, 64, 6);
  ctx.beginPath();
  ctx.arc(game.x, game.y, 4, 0, Math.PI * 2);
  ctx.fill();
  if (game.status !== "playing") {
    ctx.textAlign = "center";
    ctx.font = "bold 17px monospace";
    const message = game.status === "lost" ? "BALL LOST" : game.status === "won" ? "ALL CLEAR" : "PRESS START";
    ctx.fillText(message, displayWidth / 2, 144);
    ctx.textAlign = "left";
  }
  ctx.fillStyle = "rgba(8, 13, 25, .08)";
  for (let row = 0; row < displayHeight; row += 3) ctx.fillRect(0, row, displayWidth, 1);
}
