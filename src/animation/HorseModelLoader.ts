import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildProceduralHorse, ProceduralHorseRig } from './ProceduralHorse';

export interface LoadedHorseAsset {
  kind: 'gltf' | 'procedural';
  root: THREE.Group;
  proceduralRig?: ProceduralHorseRig;
  mixer?: THREE.AnimationMixer;
  actions?: Partial<Record<'idle' | 'walk' | 'trot' | 'canter' | 'jump', THREE.AnimationAction>>;
  headBone?: THREE.Object3D;
  neckBone?: THREE.Object3D;
  dispose: () => void;
}

/**
 * Loads an external GLB/GLTF skeletal horse model when provided,
 * and falls back cleanly to our articulated ProceduralHorse rig.
 */
export class HorseModelLoader {
  private readonly gltfLoader = new GLTFLoader();

  async load(modelUrl?: string): Promise<LoadedHorseAsset> {
    if (modelUrl) {
      try {
        const gltf = await new Promise<{
          scene: THREE.Group;
          animations: THREE.AnimationClip[];
        }>((resolve, reject) => {
          this.gltfLoader.load(modelUrl, resolve, undefined, reject);
        });

        const root = gltf.scene;
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        const mixer = new THREE.AnimationMixer(root);
        const findAction = (names: string[]): THREE.AnimationAction | undefined => {
          for (const n of names) {
            const clip = gltf.animations.find((c) =>
              c.name.toLowerCase().includes(n.toLowerCase())
            );
            if (clip) return mixer.clipAction(clip);
          }
          return undefined;
        };

        const actions = {
          idle: findAction(['idle', 'halt', 'stand']),
          walk: findAction(['walk']),
          trot: findAction(['trot']),
          canter: findAction(['canter', 'gallop', 'run']),
          jump: findAction(['jump']),
        };

        const headBone = root.getObjectByName('Head') ?? root.getObjectByName('head');
        const neckBone = root.getObjectByName('Neck') ?? root.getObjectByName('neck');

        return {
          kind: 'gltf',
          root,
          mixer,
          actions,
          headBone: headBone ?? undefined,
          neckBone: neckBone ?? undefined,
          dispose: () => {
            mixer.stopAllAction();
          },
        };
      } catch (err) {
        console.warn('External GLB horse model failed to load, using ProceduralHorse fallback:', err);
      }
    }

    const proceduralRig = buildProceduralHorse();
    return {
      kind: 'procedural',
      root: proceduralRig.root,
      proceduralRig,
      dispose: proceduralRig.dispose,
    };
  }
}
