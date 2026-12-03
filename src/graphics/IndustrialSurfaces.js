import * as THREE from 'three';

const loader = new THREE.TextureLoader();

function scanned(name, color, metalness, roughness, relief) {
  function channel(type) {
    const map = loader.load('assets/surfaces/' + name + '-' + type + '.webp');
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    if (type === 'color') map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }
  return new THREE.MeshStandardMaterial({
    color, metalness, roughness, map: channel('color'), normalMap: channel('normal'),
    roughnessMap: channel('rough'), normalScale: new THREE.Vector2(relief, relief)
  });
}

export function industrialSurfaces() {
  const concrete = scanned('wall', 0xf3efec, .02, .94, .85);
  const ceiling = concrete.clone();
  ceiling.color.setHex(0xaeb6ba);
  ceiling.side = THREE.DoubleSide;
  return {
    concrete, ceiling,
    tile: scanned('slab', 0xd5dce0, .04, .88, .68),
    steel: scanned('enamel', 0xc8b5a7, .4, .78, .62),
    dado: scanned('dado', 0xb4c2b8, .06, .89, .72),
    masonry: scanned('brick', 0xe1d7cc, .02, .95, .82)
  };
}

// Project by the face normal so adjoining walls and their returns share a scale in metres.
export function metreUV(mesh, period) {
  mesh.updateWorldMatrix(true, false);
  const {position, normal, uv} = mesh.geometry.attributes;
  const point = new THREE.Vector3(), face = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    face.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld);
    if (Math.abs(face.y) > .7) uv.setXY(i, point.x / period, -point.z / period);
    else if (Math.abs(face.x) > .7) uv.setXY(i, -Math.sign(face.x) * point.z / period, point.y / period);
    else uv.setXY(i, Math.sign(face.z) * point.x / period, point.y / period);
  }
  uv.needsUpdate = true;
  return mesh;
}
