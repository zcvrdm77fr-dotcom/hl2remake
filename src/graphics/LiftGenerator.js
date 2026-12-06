import * as THREE from 'three';
import { metreUV } from './IndustrialSurfaces.js';
import { stationSign } from './StationSigns.js';

function part(parent,geometry,mat,x,y,z){
  const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

export function liftGenerator(group,m){
  const root=new THREE.Group();root.name='Freight lift generator';root.position.z=-57.3;group.add(root);
  const paint=m.steel.clone();paint.color.setHex(0x899487);
  const metal=new THREE.MeshStandardMaterial({color:0x5c605b,metalness:.70,roughness:.48});
  const ceramic=new THREE.MeshStandardMaterial({color:0x908679,roughness:.34,metalness:.06});
  const box=(parent,x,y,z,w,h,d,mat)=>part(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  const cylinder=(parent,x,y,z,r,h,mat)=>part(parent,new THREE.CylinderGeometry(r,r,h,28),mat,x,y,z);
  metreUV(box(root,0,.24,0,5.6,.48,5.36,m.concrete),2.6);
  for(const x of [-1.46,1.46])box(root,x,.64,.14,.32,.32,3.8,metal);
  const motor=cylinder(root,-.48,1.55,-.17,.92,2.38,paint);motor.rotation.x=Math.PI/2;
  for(const dx of [-.49,.49])box(root,-.48+dx,.88,0,.31,.60,2.05,paint);
  for(const z of [-1.38,-1.23,.90])cylinder(root,-.48,1.55,z,.97,.10,metal).rotation.x=Math.PI/2;
  for(let i=0;i<20;i++){
    const a=2*Math.PI*i/20;
    const fin=box(root,-.48+.92*Math.cos(a),1.55+.92*Math.sin(a),-.17,.13,.033,2.02,paint);
    fin.rotation.z=a;
  }
  const rotor=new THREE.Group();rotor.position.set(-.48,1.55,1.10);root.add(rotor);
  const hub=cylinder(rotor,0,0,.05,.22,.21,metal);hub.rotation.x=Math.PI/2;
  part(rotor,new THREE.TorusGeometry(.79,.075,8,36),metal,0,0,0);
  for(let i=0;i<6;i++){
    const a=2*Math.PI*i/6;
    const spoke=box(rotor,.44*Math.cos(a),.44*Math.sin(a),0,.68,.069,.085,metal);spoke.rotation.z=a;
  }
  // Wire guard fixed to the casing. The rim and spokes rotate behind it.
  for(const r of [.30,.52,.73,.92])part(root,new THREE.TorusGeometry(r,.012,6,36),metal,-.48,1.55,1.32);
  for(const a of [.15,1.22,2.27]){
    const bar=box(root,-.48,1.55,1.33,.034,1.87,.035,metal);bar.rotation.z=a;
  }
  metreUV(box(root,1.12,1.60,-.69,1.35,2.17,1.48,m.steel),2.4);
  const cable=new THREE.MeshStandardMaterial({color:0x302d28,roughness:.78});
  for(let i=0;i<3;i++){
    const z=-1.05+i*.46;
    cylinder(root,1.13,2.86,z,.103,.38,ceramic);
    for(let n=0;n<3;n++)cylinder(root,1.13,2.76+n*.115,z,.157,.040,ceramic);
    const points=[[1.13,3.01,z],[1.13,3.41,z],[1.7,3.68,z],[2.65,4.14,z],[5.3,4.14,z]].map(v=>new THREE.Vector3(...v));
    part(root,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),20,.031,7,false),cable,0,0,0);
  }
  for(const side of [-1,1]){
    for(const z of [-2.57,0,2.57])cylinder(root,side*2.7,.87,z,.052,1.73,metal);
    for(const y of [.91,1.58])cylinder(root,side*2.7,y,0,.037,5.15,metal).rotation.x=Math.PI/2;
  }
  stationSign(root,1.08,1.71,.075,1.08,.46,0,'Lift supply','Motor room');
  const indicators=[];
  for(const x of [.91,1.22]){
    const bulb=new THREE.MeshStandardMaterial({color:0xe5d6a2,emissive:0xffba57,emissiveIntensity:.13,roughness:.29});
    part(root,new THREE.SphereGeometry(.055,12,8),bulb,x,2.22,.087);indicators.push(bulb);
  }
  const serviceLamp=new THREE.PointLight(0xffc489,9,13,2);serviceLamp.position.set(.9,2.75,1.28);root.add(serviceLamp);
  let speed=0;
  return {rotor,update(dt,on){
    speed=THREE.MathUtils.damp(speed,on?6.8:0,1.65,dt);
    rotor.rotation.z=(rotor.rotation.z+dt*speed)%(Math.PI*2);
    serviceLamp.intensity=9+speed*2.9;
    indicators[0].emissiveIntensity=on?.18:1.55;indicators[1].emissiveIntensity=.08+speed*.33;
  }};
}
