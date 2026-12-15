import * as THREE from 'three';
import { CheckpointGate, ObstacleData } from '../core/Types';

interface BuiltObstacle {
  data: ObstacleData;
  group: THREE.Group;
  rails: THREE.Mesh[];
}

function createStripedPoleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const stripes = 6;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#f8fafc';
    ctx.fillRect(i * sw, 0, sw + 1, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ObstacleManager {
  readonly group = new THREE.Group();
  private builtObstacles: BuiltObstacle[] = [];
  private gateGroup = new THREE.Group();
  private gateMeshes = new Map<string, THREE.Mesh>();
  private disposables: Array<{ dispose: () => void }> = [];

  private poleMat: THREE.MeshStandardMaterial;
  private whiteWoodMat: THREE.MeshStandardMaterial;
  private greeneryMat: THREE.MeshStandardMaterial;

  constructor() {
    this.group.name = 'ObstacleAndCourseManager';
    this.group.add(this.gateGroup);

    const poleTex = createStripedPoleTexture();
    this.disposables.push(poleTex);

    this.poleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: poleTex,
      roughness: 0.42,
      metalness: 0.05,
    });
    this.whiteWoodMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.48,
      metalness: 0.04,
    });
    this.greeneryMat = new THREE.MeshStandardMaterial({
      color: 0x2e5c38,
      roughness: 0.85,
      metalness: 0.0,
    });
    this.disposables.push(this.poleMat, this.whiteWoodMat, this.greeneryMat);
  }

  setObstacles(obstacles: ObstacleData[]): void {
    // Clear existing obstacle groups
    for (const b of this.builtObstacles) {
      this.group.remove(b.group);
    }
    this.builtObstacles = [];

    for (const obs of obstacles) {
      const obsGroup = new THREE.Group();
      obsGroup.position.set(obs.position.x, 0, obs.position.z);
      obsGroup.rotation.y = obs.rotationY;

      const halfW = obs.width / 2;
      const postGeo = new THREE.BoxGeometry(0.14, obs.height + 0.55, 0.14);
      const wingGeo = new THREE.BoxGeometry(0.55, obs.height + 0.2, 0.08);
      const baseFootGeo = new THREE.BoxGeometry(0.32, 0.08, 0.65);
      const poleGeo = new THREE.CylinderGeometry(0.052, 0.052, obs.width, 14);
      poleGeo.rotateZ(Math.PI / 2);
      const flowerBoxGeo = new THREE.BoxGeometry(obs.width * 0.82, 0.24, 0.28);

      this.disposables.push(postGeo, wingGeo, baseFootGeo, poleGeo, flowerBoxGeo);

      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, this.whiteWoodMat);
        post.position.set(side * (halfW + 0.08), (obs.height + 0.55) / 2, 0);
        post.castShadow = true;
        post.receiveShadow = true;

        const wing = new THREE.Mesh(wingGeo, this.whiteWoodMat);
        wing.position.set(side * (halfW + 0.42), (obs.height + 0.2) / 2, 0);
        wing.castShadow = true;

        const foot = new THREE.Mesh(baseFootGeo, this.whiteWoodMat);
        foot.position.set(side * (halfW + 0.08), 0.04, 0);
        obsGroup.add(post, wing, foot);
      }

      // Ground brush box
      const brushBox = new THREE.Mesh(flowerBoxGeo, this.greeneryMat);
      brushBox.position.set(0, 0.12, 0);
      brushBox.castShadow = true;
      obsGroup.add(brushBox);

      // Horizontal jump rails (2 tiers)
      const rails: THREE.Mesh[] = [];
      const topRail = new THREE.Mesh(poleGeo, this.poleMat);
      topRail.position.set(0, obs.height, 0);
      topRail.castShadow = true;
      rails.push(topRail);

      const lowerRail = new THREE.Mesh(poleGeo, this.poleMat);
      lowerRail.position.set(0, obs.height * 0.54, 0);
      lowerRail.castShadow = true;
      rails.push(lowerRail);

      obsGroup.add(topRail, lowerRail);
      this.group.add(obsGroup);

      this.builtObstacles.push({ data: obs, group: obsGroup, rails });
    }
  }

  setGates(gates: CheckpointGate[]): void {
    for (const m of this.gateMeshes.values()) {
      this.gateGroup.remove(m);
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.gateMeshes.clear();

    for (const gate of gates) {
      const geo = new THREE.RingGeometry(gate.radius - 0.14, gate.radius, 36);
      const mat = new THREE.MeshBasicMaterial({
        color: gate.reached ? 0x34d399 : 0xd99b52,
        transparent: true,
        opacity: gate.reached ? 0.35 : 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(gate.position.x, 0.03, gate.position.z);
      this.gateGroup.add(mesh);
      this.gateMeshes.set(gate.id, mesh);
    }
  }

  updateGates(gates: CheckpointGate[]): void {
    for (const gate of gates) {
      const mesh = this.gateMeshes.get(gate.id);
      if (!mesh) continue;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(gate.reached ? 0x34d399 : 0xd99b52);
      mat.opacity = gate.reached ? 0.25 : 0.78;
    }
  }

  markObstacleResult(obstacleId: string, clean: boolean): void {
    const built = this.builtObstacles.find((b) => b.data.id === obstacleId);
    if (!built) return;
    if (!clean && built.rails[0]) {
      // Slightly tip/drop the top rail to indicate a rail rub
      built.rails[0].position.y = 0.08;
      built.rails[0].rotation.z = 0.06;
    }
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    for (const m of this.gateMeshes.values()) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.gateMeshes.clear();
  }
}
