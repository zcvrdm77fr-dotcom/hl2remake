import * as THREE from 'three';
import { metreUV } from './IndustrialSurfaces.js';

const eaves=4.72,top=8.24,width=15.5;
const heightAt=x=>top-Math.abs(x)*(top-eaves)/width;

export function arrivalsRoof(group,m){
  const front=34,back=-2;
  const iron=m.steel.clone();iron.color.setHex(0x747c78);iron.roughness=.69;
  const glass=new THREE.MeshPhysicalMaterial({
    color:0xcad3cf,emissive:0xffe6bd,emissiveIntensity:1.84,roughness:.48,metalness:.06,clearcoat:.4,
    transparent:true,opacity:.51,side:THREE.DoubleSide,depthWrite:false,
    roughnessMap:m.steel.roughnessMap
  });
  const girder=[],battens=[];
  const shape=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
  const up=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),v=new THREE.Vector3();
  function strut(list,start,end,w,d){
    a.set(...start);v.set(...end).sub(a);
    dummy.position.copy(a).addScaledVector(v,.5);const length=v.length();
    dummy.quaternion.setFromUnitVectors(up,v.normalize());dummy.scale.set(w,length,d);
    dummy.updateMatrix();list.push(dummy.matrix.clone());
  }
  function section(x1,x2,material){
    const y1=heightAt(x1),y2=heightAt(x2),a=Math.atan2(y2-y1,x2-x1);
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(x2-x1,y2-y1),front-back),material);
    panel.position.set((x1+x2)/2,(y1+y2)/2,(front+back)/2);
    panel.rotation.set(0,0,a);panel.rotateX(Math.PI/2);group.add(panel);
    metreUV(panel,3.8);panel.receiveShadow=true;return panel;
  }
  section(-width,-6.25,m.ceiling);section(-6.25,-.25,glass);
  section(-.25,.25,iron);section(.25,6.25,glass);section(6.25,width,m.ceiling);
  const e=new THREE.Shape();e.moveTo(-width,0);e.lineTo(0,top-eaves);e.lineTo(width,0);e.closePath();
  const masonry=m.masonry.clone();masonry.side=THREE.DoubleSide;
  const gable=new THREE.ShapeGeometry(e),prototype=new THREE.Mesh(gable,masonry);metreUV(prototype,3.35);
  for(const z of [back,front]){
    const face=new THREE.Mesh(gable,masonry);face.position.set(0,eaves,z);face.receiveShadow=true;group.add(face);
  }
  for(const z of [-1.6,5.2,12.4,19.6,26.8,33.6]){
    strut(girder,[-15.46,4.58,z],[15.46,4.58,z],.085,.14);
    for(const side of [-1,1]){
      strut(girder,[side*15.46,eaves-.12,z],[0,top-.12,z],.21,.17);
      strut(girder,[side*15.27,.05,z],[side*15.27,eaves,z],.19,.24);
      strut(girder,[side*15.18,3.47,z],[side*13.72,4.58,z],.13,.14);
      for(let j=0;j<4;j++){
        const x1=side*3.77*j,x2=side*3.77*(j+1);
        strut(girder,[x1,4.58,z],[x2,heightAt(x2)-.16,z],.078,.082);
        if(j>0||side===1)strut(girder,[x1,4.58,z],[x1,heightAt(x1)-.13,z],.060,.073);
      }
    }
  }
  // Slim glazing bars run continuously down the pitch. The heavier trusses are spaced a bay apart.
  for(let z=back;z<=front;z+=1.2)for(const side of [-1,1])
    strut(battens,[side*.19,top-.064,z],[side*6.28,heightAt(6.28)-.045,z],.055,.046);
  for(const x of [-14,-10,-6.25,-3.18,0,3.18,6.25,10,14])
    strut(battens,[x,heightAt(x)-.076,back],[x,heightAt(x)-.076,front],.069,.082);
  for(const z of [7,18,29])for(const x of [-.61,.61])
    strut(battens,[x,4.55,z],[x,heightAt(x)-.1,z],.019,.019);
  for(const list of [girder,battens]){
    const batch=new THREE.InstancedMesh(shape,iron,list.length);
    list.forEach((transform,i)=>batch.setMatrixAt(i,transform));
    batch.castShadow=batch.receiveShadow=true;group.add(batch);
  }
}
