import { nitroLevel } from "../physics/VehiclePhysics.js";
import * as T from "three";
export function cluster(u, p) {
  const a = u.screen.map.image.getContext("2d");
  a.fillStyle = "#030915";
  a.fillRect(0, 0, 512, 144);
  const hot = p.rpm > 0.89;
  a.lineWidth = 10;
  for (let i = 0; i < 30; i++) {
    a.strokeStyle =
      i >= 26 ? "#ff3151" : i / 30 < p.rpm ? "#63ffdf" : "#213449";
    a.beginPath();
    a.arc(
      110,
      113,
      94,
      Math.PI * (1 + i / 30),
      Math.PI * (1 + (i + 0.78) / 30),
    );
    a.stroke();
  }
  a.strokeStyle = "#fff";
  a.lineWidth = 5;
  a.beginPath();
  a.moveTo(110, 113);
  a.lineTo(
    110 - 82 * Math.cos(p.rpm * Math.PI),
    113 - 82 * Math.sin(p.rpm * Math.PI),
  );
  a.stroke();
  a.textAlign = "center";
  a.fillStyle = "#e4faff";
  a.font = "bold 20px monospace";
  a.fillText("RPM", 111, 138);
  a.font = "bold 54px monospace";
  a.fillText(Math.round(Math.abs(p.v) * 2.23694), 311, 80);
  a.font = "bold 18px monospace";
  a.fillText("MPH", 311, 101);
  a.fillStyle = hot ? "#ff3758" : "#6effe6";
  a.font = "bold 72px monospace";
  a.fillText(p.v < 0 ? "R" : p.v < 0.1 ? "N" : String(p.gear), 452, 91);
  for (let i = 0; i < 12; i++) {
    a.fillStyle =
      hot && performance.now() % 200 < 100
        ? "#ff1c45"
        : i / 12 < p.rpm
          ? "#4aefff"
          : "#1c2c47";
    a.fillRect(232 + i * 22, 8, 17, 12);
  }
  a.fillStyle = "#ccefff";
  a.font = "bold 20px monospace";
  a.fillText("N₂O", 251, 134);
  a.fillStyle = "#26304a";
  a.fillRect(280, 117, 218, 16);
  a.fillStyle = p.recharge && !p.nitro ? "#ffab53" : "#28dfff";
  a.fillRect(280, 117, p.tune.nitro ? 218 * nitroLevel(p) : 0, 16);
  u.screen.map.needsUpdate = true;
}
const rearCamera = new T.PerspectiveCamera(38, 4, 0.1, 1000);
let last = -Infinity;
export function rearView(renderer, scene, car, canvas, show, now) {
  canvas.hidden = !show;
  if (!show || now - last < 65) return;
  last = now;
  const ratio = renderer.getPixelRatio();
  const w = Math.min(canvas.width, renderer.domElement.width),
    h = Math.floor(w / 4);
  const visible = car.visible;
  car.visible = false;
  rearCamera.position.set(car.position.x, 1.48 + car.position.y, 1.7);
  rearCamera.lookAt(car.position.x, 0.94, 28);
  renderer.setViewport(0, 0, w / ratio, h / ratio);
  renderer.setScissor(0, 0, w / ratio, h / ratio);
  renderer.setScissorTest(true);
  renderer.render(scene, rearCamera);
  canvas
    .getContext("2d")
    .drawImage(
      renderer.domElement,
      0,
      renderer.domElement.height - h,
      w,
      h,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, innerWidth, innerHeight);
  car.visible = visible;
}
