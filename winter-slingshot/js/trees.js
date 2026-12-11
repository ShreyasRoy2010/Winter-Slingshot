import { groundYAt, random } from "./utils.js";

export class TreeField {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.trees = [];
  }

  resize(width, height) {
    if (Math.abs(width - this.width) < 2 && Math.abs(height - this.height) < 2 && this.trees.length) return;
    this.width = width;
    this.height = height;
    this.trees = [];
    const count = Math.max(9, Math.round(width / 82));
    for (let i = 0; i < count; i += 1) {
      const progress = i / Math.max(1, count - 1);
      const x = width * (0.625 + progress * 0.34) + random(-17, 17);
      const layer = Math.random() < 0.42 ? 0 : (Math.random() < 0.68 ? 1 : 2);
      const scale = layer === 0 ? 0.62 : layer === 1 ? 0.82 : 1;
      const heightPx = random(115, 178) * scale;
      const widthPx = heightPx * random(0.38, 0.47);
      const baseY = groundYAt(x, height) + random(-2, 3);
      this.trees.push({
        id: `tree-${i}`,
        x,
        baseY,
        height: heightPx,
        width: widthPx,
        layer,
        blur: layer === 0 ? 1.25 : layer === 1 ? 0.35 : 0,
        alpha: layer === 0 ? 0.63 : layer === 1 ? 0.82 : 1,
        green: layer === 0 ? "#159a7f" : layer === 1 ? "#08b77e" : "#00b96c",
        darkGreen: layer === 0 ? "#137d70" : layer === 1 ? "#078d69" : "#087d60",
        hazardY: baseY - heightPx * 0.79,
        hazardRadius: widthPx * 0.45,
      });
    }
    this.trees.sort((a, b) => a.layer - b.layer);
  }

  getRandomTargetTree() {
    const candidates = this.trees.filter((tree) => tree.layer >= 1);
    const list = candidates.length ? candidates : this.trees;
    return list[Math.floor(Math.random() * list.length)] || null;
  }

  collidesWithHazard(snowman) {
    const tree = this.trees.find((item) => item.id === snowman.targetTreeId);
    if (!tree) return false;
    const horizontalOverlap = Math.abs(snowman.x - tree.x) <= tree.hazardRadius + snowman.hitRadius * 0.58;
    return horizontalOverlap && snowman.y + snowman.hitRadius * 0.72 >= tree.hazardY;
  }

  draw(ctx) {
    for (const tree of this.trees) {
      ctx.save();
      ctx.globalAlpha = tree.alpha;
      if (tree.blur) ctx.filter = `blur(${tree.blur}px)`;
      const x = tree.x;
      const base = tree.baseY;
      const h = tree.height;
      const w = tree.width;

      // Trunk
      ctx.fillStyle = tree.layer === 0 ? "#51452f" : "#60472d";
      ctx.beginPath();
      ctx.moveTo(x - w * 0.095, base);
      ctx.lineTo(x - w * 0.07, base - h * 0.47);
      ctx.lineTo(x + w * 0.07, base - h * 0.47);
      ctx.lineTo(x + w * 0.115, base);
      ctx.closePath();
      ctx.fill();

      // Three overlapping evergreen tiers.
      const tiers = [
        { y: base - h * 0.28, half: w * 0.5, drop: h * 0.42 },
        { y: base - h * 0.49, half: w * 0.405, drop: h * 0.39 },
        { y: base - h * 0.69, half: w * 0.3, drop: h * 0.36 },
      ];
      for (let tier = 0; tier < tiers.length; tier += 1) {
        const part = tiers[tier];
        ctx.fillStyle = tier === 0 ? tree.darkGreen : tree.green;
        ctx.beginPath();
        ctx.moveTo(x, part.y - part.drop * 0.46);
        ctx.lineTo(x - part.half, part.y + part.drop * 0.42);
        ctx.quadraticCurveTo(x, part.y + part.drop * 0.22, x + part.half, part.y + part.drop * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(222,255,249,.16)";
        ctx.lineWidth = Math.max(1, w * 0.018);
        ctx.beginPath();
        ctx.moveTo(x, part.y - part.drop * 0.35);
        ctx.lineTo(x - part.half * 0.72, part.y + part.drop * 0.28);
        ctx.stroke();
      }

      // Small snowy accents on the upper branches.
      ctx.strokeStyle = "rgba(224,246,255,.72)";
      ctx.lineWidth = Math.max(1.1, w * 0.025);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, base - h * 0.98);
      ctx.lineTo(x - w * 0.08, base - h * 0.83);
      ctx.moveTo(x, base - h * 0.98);
      ctx.lineTo(x + w * 0.085, base - h * 0.82);
      ctx.stroke();
      ctx.restore();
    }
  }
}
