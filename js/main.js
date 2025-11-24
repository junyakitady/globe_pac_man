import * as THREE from 'three';
import { createEarth } from './earth.js';
import { Player, AI } from './entities.js';
import { StarManager } from './stars.js';
import { ObstacleManager } from './obstacles.js';

let scene, camera, renderer;
let earth;
let player;
let ais = []; // Array for multiple AIs
let starManager;
let obstacleManager;
let worldContainer;
let playerScore = 0;
let aiScore = 0;
let shootingStars = []; // New array for shooting stars
let gameOver = false;

function init() {
  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  // Camera
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 12;

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.getElementById('game-container').appendChild(renderer.domElement);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(5, 5, 5);
  scene.add(dirLight);

  // Starfield Background
  createStarfield();

  // World Container
  worldContainer = new THREE.Group();
  scene.add(worldContainer);

  // Earth
  earth = createEarth();
  worldContainer.add(earth); // Add to container

  // Entities
  // Entities
  player = new Player(scene, 0, -90); // Player stays in scene, or we can add to scene.
  // Player is already added to scene in constructor, but we will fix its position in animate

  // Multiple AIs at different starting positions
  ais.push(new AI(worldContainer, 0, 180));
  ais.push(new AI(worldContainer, 45, 180));
  ais.push(new AI(worldContainer, -45, 180));

  // Obstacles
  obstacleManager = new ObstacleManager(worldContainer, 30);

  // Stars
  starManager = new StarManager(worldContainer, 50); // Stars move with world

  // Event Listeners
  window.addEventListener('resize', onWindowResize);
  window.addEventListener('keydown', onKeyDown);

  // Mobile Controls
  document.getElementById('btn-up').addEventListener('touchstart', (e) => { e.preventDefault(); handleMove('ArrowUp'); });
  document.getElementById('btn-down').addEventListener('touchstart', (e) => { e.preventDefault(); handleMove('ArrowDown'); });
  document.getElementById('btn-left').addEventListener('touchstart', (e) => { e.preventDefault(); handleMove('ArrowLeft'); });
  document.getElementById('btn-right').addEventListener('touchstart', (e) => { e.preventDefault(); handleMove('ArrowRight'); });
  // Also add click for testing on desktop
  document.getElementById('btn-up').addEventListener('click', () => handleMove('ArrowUp'));
  document.getElementById('btn-down').addEventListener('click', () => handleMove('ArrowDown'));
  document.getElementById('btn-left').addEventListener('click', () => handleMove('ArrowLeft'));
  document.getElementById('btn-right').addEventListener('click', () => handleMove('ArrowRight'));

  animate();
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function createStarfield() {
  const starGeometry = new THREE.BufferGeometry();
  const starMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.1,
    transparent: true,
    opacity: 0.8
  });

  const starVertices = [];
  for (let i = 0; i < 2000; i++) {
    const x = (Math.random() - 0.5) * 100;
    const y = (Math.random() - 0.5) * 100;
    const z = (Math.random() - 0.5) * 100;
    // Keep stars away from center
    if (Math.sqrt(x * x + y * y + z * z) > 15) {
      starVertices.push(x, y, z);
    }
  }
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
  const stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);
}

function createShootingStar() {
  const geometry = new THREE.BufferGeometry();
  const material = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });

  const tailLength = 2;
  const startPos = new THREE.Vector3(
    (Math.random() - 0.5) * 40,
    (Math.random() - 0.5) * 40,
    (Math.random() - 0.5) * 40 - 20 // Keep behind or around
  );
  const endPos = startPos.clone().add(new THREE.Vector3(tailLength, -tailLength, 0)); // Move diagonal down-right

  const vertices = new Float32Array([
    startPos.x, startPos.y, startPos.z,
    endPos.x, endPos.y, endPos.z
  ]);
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

  const line = new THREE.Line(geometry, material);
  scene.add(line);

  shootingStars.push({
    mesh: line,
    velocity: new THREE.Vector3(5, -5, 0), // Speed
    life: 1.0
  });
}

function onKeyDown(event) {
  handleMove(event.key);
}

function handleMove(key) {
  if (gameOver) return;
  if (player.moving) return; // Wait for current rotation to finish

  const rotationAmount = Math.PI / 18; // 10 degrees in radians

  switch (key) {
    case 'ArrowUp':
      rotateWorld(rotationAmount, 0);
      if (obstacleManager.checkCollisions(player)) {
        rotateWorld(-rotationAmount, 0); // Revert
      } else {
        player.move('up', null); // Just for icon change, no obstacle check needed here
      }
      break;
    case 'ArrowDown':
      rotateWorld(-rotationAmount, 0);
      if (obstacleManager.checkCollisions(player)) {
        rotateWorld(rotationAmount, 0); // Revert
      } else {
        player.move('down', null);
      }
      break;
    case 'ArrowLeft':
      rotateWorld(0, rotationAmount);
      if (obstacleManager.checkCollisions(player)) {
        rotateWorld(0, -rotationAmount); // Revert
      } else {
        player.move('left', null);
      }
      break;
    case 'ArrowRight':
      rotateWorld(0, -rotationAmount);
      if (obstacleManager.checkCollisions(player)) {
        rotateWorld(0, rotationAmount); // Revert
      } else {
        player.move('right', null);
      }
      break;
  }
}

function rotateWorld(ax, ay) {
  if (!worldContainer) {
    return;
  }
  // We need to rotate around the player's local axes, which are fixed relative to camera.
  // Since camera is looking at 0,0,0 from 0,0,Z.
  // Up/Down is rotation around X axis.
  // Left/Right is rotation around Y axis.

  // Create quaternions for rotation
  const qX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), ax);
  const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ay);

  // Combine rotations. Order matters.
  // Apply new rotation before current rotation to rotate around fixed axes.
  worldContainer.quaternion.premultiply(qX);
  worldContainer.quaternion.premultiply(qY);
}

function onCollect(who) {
  if (who === 'player') {
    playerScore++;
    document.getElementById('player-score').innerText = playerScore;
  } else {
    aiScore++;
    document.getElementById('ai-score').innerText = aiScore;
  }
}

function animate() {
  requestAnimationFrame(animate);

  if (gameOver) {
    renderer.render(scene, camera);
    return;
  }

  player.animate();
  ais.forEach(ai => {
    ai.updateAI(starManager.stars, player, obstacleManager);
    ai.animate();
  });
  starManager.update();

  // Check collisions for all AIs
  ais.forEach(ai => {
    starManager.checkCollisions(player, ai, onCollect);

    const aiWorldPos = new THREE.Vector3();
    ai.mesh.getWorldPosition(aiWorldPos);
    if (player.mesh.position.distanceTo(aiWorldPos) < 0.8) {
      triggerGameOver();
    }
  });

  // Camera is fixed, looking at player at 0,0,Z
  camera.lookAt(0, 0, 0);

  // Earth rotation is now handled by worldContainer rotation if we wanted,
  // but we are using worldContainer for movement.
  // If we want Earth to spin independently, we'd need another container.
  // For now, let's skip independent Earth rotation to keep it simple,
  // or rotate the earth mesh inside worldContainer.

  // Shooting Stars
  if (Math.random() < 0.02) { // 2% chance per frame
    createShootingStar();
  }
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const ss = shootingStars[i];
    ss.mesh.position.add(ss.velocity.clone().multiplyScalar(0.1));
    ss.life -= 0.02;
    ss.mesh.material.opacity = ss.life;
    if (ss.life <= 0) {
      scene.remove(ss.mesh);
      shootingStars.splice(i, 1);
    }
  }

  renderer.render(scene, camera);
}

function triggerGameOver() {
  gameOver = true;
  document.getElementById('game-over').style.display = 'flex';
  document.getElementById('final-score').innerText = playerScore;
}

window.restartGame = function () {
  location.reload();
}

init();
