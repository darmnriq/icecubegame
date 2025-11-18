let ballx, bally, ballSize = 60, maxBallSize = 60
let baseShrinkRate = 15, timeFactor = 0.07
let meltAlpha = 255, meltBase = 20, meltAccel = 90, meltGamma = 1.4
let score = 0, bestScore = 0, startTime
let drips = [], snowBack = [], snowMid = []
const SNOW_BACK_COUNT = 90, SNOW_MID_COUNT = 40
let windVX = 0, puddleRadius = 0, puddleAlpha = 0
let newBestTimer = 0, NEW_BEST_DURATION = 1.6
let cubeSpeckles = [], SPECKLE_COUNT = 25
let gameState = "start", hovered = false

function regenSpeckles() {
  cubeSpeckles = []
  for (let i = 0; i < SPECKLE_COUNT; i++) {
    const fx = random(-0.38, 0.38), fy = random(-0.38, 0.38)
    const rFrac = random(0.02, 0.06), a = random(20, 60)
    cubeSpeckles.push({ fx, fy, rFrac, a })
  }
}
function makeFlake(yMin, yMax, mid = false) {
  return { x: random(width), y: random(yMin, yMax), r: mid ? random(2.5, 4.5) : random(1.2, 2.4), vy: mid ? random(80, 140) : random(30, 60), swayAmp: mid ? random(20, 35) : random(10, 20), swayFreq: random(0.3, 0.7), phase: random(TWO_PI), layerScale: mid ? 1.0 : 0.5 }
}
function initSnow() {
  snowBack = []; snowMid = []
  for (let i = 0; i < SNOW_BACK_COUNT; i++) snowBack.push(makeFlake(-height, height))
  for (let i = 0; i < SNOW_MID_COUNT; i++) snowMid.push(makeFlake(-height, height, true))
}
function updateWind(dt) {
  const dx = mouseX - pmouseX, target = constrain(dx * 2, -80, 80)
  windVX = lerp(windVX, target, 0.05); windVX *= 0.97
}
function updateAndDrawFlakes(arr, dt, alpha) {
  noStroke(); fill(255, alpha)
  const t = millis() / 1000, tau = TWO_PI
  for (let f of arr) {
    f.y += f.vy * dt
    const swayVel = cos(t * tau * f.swayFreq + f.phase) * (tau * f.swayFreq) * f.swayAmp
    f.x += (windVX * f.layerScale + swayVel) * dt
    ellipse(f.x, f.y, f.r, f.r)
    if (f.y > height + 8) { f.y = -8; f.x = random(width); f.phase = random(TWO_PI) }
    if (f.x < -10) f.x = width + 10; if (f.x > width + 10) f.x = -10
  }
}
function placeCubeRandom() {
  const m = maxBallSize / 2 + 10
  ballx = random(m, width - m); bally = random(m, height - m)
}
function resetRun() {
  score = 0
  ballSize = maxBallSize
  meltAlpha = 255
  puddleRadius = 0
  puddleAlpha = 0
  drips.length = 0
  startTime = millis()
  placeCubeRandom()
  regenSpeckles()
  newBestTimer = 0
}
function setup() {
  createCanvas(600, 600); textAlign(CENTER, CENTER); textSize(20)
  initSnow()
  regenSpeckles()
  const saved = localStorage.getItem("bestScore"); if (saved !== null) bestScore = int(saved)
}
function draw() {
  background(220)
  let dt = min(deltaTime / 1000, 0.05)
  updateWind(dt); updateAndDrawFlakes(snowBack, dt, 150); updateAndDrawFlakes(snowMid, dt, 200)

  if (gameState === "start") {
    const cubeX = width / 2, cubeY = height / 2 + 100
    const d = dist(mouseX, mouseY, cubeX, cubeY)
    hovered = d < ballSize / 2
    textFont("Trebuchet MS"); textSize(56); fill(0, 70, 140)
    text("FREEZE", width / 2, height / 2 - 50)
    textFont("Georgia"); textSize(22)
    fill(hovered ? color(0, 150, 255) : 20)
    text(hovered ? "Keep Hovering..." : "Hover the Ice Cube to Start", width / 2, height / 2 + 10)
    drawDetailedIceCubeSmooth(cubeX, cubeY, ballSize, 255)
    if (hovered) {
      if (!this.hoverTimer) this.hoverTimer = millis()
      if (millis() - this.hoverTimer > 1500) { resetRun(); gameState = "playing"; this.hoverTimer = null }
    } else this.hoverTimer = null
    return
  }

  if (gameState === "playing") {
    levelOne(dt)
    textFont("Georgia"); fill(0); textSize(20); text("Score: " + score, width / 2, 30)
    textSize(16); fill(40); text("Best: " + bestScore, width / 2, 55)
    return
  }

  if (gameState === "gameover") {
    if (newBestTimer > 0) newBestTimer = max(0, newBestTimer - dt)
    background(255, 100, 100, 160)
    textFont("Trebuchet MS"); textSize(42); fill(0, 70, 140); text("GAME OVER", width / 2, height / 2)
    textFont("Georgia"); textSize(22); fill(20); text("Final Score: " + score, width / 2, height / 2 + 45)
    drawBestWithGlow(width / 2, height / 2 + 75, true)
    text("Click to Restart", width / 2, height / 2 + 120)
    drawPuddle(width / 2, height / 2 + 190, dt)
  }
}
function levelOne(dt) {
  const elapsed = (millis() - startTime) / 1000
  const stepDur = 4
  const lvl = floor(elapsed / stepDur)
  const shrinkMult = min(1 + 0.18 * lvl, 4)
  const meltMult = min(1 + 0.22 * lvl, 5)
  const shrinkRate = baseShrinkRate * shrinkMult
  const meltRate = meltBase * meltMult
  ballSize = max(0, ballSize - shrinkRate * dt)
  meltAlpha = max(0, meltAlpha - meltRate * dt)
  if (ballSize <= 0 || meltAlpha <= 0) { gameState = "gameover"; return }
  if (dist(ballx, bally, mouseX, mouseY) < ballSize / 2) {
    placeCubeRandom(); score++
    if (score > bestScore) { bestScore = score; localStorage.setItem("bestScore", bestScore); newBestTimer = NEW_BEST_DURATION }
    ballSize = maxBallSize; meltAlpha = 255; drips.length = 0; regenSpeckles()
  }
  if (score < 3) { stroke(0); line(ballx, bally, mouseX, mouseY) }
  noStroke(); drawDetailedIceCubeSmooth(ballx, bally, ballSize, meltAlpha)
  const spawnProb = 0.03 + 0.09 * constrain((meltRate - meltBase) / meltBase, 0, 1)
  if (random() < spawnProb) drips.push({ x: ballx + random(-ballSize * 0.3, ballSize * 0.3), y: bally + ballSize * 0.5, vy: random(2, 4), r: random(4, 7), alpha: 200 })
  updateDrips(dt)
  textFont("Georgia"); textSize(20); fill(0); text("Time: " + elapsed.toFixed(1), width / 2, 80)
}
function mousePressed() {
  if (gameState === "gameover") { resetRun(); gameState = "playing" }
}
function drawBestWithGlow(cx, cy, go) {
  textFont("Georgia"); textSize(16); fill(40); text("Best: " + bestScore, cx, cy)
  if (go && newBestTimer > 0) {
    const t = 1 - newBestTimer / NEW_BEST_DURATION
    const s = 1 + 0.08 * sin(t * TWO_PI * 2)
    const a = map(newBestTimer, 0, NEW_BEST_DURATION, 0, 160)
    push(); translate(cx, cy); scale(s)
    noStroke(); fill(200, 230, 255, a * 0.35)
    text("Best: " + bestScore, 2, 2); text("Best: " + bestScore, -2, -2)
    fill(240, 250, 255, a * 0.55); text("Best: " + bestScore, 0, 0)
    pop()
    textFont("Trebuchet MS"); textSize(18)
    const a2 = map(newBestTimer, 0, NEW_BEST_DURATION, 0, 255)
    const r = map(newBestTimer, 0, NEW_BEST_DURATION, 15, -10)
    fill(0, 70, 140, a2); text("NEW BEST!", cx, cy + 30 + r)
  }
}
function drawPuddle(x, y, dt) {
  puddleRadius = lerp(puddleRadius, 140, 0.02); puddleAlpha = min(puddleAlpha + 60 * dt, 180)
  const tlt = radians(-12), w = puddleRadius * 1.4, h = puddleRadius * 0.5
  const rimW = puddleRadius * 1.45, rimH = puddleRadius * 0.52
  push(); translate(x, y); rotate(tlt)
  noStroke(); fill(100, 180, 230, puddleAlpha); ellipse(0, 0, w, h)
  fill(255, 255, 255, puddleAlpha * 0.35); ellipse(w * 0.08, -h * 0.12, w * 0.85, h * 0.8)
  noFill(); stroke(60, 100, 150, puddleAlpha * 0.5); strokeWeight(2); ellipse(0, 0, rimW, rimH)
  if (puddleAlpha > 150 && puddleRadius > 120) {
    const a = map(puddleAlpha, 150, 180, 0, 200)
    noStroke(); fill(40, 80, 120, a)
    const eyeY = -h * 0.12
    ellipse(-w * 0.28, eyeY, w * 0.07, h * 0.22); ellipse(w * 0.28, eyeY, w * 0.07, h * 0.22)
    const mxLx = -w * 0.22, mxRx = w * 0.22, my = h * 0.05, cy = my - h * 0.22
    noFill(); stroke(40, 80, 120, a); strokeWeight(3)
    bezier(mxLx, my, mxLx + w * 0.1, cy, mxRx - w * 0.1, cy, mxRx, my)
  }
  pop()
}
function drawDetailedIceCubeSmooth(x, y, s, a) {
  if (s <= 0 || a <= 0) return
  const an = a / 255, sz = constrain(s / maxBallSize, 0, 1)
  const mp = 1 - 0.5 * (an + sz), t = constrain(mp, 0, 1)
  const st = t * t * (3 - 2 * t)
  push(); rectMode(CENTER)
  noStroke(); fill(0, 0, 0, 25 * an); ellipse(x, y + s * 0.55, s * 0.8, s * 0.2)
  stroke(lerp(110, 90, st), lerp(140, 120, st), lerp(170, 200, st), 140 * an)
  strokeWeight(2)
  fill(lerp(200, 160, st), lerp(225, 195, st), lerp(255, 255, st), 160 * an)
  rect(x, y, s, s, s * 0.18)
  noStroke()
  const layers = 6
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1)
    const sz2 = lerp(s * 0.9, s * 0.65, k)
    const r = lerp(210, 160, st), g = lerp(235, 190, st), b = lerp(255, 220, st), aa = (130 * (1 - k) + 40 * k) * an
    fill(r, g, b, aa); rect(x, y, sz2, sz2, sz2 * 0.18)
  }
  const spCount = floor(map(s, 0, maxBallSize, SPECKLE_COUNT * 0.4, SPECKLE_COUNT))
  const count = min(spCount, cubeSpeckles.length)
  for (let i = 0; i < count; i++) {
    const sp = cubeSpeckles[i]
    const ox = sp.fx * s, oy = sp.fy * s, rr = sp.rFrac * s
    fill(255, 255, 255, sp.a * an); ellipse(x + ox, y + oy, rr, rr * 0.9)
  }
  push(); translate(x - s * 0.15, y - s * 0.18); rotate(radians(-8))
  fill(255, 255, 255, lerp(80, 40, st) * an)
  rect(0, 0, s * 0.45, s * 0.2, s * 0.1); pop()
  noFill(); stroke(255, 255, 255, lerp(90, 55, st) * an)
  strokeWeight(2); rect(x, y, s * 0.94, s * 0.94, s * 0.17)
  pop()
}
function updateDrips(dt) {
  noStroke()
  for (let i = drips.length - 1; i >= 0; i--) {
    let p = drips[i]
    p.y += p.vy * (dt * 60)
    p.vy += 0.15
    p.alpha -= 2
    fill(100, 160, 220, p.alpha)
    ellipse(p.x, p.y, p.r, p.r * 1.6)
    if (p.y > height || p.alpha <= 0) drips.splice(i, 1)
  }
}
