import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const models = new Map();

function prototype(name) {
  if (!models.has(name)) {
    models.set(name, loader.loadAsync('assets/props/' + name + '.glb').then(({scene}) => {
      const bounds = new THREE.Box3().setFromObject(scene);
      const centre = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      scene.position.sub(new THREE.Vector3(centre.x, bounds.min.y, centre.z));
      scene.traverse(mesh => {
        if (!mesh.isMesh) return;
        mesh.castShadow = mesh.receiveShadow = true;
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          if (material.map) material.map.anisotropy = 4;
        }
      });
      return {scene, size};
    }));
  }
  return models.get(name);
}

export async function placeProp(parent, name, x, y, z, dimensions, yaw = 0, replaces = null) {
  try {
    const {scene, size} = await prototype(name);
    const holder = new THREE.Group();
    holder.name = name;
    holder.position.set(x, y, z);
    holder.rotation.y = yaw;
    holder.scale.set(dimensions[0]/size.x, dimensions[1]/size.y, dimensions[2]/size.z);
    holder.add(scene.clone(true));
    parent.add(holder);
    parent.userData.artRevision = (parent.userData.artRevision || 0) + 1;
    if (replaces) replaces.visible = false;
  } catch (error) {
    console.warn('Failed to load scenery', name, error);
  }
}
