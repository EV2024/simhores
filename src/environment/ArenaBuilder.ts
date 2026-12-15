import * as THREE from 'three';
import { ArenaBounds } from '../core/Types';
import { DEFAULT_ARENA_BOUNDS } from '../horse/HorseConfig';

function createSandTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#c5aa82';
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Arena drag-rake lines
  for (let y = 0; y < size; y += 8) {
    cCtx.fillStyle = y % 16 === 0 ? 'rgba(165, 138, 98, 0.25)' : 'rgba(220, 198, 160, 0.18)';
    cCtx.fillRect(0, y, size, 3);
    bCtx.fillStyle = y % 16 === 0 ? '#686868' : '#969696';
    bCtx.fillRect(0, y, size, 3);
  }

  // Fine sand grain & subtle hoof disturbance
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 2.2;
    cCtx.fillStyle =
      Math.random() > 0.5 ? 'rgba(138, 112, 76, 0.22)' : 'rgba(232, 214, 180, 0.2)';
    cCtx.fillRect(x, y, r, r);
    bCtx.fillStyle = Math.random() > 0.5 ? '#5c5c5c' : '#a4a4a4';
    bCtx.fillRect(x, y, r, r);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 16);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(10, 16);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = 'rgba(30, 18, 10, 0.35)';
    ctx.fillRect(0, y, 256, 2);
    ctx.fillStyle = y % 64 === 0 ? 'rgba(110, 74, 46, 0.2)' : 'rgba(48, 28, 15, 0.2)';
    ctx.fillRect(0, y + 2, 256, 30);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLetterPlaqueTexture(letter: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 116, 116);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 72px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface BuiltArena {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Builds the 3D indoor equestrian training arena:
 * sand footing, timber kickboards, white rails, dressage letter markers,
 * arched steel/timber roof trusses, clerestory skylights, barn doors, and observation gallery.
 */
export function buildIndoorArena(
  bounds: ArenaBounds = DEFAULT_ARENA_BOUNDS,
  maxAnisotropy = 4
): BuiltArena {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const group = new THREE.Group();
  group.name = 'IndoorEquestrianArena';

  const W = bounds.halfWidth * 2; // 28m
  const L = bounds.halfLength * 2; // 48m
  const hw = bounds.halfWidth;
  const hl = bounds.halfLength;

  // 1. Sand Arena Footing
  const sandTex = createSandTextures(maxAnisotropy);
  track(sandTex.map);
  track(sandTex.bumpMap);

  const floorGeo = track(new THREE.PlaneGeometry(W + 2, L + 2));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: sandTex.map,
      bumpMap: sandTex.bumpMap,
      bumpScale: 0.035,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle footing track lines (20m dressage circle & centerline at y=0.012 to prevent Z-fighting)
  const trackMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x9c825d,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const circleRingGeo = track(new THREE.RingGeometry(9.85, 10.12, 64));
  const circleRing = new THREE.Mesh(circleRingGeo, trackMat);
  circleRing.rotation.x = -Math.PI / 2;
  circleRing.position.set(0, 0.014, 0);
  group.add(circleRing);

  const centerLineGeo = track(new THREE.PlaneGeometry(0.16, L - 4));
  const centerLine = new THREE.Mesh(centerLineGeo, trackMat);
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.position.set(0, 0.014, 0);
  group.add(centerLine);

  // 2. Timber Kickboards & White Perimeter Rail
  const woodTex = track(createWoodTexture(maxAnisotropy));
  const woodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: woodTex,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const whiteRailMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe9eef2,
      roughness: 0.36,
      metalness: 0.05,
    })
  );

  const kickH = 1.35;
  const addWallKickboard = (w: number, x: number, z: number, rotY: number) => {
    const kGeo = track(new THREE.BoxGeometry(w, kickH, 0.14));
    const kick = new THREE.Mesh(kGeo, woodMat);
    kick.position.set(x, kickH / 2, z);
    kick.rotation.y = rotY;
    kick.castShadow = true;
    kick.receiveShadow = true;
    group.add(kick);

    const railGeo = track(new THREE.BoxGeometry(w, 0.1, 0.18));
    const rail = new THREE.Mesh(railGeo, whiteRailMat);
    rail.position.set(x, kickH + 0.05, z);
    rail.rotation.y = rotY;
    rail.castShadow = true;
    group.add(rail);
  };

  // Left (-X), Right (+X), Far (-Z), Near (+Z)
  addWallKickboard(L, -hw, 0, Math.PI / 2);
  addWallKickboard(L, hw, 0, Math.PI / 2);
  addWallKickboard(W, 0, -hl, 0);
  addWallKickboard(W, 0, hl, 0);

  // 3. Upper Hall Cladding, Skylights & Steel Columns
  const upperWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2d3743,
      roughness: 0.78,
      metalness: 0.15,
    })
  );
  const skylightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: 0xcbdcf5,
      emissiveIntensity: 0.75,
      roughness: 0.35,
    })
  );
  const steelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.65,
    })
  );

  const wallHeight = 7.4;
  // Side lower & upper walls + translucent daylight band
  for (const side of [-1, 1]) {
    const x = side * (hw + 0.25);
    const midWallGeo = track(new THREE.BoxGeometry(0.25, 2.4, L + 1));
    const midWall = new THREE.Mesh(midWallGeo, upperWallMat);
    midWall.position.set(x, 2.6, 0);
    midWall.receiveShadow = true;
    group.add(midWall);

    // Skylight clerestory strip
    const skyGeo = track(new THREE.BoxGeometry(0.18, 1.9, L - 4));
    const skyStrip = new THREE.Mesh(skyGeo, skylightMat);
    skyStrip.position.set(x, 4.9, 0);
    group.add(skyStrip);

    const topWallGeo = track(new THREE.BoxGeometry(0.25, 1.6, L + 1));
    const topWall = new THREE.Mesh(topWallGeo, upperWallMat);
    topWall.position.set(x, 6.7, 0);
    group.add(topWall);
  }

  // End walls (C end at -Z, A end at +Z)
  for (const endSign of [-1, 1]) {
    const z = endSign * (hl + 0.25);
    const endWallGeo = track(new THREE.BoxGeometry(W + 1, wallHeight, 0.3));
    const endWall = new THREE.Mesh(endWallGeo, upperWallMat);
    endWall.position.set(0, kickH + wallHeight / 2, z);
    endWall.receiveShadow = true;
    group.add(endWall);
  }

  // Gable Roof & Steel Trusses (Instanced / repeated cleanly every 8m)
  const roofDeckGeo = track(new THREE.BoxGeometry(W + 2, 0.24, L + 2));
  const roofMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e2630, roughness: 0.85, metalness: 0.2 })
  );
  const roofDeck = new THREE.Mesh(roofDeckGeo, roofMat);
  roofDeck.position.set(0, 8.6, 0);
  group.add(roofDeck);

  // Roof ridge skylight panels + overhead LED fixtures
  const beamGeo = track(new THREE.BoxGeometry(W + 0.4, 0.32, 0.28));
  const colGeo = track(new THREE.BoxGeometry(0.32, 8.4, 0.32));
  const lightPanelGeo = track(new THREE.BoxGeometry(3.2, 0.08, 0.7));
  const lightPanelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: 0xffedd5,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    })
  );

  for (let z = -hl + 4; z <= hl - 4; z += 8) {
    const beam = new THREE.Mesh(beamGeo, steelMat);
    beam.position.set(0, 8.2, z);
    group.add(beam);

    const colL = new THREE.Mesh(colGeo, steelMat);
    colL.position.set(-hw - 0.1, 4.2, z);
    group.add(colL);

    const colR = new THREE.Mesh(colGeo, steelMat);
    colR.position.set(hw + 0.1, 4.2, z);
    group.add(colR);

    for (const lx of [-6.5, 6.5]) {
      const lamp = new THREE.Mesh(lightPanelGeo, lightPanelMat);
      lamp.position.set(lx, 8.0, z);
      group.add(lamp);
    }
  }

  // 4. Judges' / Observation Gallery at C-end (-Z)
  const galleryGroup = new THREE.Group();
  galleryGroup.position.set(0, 2.2, -hl + 0.05);
  const galleryFrameGeo = track(new THREE.BoxGeometry(9.6, 2.4, 0.6));
  const galleryFrame = new THREE.Mesh(galleryFrameGeo, woodMat);
  galleryGroup.add(galleryFrame);

  const glassGeo = track(new THREE.BoxGeometry(8.6, 1.5, 0.12));
  const glassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.12,
      metalness: 0.45,
      transparent: true,
      opacity: 0.55,
    })
  );
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.set(0, 0.2, 0.28);
  galleryGroup.add(glass);
  group.add(galleryGroup);

  // 5. Entrance Barn Doors at A-end (+Z)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(0, 1.8, hl - 0.08);
  const doorMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.68, metalness: 0.08 })
  );
  const doorGeo = track(new THREE.BoxGeometry(4.4, 3.6, 0.18));
  const doorMesh = new THREE.Mesh(doorGeo, doorMat);
  doorGroup.add(doorMesh);

  const doorTrimGeo = track(new THREE.BoxGeometry(4.8, 3.9, 0.1));
  const doorTrim = new THREE.Mesh(doorTrimGeo, whiteRailMat);
  doorTrim.position.z = -0.05;
  doorGroup.add(doorTrim);
  group.add(doorGroup);

  // Mounting block beside entrance
  const blockMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3f4e60, roughness: 0.6, metalness: 0.05 })
  );
  const step1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.3, 0.8)), blockMat);
  step1.position.set(-4.2, 0.15, hl - 1.2);
  step1.castShadow = true;
  const step2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.55, 0.45)), blockMat);
  step2.position.set(-4.2, 0.275, hl - 1.4);
  step2.castShadow = true;
  group.add(step1, step2);

  // 6. Dressage / Arena Letter Markers (A, K, E, H, C, M, B, F)
  const markers: Array<{ letter: string; x: number; z: number; rotY: number }> = [
    { letter: 'C', x: 0, z: -hl + 0.12, rotY: 0 },
    { letter: 'A', x: 0, z: hl - 0.12, rotY: Math.PI },
    { letter: 'E', x: -hw + 0.12, z: 0, rotY: Math.PI / 2 },
    { letter: 'B', x: hw - 0.12, z: 0, rotY: -Math.PI / 2 },
    { letter: 'H', x: -hw + 0.12, z: -hl * 0.65, rotY: Math.PI / 2 },
    { letter: 'K', x: -hw + 0.12, z: hl * 0.65, rotY: Math.PI / 2 },
    { letter: 'M', x: hw - 0.12, z: -hl * 0.65, rotY: -Math.PI / 2 },
    { letter: 'F', x: hw - 0.12, z: hl * 0.65, rotY: -Math.PI / 2 },
  ];

  const plaqueGeo = track(new THREE.PlaneGeometry(0.75, 0.75));
  for (const m of markers) {
    const tex = track(createLetterPlaqueTexture(m.letter, maxAnisotropy));
    const mat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        roughness: 0.45,
        metalness: 0.05,
      })
    );
    const mesh = new THREE.Mesh(plaqueGeo, mat);
    mesh.position.set(m.x, 1.85, m.z);
    mesh.rotation.y = m.rotY;
    group.add(mesh);
  }

  return {
    group,
    dispose: () => {
      for (const item of disposables) item.dispose();
    },
  };
}
