import * as THREE from 'three';
import { latLonToVector3, EARTH_RADIUS } from './utils.js';

export class Obstacle {
  constructor(scene, lat, lon) {
    this.scene = scene;
    this.lat = lat;
    this.lon = lon;
    this.mesh = this.createMesh();
    this.scene.add(this.mesh);
    this.updatePosition();
  }

  createMesh() {
    // Create a rock-like obstacle
    const geometry = new THREE.DodecahedronGeometry(0.2); // Matched to star size
    const material = new THREE.MeshPhongMaterial({
      color: 0x795548, // Brown
      flatShading: true
    });
    return new THREE.Mesh(geometry, material);
  }

  updatePosition() {
    const pos = latLonToVector3(this.lat, this.lon, EARTH_RADIUS, 0.4);
    this.mesh.position.copy(pos);
    this.mesh.lookAt(0, 0, 0);
    this.mesh.rotateX(Math.PI / 2);
  }
}

export class ObstacleManager {
  constructor(scene, count = 30) {
    this.scene = scene;
    this.obstacles = [];

    for (let i = 0; i < count; i++) {
      // Ensure obstacles don't spawn at 0,0 (player) or 0,180 (AI initial)
      let lat, lon;
      do {
        lat = Math.round((Math.random() * 180 - 90) / 10) * 10;
        lon = Math.round((Math.random() * 360 - 180) / 10) * 10;
      } while ((Math.abs(lat) < 20 && Math.abs(lon) < 20) || (Math.abs(lat) < 20 && Math.abs(lon - 180) < 20));

      const obs = new Obstacle(scene, lat, lon);
      this.obstacles.push(obs);
    }
  }

  isBlocked(lat, lon) {
    // Normalize input lat/lon
    const normalized = this.normalizeLatLon(lat, lon);
    for (const obs of this.obstacles) {
      // Obstacles are already normalized in constructor, but let's be safe or just use them
      const obsNormalized = this.normalizeLatLon(obs.lat, obs.lon);
      // Round to nearest 10 degrees to match movement grid
      const obsLatRounded = Math.round(obsNormalized.lat / 10) * 10;
      const obsLonRounded = Math.round(obsNormalized.lon / 10) * 10;
      const normLatRounded = Math.round(normalized.lat / 10) * 10;
      const normLonRounded = Math.round(normalized.lon / 10) * 10;

      const dLat = Math.abs(obsLatRounded - normLatRounded);
      let dLon = Math.abs(obsLonRounded - normLonRounded);
      if (dLon > 180) dLon = 360 - dLon;

      if (dLat < 5 && dLon < 5) { // Use small tolerance for floating point issues
        return true;
      }
    }
    return false;
  }

  checkCollisions(player) {
    const playerPos = player.mesh.position; // Player is fixed at (0,0,R) in world space
    for (const obs of this.obstacles) {
      const obsWorldPos = new THREE.Vector3();
      obs.mesh.getWorldPosition(obsWorldPos);
      // Check distance. Obstacle radius is 0.2, player is ~1.0. 
      // Combined radius is ~0.6. Using 0.5 to match star collection distance.
      if (playerPos.distanceTo(obsWorldPos) < 0.5) {
        return true; // Collision detected
      }
    }
    return false;
  }

  normalizeLatLon(lat, lon) {
    let newLat = lat;
    let newLon = lon;
    if (newLat > 90) { newLat = 180 - newLat; newLon += 180; }
    else if (newLat < -90) { newLat = -180 - newLat; newLon += 180; }
    while (newLon > 180) newLon -= 360;
    while (newLon <= -180) newLon += 360;
    return { lat: newLat, lon: newLon };
  }
}
