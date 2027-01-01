/* ==== Configuration ==== */
const CONFIG = {
  laneCount: 3,
  laneWidth: 120,
  roadSpeed: 4,
  player: {
    width: 40,
    height: 80,
    maxSpeed: 8,
    accel: 0.4,
    decel: 0.2,
  },
  traffic: {
    minInterval: 80,
    maxInterval: 180,
    speedRange: [3, 6],
  },
};

/* ==== Canvas setup ==== */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const W = canvas.width;
const H = canvas.height;
const laneX = Array.from({ length: CONFIG.laneCount }, (_, i) => i * CONFIG.laneWidth);

/* ==== Game state ==== */
let frame = 0;
let score = 0;
let gameOver = false;

const player = {
  lane: 1,
  y: H - CONFIG.player.height - 20,
  speed: 0,
};

const traffic = [];

/* ==== Input handling ==== */
const keys = { ArrowLeft: false, ArrowRight: false, ArrowUp: false };
window.addEventListener('keydown', e => {
  if (e.key in keys) keys[e.key] = true;
});
window.addEventListener('keyup', e => {
  if (e.key in keys) keys[e.key] = false;
});

/* ==== Helper functions ==== */
function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function spawnTraffic() {
  const lane = Math.floor(Math.random() * CONFIG.laneCount);
  const speed = rand(...CONFIG.traffic.speedRange);
  const car = {
    lane,
    y: -80,
    speed,
    width: CONFIG.player.width,
    height: CONFIG.player.height,
    color: '#ff5555',
  };
  traffic.push(car);
}

/* ==== Main loop ==== */
function update() {
  if (gameOver) return;

  // ---- player lane movement ----
  if (keys.ArrowLeft && player.lane > 0) player.lane--;
  if (keys.ArrowRight && player.lane < CONFIG.laneCount - 1) player.lane++;

  // ---- acceleration / speed ----
  if (keys.ArrowUp) {
    player.speed = Math.min(player.speed + CONFIG.player.accel, CONFIG.player.maxSpeed);
  } else {
    player.speed = Math.max(player.speed - CONFIG.player.decel, 0);
  }

  // ---- road scrolling (affects score) ----
  score += Math.floor(CONFIG.roadSpeed + player.speed);

  // ---- traffic spawning ----
  if (frame % Math.floor(rand(CONFIG.traffic.minInterval, CONFIG.traffic.maxInterval)) === 0) {
    spawnTraffic();
  }

  // ---- move traffic cars ----
  for (let i = traffic.length - 1; i >= 0; i--) {
    const car = traffic[i];
    car.y += car.speed + CONFIG.roadSpeed + player.speed;
    if (car.y > H) traffic.splice(i, 1);
  }

  // ---- collision detection ----
  const playerRect = {
    x: laneX[player.lane] + (CONFIG.laneWidth - CONFIG.player.width) / 2,
    y: player.y,
    w: CONFIG.player.width,
    h: CONFIG.player.height,
  };
  for (const car of traffic) {
    const carRect = {
      x: laneX[car.lane] + (CONFIG.laneWidth - car.width) / 2,
      y: car.y,
      w: car.width,
      h: car.height,
    };
    if (
      playerRect.x < carRect.x + carRect.w &&
      playerRect.x + playerRect.w > carRect.x &&
      playerRect.y < carRect.y + carRect.h &&
      playerRect.y + playerRect.h > carRect.y
    ) {
      gameOver = true;
      document.getElementById('status').textContent = '💥 Crash! Game over.';
      break;
    }
  }
}

/* ==== Rendering ==== */
function drawRoad() {
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#777';
  ctx.lineWidth = 2;
  for (let i = 1; i < CONFIG.laneCount; i++) {
    const x = i * CONFIG.laneWidth;
    ctx.setLineDash([20, 20]);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawCar(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function render() {
  drawRoad();

  const px = laneX[player.lane] + (CONFIG.laneWidth - CONFIG.player.width) / 2;
  drawCar(px, player.y, CONFIG.player.width, CONFIG.player.height, '#4da6ff');

  for (const car of traffic) {
    const cx = laneX[car.lane] + (CONFIG.laneWidth - car.width) / 2;
    drawCar(cx, car.y, car.width, car.height, car.color);
  }

  document.getElementById('score').textContent = `Score: ${score}`;
}

/* ==== Game loop ==== */
function loop() {
  frame++;
  update();
  render();
  if (!gameOver) requestAnimationFrame(loop);
}
requestAnimationFrame(loop);