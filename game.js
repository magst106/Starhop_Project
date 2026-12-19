// Change these numbers to tune how the game feels.
// Distances are in game pixels. Speeds use seconds, not animation frames.
"use strict";
const rules = {
  gravity: 1300, boost: 345, maxFall: 500,
  speed: 187, spacing: 239, pipeWidth: 62, gap: 142,
  playerWidth: 34, playerHeight: 30, hitRadius: 12,
  height: 540, floor: 516
};

const byId = id => document.getElementById(id);
const game = byId("game");
const canvas = byId("flight");
const ctx = canvas.getContext("2d");
const playerImage = document.querySelector("#pilot img");
const play = byId("play");
const sound = byId("sound");
const pause = byId("pause");
const full = byId("fullscreen");
const scoreDisplay = byId("score");

let mode = "ready";
let width, playerX, y, velocity, score;
let pipes = [], trail = [];
let best = Number(read("best")) || 0;
let muted = read("muted") === "true";
let newBest = false, restartAt = 0;
let lastTime, elapsed = 0, frameId;
const step = 1 / 240;

// Storage is optional, so opening the file in a private window still works.
function read(key) {
  try { return localStorage.getItem("starhop." + key); } catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem("starhop." + key, value); } catch { /* Session only */ }
}

// Quiet synthesized sound effects, with no downloads.
let audio;
function tone(from, to, duration, delay = 0) {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const start = audio.currentTime + delay;
    const note = audio.createOscillator();
    const volume = audio.createGain();
    note.frequency.setValueAtTime(from, start);
    note.frequency.exponentialRampToValueAtTime(to, start + duration);
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.linearRampToValueAtTime(.065, start + .008);
    volume.gain.exponentialRampToValueAtTime(.0001, start + duration);
    note.connect(volume).connect(audio.destination);
    note.start(start);
    note.stop(start + duration);
  } catch { /* Sound is optional. */ }
}

function resize() {
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(game.clientWidth * scale);
  canvas.height = Math.round(game.clientHeight * scale);
  const zoom = canvas.height / rules.height;
  ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
  ctx.imageSmoothingEnabled = false;
  width = canvas.width / zoom;
  const oldX = playerX;
  playerX = width * .29;
  // Preserve the time left before the next obstacle after a rotation.
  for (const pipe of pipes) pipe.x += playerX - oldX;
  for (const spark of trail) spark.x += playerX - oldX;
  paintSky(byId("sky"));
  if (mode !== "ready") draw();
}

function show(state) {
  cancelAnimationFrame(frameId);
  mode = state;
  const ready = mode === "ready", flying = mode === "flying", paused = mode === "paused";
  game.classList.toggle("overlay", paused || mode === "over");
  byId("menu").hidden = flying;
  document.querySelector("h1").hidden = !ready;
  byId("pilot").hidden = !ready;
  byId("message").hidden = ready;
  byId("result").hidden = ready;
  scoreDisplay.hidden = !flying;
  pause.hidden = !flying;
  byId("best").textContent = best;
  if (flying) {
    writePixels(scoreDisplay, String(score));
    byId("status").textContent = "Flying";
    lastTime = performance.now();
    frameId = requestAnimationFrame(frame);
    return;
  }
  const action = ready ? "PLAY" : paused ? "RESUME" : "AGAIN";
  play.setAttribute("aria-label", action);
  writePixels(byId("label"), action, "#271832");
  if (!ready) {
    const message = paused ? "PAUSED" : "GAME OVER";
    writePixels(byId("message"), message);
    byId("result").textContent = (newBest && !paused ? "NEW BEST  " : "SCORE  ") + score;
    byId("hint").innerHTML = "<kbd>Space</kbd>, click or tap to " + (paused ? "resume" : "retry");
    byId("status").textContent = message + ". Score " + score;
  }
}

function addPipe() {
  const previous = pipes.at(-1);
  // Limit the change in height so consecutive gaps remain reachable.
  let center = rules.height / 2 - 10;
  if (previous) center = Math.max(125, Math.min(391, previous.center + Math.random()*216 - 108));
  const x = previous ? previous.x + rules.spacing : playerX + 294;
  pipes.push({ x, center, passed: false });
}

function start() {
  pipes = [];
  trail = [];
  y = rules.height / 2;
  score = 0;
  newBest = false;
  addPipe();
  elapsed = 0;
  show("flying");
}

function boost() {
  velocity = -rules.boost;
  tone(365, 690, .11);
  for (let i = 0; i < 9; i++) {
    trail.push({x:playerX-12, y:y+3, vx:-85-Math.random()*98,
                vy:15+Math.random()*55, life:.18+Math.random()*.20});
  }
}

function finish() {
  restartAt = performance.now() + 280;
  tone(280, 92, .32);
  show("over");
}

function togglePause() {
  if (mode === "flying") show("paused");
  else if (mode === "paused") show("flying");
}

function action() {
  if (mode === "paused") return togglePause();
  if (mode === "over" && performance.now() < restartAt) return;
  if (mode !== "flying") start();
  boost();
}

// Circle against either pipe lip, including its corners.
function hits(pipe) {
  const dx = Math.max(0, Math.abs(playerX - pipe.x) - rules.pipeWidth/2);
  const dy = Math.max(0, rules.gap/2 - Math.abs(y - pipe.center));
  return dx*dx + dy*dy <= rules.hitRadius**2;
}

function update(dt) {
  velocity = Math.min(rules.maxFall, velocity + rules.gravity*dt);
  y += velocity*dt;
  if (y < rules.playerHeight/2) {
    y = rules.playerHeight/2;
    velocity = 0;
  }
  if (y + rules.hitRadius >= rules.floor) return finish();

  for (const spark of trail) {
    spark.x += spark.vx*dt;
    spark.y += spark.vy*dt;
    spark.life -= dt;
  }
  while (trail.length && trail[0].life <= 0) trail.shift();

  while (pipes.at(-1).x < width + rules.pipeWidth) addPipe();
  for (const pipe of pipes) {
    pipe.x -= rules.speed*dt;
    if (hits(pipe)) return finish();
    if (!pipe.passed && pipe.x + rules.pipeWidth/2 < playerX - rules.hitRadius) {
      pipe.passed = true;
      score++;
      if (score > best) {
        newBest = true;
        best = score;
        byId("best").textContent = best;
        save("best", best);
      }
      tone(740, 740, .13);
      tone(990, 990, .18, .085);
      writePixels(scoreDisplay, String(score));
    }
  }
  if (pipes[0].x < -rules.pipeWidth) pipes.shift();
}

// Draw a pipe from its glowing lip toward the edge of the screen.
function drawPipe(x, edge, direction) {
  ctx.save();
  ctx.translate(x, edge);
  ctx.scale(rules.pipeWidth / 62, direction);
  function rect(left, top, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(left,top,w,h);
  }
  rect(-27,13,54,540,"#0d0b25");
  rect(-25,14,50,540,"#332867");
  rect(-23,14,38,540,"#5f54a7");
  rect(-20,14,6,540,"#9890dd");
  rect(-10,14,3,540,"#776ac7");
  rect(7,14,7,540,"#51418d");
  rect(21,14,3,540,"#7567b6");
  for (let yy=64; yy<540; yy+=86) {
    rect(-25,yy,50,2,"#30265b");
    rect(-25,yy+2,50,1,"#8a7bd0");
    rect(-20,yy-5,3,3,"#51418d");
    rect(13,yy-5,3,3,"#382862");
  }
  rect(-26,12,52,22,"#1d1946");
  rect(-24,23,48,7,"#3c3571");
  for (let i=-19; i<21; i+=9) rect(i,24,4,4,"#151534");
  rect(-31,0,62,22,"#100f26");
  rect(-29,2,58,18,"#317294");
  rect(-29,2,58,12,"#47c6cc");
  rect(-29,2,58,4,"#c1fff3");
  rect(-24,6,8,8,"#8dfff0");
  rect(17,6,7,8,"#30a6bb");
  rect(-29,16,58,3,"#5babcb");
  ctx.restore();
}

function draw() {
  ctx.clearRect(0,0,width,rules.height);
  for (const pipe of pipes) {
    drawPipe(pipe.x,pipe.center-rules.gap/2,-1);
    drawPipe(pipe.x,pipe.center+rules.gap/2,1);
  }
  // The top of this strip is the exact collision line.
  ctx.fillStyle = "#15122e";
  ctx.fillRect(0,rules.floor,width,24);
  ctx.fillStyle = "#71639d";
  ctx.fillRect(0,rules.floor,width,3);
  ctx.fillStyle = "#393161";
  for (let x=0;x<width;x+=26) ctx.fillRect(x,rules.floor+4,21,4);

  for (const spark of trail) {
    if (spark.life <= 0) continue;
    ctx.fillStyle = spark.life>.17 ? "#ffdd74" : "#ff8350";
    const size = Math.min(3, spark.life*21);
    ctx.fillRect(spark.x,spark.y,size,size);
  }
  ctx.save();
  ctx.translate(playerX, y);
  ctx.rotate(Math.max(-.32, Math.min(.83, velocity*.0018)));
  const w = rules.playerWidth, h = rules.playerHeight;
  ctx.drawImage(playerImage,-w/2,-h/2,w,h);
  ctx.restore();
}

// The browser chooses how often to draw. Physics always uses small equal steps.
function frame(now) {
  if (mode === "flying") {
    elapsed += Math.min(.06, Math.max(0,(now-lastTime)/1000));
    while (elapsed >= step && mode === "flying") {
      update(step);
      elapsed -= step;
    }
    draw();
  }
  lastTime = now;
  if (mode === "flying") frameId = requestAnimationFrame(frame);
}

function toggleSound() {
  muted = !muted;
  sound.setAttribute("aria-pressed", String(!muted));
  save("muted", muted);
  if (!muted) tone(550,810,.1);
}
async function fullscreen() {
  if (!document.fullscreenEnabled) return;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await game.requestFullscreen();
  } catch { /* Fullscreen may be blocked in an embedded browser. */ }
}

game.addEventListener("pointerdown", event => {
  if (event.button !== 0 || !event.isPrimary || event.target.closest("button")) return;
  event.preventDefault();
  action();
});
play.onclick = action;
pause.onclick = togglePause;
sound.onclick = toggleSound;
full.onclick = fullscreen;

window.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    if (!event.repeat) action();
  } else if (!event.repeat) {
    if (event.code === "KeyP" || event.code === "Escape") togglePause();
    if (event.code === "KeyM") toggleSound();
    if (event.code === "KeyF") fullscreen();
  }
});
function autoPause() {
  if (mode === "flying") togglePause();
}
window.addEventListener("blur", autoPause);
document.addEventListener("visibilitychange", () => { if (document.hidden) autoPause(); });
window.addEventListener("resize", resize);
full.hidden = !document.fullscreenEnabled;
sound.setAttribute("aria-pressed", String(!muted));
resize();
show("ready");
