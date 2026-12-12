import * as THREE from 'three';
import { placeProp } from './SurveyProps.js?v=survey-3';

const bungMetal=new THREE.MeshStandardMaterial({color:0x5d5c51,metalness:.67,roughness:.48});
const seamMetal=new THREE.MeshStandardMaterial({color:0x6a716c,metalness:.56,roughness:.56});

export function looseProp(world,root,radius,height,kind,mass=1){
  const {x,y,z}=root.position;
  const collider={minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius,minY:y,maxY:y+height};
  const prop={root,collider,radius,height,kind,mass,velocity:new THREE.Vector3()};
  root.userData.physicsProp=prop;world.worldGroup.add(root);world.colliders.push(collider);world.physicsProps.push(prop);
  return prop;
}

export function freightDrum(world,x,z){
  const root=new THREE.Group();root.position.set(x,0,z);
  const height=1.09,radius=.445;
  const profile=[[0,0],[.41,0],[.435,.022],[.43,.045],[.417,.069],[.417,.211],[.439,.222],[.441,.246],[.418,.26],
    [.418,.77],[.44,.786],[.44,.810],[.418,.824],[.417,1.04],[.44,1.056],[.44,height],[.412,height],[.408,1.066],[0,1.066]];
  const shell=new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),36),world.mats.steel);
  shell.scale.y=(height+.075)/height;shell.position.y=-.075;
  shell.castShadow=shell.receiveShadow=true;root.add(shell);
  for(const zOff of [-.24,.24]){
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(zOff>0?.047:.031,zOff>0?.05:.034,.015,8),bungMetal);
    cap.position.set(.13,1.077,zOff);root.add(cap);
  }
  const seam=new THREE.Mesh(new THREE.BoxGeometry(.012,.98,.014),seamMetal);
  seam.position.set(0,.54,.42);root.add(seam);
  return looseProp(world,root,radius,height,'drum',1.45);
}

export function freightCrate(world,x,z,large=false){
  const root=new THREE.Group();root.position.set(x,0,z);
  const width=large?1.13:.83,depth=large?1.06:.75,height=large?.83:.62;
  const fallback=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),world.mats.wood);
  fallback.position.y=height/2-.075;fallback.castShadow=fallback.receiveShadow=true;root.add(fallback);
  placeProp(root,'case',0,-.075,0,[width,height+.075,depth],0,fallback);
  return looseProp(world,root,Math.max(width,depth)/2,height,'crate',large?1.6:1);
}
