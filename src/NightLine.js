import * as THREE from 'three';
import { rubbedMetal } from './graphics/Patina.js';

const knockTimes=[0,.24,.48,1.22,1.46];
const metal=new THREE.MeshStandardMaterial({color:0x43545a,metalness:.65,roughness:.43});
const faceplate=new THREE.MeshStandardMaterial({color:0x39454a,roughness:.87,metalness:.18});
const bakelite=new THREE.MeshStandardMaterial({color:0x292925,roughness:.34});
const amber=new THREE.MeshStandardMaterial({color:0xb17233,metalness:.33,roughness:.71});
for(const finish of [metal,faceplate,amber])rubbedMetal(finish);

function part(parent,geometry,mat,x,y,z){
  const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);
  mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function block(parent,x,y,z,w,h,d,m){
  return part(parent,new THREE.BoxGeometry(w,h,d),m,x,y,z);
}
function tube(parent,points,r,mat,segments=32){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return part(parent,new THREE.TubeGeometry(curve,segments,r,8,false),mat,0,0,0);
}
function face(parent,width,height,x,y,z,draw){
  const c=document.createElement('canvas');c.width=512;c.height=192;
  const g=c.getContext('2d');draw(g);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return part(parent,new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map}),x,y,z);
}
function plate(parent,x,y,z,w,h,top,bottom){
  face(parent,w,h,x,y,z,g=>{
    g.fillStyle='#192e32';g.fillRect(0,0,512,192);g.fillStyle='#e2b574';g.fillRect(0,0,11,192);
    g.font='bold 59px sans-serif';g.fillStyle='#eee6cf';g.fillText(top,25,79,470);
    g.font='bold 30px monospace';g.fillStyle='#e2b574';g.fillText(bottom,25,145,470);
    g.fillRect(25,168,454,2);
  });
}
function lamp(parent,x,y,z){
  const mat=new THREE.MeshStandardMaterial({color:0xffae51,emissive:0xff842e,emissiveIntensity:.3,roughness:.24});
  part(parent,new THREE.SphereGeometry(.068,16,10),mat,x,y,z);
  return mat;
}

export function buildNightLine(world) {
  const phone=new THREE.Group();
  phone.name='night-phone';phone.position.set(-13.95,0,17);phone.rotation.y=Math.PI/2;
  world.worldGroup.add(phone);world.interactables.push(phone);
  phone.userData.kind='nightPhone';phone.userData.label='ANSWER RESISTANCE PHONE';
  world.colliders.push({minX:-14.27,maxX:-13.70,minZ:16.48,maxZ:17.52,minY:0,maxY:2.55});
  block(phone,0,.62,0,.19,1.36,.18,metal);block(phone,0,.02,0,.66,.16,.44,metal);
  block(phone,0,1.65,0,.88,1.12,.33,amber);
  block(phone,0,1.65,.18,.77,.94,.055,faceplate);
  for(const x of [-.43,.43])block(phone,x,1.75,.13,.06,1.04,.47,amber);
  block(phone,0,2.24,.13,.93,.068,.51,amber).rotation.x=.10;
  plate(phone,0,1.97,.222,.69,.25,'YARD PHONE','LIFT RECEIVER');
  tube(phone,[[-.18,1.76,.29],[-.21,1.67,.36],[-.21,1.46,.36],[-.15,1.36,.30]],.048,bakelite);
  for(const [x,y] of [[-.17,1.77],[-.15,1.35]]){
    const cup=part(phone,new THREE.SphereGeometry(.094,20,12),bakelite,x,y,.285);cup.scale.set(.94,.77,.88);
  }
  const cord=[];
  for(let i=0;i<=140;i++){const t=i/140,a=t*Math.PI*22;cord.push([-.17+.09*t+.023*Math.sin(a),1.34-.38*Math.sin(t*Math.PI)+.020*Math.cos(a),.28-.08*t])}
  tube(phone,cord,.012,bakelite,140);
  for(let i=0;i<12;i++)block(phone,.036+(i%3)*.075,1.68-Math.floor(i/3)*.071,.238,.052,.044,.026,world.mats.lightSteel);
  for(const x of [-.35,.35])for(const y of [1.24,2.06]){
    const bolt=part(phone,new THREE.CylinderGeometry(.021,.021,.014,6),bakelite,x,y,.214);
    bolt.rotation.x=Math.PI/2;
  }
  const taskLight=new THREE.PointLight(0xffc991,3.8,4.0,2);
  taskLight.position.set(0,2.37,.57);phone.add(taskLight);
  const lens=new THREE.MeshStandardMaterial({color:0xffe3af,emissive:0xffaa57,emissiveIntensity:1.55});
  block(phone,0,2.37,.30,.34,.06,.47,metal);block(phone,0,2.32,.46,.24,.035,.15,lens);
  const receiverLamp=lamp(phone,.275,1.83,.24);

  const horn=new THREE.Group();horn.name='lab-repeater';horn.position.set(-10.2,0,-52);horn.rotation.y=.35;
  world.worldGroup.add(horn);
  block(horn,0,1.65,0,.11,3.35,.13,metal);block(horn,0,.01,0,.65,.15,.55,metal);
  world.colliders.push({minX:-10.49,maxX:-9.91,minZ:-52.28,maxZ:-51.72,minY:0,maxY:3.4});
  const profile=[[.07,0],[.09,.12],[.13,.23],[.25,.36],[.48,.48],[.50,.52],[.45,.52],[.23,.39],[.11,.26],[.05,.14]];
  const bell=part(horn,new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),40),metal,0,2.84,.06);
  bell.rotation.x=Math.PI*.57;
  block(horn,0,1.72,.02,1.12,.60,.15,metal);
  plate(horn,0,1.72,.103,1.05,.49,'WEST ANNEX','LOUDSPEAKER 2');
  const hornLamp=lamp(horn,0,2.19,.13);
  let lureRemaining=0,previousBeat=-1,weatherClock=0,lastAxle=-1;
  function route(){lureRemaining=8;previousBeat=-1}
  function update(dt,time,feet,yaw,answered,stage,audio){
    weatherClock-=dt;
    if(weatherClock<=0){
      const dz=feet.z-THREE.MathUtils.clamp(feet.z,3,25);
      const near=Math.max(0,1-Math.hypot(feet.x+15.52,dz)/24);
      const pan=-Math.cos(yaw)*.72;
      audio.yardRain(near*near,pan);weatherClock=.12;
      // Four axles cross the joint at the same speed and pitch as the passing cars.
      const distance=time*.95,car=Math.floor(distance/9.4),phase=distance-car*9.4;
      const axle=[0,1.18,4.7,5.88].findLastIndex(offset=>phase>=offset);
      const serial=car*4+axle;
      if(serial!==lastAxle && near>.12)audio.play('railJoint',near*near*.86,pan);
      lastAxle=serial;
    }
    lureRemaining=Math.max(0,lureRemaining-dt);
    const calling=!answered && stage<=3;
    const repeating=lureRemaining>0;
    const origin=repeating?horn.position:phone.position;
    const distance=Math.hypot(feet.x-origin.x,feet.z-origin.z);
    const clock=repeating?8-lureRemaining:time;
    const cycle=repeating?2.45:5.2,phase=clock%cycle;
    const beat=knockTimes.findIndex(t=>phase>=t && phase<t+.15);
    const serial=beat<0?-1:Math.floor(clock/cycle)*5+beat;
    if((calling||repeating) && serial>=0 && serial!==previousBeat && distance<25){
      const pan=((origin.x-feet.x)*Math.cos(yaw)-(origin.z-feet.z)*Math.sin(yaw))/Math.max(.01,distance);
      audio.play(repeating?'relay':'ringback',1-distance/27,THREE.MathUtils.clamp(pan,-.9,.9));
    }
    previousBeat=serial;
    receiverLamp.emissiveIntensity=calling && beat>=0?4.8:.35;
    receiverLamp.color.setHex(answered?0x87b79e:0xffae51);
    receiverLamp.emissive.setHex(answered?0x477f67:0xff842e);
    hornLamp.emissiveIntensity=repeating?(beat>=0?5.5:1.9):answered?.8:.12;
  }
  return {phone,horn,route,update,get active(){return lureRemaining>0}};
}
