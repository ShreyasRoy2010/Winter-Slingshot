export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

export function random(min, max) {
  return min + Math.random() * (max - min);
}

export function randomInt(min, max) {
  return Math.floor(random(min, max + 1));
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function normalize(x, y) {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length, length };
}

export function distancePointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return distance(px, py, x1, y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lengthSquared, 0, 1);
  return distance(px, py, x1 + t * dx, y1 + t * dy);
}

export function groundYAt(x, worldHeight) {
  const base = worldHeight - 108;
  return base + Math.sin(x * 0.0062) * 5 + Math.sin(x * 0.013) * 2.1;
}

export function formatScore(value) {
  return String(Math.max(0, Math.floor(Number(value) || 0))).padStart(2, "0");
}

export function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function drawSnowball(ctx, x, y, radius, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const gradient = ctx.createRadialGradient(
    x - radius * 0.34,
    y - radius * 0.42,
    radius * 0.08,
    x,
    y,
    radius * 1.15,
  );
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.58, "#eff8ff");
  gradient.addColorStop(1, "#a9c8e4");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(91,133,169,.34)";
  ctx.lineWidth = Math.max(0.7, radius * 0.075);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.7)";
  ctx.beginPath();
  ctx.ellipse(x - radius * 0.28, y - radius * 0.34, radius * 0.22, radius * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStar(ctx, cx, cy, outerRadius, innerRadius, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
