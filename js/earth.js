import * as THREE from 'three';
import { EARTH_RADIUS } from './utils.js';

export function createEarth() {
  const geometry = new THREE.SphereGeometry(EARTH_RADIUS, 64, 64);

  // Create procedural texture for Earth
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // 1. Fill Ocean (Deep Blue)
  ctx.fillStyle = '#0d47a1';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 2. Generate Continents using blobs
  ctx.fillStyle = '#2e7d32'; // Green
  for (let i = 0; i < 150; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const radius = Math.random() * 100 + 50;

    ctx.beginPath();
    for (let a = 0; a < Math.PI * 2; a += 0.2) {
      const r = radius * (0.7 + Math.random() * 0.6);
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Wrap around edges for seamless texture
    if (x + radius > canvas.width) {
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 2; a += 0.2) {
        const r = radius * (0.7 + Math.random() * 0.6);
        const px = (x - canvas.width) + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Add some mountains/highlands (Lighter Green/Brown)
  ctx.fillStyle = '#558b2f';
  for (let i = 0; i < 50; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const radius = Math.random() * 50 + 20;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Add Ice Caps
  ctx.fillStyle = '#ffffff';
  // North Pole
  ctx.fillRect(0, 0, canvas.width, 100);
  // South Pole
  ctx.fillRect(0, canvas.height - 100, canvas.width, 100);

  const textureLoader = new THREE.TextureLoader();
  const earthTextureUrl = 'assets/Gemini_Generated_Globe_Image.png';

  const material = new THREE.MeshPhongMaterial({
    map: new THREE.CanvasTexture(canvas), // Fallback/Base
    shininess: 10
  });

  textureLoader.load(
    earthTextureUrl,
    (texture) => {
      // When texture loads, we want to keep the grid lines.
      // We can draw the loaded texture onto our canvas, then redraw grid lines.
      const img = texture.image;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Redraw grid lines
      drawGrid(ctx, canvas.width, canvas.height);

      material.map.needsUpdate = true;
    },
    undefined,
    (err) => {
      console.warn('Failed to load Earth texture, using procedural fallback.', err);
      // Procedural texture is already set as fallback
    }
  );

  const earth = new THREE.Mesh(geometry, material);
  return earth;
}

function drawGrid(ctx, width, height) {
  ctx.strokeStyle = 'rgba(200, 200, 200, 0.3)';
  ctx.lineWidth = 2;

  // Longitude lines (vertical)
  for (let i = 0; i <= 36; i++) {
    const x = (i / 36) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  // Latitude lines (horizontal)
  for (let i = 0; i <= 18; i++) {
    const y = (i / 18) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}
