/* ==== 3D Asphalt Racer – Three.js ==== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/* ---- Scene setup ---- */
const canvas = document.getElementById('gameCanvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);
scene.fog = new THREE.Fog(0x1a1a2e, 40, 120);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 3, 8);
camera.lookAt(0, 0, -20);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

/* ---- Lighting ---- */
const ambient = new THREE.AmbientLight(0x404060, 0.6);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(5, 10, 5);
scene.add(sun);

/* ---- Road ---- */
const roadWidth = 12;
const roadLength = 200;
const roadGeo = new THREE.PlaneGeometry(roadWidth, roadLength);
const roadMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.8 });
const road = new THREE.Mesh(roadGeo, roadMat);
road.rotation.x = -Math.PI / 2;
road.position.z = -roadLength / 2 + 10;
scene.add(road);

/* ---- Lane markings ---- */
for (let i = 0; i < 3; i++) {
  const markGeo = new THREE.PlaneGeometry(0.3, roadLength);
  const markMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mark = new THREE.Mesh(markGeo, markMat);
  mark.rotation.x = -Math.PI / 2;
  mark.position.x = -roadWidth / 2 + (i + 1) * (roadWidth / 3);
  mark.position.z = road.position.z;
  scene.add(mark);
}

/* ---- Player car ---- */
const carGeo = new THREE.BoxGeometry(1.4, 0.8, 2.8);
const carMat = new THREE.MeshStandardMaterial({ color: 0x4da6ff, metalness: 0.6, roughness: 0.3 });
const playerCar = new THREE.Mesh(carGeo, carMat);
playerCar.position.set(0, 0.4, 0);
scene.add(playerCar);

/* ---- Traffic ---- */
const traffic = [];
const trafficGeo = new THREE.BoxGeometry(1.4, 0.8, 2.8);
const trafficMat = new THREE.MeshStandardMaterial({ color: 0xff5555, metalness: 0.5, roughness: 0.4 });

function spawnTraffic() {
  const lane = Math.floor(Math.random() * 3);
  const x = -roadWidth / 2 + (lane + 0.5) * (roadWidth / 3);
  const car = new THREE.Mesh(trafficGeo, trafficMat.clone());
  car.position.set(x, 0.4, -60);
  scene.add(car);
  traffic.push({ mesh: car, speed: 0.3 + Math.random() * 0.4 });
}

/* ---- Game state ---- */
let speed = 0;
let score = 0;
let gameOver = false;
const keys = {};
let spawnTimer = 0;
let lastTime = performance.now();

window.addEventListener('keydown', e => { keys[e.key] = true; });
window.addEventListener('keyup', e => { keys[e.key] = false; });
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---- Update ---- */
function update(dt) {
  if (gameOver) return;

  // steering
  if (keys['ArrowLeft']) playerCar.position.x -= 0.08;
  if (keys['ArrowRight']) playerCar.position.x += 0.08;
  // clamp to road
  playerCar.position.x = Math.max(-roadWidth / 2 + 1, Math.min(roadWidth / 2 - 1, playerCar.position.x));

  // acceleration
  if (keys['ArrowUp']) speed = Math.min(speed + 0.02, 1.2);
  else speed = Math.max(speed - 0.01, 0.3);

  // move road & markings toward camera (fake scroll)
  road.position.z += speed;
  if (road.position.z > 10) road.position.z = -roadLength / 2 + 10;
  // lane marks
  scene.children.forEach(child => {
    if (child.geometry && child.geometry.type === 'PlaneGeometry' && child !== road) {
      child.position.z += speed;
      if (child.position.z > 10) child.position.z = -roadLength / 2 + 10;
    }
  });

  // spawn traffic
  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnTraffic();
    spawnTimer = 1.5 + Math.random() * 2;
  }

  // move traffic
  for (let i = traffic.length - 1; i >= 0; i--) {
    const t = traffic[i];
    t.mesh.position.z += t.speed + speed;
    if (t.mesh.position.z > 15) {
      scene.remove(t.mesh);
      traffic.splice(i, 1);
      score += 10;
    }
  }

  // collision
  const pBox = new THREE.Box3().setFromObject(playerCar);
  for (const t of traffic) {
    const tBox = new THREE.Box3().setFromObject(t.mesh);
    if (pBox.intersectsBox(tBox)) {
      gameOver = true;
      document.getElementById('status').textContent = '💥 Crash! Game over.';
      break;
    }
  }

  // HUD
  const kmh = Math.round(speed * 100);
  document.getElementById('score').textContent = `Speed: ${kmh} km/h  |  Score: ${score}`;
}

/* ---- Render loop ---- */
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now();
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  update(dt);
  renderer.render(scene, camera);
}
loop();

/* ---- Resize ---- */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});