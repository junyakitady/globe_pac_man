import * as THREE from 'three';
import { latLonToVector3, wrapCoordinates, EARTH_RADIUS } from './utils.js';

export class Entity {
  constructor(scene, lat, lon, color, isPlayer = false) {
    this.scene = scene;
    this.lat = lat;
    this.lon = lon;
    this.targetLat = lat;
    this.targetLon = lon;
    this.moving = false;
    this.speed = 5; // Speed of interpolation
    this.direction = 'down'; // Changed from 'up' to 'down'
    this.isPlayer = isPlayer;

    this.mesh = this.createMesh(color);
    this.scene.add(this.mesh);
    this.updatePosition();
  }

  createMesh(color) {
    // Default fallback mesh (sphere)
    const geometry = new THREE.SphereGeometry(0.3, 16, 16);
    const material = new THREE.MeshBasicMaterial({ color: color });
    return new THREE.Mesh(geometry, material);
  }

  updatePosition() {
    const pos = latLonToVector3(this.lat, this.lon, EARTH_RADIUS, 0.3);
    this.mesh.position.copy(pos);
    this.mesh.lookAt(0, 0, 0);
    this.mesh.rotateX(Math.PI / 2);
  }

  move(dir, obstacleManager) {
    // For fixed player, we don't move lat/lon, just change icon and state
    // But we need to check if the target position is blocked!
    // Since player is fixed at 0,0 relative to world, we need to check world's rotation.
    // This is getting complex because world rotation is separate from lat/lon.
    // Actually, it's easier if we keep track of player's virtual lat/lon.

    let dLat = 0;
    let dLon = 0;
    switch (dir) {
      case 'up': dLat = 10; break;
      case 'down': dLat = -10; break;
      case 'left': dLon = -10; break;
      case 'right': dLon = 10; break;
    }

    const nextLat = this.lat + dLat;
    const nextLon = this.lon + dLon;

    if (obstacleManager && obstacleManager.isBlocked(nextLat, nextLon)) {
      return false; // Blocked
    }

    this.lat = nextLat;
    this.lon = nextLon;
    // Wrap coordinates to keep them sensible, although obstacleManager handles it
    const wrapped = wrapCoordinates(this.lat, this.lon);
    this.lat = wrapped.lat;
    this.lon = wrapped.lon;

    this.direction = dir;
    this.updateIcon();
    return true; // Moved
  }

  updateIcon() {
    // To be overridden or implemented with textures
  }

  animate() {
    // Player doesn't move lat/lon anymore, world rotates.
    // We can add a slight bounce or animation here if wanted.
  }
}

export class Player extends Entity {
  constructor(scene, lat, lon) {
    super(scene, 0, 0, 0x4caf50, true); // Always at 0,0 lat/lon initially
    this.textures = {};
    this.loadTextures();

    // Position player at the front of the sphere, facing camera
    this.mesh.position.set(0, 0, EARTH_RADIUS + 0.3);
    this.mesh.lookAt(0, 0, EARTH_RADIUS + 10); // Look at camera
    this.mesh.rotation.set(0, 0, 0); // Keep upright
    this.updateIcon(); // Set initial icon based on direction
  }

  loadTextures() {
    const loader = new THREE.TextureLoader();
    // Using absolute paths to the generated images. 
    // Note: In a real app, these would be served from the assets folder.
    // For now, I will assume they are copied to assets/ or I will use placeholders if loading fails.

    const loadTex = (dir, url) => {
      loader.load(url, (tex) => {
        tex.magFilter = THREE.NearestFilter;
        this.textures[dir] = tex;
        if (dir === this.direction) {
          this.mesh.material.map = tex;
          this.mesh.material.needsUpdate = true;
          // Adjust scale based on aspect ratio
          if (tex.image) {
            const aspect = tex.image.width / tex.image.height;
            this.mesh.scale.set(aspect, 1, 1);
          }
        }
        this.mesh.material.transparent = true;
      }, undefined, (err) => {
        console.warn(`Failed to load texture for ${dir}, using fallback.`);
      });
    };

    // Fallback to procedural if images are missing or fail to load
    this.textures['up'] = this.createProceduralTexture('cat', 'up');
    this.textures['down'] = this.createProceduralTexture('cat', 'down');
    this.textures['left'] = this.createProceduralTexture('cat', 'left');
    this.textures['right'] = this.createProceduralTexture('cat', 'right');

    // Try to load actual images if available
    loadTex('up', 'assets/mike-cat-up.png');
    loadTex('down', 'assets/mike-cat-down.png');
    loadTex('left', 'assets/mike-cat-left.png');
    loadTex('right', 'assets/mike-cat-right.png');
  }

  createMesh(color) {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.5,
      side: THREE.DoubleSide
    });
    return new THREE.Mesh(geometry, material);
  }

  createProceduralTexture(type, dir) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, 64, 64);

    if (type === 'cat') {
      // Body
      ctx.fillStyle = '#ff9800'; // Orange cat
      ctx.fillRect(16, 24, 32, 32);

      // Ears
      ctx.beginPath();
      ctx.moveTo(16, 24);
      ctx.lineTo(16, 10);
      ctx.lineTo(28, 24);
      ctx.moveTo(48, 24);
      ctx.lineTo(48, 10);
      ctx.lineTo(36, 24);
      ctx.fill();

      // Eyes & Nose based on direction
      ctx.fillStyle = '#000';
      if (dir === 'up') {
        // Back of head, maybe just ears visible? No, let's show back of head.
        ctx.fillStyle = '#e65100'; // Darker orange for back
        ctx.fillRect(16, 24, 32, 32);
      } else if (dir === 'down') {
        ctx.fillStyle = '#fff'; // White of eyes
        ctx.fillRect(20, 32, 8, 8); ctx.fillRect(36, 32, 8, 8);
        ctx.fillStyle = '#000'; // Pupils
        ctx.fillRect(22, 34, 4, 4); ctx.fillRect(38, 34, 4, 4);
        ctx.fillStyle = '#ffc107'; // Nose
        ctx.fillRect(30, 42, 4, 4);
      } else if (dir === 'left') {
        ctx.fillStyle = '#fff';
        ctx.fillRect(16, 32, 8, 8);
        ctx.fillStyle = '#000';
        ctx.fillRect(16, 34, 4, 4);
        ctx.fillStyle = '#ffc107';
        ctx.fillRect(16, 42, 4, 4);
      } else { // right
        ctx.fillStyle = '#fff';
        ctx.fillRect(40, 32, 8, 8);
        ctx.fillStyle = '#000';
        ctx.fillRect(44, 34, 4, 4);
        ctx.fillStyle = '#ffc107';
        ctx.fillRect(44, 42, 4, 4);
      }
    } else if (type === 'alien') {
      ctx.fillStyle = '#4caf50'; // Green alien
      // Head
      ctx.beginPath();
      ctx.arc(32, 32, 20, 0, Math.PI * 2);
      ctx.fill();
      // Eyes
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(22, 28, 6, 10, Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(42, 28, 6, 10, -Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();
      // Antennae
      ctx.strokeStyle = '#4caf50';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(32, 12);
      ctx.lineTo(32, 2);
      ctx.stroke();
      ctx.fillStyle = '#4caf50';
      ctx.beginPath();
      ctx.arc(32, 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    return tex;
  }

  updateIcon() {
    if (this.textures[this.direction]) {
      const tex = this.textures[this.direction];
      this.mesh.material.map = tex;
      this.mesh.material.needsUpdate = true;
      if (tex.image && tex.image.width) {
        const aspect = tex.image.width / tex.image.height;
        this.mesh.scale.set(aspect, 1, 1);
      }
    }
  }
}

export class AI extends Entity {
  constructor(scene, lat, lon) {
    super(scene, lat, lon, 0xf44336, false);
    this.textures = {};
    this.loadTextures();
    this.stepsLeft = 0;
    this.currentDirection = null;
  }

  loadTextures() {
    // Procedural alien
    const tex = this.createProceduralTexture('alien');
    this.textures['all'] = tex;
    this.mesh.material.map = tex;
    this.mesh.material.transparent = true;
    this.mesh.material.needsUpdate = true;
  }

  createMesh(color) {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.5,
      side: THREE.DoubleSide
    });
    return new THREE.Mesh(geometry, material);
  }

  createProceduralTexture(type) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, 64, 64);

    ctx.fillStyle = '#4caf50'; // Green alien
    // Head
    ctx.beginPath();
    ctx.arc(32, 32, 20, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(22, 28, 6, 10, Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(42, 28, 6, 10, -Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();
    // Antennae
    ctx.strokeStyle = '#4caf50';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 12);
    ctx.lineTo(32, 2);
    ctx.stroke();
    ctx.fillStyle = '#4caf50';
    ctx.beginPath();
    ctx.arc(32, 2, 4, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    return tex;
  }

  updateAI(stars, player, obstacleManager) {
    if (this.moving) return;

    // If we still have steps left in current direction, try to continue
    if (this.stepsLeft > 0 && this.currentDirection) {
      if (this.move(this.currentDirection, obstacleManager)) {
        this.stepsLeft--;
        return;
      } else {
        // Blocked, reset steps to force new direction
        this.stepsLeft = 0;
      }
    }

    // Need new direction and steps
    let nearestStar = null;
    let minDistance = Infinity;

    // Get AI world position
    const aiWorldPos = new THREE.Vector3();
    this.mesh.getWorldPosition(aiWorldPos);

    for (const star of stars) {
      const starWorldPos = new THREE.Vector3();
      star.mesh.getWorldPosition(starWorldPos);
      const dist = aiWorldPos.distanceTo(starWorldPos);
      if (dist < minDistance) {
        minDistance = dist;
        nearestStar = star;
      }
    }

    let preferredDirs = [];
    if (nearestStar) {
      const dLat = nearestStar.lat - this.lat;
      const dLon = nearestStar.lon - this.lon;
      let wrappedDLon = dLon;
      if (wrappedDLon > 180) wrappedDLon -= 360;
      if (wrappedDLon < -180) wrappedDLon += 360;

      if (Math.abs(dLat) > Math.abs(wrappedDLon)) {
        preferredDirs.push(dLat > 0 ? 'up' : 'down');
        preferredDirs.push(wrappedDLon > 0 ? 'right' : 'left');
      } else {
        preferredDirs.push(wrappedDLon > 0 ? 'right' : 'left');
        preferredDirs.push(dLat > 0 ? 'up' : 'down');
      }
    }

    // Combine preferred and random directions
    const allDirs = ['up', 'down', 'left', 'right'];
    // Shuffle remaining directions
    const remainingDirs = allDirs.filter(d => !preferredDirs.includes(d));
    for (let i = remainingDirs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [remainingDirs[i], remainingDirs[j]] = [remainingDirs[j], remainingDirs[i]];
    }
    const dirsToTry = preferredDirs.concat(remainingDirs);

    for (const dir of dirsToTry) {
      if (this.move(dir, obstacleManager)) {
        this.currentDirection = dir;
        this.stepsLeft = Math.floor(Math.random() * 6) + 2; // 2 to 7 steps
        this.stepsLeft--; // We just took 1 step
        break;
      }
    }
  }

  move(dir, obstacleManager) {
    if (this.moving) return false;

    let dLat = 0;
    let dLon = 0;
    switch (dir) {
      case 'up': dLat = 10; break;
      case 'down': dLat = -10; break;
      case 'left': dLon = -10; break;
      case 'right': dLon = 10; break;
    }

    const nextLat = this.lat + dLat;
    const nextLon = this.lon + dLon;

    if (obstacleManager && obstacleManager.isBlocked(nextLat, nextLon)) {
      return false;
    }

    this.direction = dir;
    this.targetLat = nextLat;
    this.targetLon = nextLon;
    this.moving = true;
    return true;
  }

  animate() {
    if (this.moving) {
      const step = 0.1;
      this.lat += (this.targetLat - this.lat) * step;
      this.lon += (this.targetLon - this.lon) * step;

      if (Math.abs(this.targetLat - this.lat) < 0.1 && Math.abs(this.targetLon - this.lon) < 0.1) {
        this.lat = this.targetLat;
        this.lon = this.targetLon;
        const wrapped = wrapCoordinates(this.lat, this.lon);
        this.lat = wrapped.lat;
        this.lon = wrapped.lon;
        this.targetLat = this.lat;
        this.targetLon = this.lon;
        this.moving = false;
      }
      this.updatePosition();
    }
  }
}
