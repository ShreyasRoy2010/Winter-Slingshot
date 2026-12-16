import { random } from "./utils.js";

export class WinterForest {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.trees = [];
  }

  resize(width, height) {
    if (Math.abs(width - this.width) < 1 && Math.abs(height - this.height) < 1) return;
    this.width = width;
    this.height = height;
    const groundY = height - 58;
    const positions = [
      [0.285, 0.22, 0.72], [0.345, 0.10, 0.88], [0.385, 0.30, 0.65],
      [0.455, 0.15, 0.76], [0.505, 0.29, 0.60], [0.555, 0.13, 0.84],
      [0.615, 0.28, 0.68], [0.665, 0.12, 0.9], [0.715, 0.27, 0.7]
    ];
    this.trees = positions.map(([ratio, variation, scale], index) => ({
      x: width * ratio + random(-width * 0.012, width * 0.012),
      baseY: groundY - random(15, 48),
      height: (height * (0.25 + variation * 0.1)) * scale,
      width: (height * 0.105) * scale,
      depth: index < 4 || index > 5 ? 0.42 : 0.75,
      blur: index % 3 === 0 ? 1.2 : 0
    }));
  }

  drawTree(ctx, tree) {
    const { x, baseY, height, width, depth } = tree;
    const topY = baseY - height;
    ctx.save();
    ctx.globalAlpha = depth;

    ctx.fillStyle = "#5a4c40";
    ctx.fillRect(x - width * 0.055, baseY - height * 0.24, width * 0.11, height * 0.25);

    const tiers = 4;
    for (let tier = 0; tier < tiers; tier += 1) {
      const tierTop = topY + height * tier * 0.205;
      const tierWidth = width * (0.27 + tier * 0.115);
      const tierHeight = height * 0.39;
      ctx.beginPath();
      ctx.moveTo(x, tierTop);
      ctx.quadraticCurveTo(x - tierWidth * 0.28, tierTop + tierHeight * 0.12, x - tierWidth, tierTop + tierHeight);
      ctx.lineTo(x + tierWidth, tierTop + tierHeight);
      ctx.quadraticCurveTo(x + tierWidth * 0.28, tierTop + tierHeight * 0.12, x, tierTop);
      ctx.closePath();
      ctx.fillStyle = tier % 2 === 0 ? "#1b5268" : "#205d70";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, tierTop + 3);
      ctx.quadraticCurveTo(x - tierWidth * 0.26, tierTop + tierHeight * 0.14, x - tierWidth * 0.82, tierTop + tierHeight * 0.83);
      ctx.quadraticCurveTo(x - tierWidth * 0.2, tierTop + tierHeight * 0.73, x, tierTop + tierHeight * 0.8);
      ctx.quadraticCurveTo(x + tierWidth * 0.2, tierTop + tierHeight * 0.73, x + tierWidth * 0.82, tierTop + tierHeight * 0.83);
      ctx.quadraticCurveTo(x + tierWidth * 0.26, tierTop + tierHeight * 0.14, x, tierTop + 3);
      ctx.fillStyle = "rgba(231, 249, 255, 0.88)";
      ctx.fill();
    }
    ctx.restore();
  }

  draw(ctx) {
    this.trees.sort((a, b) => a.baseY - b.baseY);
    for (const tree of this.trees) {
      ctx.save();
      if (tree.blur > 0) ctx.filter = `blur(${tree.blur}px)`;
      this.drawTree(ctx, tree);
      ctx.restore();
    }
  }
}
