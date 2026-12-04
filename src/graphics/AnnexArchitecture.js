import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { metreUV } from './IndustrialSurfaces.js';
import { placeProp } from './SurveyProps.js?v=survey-3';

const steel = new THREE.MeshStandardMaterial({color:0x697479,metalness:.58,roughness:.49});
const enamel = new THREE.MeshStandardMaterial({color:0x39494b,metalness:.38,roughness:.64});
const copper = new THREE.MeshStandardMaterial({color:0x996a4c,metalness:.55,roughness:.55});
const up = new THREE.Vector3(0,1,0);
const box = new THREE.BoxGeometry(1,1,1);
const pipe = new THREE.CylinderGeometry(.5,.5,1,16);
const floor = new THREE.PlaneGeometry(1,1);

function framing(group,halfWidth,stations,bottom) {
  const batches=new Map(), dummy=new THREE.Object3D();
  function member(geometry,material,a,b,width,depth=width) {
    const start=new THREE.Vector3(...a), delta=new THREE.Vector3(...b).sub(start);
    const length=delta.length();
    dummy.position.copy(start).addScaledVector(delta,.5);
    dummy.quaternion.setFromUnitVectors(up,delta.normalize());
    dummy.scale.set(width,length,depth);dummy.updateMatrix();
    const key=geometry.uuid+material.uuid;
    if(!batches.has(key))batches.set(key,{geometry,material,transforms:[]});
    batches.get(key).transforms.push(dummy.matrix.clone());
  }
  for(const z of stations) {
    for(const side of [-1,1]){
      const x=side*(halfWidth-.42);
      member(box,enamel,[x,0,z],[x,4.62,z],.13,.53);
      for(const dz of [-.25,.25])member(box,steel,[x,0,z+dz],[x,4.62,z+dz],.43,.055);
      member(box,steel,[x,2.95,z],[x-side*1.35,bottom,z],.16,.19);
      member(box,enamel,[x-.35,.15,z],[x+.35,.15,z],.23,.74);
    }
    const left=-halfWidth+.38,right=halfWidth-.38;
    for(const y of [bottom,4.58])member(box,steel,[left,y,z],[right,y,z],.12,.28);
    const count=Math.ceil((right-left)/1.9);
    for(let i=0;i<count;i++){
      const x=left+(right-left)*i/count,next=left+(right-left)*(i+1)/count;
      member(box,enamel,[x,i%2?4.54:bottom+.04,z],[next,i%2?bottom+.04:4.54,z],.082,.10);
    }
  }
  const front=stations[0]+2.45,back=stations.at(-1)-2.45;
  for(let i=0;i<3;i++){
    const x=-halfWidth+.80+i*.37,y=3+i*.16;
    member(pipe,i===1?copper:steel,[x,y,front],[x,y,back],i===0?.22:.14);
    for(const z of stations)member(pipe,enamel,[x,y,z-.045],[x,y,z+.045],i===0?.31:.21);
  }
  for(const {geometry,material,transforms} of batches.values()){
    const mesh=new THREE.InstancedMesh(geometry,material,transforms.length);
    transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
}

function paintedCanvas(width,height,draw) {
  const c=document.createElement('canvas');c.width=width;c.height=height;
  draw(c.getContext('2d'));
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

function decal(group,map,x,z,width,depth,opacity=1,blend=THREE.NormalBlending,y=-.057) {
  const material=new THREE.MeshBasicMaterial({map,transparent:true,opacity,blending:blend,depthWrite:false});
  const mesh=new THREE.Mesh(floor,material);
  mesh.rotation.x=-Math.PI/2;mesh.scale.set(width,depth,1);mesh.position.set(x,y,z);
  group.add(mesh);return mesh;
}

function floorDressing(group) {
  const shadow=paintedCanvas(128,128,g=>{
    const grad=g.createRadialGradient(64,64,4,64,64,63);
    grad.addColorStop(0,'rgba(16,18,18,.86)');grad.addColorStop(.55,'rgba(19,21,21,.47)');
    grad.addColorStop(1,'rgba(21,23,23,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);
  });
  for(const [x,z,w,d] of [[10.8,14.5,4.7,2.35],[-7.2,8.8,6.4,1.9],[-7.2,15.2,6.4,1.9],
    [0,-57.3,9.6,9.6],[-8,-172,3.2,2.2],[13.2,-183,3.2,2.2],[-12.6,-48,2.7,3.5],[10.7,-63,2.7,3.5]]){
    decal(group,shadow,x,z,w,d,.86);
  }
  const day=paintedCanvas(512,512,g=>{
    g.filter='blur(8px)';
    const fade=g.createLinearGradient(0,0,0,512);
    fade.addColorStop(0,'rgba(157,202,230,.49)');fade.addColorStop(1,'rgba(175,214,237,0)');
    g.fillStyle=fade;
    for(let i=0;i<3;i++){
      const x=12+i*116;
      g.beginPath();g.moveTo(x,8);g.lineTo(x+103,8);g.lineTo(x+230,503);g.lineTo(x+127,503);g.fill();
    }
  });
  decal(group,day,-8.1,6.3,12.6,15.5,.82,THREE.AdditiveBlending,-.051);
  const sole=paintedCanvas(64,160,g=>{
    g.fillStyle='rgba(53,45,34,.68)';
    g.beginPath();g.ellipse(32,52,21,43,-.14,0,Math.PI*2);g.fill();
    g.beginPath();g.ellipse(33,119,15,26,.1,0,Math.PI*2);g.fill();
    g.globalCompositeOperation='destination-out';g.lineWidth=4;
    for(let i=0;i<13;i++){
      const y=12+i*11;g.beginPath();g.moveTo(6,y);g.lineTo(31,y+8);g.lineTo(56,y-1);g.stroke();
    }
    for(let i=0;i<800;i++)g.clearRect((i*3.13)%64,(i*i*.19)%160,1+i%3,2);
  });
  const prints=new THREE.InstancedMesh(floor.clone(),new THREE.MeshBasicMaterial({map:sole,transparent:true,opacity:.38,depthWrite:false}),13);
  const step=new THREE.Object3D();
  for(let i=0;i<13;i++){
    const side=i%2?1:-1;step.position.set(-11+i*.43, -.047,20-i*.34+side*.12);
    step.rotation.set(-Math.PI/2,0,-.96+side*.095);step.scale.set(.16,.33,1);
    step.updateMatrix();prints.setMatrixAt(i,step.matrix);
  }
  group.add(prints);
  const ring=paintedCanvas(768,768,g=>{
    g.strokeStyle='#d6aa55';g.lineWidth=8;g.setLineDash([84,23]);
    g.beginPath();g.arc(384,384,345,0,Math.PI*2);g.stroke();
    g.strokeStyle='#bad2ce';g.lineWidth=2;g.setLineDash([]);
    g.beginPath();g.arc(384,384,358,0,Math.PI*2);g.stroke();
    g.fillStyle='#d6ad6c';g.font='bold 21px monospace';g.textAlign='center';g.fillText('KEEP CLEAR',384,72);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<4300;i++)g.fillRect((i*197.31)%768,(i*193.79+i*i*.29)%768,2+(i%5),2);
  });
  decal(group,ring,0,-57.3,11,11,.72);
  const lane=paintedCanvas(512,1024,g=>{
    g.strokeStyle='#c8a15e';g.lineWidth=8;g.strokeRect(15,18,482,988);
    g.setLineDash([54,29]);g.lineWidth=3;g.strokeRect(29,34,454,956);
    g.fillStyle='#e2d8b1';g.font='bold 34px monospace';g.textAlign='center';g.fillText('KEEP CLEAR',256,91);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<6800;i++)g.fillRect((i*156.73)%512,(i*27.78+i*i*.34)%1024,2+(i%7),3);
  });
  for(const x of [-9.1,9.1])decal(group,lane,x,-173.5,10.2,35,.59);
}

function screenAndKeyboard(group,glow) {
  const terminal=new THREE.Group();terminal.position.set(10.55,1.01,14.14);terminal.rotation.y=-.19;group.add(terminal);
  function block(x,y,z,w,h,d,mat){
    const mesh=new THREE.Mesh(box,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
    terminal.add(mesh);mesh.receiveShadow=true;return mesh;
  }
  block(0,.07,0,.58,.14,.53,enamel);block(0,.45,-.04,.83,.63,.53,steel);
  block(0,.45,.245,.78,.57,.07,enamel);block(.295,.22,.289,.034,.014,.013,glow);
  const map=paintedCanvas(384,256,g=>{
    g.fillStyle='#061b1c';g.fillRect(0,0,384,256);g.fillStyle='#93c5b0';g.font='19px monospace';
    g.fillText('GATE 2 / LAST ENTRY',24,43);g.fillStyle='#416759';g.fillRect(24,57,334,2);
    g.fillStyle='#b8d7a8';g.font='bold 34px monospace';g.fillText('07:11:52',24,113);
    g.font='16px monospace';g.fillText('Credential     0426',24,158);g.fillText('Reader         ready',24,188);
    g.fillStyle='#00151433';for(let y=1;y<256;y+=4)g.fillRect(0,y,384,1);
  });
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.66,.44),new THREE.MeshBasicMaterial({map}));
  screen.position.set(0,.46,.283);terminal.add(screen);
  const keyboard=new THREE.Group();keyboard.position.set(.32,.045,.46);keyboard.rotation.y=-.13;terminal.add(keyboard);
  const base=new THREE.Mesh(new THREE.BoxGeometry(.60,.054,.21),enamel);keyboard.add(base);
  const keys=new THREE.InstancedMesh(new THREE.BoxGeometry(.035,.011,.031),steel,52);
  const matrix=new THREE.Matrix4();
  for(let i=0;i<52;i++){matrix.makeTranslation(-.251+(i%13)*.041,.033,-.069+Math.floor(i/13)*.043);keys.setMatrixAt(i,matrix)}
  keyboard.add(keys);
}

function loadingBays(group) {
  for(const [z,id] of [[-161,'03'],[-187.2,'04']]){
    const door=new THREE.Group();door.position.set(16.80,-.06,z);door.rotation.y=-Math.PI/2;group.add(door);
    const shell=new THREE.Mesh(new THREE.BoxGeometry(6.7,4.3,.13),enamel);shell.position.y=2.15;door.add(shell);
    const slats=new THREE.InstancedMesh(new THREE.BoxGeometry(6.35,.14,.105),steel,23);
    const dummy=new THREE.Object3D();
    for(let i=0;i<23;i++){dummy.position.set(0,.17+i*.17,.09);dummy.rotation.x=.23;dummy.updateMatrix();slats.setMatrixAt(i,dummy.matrix)}
    slats.receiveShadow=true;door.add(slats);
    const map=paintedCanvas(384,160,g=>{
      g.fillStyle='#1d292e';g.fillRect(0,0,384,160);g.fillStyle='#dfac63';g.fillRect(0,0,11,160);
      g.font='bold 86px sans-serif';g.fillText(id,25,113);g.fillStyle='#e5e0ce';g.font='bold 28px sans-serif';
      g.fillText('FREIGHT',171,77);g.font='18px monospace';g.fillText('LOADING BAY',171,107);
    });
    const number=new THREE.Mesh(new THREE.PlaneGeometry(2.55,1.06),new THREE.MeshBasicMaterial({map}));
    number.position.set(-1.23,2.6,.185);door.add(number);
  }
}

export function detailAnnex(world,scene) {
  const group=world.worldGroup,m=world.mats;
  for(const [width,stations,bottom] of [[15.4,[27,17,7,-.8],4.05],[6.1,[-5,-15,-26,-32],4.05],
    [16.1,[-37,-48,-60,-73],3.82],[16.8,[-155,-168,-180,-193],3.72],
    [11.9,[-201,-214,-227,-239],3.75],[14.8,[-246,-260,-277,-291],3.83]])framing(group,width,stations,bottom);
  for(const [x,front,back,material] of [[15.38,33.5,-1.7,m.dado],[6.18,-2.5,-33.5,m.dado],
    [16.17,-34.5,-79.4,m.masonry],[11.93,-199,-240.4,m.dado],[14.93,-242.6,-292.5,m.masonry]]){
    for(const side of [-1,1]){
      const strip=new THREE.Mesh(new THREE.PlaneGeometry(front-back,1.47),material);
      strip.position.set(side*(x-.05),.66,(front+back)/2);strip.rotation.y=-side*Math.PI/2;
      group.add(strip);metreUV(strip,3.1);strip.receiveShadow=true;
      const rail=new THREE.Mesh(new THREE.BoxGeometry(.09,.052,front-back),steel);
      rail.position.set(side*(x-.08),1.41,(front+back)/2);group.add(rail);
    }
  }
  function obstacle(x,z,halfX,halfZ,height){
    world.colliders.push({minX:x-halfX,maxX:x+halfX,minZ:z-halfZ,maxZ:z+halfZ,minY:0,maxY:height});
  }
  for(const [x,z,height,yaw] of [[-12.6,-48,1.65,.18],[10.7,-63,1.57,-.56],[4.4,-222,1.48,.21]]){
    placeProp(group,'compressor',x,-.075,z,[.97,height,2.45],yaw);obstacle(x,z,.83,1.30,height);
  }
  for(const [x,z,yaw] of [[-13.2,21,.05],[-8,-172,.48],[13.2,-183,-.4]]){
    placeProp(group,'trolley',x,-.075,z,[1.9,1.44,1.25],yaw);obstacle(x,z,1.05,.80,1.41);
  }
  for(const [x,z] of [[-14.9,-177],[14.9,-174],[-13.1,-266]]){
    placeProp(group,'rack',x,-.075,z,[2.8,3.55,1],Math.PI/2);
    for(const [i,y] of [[0,.11],[1,1.18],[2,2.26]])for(const dz of [-.70,.67]){
      placeProp(group,'case',x,y,z+dz,[1.19,.47,.73],Math.PI/2+i*.024);
    }
    obstacle(x,z,.53,1.42,3.55);
  }
  for(const [x,z,color] of [[-9.2,9,0xffc28b],[10.8,14.5,0xffc28b],[-8,-60.2,0xb4e5ee],[9.3,-215,0xa8ced1],[-9,-175,0xf1a05c],[10,-182,0xf1a05c]]){
    placeProp(group,'pendant',x,3.04,z,[.76,1.64,.76]);
    const bulb=new THREE.PointLight(color,18,11,2);bulb.position.set(x,3.04,z);scene.add(bulb);
  }
  floorDressing(group);screenAndKeyboard(group,m.cyanGlow);loadingBays(group);
}

/** Static shell pieces share a draw call within each section of a room.
 * The two sliding bulkheads stay independent so their animation and collision agree.
 * Furniture, interactables and actors retain their own groups.
 */
export function batchArchitecture(world) {
  const group=world.worldGroup, batches=new Map();
  const moving=new Set([world.lower.sluice,world.lower.exitGate,world.liftDoor]);
  for(const mesh of group.children) {
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.children.length || moving.has(mesh)) continue;
    if (Array.isArray(mesh.material) || mesh.material.transparent || !mesh.visible) continue;
    if (!['BoxGeometry','CylinderGeometry','PlaneGeometry'].includes(mesh.geometry.type)) continue;
    const sector=Math.floor(mesh.position.z/18);
    const key=[sector,mesh.material.uuid,mesh.castShadow,mesh.receiveShadow].join('/');
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(mesh);
  }
  for(const parts of batches.values()) {
    if(parts.length<3)continue;
    const geometries=parts.map(part=>{
      part.updateMatrix();
      return part.geometry.clone().applyMatrix4(part.matrix);
    });
    const geometry=mergeGeometries(geometries);
    for(const copy of geometries)copy.dispose();
    if(!geometry)continue;
    geometry.computeBoundingSphere();
    const first=parts[0],merged=new THREE.Mesh(geometry,first.material);
    merged.castShadow=first.castShadow;merged.receiveShadow=first.receiveShadow;
    group.remove(...parts);group.add(merged);
  }
}
