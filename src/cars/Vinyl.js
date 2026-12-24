import * as T from "three";
export function vinyl(root, paint, t, w, l, h, belt) {
  const side = t.livery === 2 || t.livery === 3;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = t.color;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = t.ink;
  if (t.livery === 1) {
    for (const x of [187, 267]) {
      ctx.fillRect(x, 0, 58, 512);
      ctx.fillRect(x - 7, 0, 3, 512);
    }
  } else if (t.livery === 2) {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(90, 284 + i * 16);
      ctx.bezierCurveTo(
        188,
        215 + i * 25,
        193,
        375,
        425 - i * 29,
        202 + i * 31,
      );
      ctx.bezierCurveTo(310, 352, 160, 293, 90, 372);
      ctx.fill();
    }
  } else if (t.livery === 3) {
    ctx.font = "900 italic 86px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("疾走", 256, 332);
    ctx.fillRect(165, 345, 182, 6);
  } else if (t.livery === 4) ctx.fillRect(0, 0, 512, 310);
  else {
    for (let j = 0; j < 94; j++) {
      const x = ((j * 173) % 551) - 30,
        y = ((j * j * 37) % 550) - 20;
      ctx.globalAlpha = 0.25 + (j % 5) * 0.18;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 96, y - 28);
      ctx.lineTo(x + 43, y + 54);
      ctx.fill();
    }
  }
  paint.map = new T.CanvasTexture(canvas);
  paint.map.colorSpace = T.SRGBColorSpace;
  paint.color.set(0xffffff);
  root.traverse((o) => {
    if (o.material !== paint) return;
    const { position: p, uv } = o.geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (side)
        uv.setXY(
          i,
          0.5 + (Math.sign(x) * z) / (2 * l),
          Math.abs(x) > w * 0.72 ? y / h : 0,
        );
      else
        uv.setXY(i, 0.5 + x / (2 * w), y > belt - 0.04 ? 0.5 - z / (2 * l) : 0);
    }
    uv.needsUpdate = true;
  });
}
