import * as THREE from 'three';

export interface LimbRig {
  upperPivot: THREE.Group;
  lowerPivot: THREE.Group;
  hoofPivot: THREE.Group;
}

export interface ProceduralHorseRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  neckBasePivot: THREE.Group;
  neckMidPivot: THREE.Group;
  headPivot: THREE.Group;
  leftEarPivot: THREE.Group;
  rightEarPivot: THREE.Group;
  tailPivot: THREE.Group;
  tailTipPivot: THREE.Group;
  maneSegments: THREE.Mesh[];
  limbs: {
    FL: LimbRig;
    FR: LimbRig;
    BL: LimbRig;
    BR: LimbRig;
  };
  leftBitAnchor: THREE.Object3D;
  rightBitAnchor: THREE.Object3D;
  leftHandAnchor: THREE.Object3D;
  rightHandAnchor: THREE.Object3D;
  leftReinLine: THREE.Mesh;
  rightReinLine: THREE.Mesh;
  contactShadow: THREE.Mesh;
  dispose: () => void;
}

function createCoatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#6b3e26';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle bay coat directional hair micro-variation
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 1 + Math.random() * 2;
    const h = 4 + Math.random() * 8;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(92, 52, 30, 0.25)' : 'rgba(56, 30, 16, 0.22)';
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(18, 14, 10, 0.52)');
  grad.addColorStop(0.6, 'rgba(18, 14, 10, 0.2)');
  grad.addColorStop(1, 'rgba(18, 14, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildProceduralHorse(): ProceduralHorseRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const coatTexture = track(createCoatTexture());
  const shadowTexture = track(createContactShadowTexture());

  // Materials (varied roughness & sheen for realism)
  const bayCoatMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: coatTexture,
      roughness: 0.54,
      metalness: 0.04,
    })
  );
  const darkPointMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x221610,
      roughness: 0.65,
      metalness: 0.02,
    })
  );
  const maneHairMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x181310,
      roughness: 0.86,
      metalness: 0.0,
    })
  );
  const muzzleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b261d,
      roughness: 0.42,
      metalness: 0.03,
    })
  );
  const leatherMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2b1910,
      roughness: 0.36,
      metalness: 0.08,
    })
  );
  const saddleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3f2314,
      roughness: 0.38,
      metalness: 0.06,
    })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a94f,
      roughness: 0.24,
      metalness: 0.88,
    })
  );
  const hoofMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a1715,
      roughness: 0.32,
      metalness: 0.08,
    })
  );
  const eyeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x120d0a,
      roughness: 0.12,
      metalness: 0.15,
    })
  );
  const whiteBlazeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xebe6de,
      roughness: 0.65,
      metalness: 0.0,
    })
  );

  const root = new THREE.Group();
  root.name = 'ProceduralHorseRoot';

  // Soft grounded contact shadow disc
  const contactShadowGeo = track(new THREE.PlaneGeometry(1.5, 2.5));
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.015, 0.05);
  root.add(contactShadow);

  // Body pivot centered at horse mid-barrel height
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 1.32, 0);
  root.add(bodyPivot);

  // 1. Primary Silhouette: Barrel, Chest, Hindquarters
  const barrelGeo = track(new THREE.CapsuleGeometry(0.30, 0.90, 10, 18));
  barrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, bayCoatMat);
  barrel.scale.set(0.90, 1.05, 1.0);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  bodyPivot.add(barrel);

  const chestGeo = track(new THREE.SphereGeometry(0.33, 16, 14));
  const chest = new THREE.Mesh(chestGeo, bayCoatMat);
  chest.position.set(0, 0.02, -0.49);
  chest.scale.set(0.86, 1.06, 1.12);
  chest.castShadow = true;
  bodyPivot.add(chest);

  const withersGeo = track(new THREE.SphereGeometry(0.22, 14, 12));
  const withers = new THREE.Mesh(withersGeo, bayCoatMat);
  withers.position.set(0, 0.19, -0.37);
  withers.scale.set(0.72, 0.88, 1.28);
  withers.castShadow = true;
  bodyPivot.add(withers);

  const croupGeo = track(new THREE.SphereGeometry(0.32, 16, 14));
  const croup = new THREE.Mesh(croupGeo, bayCoatMat);
  croup.position.set(0, 0.05, 0.54);
  croup.scale.set(0.88, 1.05, 1.16);
  croup.castShadow = true;
  bodyPivot.add(croup);

  // 2. Saddle & Tack
  const saddleGroup = new THREE.Group();
  saddleGroup.position.set(0, 0.24, -0.02);
  bodyPivot.add(saddleGroup);

  const saddleSeatGeo = track(new THREE.CapsuleGeometry(0.18, 0.34, 8, 14));
  saddleSeatGeo.rotateX(Math.PI / 2);
  const saddleSeat = new THREE.Mesh(saddleSeatGeo, saddleMat);
  saddleSeat.scale.set(1.15, 0.42, 1.0);
  saddleSeat.castShadow = true;
  saddleGroup.add(saddleSeat);

  const pommelGeo = track(new THREE.TorusGeometry(0.16, 0.042, 8, 16, Math.PI));
  const pommel = new THREE.Mesh(pommelGeo, saddleMat);
  pommel.position.set(0, 0.02, -0.22);
  pommel.rotation.x = -0.35;
  saddleGroup.add(pommel);

  const padGeo = track(new THREE.BoxGeometry(0.54, 0.04, 0.60));
  const padMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe6e1d6, roughness: 0.92, metalness: 0 })
  );
  const saddlePad = new THREE.Mesh(padGeo, padMat);
  saddlePad.position.set(0, -0.04, 0);
  saddleGroup.add(saddlePad);

  // 3. Articulated Two-Stage Arched Neck & Dorsal Mane (sleek forward crest with poll ~1.88m)
  const neckBasePivot = new THREE.Group();
  neckBasePivot.position.set(0, 0.07, -0.54);
  bodyPivot.add(neckBasePivot);

  const neckLowerGeo = track(new THREE.CylinderGeometry(0.132, 0.195, 0.44, 14));
  neckLowerGeo.translate(0, 0.21, 0);
  const neckLower = new THREE.Mesh(neckLowerGeo, bayCoatMat);
  neckLower.rotation.x = -0.68;
  neckLower.scale.set(0.70, 1, 1.18);
  neckLower.castShadow = true;
  neckBasePivot.add(neckLower);

  const neckMidPivot = new THREE.Group();
  neckMidPivot.position.set(0, 0.27, -0.25);
  neckBasePivot.add(neckMidPivot);

  const neckUpperGeo = track(new THREE.CylinderGeometry(0.092, 0.132, 0.36, 14));
  neckUpperGeo.translate(0, 0.17, 0);
  const neckUpper = new THREE.Mesh(neckUpperGeo, bayCoatMat);
  neckUpper.rotation.x = -0.48;
  neckUpper.scale.set(0.70, 1, 1.14);
  neckUpper.castShadow = true;
  neckMidPivot.add(neckUpper);

  // Centered dorsal mane locks sweeping cleanly along the back crest (x = 0) from withers to poll
  const maneSegments: THREE.Mesh[] = [];
  const maneLockGeo = track(new THREE.CylinderGeometry(0.008, 0.030, 0.125, 8));
  maneLockGeo.translate(0, 0.055, 0);

  const lowerCount = 5;
  const upperCount = 4;
  const totalMane = lowerCount + upperCount;

  for (let i = 0; i < totalMane; i++) {
    const t = i / (totalMane - 1);
    const lock = new THREE.Mesh(maneLockGeo, maneHairMat);
    lock.castShadow = true;

    if (i < lowerCount) {
      const f = i / (lowerCount - 1);
      const L = 0.04 + f * 0.34;
      const u = (L + 0.01) / 0.44;
      const rZ = (0.195 + (0.132 - 0.195) * u) * 1.18;
      const d = rZ - 0.012;
      const angle = 0.68;
      lock.position.set(
        0,
        L * Math.cos(angle) + d * Math.sin(angle),
        -L * Math.sin(angle) + d * Math.cos(angle)
      );
      lock.rotation.set(0.74, 0, 0);
      neckBasePivot.add(lock);
    } else {
      const f = (i - lowerCount) / (upperCount - 1);
      const L = 0.07 + f * 0.24;
      const u = (L + 0.01) / 0.36;
      const rZ = (0.132 + (0.092 - 0.132) * u) * 1.14;
      const d = rZ - 0.010;
      const angle = 0.48;
      lock.position.set(
        0,
        L * Math.cos(angle) + d * Math.sin(angle),
        -L * Math.sin(angle) + d * Math.cos(angle)
      );
      lock.rotation.set(0.92, 0, 0);
      neckMidPivot.add(lock);
    }

    const archHeight = 0.84 + Math.sin(t * Math.PI) * 0.34;
    lock.scale.set(0.65, archHeight, 1.85);
    maneSegments.push(lock);
  }

  // 4. Sculpted Head, Muzzle, Forelock, Bridle, Independent Ears
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.26, -0.15);
  neckMidPivot.add(headPivot);

  // Cranium / forehead
  const craniumGeo = track(new THREE.SphereGeometry(0.112, 14, 12));
  const cranium = new THREE.Mesh(craniumGeo, bayCoatMat);
  cranium.position.set(0, -0.04, -0.04);
  cranium.scale.set(0.84, 0.88, 1.12);
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Nasal bridge + tapered muzzle (rotation.x = +0.62 swings -Y forward toward -Z)
  const bridgeGeo = track(new THREE.CylinderGeometry(0.095, 0.056, 0.40, 12));
  bridgeGeo.translate(0, -0.20, 0);
  const bridge = new THREE.Mesh(bridgeGeo, bayCoatMat);
  bridge.position.set(0, -0.04, -0.04);
  bridge.rotation.x = 0.62;
  bridge.scale.set(0.90, 1, 1.06);
  bridge.castShadow = true;
  headPivot.add(bridge);

  // White blaze down forehead/face
  const blazeGeo = track(new THREE.BoxGeometry(0.036, 0.25, 0.016));
  const blaze = new THREE.Mesh(blazeGeo, whiteBlazeMat);
  blaze.position.set(0, -0.16, -0.175);
  blaze.rotation.x = 0.62;
  headPivot.add(blaze);

  // Soft dark muzzle tip aligned with bridge end
  const muzzleGeo = track(new THREE.SphereGeometry(0.060, 12, 10));
  const muzzle = new THREE.Mesh(muzzleGeo, muzzleMat);
  muzzle.position.set(0, -0.365, -0.272);
  muzzle.scale.set(0.92, 0.88, 1.05);
  headPivot.add(muzzle);

  // Forelock tuft falling softly forward between ears
  const forelockGeo = track(new THREE.CylinderGeometry(0.032, 0.006, 0.14, 7));
  forelockGeo.translate(0, -0.07, 0);
  const forelock = new THREE.Mesh(forelockGeo, maneHairMat);
  forelock.position.set(0, 0.02, -0.09);
  forelock.rotation.x = 0.72;
  headPivot.add(forelock);

  // Eyes (left & right)
  const eyeGeo = track(new THREE.SphereGeometry(0.020, 10, 8));
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.076, -0.055, -0.095);
  headPivot.add(leftEye);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.076, -0.055, -0.095);
  headPivot.add(rightEye);

  // Independent Ears (cleanly visible from rider perspective!)
  const earOuterGeo = track(new THREE.ConeGeometry(0.028, 0.135, 8));
  earOuterGeo.translate(0, 0.068, 0);
  const earInnerGeo = track(new THREE.ConeGeometry(0.016, 0.10, 6));
  earInnerGeo.translate(0, 0.06, 0);

  const createEar = (side: -1 | 1): THREE.Group => {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.060, 0.03, 0.0);
    const outer = new THREE.Mesh(earOuterGeo, bayCoatMat);
    outer.castShadow = true;
    const inner = new THREE.Mesh(earInnerGeo, darkPointMat);
    inner.position.set(0, 0, -0.008);
    earPivot.add(outer, inner);
    earPivot.rotation.set(0.24, side * 0.14, -side * 0.12);
    headPivot.add(earPivot);
    return earPivot;
  };
  const leftEarPivot = createEar(-1);
  const rightEarPivot = createEar(1);

  // Bridle straps & brass bit rings
  const browbandGeo = track(new THREE.TorusGeometry(0.082, 0.009, 6, 14, Math.PI));
  const browband = new THREE.Mesh(browbandGeo, leatherMat);
  browband.position.set(0, -0.005, -0.06);
  browband.rotation.set(0.55, Math.PI, 0);
  headPivot.add(browband);

  const nosebandGeo = track(new THREE.TorusGeometry(0.070, 0.01, 6, 16));
  const noseband = new THREE.Mesh(nosebandGeo, leatherMat);
  noseband.position.set(0, -0.24, -0.185);
  noseband.rotation.x = -0.95;
  headPivot.add(noseband);

  const bitRingGeo = track(new THREE.TorusGeometry(0.028, 0.007, 6, 14));
  const leftBitAnchor = new THREE.Object3D();
  leftBitAnchor.position.set(-0.118, -0.325, -0.23);
  headPivot.add(leftBitAnchor);
  const leftBitRing = new THREE.Mesh(bitRingGeo, brassMat);
  leftBitRing.rotation.y = Math.PI / 2;
  leftBitAnchor.add(leftBitRing);

  const rightBitAnchor = new THREE.Object3D();
  rightBitAnchor.position.set(0.118, -0.325, -0.23);
  headPivot.add(rightBitAnchor);
  const rightBitRing = new THREE.Mesh(bitRingGeo, brassMat);
  rightBitRing.rotation.y = Math.PI / 2;
  rightBitAnchor.add(rightBitRing);

  // 5. Rider Hand Anchors (framed cleanly inside lower first-person foreground on both sides of withers)
  const leftHandAnchor = new THREE.Object3D();
  leftHandAnchor.position.set(-0.24, 0.56, -0.62);
  bodyPivot.add(leftHandAnchor);

  const rightHandAnchor = new THREE.Object3D();
  rightHandAnchor.position.set(0.24, 0.56, -0.62);
  bodyPivot.add(rightHandAnchor);

  // Dynamic Rein Meshes (rich russet saddle leather tone, crisp visibility against sand & bay coat)
  const reinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4b220e,
      roughness: 0.34,
      metalness: 0.10,
    })
  );
  const dummyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 1.56, -1.17),
    new THREE.Vector3(-0.22, 1.58, -0.90),
    new THREE.Vector3(-0.24, 1.88, -0.62),
  ]);
  const leftReinLine = new THREE.Mesh(
    track(new THREE.TubeGeometry(dummyCurve, 14, 0.014, 6, false)),
    reinMat
  );
  leftReinLine.frustumCulled = false;
  root.add(leftReinLine);

  const rightReinLine = new THREE.Mesh(
    track(new THREE.TubeGeometry(dummyCurve, 14, 0.014, 6, false)),
    reinMat
  );
  rightReinLine.frustumCulled = false;
  root.add(rightReinLine);

  // 6. Articulated Flowing Tail (rotation.x = -0.38 swings -Y backward +Z)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.14, 0.82);
  bodyPivot.add(tailPivot);

  const tailDockGeo = track(new THREE.CylinderGeometry(0.042, 0.060, 0.32, 8));
  tailDockGeo.translate(0, -0.16, 0);
  const tailDock = new THREE.Mesh(tailDockGeo, maneHairMat);
  tailDock.rotation.x = -0.38;
  tailDock.castShadow = true;
  tailPivot.add(tailDock);

  const tailTipPivot = new THREE.Group();
  tailTipPivot.position.set(0, -0.29, 0.115);
  tailPivot.add(tailTipPivot);

  const tailHairGeo = track(new THREE.CylinderGeometry(0.056, 0.016, 0.54, 8));
  tailHairGeo.translate(0, -0.27, 0);
  const tailHair = new THREE.Mesh(tailHairGeo, maneHairMat);
  tailHair.rotation.x = -0.12;
  tailHair.castShadow = true;
  tailTipPivot.add(tailHair);

  // 7. Four Independent Articulated Limbs (Shoulder/Hip -> Upper -> Knee/Hock -> Cannon -> Hoof)
  const upperForeGeo = track(new THREE.CylinderGeometry(0.085, 0.062, 0.48, 10));
  upperForeGeo.translate(0, -0.24, 0);
  const lowerForeGeo = track(new THREE.CylinderGeometry(0.052, 0.042, 0.44, 10));
  lowerForeGeo.translate(0, -0.22, 0);

  const upperHindGeo = track(new THREE.CylinderGeometry(0.115, 0.07, 0.50, 10));
  upperHindGeo.translate(0, -0.25, 0);
  const lowerHindGeo = track(new THREE.CylinderGeometry(0.055, 0.043, 0.46, 10));
  lowerHindGeo.translate(0, -0.23, 0);

  const hoofGeo = track(new THREE.CylinderGeometry(0.048, 0.062, 0.09, 10));
  hoofGeo.translate(0, -0.045, 0);

  const createLimb = (isFront: boolean, side: -1 | 1): LimbRig => {
    const upperPivot = new THREE.Group();
    upperPivot.position.set(
      side * (isFront ? 0.175 : 0.195),
      isFront ? -0.14 : -0.10,
      isFront ? -0.48 : 0.56
    );
    bodyPivot.add(upperPivot);

    const upperMesh = new THREE.Mesh(isFront ? upperForeGeo : upperHindGeo, bayCoatMat);
    upperMesh.castShadow = true;
    upperPivot.add(upperMesh);

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, isFront ? -0.47 : -0.49, 0);
    upperPivot.add(lowerPivot);

    const lowerMesh = new THREE.Mesh(isFront ? lowerForeGeo : lowerHindGeo, darkPointMat);
    lowerMesh.castShadow = true;
    lowerPivot.add(lowerMesh);

    const hoofPivot = new THREE.Group();
    hoofPivot.position.set(0, isFront ? -0.43 : -0.45, 0);
    lowerPivot.add(hoofPivot);

    const hoofMesh = new THREE.Mesh(hoofGeo, hoofMat);
    hoofMesh.castShadow = true;
    hoofPivot.add(hoofMesh);

    return { upperPivot, lowerPivot, hoofPivot };
  };

  const limbs = {
    FL: createLimb(true, -1),
    FR: createLimb(true, 1),
    BL: createLimb(false, -1),
    BR: createLimb(false, 1),
  };

  return {
    root,
    bodyPivot,
    neckBasePivot,
    neckMidPivot,
    headPivot,
    leftEarPivot,
    rightEarPivot,
    tailPivot,
    tailTipPivot,
    maneSegments,
    limbs,
    leftBitAnchor,
    rightBitAnchor,
    leftHandAnchor,
    rightHandAnchor,
    leftReinLine,
    rightReinLine,
    contactShadow,
    dispose: () => {
      leftReinLine.geometry.dispose();
      rightReinLine.geometry.dispose();
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
