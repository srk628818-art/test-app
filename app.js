const canvas = document.getElementById("field");
const ctx = canvas.getContext("2d");
const countEl = document.getElementById("count");
const hint = document.getElementById("hint");

const hints = {
  orbit: "Drag to pull the lights. Click to drop a new one.",
  flow: "Lights follow your cursor like a current.",
  burst: "Click anywhere to send a ring of sparks.",
};

let mode = "orbit";
let fade = 0.22;
let pointer = { x: 0, y: 0, down: false };
const lights = [];

const palette = ["#7cf0ff", "#8b7cff", "#ff7ad9", "#ffe27a", "#7dffb3"];

function resize() {
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
window.addEventListener("resize", resize);
resize();

function spawn(x, y, burst = false) {
  const n = burst ? 18 : 1;
  for (let i = 0; i < n; i++) {
    const angle = burst ? (Math.PI * 2 * i) / n : Math.random() * Math.PI * 2;
    const speed = burst ? 2.4 + Math.random() * 2 : Math.random() * 0.6;
    lights.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: burst ? 2 + Math.random() * 2 : 3 + Math.random() * 4,
      hue: palette[Math.floor(Math.random() * palette.length)],
      life: burst ? 90 : 1,
      burst,
    });
  }
  if (lights.length > 240) lights.splice(0, lights.length - 240);
  countEl.textContent = lights.length;
}

function seed() {
  for (let i = 0; i < 48; i++) {
    spawn(innerWidth * Math.random(), innerHeight * Math.random());
  }
}
seed();

canvas.addEventListener("pointermove", (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
});
canvas.addEventListener("pointerdown", (e) => {
  pointer.down = true;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  spawn(e.clientX, e.clientY, mode === "burst");
});
canvas.addEventListener("pointerup", () => { pointer.down = false; });

document.getElementById("trail").addEventListener("input", (e) => {
  fade = Number(e.target.value) / 100;
});

document.getElementById("clear").addEventListener("click", () => {
  lights.length = 0;
  countEl.textContent = "0";
  ctx.fillStyle = "#05070f";
  ctx.fillRect(0, 0, innerWidth, innerHeight);
});

document.getElementById("modes").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  mode = btn.dataset.mode;
  hint.textContent = hints[mode];
  for (const b of document.querySelectorAll("#modes button")) {
    b.classList.toggle("active", b === btn);
  }
});

function tick() {
  ctx.fillStyle = `rgba(5, 7, 15, ${fade})`;
  ctx.fillRect(0, 0, innerWidth, innerHeight);

  for (let i = lights.length - 1; i >= 0; i--) {
    const p = lights[i];
    if (mode === "orbit") {
      const dx = pointer.x - p.x;
      const dy = pointer.y - p.y;
      const d = Math.hypot(dx, dy) + 40;
      const pull = (pointer.down ? 90 : 18) / d;
      p.vx += (dx / d) * pull;
      p.vy += (dy / d) * pull;
      p.vx *= 0.985;
      p.vy *= 0.985;
    } else if (mode === "flow") {
      const ang = Math.sin(p.x * 0.008) + Math.cos(p.y * 0.008);
      p.vx += Math.cos(ang) * 0.08 + (pointer.x - p.x) * 0.0004;
      p.vy += Math.sin(ang) * 0.08 + (pointer.y - p.y) * 0.0004;
      p.vx *= 0.96;
      p.vy *= 0.96;
    } else if (p.burst) {
      p.life -= 1;
      p.vx *= 0.98;
      p.vy *= 0.98;
      if (p.life <= 0) {
        lights.splice(i, 1);
        continue;
      }
    }

    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0 || p.x > innerWidth) p.vx *= -1;
    if (p.y < 0 || p.y > innerHeight) p.vy *= -1;

    ctx.beginPath();
    ctx.fillStyle = p.hue;
    ctx.shadowColor = p.hue;
    ctx.shadowBlur = 18;
    ctx.globalAlpha = p.burst ? Math.max(p.life / 90, 0) : 0.9;
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  countEl.textContent = lights.length;
  requestAnimationFrame(tick);
}
tick();
