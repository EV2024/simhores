import * as THREE from 'three';

export class LightingManager {
  private readonly lights: THREE.Light[] = [];

  setup(scene: THREE.Scene, enableShadows: boolean): void {
    // Indoor riding hall atmosphere with warm daylight skylights + cool shadow fill
    const skyBg = new THREE.Color(0x1a222d);
    scene.background = skyBg;
    scene.fog = new THREE.FogExp2(0x1d2530, 0.011);

    // 1. Cool sky / warm sand bounce HemisphereLight
    const hemi = new THREE.HemisphereLight(0xcbe2ff, 0x9c7c56, 0.85);
    hemi.position.set(0, 12, 0);
    scene.add(hemi);
    this.lights.push(hemi);

    // 2. Warm skylight directional Key Light
    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    keyLight.position.set(14, 18, 10);
    keyLight.castShadow = enableShadows;
    if (enableShadows) {
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 65;
      keyLight.shadow.camera.left = -26;
      keyLight.shadow.camera.right = 26;
      keyLight.shadow.camera.top = 28;
      keyLight.shadow.camera.bottom = -28;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);
    this.lights.push(keyLight);

    // 3. Cool opposite Fill / Rim Light for crisp horse silhouette separation
    const rimLight = new THREE.DirectionalLight(0xa5c8f0, 0.65);
    rimLight.position.set(-14, 10, -14);
    scene.add(rimLight);
    this.lights.push(rimLight);

    // 4. Two subtle overhead hall warm wash point lights (unshadowed, within budget)
    const washNorth = new THREE.PointLight(0xffe7c2, 16, 28, 1.5);
    washNorth.position.set(0, 7.6, -12);
    scene.add(washNorth);
    this.lights.push(washNorth);

    const washSouth = new THREE.PointLight(0xffe7c2, 16, 28, 1.5);
    washSouth.position.set(0, 7.6, 12);
    scene.add(washSouth);
    this.lights.push(washSouth);
  }

  dispose(scene: THREE.Scene): void {
    for (const l of this.lights) {
      scene.remove(l);
      l.dispose?.();
    }
    this.lights.length = 0;
  }
}
