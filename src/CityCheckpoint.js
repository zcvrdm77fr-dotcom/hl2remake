import * as THREE from 'three';
import { makeGoldSrcTexture } from './graphics/GoldSrcSurface.js?v=art-2';

const steel=new THREE.MeshStandardMaterial({color:0x566879,roughness:.48,metalness:.65});
const dark=new THREE.MeshStandardMaterial({color:0x222b33,roughness:.72,metalness:.27});
const copper=new THREE.MeshStandardMaterial({color:0x965738,roughness:.43,metalness:.73});
const orange=new THREE.MeshStandardMaterial({color:0xffa944,emissive:0xff6419,emissiveIntensity:1.55});
const blue=new THREE.MeshBasicMaterial({color:0x85e6ff});

function mesh(parent,geometry,material,x,y,z){
  const part=new THREE.Mesh(geometry,material);part.position.set(x,y,z);parent.add(part);return part;
}
function block(parent,x,y,z,w,h,d,m){
  return mesh(parent,new THREE.BoxGeometry(w,h,d),m,x,y,z);
}
function tube(parent,points,r,m){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return mesh(parent,new THREE.TubeGeometry(curve,22,r,8,false),m,0,0,0);
}

export function gravityViewmodel(camera){
  const root=new THREE.Group();root.name='Zero Point Energy Field Manipulator';camera.add(root);
  root.position.set(.34,-.28,-.72);root.rotation.set(.035,.23,-.055);
  const chamber=(z,r,length,mat)=>{
    const part=mesh(root,new THREE.CylinderGeometry(r,r,length,24),mat,0,0,z);
    part.rotation.x=Math.PI/2;return part;
  };
  chamber(.13,.129,.26,dark);chamber(-.04,.134,.18,copper);chamber(-.18,.107,.18,orange);
  for(const z of [-.30,-.25,-.20,-.15,-.10,.02,.22])chamber(z,.143,.024,steel);
  block(root,0,-.12,.13,.14,.12,.19,dark).rotation.x=.20;
  const glove=new THREE.MeshStandardMaterial({map:makeGoldSrcTexture('leather',1,1,4),color:0xab9987,roughness:.88});
  const housing=new THREE.MeshStandardMaterial({color:0xad6b2d,roughness:.59,metalness:.45});
  // The welded side handle sits between the user's supporting hand and the hot coil.
  tube(root,[[-.085,-.055,-.13],[-.18,-.055,-.13],[-.18,-.005,.055],[-.095,.035,.075]],.021,steel);
  const palm=mesh(root,new THREE.SphereGeometry(1,16,12),glove,-.178,-.057,-.014);
  palm.scale.set(.061,.060,.105);
  for(let i=0;i<4;i++){
    const finger=mesh(root,new THREE.CapsuleGeometry(.017,.036,4,8),glove,-.184,-.011,.038-i*.029);
    finger.rotation.z=-1.05;
  }
  tube(root,[[-.15,-.075,.03],[-.17,-.135,.12],[-.18,-.19,.25]],.061,glove);
  tube(root,[[-.18,-.20,.24],[-.19,-.25,.33],[-.22,-.32,.42]],.077,housing);
  const shroud=mesh(root,new THREE.CylinderGeometry(.123,.14,.18,12,1,false,.07,Math.PI*1.52),housing,0,.001,.115);
  shroud.rotation.x=Math.PI/2;shroud.rotation.z=-.27;
  block(root,0,.10,.018,.12,.065,.13,dark);
  tube(root,[[.07,.08,.23],[.10,.18,.18],[.075,.19,.015],[.04,.105,-.015]],.015,steel);
  const gauge=mesh(root,new THREE.CylinderGeometry(.040,.042,.022,20),steel,-.043,.12,.009);
  gauge.rotation.x=.45;
  const dial=mesh(gauge,new THREE.CircleGeometry(.033,24),new THREE.MeshBasicMaterial({color:0xe9d9a8}),0,.0111,0);
  dial.rotation.x=-Math.PI/2;
  block(dial,.008,.005,.001,.025,.0025,.001,dark).rotation.z=.62;
  const prongs=new THREE.Group();root.add(prongs);
  for(let i=0;i<3;i++){
    const fork=new THREE.Group();fork.rotation.z=i*Math.PI*2/3+.28;prongs.add(fork);
    tube(fork,[[.09,0,-.03],[.18,0,-.17],[.25,0,-.32],[.255,0,-.49],[.177,0,-.64]],.024,steel);
    const jaw=block(fork,.219,0,-.568,.049,.043,.165,dark);jaw.rotation.y=.47;
    const hinge=mesh(fork,new THREE.CylinderGeometry(.040,.040,.050,12),copper,.25,0,-.46);
    hinge.rotation.x=Math.PI/2;
    tube(fork,[[.11,.025,-.03],[.144,.035,-.15],[.19,.025,-.29]],.011,copper);
    mesh(fork,new THREE.SphereGeometry(.029,12,8),orange,.178,0,-.64);
  }
  tube(root,[[-.10,.05,.22],[-.16,.11,.08],[-.13,.14,-.13],[-.09,.09,-.24]],.012,copper);
  root.traverse(part=>{if(part.isMesh)part.layers.enable(1)});
  let kick=0;
  return {root,fire(){kick=1},update(dt,t,held,bob){
    kick=Math.max(0,kick-dt*4);
    root.position.z=-.72+kick*.08;root.position.y=-.28+bob*.33;prongs.scale.setScalar(held?1.12:1+kick*.08);
    prongs.rotation.z=.017*Math.sin(t*(held?9:2));
  }};
}

function loose(world,root,radius,height,kind){
  const {x,y,z}=root.position;
  const collider={minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius,minY:y,maxY:y+height};
  const prop={root,collider,radius,height,mass:1,kind,velocity:new THREE.Vector3()};
  root.userData.physicsProp=prop;world.worldGroup.add(root);world.colliders.push(collider);world.physicsProps.push(prop);
  return prop;
}

function patrolScanner(hall){
  const rig=new THREE.Group();rig.name='City Scanner';hall.add(rig);
  const carapace=mesh(rig,new THREE.SphereGeometry(1,16,12),steel,0,0,0);carapace.scale.set(.36,.22,.33);
  block(rig,0,-.045,.22,.41,.19,.28,dark);
  const optic=mesh(rig,new THREE.CylinderGeometry(.114,.129,.15,18),copper,0,.03,.35);
  optic.rotation.x=Math.PI/2;
  const eye=mesh(rig,new THREE.SphereGeometry(.077,16,10),orange,0,.03,.44);
  for(const side of [-1,1]){
    const pod=block(rig,side*.34,.02,.02,.20,.17,.51,steel);pod.rotation.z=side*-.36;
    const fin=block(rig,side*.30,-.20,-.03,.095,.35,.32,dark);fin.rotation.z=side*.47;
    block(rig,side*.32,.01,.28,.09,.036,.025,blue);
    tube(rig,[[side*.23,.13,-.04],[side*.32,.27,-.20],[side*.27,.26,-.38]],.021,steel);
  }
  const lamp=new THREE.PointLight(0xffcb8b,4.0,4.8,2);lamp.position.set(0,-.15,.42);rig.add(lamp);
  let blind=0;
  return {rig,blind(){blind=2.2},update(dt,t,feet){
    blind=Math.max(0,blind-dt);rig.visible=feet.z>-9;
    if(!rig.visible)return;
    rig.position.set(-1.6+Math.sin(t*.23)*2.65,2.52+.17*Math.sin(t*1.6),9.2+Math.cos(t*.17)*1.4);
    rig.rotation.set(blind?.42:.06*Math.sin(t*1.4),Math.atan2(feet.x-rig.position.x,feet.z-rig.position.z),.075*Math.sin(t*1.1));
    eye.visible=blind<=0;lamp.intensity=blind?0:3.1+Math.pow(Math.max(0,Math.sin(t*1.12)),18)*11;
  }};
}

function hangTransitBanners(hall){
  const c=document.createElement('canvas');c.width=256;c.height=512;
  const g=c.getContext('2d');
  g.fillStyle='#283e50';g.fillRect(0,0,256,512);
  g.fillStyle='#1a2c3b';g.fillRect(17,0,16,512);g.fillRect(223,0,16,512);
  g.fillStyle='#c1beac';g.fillRect(46,45,165,3);
  // A cutout in the angular security insignia leaves the fabric visible at its centre.
  g.beginPath();g.moveTo(60,102);g.lineTo(129,68);g.lineTo(198,107);g.lineTo(168,144);
  g.lineTo(140,126);g.lineTo(155,113);g.lineTo(126,100);g.lineTo(91,119);
  g.lineTo(91,164);g.lineTo(159,201);g.lineTo(128,223);g.lineTo(60,182);g.closePath();g.fill();
  g.textAlign='center';g.font='bold 112px sans-serif';g.fillText('17',128,356);
  g.font='bold 17px sans-serif';g.fillText('CIVIL PROTECTION',128,396);
  g.fillStyle='#c4894d';g.fillRect(46,415,165,5);
  for(let y=0;y<512;y+=3){g.fillStyle='rgba(0,0,0,.1)';g.fillRect(0,y,256,1)}
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const fabric=new THREE.PlaneGeometry(1.46,2.52,12,8),points=fabric.attributes.position;
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i);
    points.setZ(i,.065*Math.sin(x*11)*(1.36-y)*.5);
  }
  fabric.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({map,roughness:.95,side:THREE.DoubleSide});
  for(const [x,z] of [[-4.3,9.3],[4.3,4.0]]){
    mesh(hall,fabric,material,x,3.38,z);
    block(hall,x,4.61,z,1.66,.07,.07,steel);
  }
}

export function installCheckpoint(world){
  const hall=world.worldGroup;
  hangTransitBanners(hall);
  for(const x of [-6.0,6.0]){
    block(hall,x,2.24,-13,.34,4.55,.45,dark);
    block(hall,x,2.25,-12.74,.10,4.25,.04,blue);
  }
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(12,4.65),new THREE.ShaderMaterial({
    uniforms:{clock:{value:0}},transparent:true,side:THREE.DoubleSide,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float clock;varying vec2 v;void main(){
      float scan=pow(.5+.5*cos(v.y*238.-clock*4.),12.);
      float edge=pow(abs(v.x*2.-1.),5.);
      float wave=pow(.5+.5*cos(24.*v.x+sin(11.*v.y-clock*2.)),26.);
      gl_FragColor=vec4(.19,.62,.94,.13+.35*scan+.34*edge+.09*wave);
      #include <colorspace_fragment>
    }`
  }));
  screen.position.set(0,2.24,-13);hall.add(screen);
  const seal={minX:-6.2,maxX:6.2,minZ:-13.15,maxZ:-12.85,minY:0,maxY:4.8};
  world.colliders.push(seal);
  const stand=new THREE.Group();stand.position.set(4.6,0,-10.65);hall.add(stand);
  block(stand,0,.72,0,.30,1.5,.32,dark);block(stand,0,1.42,0,.80,.62,.46,steel);
  tube(stand,[[.1,1.36,-.2],[.6,.15,-.72],[.97,.10,-1.7],[1.35,1.04,-2.27]],.054,dark);
  const cell=new THREE.Group();cell.position.set(4.6,1.14,-10.20);
  block(cell,0,.27,0,.38,.53,.26,copper);
  for(const x of [-.14,0,.14])block(cell,x,.29,.145,.041,.37,.025,orange);
  for(const y of [.04,.52])block(cell,0,y,0,.47,.075,.34,dark);
  const plug=loose(world,cell,.25,.58,'cell');plug.anchored=true;
  const logo=(x,y,z,yaw,size)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const g=canvas.getContext('2d');g.strokeStyle='#e99a46';g.lineWidth=11;
    g.beginPath();g.arc(128,128,95,.12,Math.PI*1.93);g.stroke();
    g.fillStyle='#efa452';g.font='bold 191px sans-serif';g.textAlign='center';g.fillText('λ',127,192);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    const tag=mesh(hall,new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
    tag.rotation.y=yaw;
  };
  logo(5.99,2.15,-10,-Math.PI/2,1.30);logo(-5.77,1.85,-23,Math.PI/2,1.5);
  for(const [x,z] of [[-2.8,18],[3.3,-7],[-4.8,-42]]){
    const crate=new THREE.Group();crate.position.set(x,0,z);
    block(crate,0,.32,0,.81,.62,.73,world.mats.wood);
    for(const side of [-.32,.32])block(crate,side,.32,0,.078,.69,.78,steel);
    loose(world,crate,.44,.67,'crate');
  }
  const scanner=patrolScanner(hall);
  const field={screen,plug,scanner,active:true,disable(){
    if(!field.active)return;
    field.active=false;screen.visible=false;seal.minY=7;seal.maxY=8;plug.anchored=false;
  }};
  return field;
}
