export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (start, end, amount) => start + (end - start) * amount;
export const random = (min, max) => min + Math.random() * (max - min);
export const randomInt = (min, max) => Math.floor(random(min, max + 1));
export const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
export const normalize = (x, y) => {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length, length };
};

export function circleCollision(a, b) {
  const radius = (a.radius || 0) + (b.radius || 0);
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy <= radius * radius;
}

export function projectilePosition(origin, velocity, time, gravity) {
  return {
    x: origin.x + velocity.x * time,
    y: origin.y + velocity.y * time + 0.5 * gravity * time * time
  };
}

export function getArenaLayout(width, height) {
  const safeWidth = Math.max(320, width);
  const safeHeight = Math.max(420, height);
  const groundY = safeHeight - 58;
  const playerCenter = safeWidth * 0.405;
  const botCenter = safeWidth * 0.595;
  const laneHalf = Math.max(28, Math.min(82, safeWidth * 0.07));
  const playerX = clamp(safeWidth * 0.105, 48, 110);
  const botX = safeWidth - playerX;
  const slingY = groundY - 4;

  return {
    width: safeWidth,
    height: safeHeight,
    groundY,
    hazardY: groundY - 116,
    spawnY: Math.max(125, Math.min(165, safeHeight * 0.2)),
    playerSling: { x: playerX, y: slingY },
    botSling: { x: botX, y: slingY },
    lanes: {
      player: { minX: playerCenter - laneHalf, maxX: playerCenter + laneHalf, centerX: playerCenter },
      bot: { minX: botCenter - laneHalf, maxX: botCenter + laneHalf, centerX: botCenter }
    }
  };
}

export function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export function drawSky(ctx, width, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#0a2448");
  gradient.addColorStop(0.48, "#27658e");
  gradient.addColorStop(1, "#a8d7eb");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.5, height * 0.48, 10, width * 0.5, height * 0.48, width * 0.62);
  glow.addColorStop(0, "rgba(201, 239, 255, 0.12)");
  glow.addColorStop(1, "rgba(201, 239, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
}

export function drawSnowGround(ctx, width, groundY) {
  const gradient = ctx.createLinearGradient(0, groundY, 0, groundY + 65);
  gradient.addColorStop(0, "#f8fdff");
  gradient.addColorStop(1, "#d9edf5");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, groundY, width, 80);
  ctx.strokeStyle = "rgba(20, 32, 43, 0.88)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY + 1.5);
  ctx.lineTo(width, groundY + 1.5);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, groundY + 5);
  ctx.lineTo(width, groundY + 5);
  ctx.stroke();
}

export function pointerPosition(event, canvas) {
  const bounds = canvas.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}
