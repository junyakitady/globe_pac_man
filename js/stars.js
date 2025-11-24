import * as THREE from 'three';
import { latLonToVector3, EARTH_RADIUS } from './utils.js';

export class Star {
  constructor(scene) {
    this.scene = scene;
    this.lat = Math.random() * 180 - 90;
    this.lon = Math.random() * 360 - 180;
    this.mesh = this.createMesh();
    this.scene.add(this.mesh);
    this.updatePosition();
  }

  createMesh() {
    const geometry = new THREE.OctahedronGeometry(0.2);
    const material = new THREE.MeshPhongMaterial({
      color: 0xffeb3b,
      emissive: 0xffeb3b,
      emissiveIntensity: 0.5
    });
    return new THREE.Mesh(geometry, material);
  }

  updatePosition() {
    const pos = latLonToVector3(this.lat, this.lon, EARTH_RADIUS, 0.2);
    this.mesh.position.copy(pos);
    this.mesh.lookAt(0, 0, 0);
  }

  animate() {
    this.mesh.rotation.y += 0.05;
    this.mesh.rotation.x += 0.02;
  }

  collect() {
    this.scene.remove(this.mesh);
  }
}

export class StarManager {
  constructor(scene, count = 50) {
    this.scene = scene;
    this.stars = [];
    for (let i = 0; i < count; i++) {
      this.stars.push(new Star(scene));
    }
  }

  update() {
    for (const star of this.stars) {
      star.animate();
    }
  }

  checkCollisions(player, ai, onCollect) {
    const playerPos = player.mesh.position; // Player is fixed in world space
    const aiWorldPos = new THREE.Vector3();
    ai.mesh.getWorldPosition(aiWorldPos);

    for (let i = this.stars.length - 1; i >= 0; i--) {
      const star = this.stars[i];
      const starWorldPos = new THREE.Vector3();
      star.mesh.getWorldPosition(starWorldPos);

      if (playerPos.distanceTo(starWorldPos) < 0.5) {
        star.collect();
        this.stars.splice(i, 1);
        onCollect('player');
        this.stars.push(new Star(this.scene)); // Respawn
      } else if (aiWorldPos.distanceTo(starWorldPos) < 0.5) {
        star.collect();
        this.stars.splice(i, 1);
        onCollect('ai');
        this.stars.push(new Star(this.scene)); // Respawn
      }
    }
  }
}
