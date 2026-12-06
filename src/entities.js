import { parasiteHide, workFabric, contactShadow } from './graphics/CreatureSkin.js';
import * as THREE from 'three';
import { makeGoldSrcTexture, makeOrganicMaterial } from './graphics/GoldSrcSurface.js?v=art-2';

const flesh = makeOrganicMaterial('flesh', 0xb18a75);
const paleFlesh = makeOrganicMaterial('flesh', 0xc19b80);
const bone = makeOrganicMaterial('bone', 0xc2b18e);
const darkBone=new THREE.MeshStandardMaterial({color:0x534d43,roughness:.55});
const darkWet=new THREE.MeshStandardMaterial({color:0x312a25,roughness:.36});
const steel = new THREE.MeshLambertMaterial({ map: makeGoldSrcTexture('steel', 1, 1, 5), color: 0xa1a294 });
const wornSteel = new THREE.MeshLambertMaterial({ color: 0x868a7f });
const redPaint = new THREE.MeshLambertMaterial({ color: 0x763c2d });
const glove = new THREE.MeshLambertMaterial({ map: makeGoldSrcTexture('leather', 1, 1, 4), color: 0xc7b9a3 });
const sleeve = new THREE.MeshLambertMaterial({ map: makeGoldSrcTexture('cloth', 1, 1, 8), color: 0xc79862 });
const gunmetal = new THREE.MeshLambertMaterial({ map: makeGoldSrcTexture('steel', 1, 1, 13), color: 0x515b59 });
const blackMetal = new THREE.MeshLambertMaterial({ color: 0x202723 });
const pistolGrip = new THREE.MeshLambertMaterial({ map: makeGoldSrcTexture('rubber', 1, 1, 3), color: 0x555346 });

function addMesh(parent, geometry, mat, position, scale = null) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent, position, scale, mat, width = 9, height = 7) {
  return addMesh(parent, new THREE.SphereGeometry(1, Math.max(12,width), Math.max(9,height)), mat, position, scale);
}

function rod(parent, a, b, radius, mat, sides = 7, endRadius = radius) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const delta = end.clone().sub(start);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(endRadius, radius, delta.length(), sides), mat);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function lightViewmodel(camera, root) {
  camera.layers.enable(1);
  root.traverse(object => {
    if (!object.isMesh) return;
    object.layers.enable(1);
    object.castShadow=false;
  });
  const light = new THREE.PointLight(0xd3ddd9, .67, 3.1, 2);
  light.position.set(.12, .34, -1.05);
  light.layers.set(1);
  camera.add(light);
}

function curvedRib(parent, points, radius, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, radius, 5, false), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeClawedHand(parent, x, y, z, direction = -1) {
  sphere(parent, [x, y, z], [.13, .105, .15], flesh, 7, 6);
  for (let i = 0; i < 3; i++) {
    const spread = (i - 1) * .09;
    rod(parent, [x + spread, y - .01, z], [x + spread * 1.45, y - .08, z + direction * .22], .045, flesh, 6, .025);
    rod(parent, [x + spread * 1.45, y - .08, z + direction * .22], [x + spread * 1.6, y - .16, z + direction * .34], .026, darkBone, 5, .004);
  }
  rod(parent, [x - direction * .08, y, z], [x - direction * .19, y - .1, z + direction * .12], .045, flesh, 6, .025);
}

export function makeCrowbar(camera) {
  const root = new THREE.Group();
  root.position.set(.305, -.29, -.62);
  root.scale.setScalar(.85);
  root.rotation.set(-.10, -.18, -.13);
  camera.add(root);

  const enamel=new THREE.TextureLoader().load('assets/surfaces/enamel-color.webp');
  enamel.colorSpace=THREE.SRGBColorSpace;
  const shaftMat=new THREE.MeshStandardMaterial({map:enamel,color:0xb76f5e,roughness:.56,metalness:.43});
  const forged=new THREE.MeshStandardMaterial({color:0x646869,roughness:.36,metalness:.87});
  const darkMat=new THREE.MeshStandardMaterial({color:0x343b3c,roughness:.78,metalness:.23});
  const spine=new THREE.CatmullRomCurve3([
    [.12,-.33,.18],[.073,-.16,.07],[.015,.035,-.08],[-.052,.23,-.215],
    [-.096,.349,-.273],[-.142,.374,-.297],[-.19,.347,-.309],[-.216,.284,-.310]
  ].map(p=>new THREE.Vector3(...p)));
  const steps=48,section=8,positions=[],uvs=[],indices=[];
  const cross=new THREE.Vector3(),widthAxis=new THREE.Vector3();
  for(let i=0;i<=steps;i++){
    const t=i/steps,point=spine.getPointAt(t),tangent=spine.getTangentAt(t);
    cross.set(-tangent.y,tangent.x,0).normalize();widthAxis.crossVectors(tangent,cross).normalize();
    const bend=THREE.MathUtils.smoothstep(t,.70,1);
    for(let j=0;j<=section;j++){
      const angle=Math.PI*2*j/section+Math.PI/8;
      const p=point.clone().addScaledVector(cross,Math.cos(angle)*(.021-.014*bend))
        .addScaledVector(widthAxis,Math.sin(angle)*(.021+.019*bend));
      positions.push(p.x,p.y,p.z);uvs.push(j/section,t);
      if(i<steps && j<section){
        const a=i*(section+1)+j,b=a+section+1;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const paintEnd=34*section*6;
  geometry.addGroup(0,paintEnd,0);geometry.addGroup(paintEnd,indices.length-paintEnd,1);
  root.add(new THREE.Mesh(geometry,[shaftMat,forged]));
  for(const side of [-1,1]){
    const outline=new THREE.Shape();
    outline.moveTo(-.020,0);outline.lineTo(.013,0);outline.lineTo(.009,.056);outline.lineTo(-.007,.052);outline.closePath();
    const tip=new THREE.Mesh(new THREE.ExtrudeGeometry(outline,{depth:.006,bevelEnabled:true,bevelThickness:.001,bevelSize:.001,bevelSegments:1}),forged);
    tip.position.set(-.218,.286,-.309+side*.019);tip.rotation.set(0,Math.PI/2,Math.PI-.17);root.add(tip);
  }

  // Worn black grip bands below the hand.
  for (let i=0;i<3;i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(.023,.003,6,16), darkMat);
    band.position.set(.075-i*.012,-.19+i*.035,.105-i*.032);
    band.rotation.set(.48,0,.22); root.add(band);
  }

  // Sleeve, cuff and a closed work glove visibly wrapped around the shaft.
  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(.096,.34,6,16), sleeve);
  forearm.position.set(.12,-.17,.39);
  forearm.rotation.set(-.30,-.12,-.12);
  forearm.castShadow=true; root.add(forearm);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.112,.105,.095,9), gunmetal);
  cuff.position.set(.105,-.205,.205); cuff.rotation.set(-.30,0,-.12); root.add(cuff);
  sphere(root, [.035,-.095,.045], [.145,.115,.145], glove, 10, 7);
  // Four curled fingers cross the front of the handle; thumb clamps the side.
  for (let i=0;i<4;i++) {
    const x=-.075+i*.052;
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(.027,.095,3,7), glove);
    finger.position.set(x,-.065,.005+Math.abs(i-1.5)*.012);
    finger.rotation.set(-.45,0,(i-1.5)*.10);
    finger.castShadow=true; root.add(finger);
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(.027,10,7), glove);
    knuckle.position.set(x,-.025,-.018); knuckle.scale.set(1,.72,.65); root.add(knuckle);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(.035,.105,3,7), glove);
  thumb.position.set(.145,-.105,.035); thumb.rotation.set(-.7,0,-.72); root.add(thumb);

  // Viewmodel lighting is isolated from the world so the bar remains legible.
  lightViewmodel(camera, root);
  return { root, basePosition: root.position.clone(), baseRotation: root.rotation.clone(), swing: 0 };
}

export function makePistol(camera) {
  const root = new THREE.Group();
  root.position.set(.38, -.32, -.62);
  root.rotation.set(-.04, -.055, -.055);
  camera.add(root);

  const slide=new THREE.Group();root.add(slide);
  const finish=new THREE.MeshStandardMaterial({color:0x555d5d,roughness:.43,metalness:.78});
  const outline=new THREE.Shape();
  outline.moveTo(-.080,-.060);outline.lineTo(.080,-.060);outline.lineTo(.080,.034);
  outline.lineTo(.061,.067);outline.lineTo(-.061,.067);outline.lineTo(-.080,.034);outline.closePath();
  addMesh(slide,new THREE.ExtrudeGeometry(outline,{depth:.47,bevelEnabled:true,
    bevelThickness:.004,bevelSize:.004,bevelSegments:2}),finish,[0,.066,-.54]);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const flute=addMesh(slide,new THREE.BoxGeometry(.003,.060,.007),blackMetal,[side*.084,.073,-.16+i*.016]);
    flute.rotation.x=-.14;
  }
  addMesh(root,new THREE.BoxGeometry(.145,.076,.39),blackMetal,[0,-.013,-.27]);
  addMesh(root, new THREE.BoxGeometry(.155, .24, .18), pistolGrip, [0, -.135, -.12]).rotation.x = -.22;
  addMesh(root, new THREE.BoxGeometry(.16, .025, .19), blackMetal, [0, -.23, -.13]).rotation.x = -.22;

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.040, .040, .30, 20), blackMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, .066, -.415);
  barrel.castShadow = true;
  root.add(barrel);
  const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(.037, .006, 7, 24), wornSteel);
  muzzleRing.position.set(0, .066, -.567);
  root.add(muzzleRing);
  addMesh(slide,new THREE.BoxGeometry(.018,.022,.031),wornSteel,[0,.147,-.488]);
  for(const side of [-1,1])addMesh(slide,new THREE.BoxGeometry(.018,.022,.032),wornSteel,[side*.042,.147,-.106]);
  addMesh(slide,new THREE.BoxGeometry(.028,.015,.082),blackMetal,[.045,.130,-.326]);

  const trigger = new THREE.Mesh(new THREE.TorusGeometry(.074, .012, 5, 12, Math.PI), wornSteel);
  trigger.position.set(0, -.055, -.18);
  trigger.rotation.x = Math.PI / 2;
  root.add(trigger);
  rod(root, [0, -.045, -.12], [0, -.1, -.19], .012, wornSteel, 5);
  for (let y = -.18; y < -.04; y += .045) addMesh(root, new THREE.BoxGeometry(.115, .012, .012), blackMetal, [0, y, -.025]);

  const sleeveMesh = new THREE.Mesh(new THREE.CapsuleGeometry(.105, .27, 3, 8), sleeve);
  sleeveMesh.position.set(.015, -.15, .23);
  sleeveMesh.rotation.set(-.38, 0, -.03);
  root.add(sleeveMesh);
  sphere(root, [.015, -.075, .015], [.145, .12, .16], glove, 8, 6);
  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(.025, .11, 2, 6), glove);
    finger.position.set(-.09 + i * .06, -.02, -.075 + Math.abs(i - 1.5) * .022);
    finger.rotation.x = -.62;
    root.add(finger);
  }

  const muzzle = new THREE.PointLight(0xffbd75, 0, 2.6);
  muzzle.position.set(0, .066, -.58);
  root.add(muzzle);
  lightViewmodel(camera, root);
  return { root, basePosition: root.position.clone(), baseRotation: root.rotation.clone(), muzzle, slide, recoil: 0 };
}

const crabHide=parasiteHide(0xc8aa8a);
const workShirt=workFabric(0x707c79),trousers=workFabric(0x41494f);
const mantle=new THREE.SphereGeometry(1,32,22);
const hideVertices=mantle.attributes.position;
for(let i=0;i<hideVertices.count;i++){
  const x=hideVertices.getX(i),y=hideVertices.getY(i),z=hideVertices.getZ(i);
  const flank=1-.16*Math.max(0,z)+.035*Math.cos(z*10)*Math.max(0,y);
  hideVertices.setXYZ(i,x*.46*flank,.30*y+.044*(1-z*z)-.05*z+.011*Math.cos(x*13+z*4)*Math.max(0,y),z*.51);
}
mantle.computeVertexNormals();
function addHeadcrabBody(parent,size,attached=false){
  const rig=new THREE.Group();rig.scale.setScalar(size);parent.add(rig);
  addMesh(rig,mantle,crabHide,[0,.39,.02]);
  for(const side of [-1,1]){
    curvedRib(rig,[[side*.27,.54,-.27],[side*.40,.48,-.10],[side*.43,.39,.09],[side*.35,.34,.23]],.014,crabHide);
  }
  sphere(rig,[0,.25,-.28],[.28,.19,.25],paleFlesh,16,12);
  sphere(rig,[0,.17,-.13],[.23,.058,.24],darkWet,16,10);
  const legs=[];
  for(const side of [-1,1])for(const front of [true,false]){
    const leg=new THREE.Group();leg.position.set(side*.29,.39,front?-.24:.27);
    rig.add(leg);legs.push(leg);
    const knee=attached?[side*.12,-.06,front?-.18:.08]:[side*(front?.22:.16),.14,front?-.23:.14];
    const toe=attached?[side*-.042,-.43,front?-.24:.15]:[side*(front?.39:.24),-.34,front?-.44:.32];
    rod(leg,[0,0,0],knee,front?.088:.083,crabHide,10,.065);
    rod(leg,knee,toe,.064,darkBone,10,.018);
    rod(leg,toe,[toe[0]+side*.035,toe[1]-.055,toe[2]-.06],.025,bone,8,.002);
  }
  return {rig,legs};
}

// A continuous open jacket wraps the shoulders and overlaps the trousers. The
// width of the opening changes between its collar, missing buttons and hem.
function workersJacket(root){
  const sections=[[.68,.30,.243,.18],[.77,.325,.267,.21],[1.02,.345,.282,.39],
    [1.22,.375,.303,.44],[1.46,.394,.267,.34],[1.54,.331,.222,.29],[1.59,.138,.119,.44]];
  const position=[],uv=[],indices=[];
  for(let row=0;row<sections.length;row++){
    const [y,rx,rz,seam]=sections[row];
    for(let i=0;i<=36;i++){
      const u=i/36,a=seam+u*(2*Math.PI-2*seam),fold=.010*Math.cos(8*a+row*.43);
      position.push(Math.sin(a)*(rx+fold),y+(row===0?.025*Math.sin(a*4+.4):0),-.023-Math.cos(a)*(rz+fold));
      uv.push(u,(y-.68)/.91);
      if(row&&i){const k=row*37+i;indices.push(k-38,k-1,k,k-38,k,k-37)}
    }
  }
  const geo=new THREE.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const cloth=workShirt.clone();cloth.side=THREE.DoubleSide;
  addMesh(root,geo,cloth,[0,0,0]);
  const pocket=addMesh(root,new THREE.BoxGeometry(.115,.118,.016),cloth,[.206,1.30,-.269]);
  pocket.rotation.y=-.42;
  for(const side of [-1,1]){
    curvedRib(root,[[side*.086,1.58,-.12],[side*.149,1.51,-.24],[side*.121,1.36,-.31]],.024,cloth);
  }
  for(const y of [.81,1.04,1.20])sphere(root,[.118,y,-.291],[.010,.010,.008],darkBone,8,6);
}
export function makeHeadcrabZombie(scene, x, z) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  scene.add(root);

  // An emaciated human-shaped specimen: stretched forearms, exposed ribs and a split jaw.
  const torso = sphere(root, [0, 1.16, .02], [.328, .52, .267], flesh, 10, 8);
  sphere(root, [0, .74, .06], [.31, .36, .29], paleFlesh, 9, 7);
  sphere(root, [0, 1.46, .1], [.35, .35, .28], flesh, 9, 7);
  sphere(root,[0,.72,.035],[.273,.175,.209],trousers,14,10);

  // Broken clavicle and a cage of narrow, dirty ribs, silhouetted against the chest.
  rod(root, [-.33, 1.51, -.02], [0, 1.57, -.12], .055, bone, 6);
  rod(root, [0, 1.57, -.12], [.33, 1.51, -.02], .055, bone, 6);
  for (let side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = 1.37 - i * .16;
    curvedRib(root, [
      [side * .06, y + .05, -.285],
      [side * .22, y + .04, -.315],
      [side * .35, y - .05, -.22],
      [side * .29, y - .12, -.12]
    ], .026, i === 2 ? darkBone : bone);
  }
  for (let i = 0; i < 6; i++) {
    sphere(root, [0, .74 + i * .16, .315], [.055, .06, .075], darkBone, 6, 5);
  }

  // A pale headcrab folds its front legs over the host's missing face.
  sphere(root,[0,1.61,-.04],[.124,.19,.118],paleFlesh,14,12);
  sphere(root,[.009,1.74,-.08],[.147,.169,.149],paleFlesh,16,12);
  const skull=new THREE.Group();skull.position.set(.008,1.56,-.11);skull.rotation.z=.08;root.add(skull);
  addHeadcrabBody(skull,.68,true);
  workersJacket(root);

  const armPivots = [];
  const legPivots = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * .34, 1.46, .01);
    root.add(shoulder);
    sphere(shoulder, [0, -.04, 0], [.19, .19, .19], workShirt, 8, 6);
    rod(shoulder, [0, -.04, 0], [side * .17, -.36, -.05], .145, workShirt, 7, .11);
    sphere(shoulder, [side * .17, -.36, -.05], [.12, .12, .13], paleFlesh, 7, 5);
    rod(shoulder, [side * .17, -.36, -.05], [side * .21, -.86, -.27], .105, flesh, 7, .065);
    makeClawedHand(shoulder, side * .21, -.91, -.28, -1);
    armPivots.push({ pivot: shoulder, side });

    const hip = new THREE.Group();
    hip.position.set(side * .19, .72, .08);
    root.add(hip);
    rod(hip, [0, 0, 0], [side * .08, -.31, .06], .15, trousers, 7, .11);
    sphere(hip, [side * .08, -.31, .06], [.12, .12, .14], darkBone, 7, 5);
    rod(hip, [side * .08, -.31, .06], [side * .11, -.62, -.13], .11, trousers, 7, .075);
    sphere(hip,[side*.11,-.62,-.13],[.12,.10,.20],blackMetal,14,9);
    rod(hip,[side*.11,-.55,-.06],[side*.11,-.44,-.05],.089,blackMetal,12);
    legPivots.push({ pivot: hip, side });
  }

  // Irregular dorsal growths break the outline; these are not decorative glowing spikes.
  for (let i = 0; i < 5; i++) {
    const xPos = (i - 2) * .105;
    rod(root, [xPos, 1.08 + Math.sin(i) * .2, .25], [xPos + .035, 1.24 + Math.sin(i * 1.7) * .18, .52], .06, darkBone, 5, .012);
  }
  const shadow=contactShadow(root,1.3,1.04);
  const enemy = {
    root,health:5,alive:true,attackCooldown:.8,speed:2.45,phase:Math.random()*4,
    growlClock:2+Math.random()*4,kind:'stalker',
    fall(progress,side){
      const tilt=THREE.MathUtils.smoothstep(progress,0,.84),sink=THREE.MathUtils.smoothstep(progress,.08,1);
      const angle=tilt*side;
      root.rotation.z=angle*1.52;root.position.y=.28*sink;
      legPivots.forEach(({pivot,side:leg})=>{pivot.rotation.x=sink*(leg===side?.68:-.32)});
      armPivots.forEach(({pivot,side:arm})=>{pivot.rotation.x=-.26-sink*.27;pivot.rotation.z=arm*(.08+sink*.24)});
      skull.rotation.x=.21*sink;shadow(0,angle);
    },
    animate(time,stride,travel,pose,flinch){
      const step=Math.sin(stride);
      armPivots.forEach(({pivot,side})=>{
        pivot.rotation.x=-.14+side*step*.32*travel-pose*.85+flinch*.2;
        pivot.rotation.z=side*(.10+.035*Math.sin(time*1.7)+pose*.12);
      });
      legPivots.forEach(({pivot,side})=>{pivot.rotation.x=-side*step*.34*travel});
      skull.rotation.set(.03*Math.sin(time*2.7)+pose*.16-flinch*.20,.055*Math.sin(time*.82),step*.036*travel);
      torso.rotation.z=step*.045*travel;shadow(0);
    }
  };
  root.traverse(object => { if (object.isMesh) object.userData.enemy = enemy; });
  return enemy;
}

export function makeHeadcrab(scene, x, z) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  scene.add(root);

  const {rig,legs}=addHeadcrabBody(root,1),shadow=contactShadow(root,1.55,1.47);
  const enemy = {
    root,health:4,alive:true,attackCooldown:1.1,speed:3.1,damage:12,
    kind:'crawler',phase:Math.random()*4,growlClock:1.5+Math.random()*3,
    fall(progress,side){
      const fold=THREE.MathUtils.smoothstep(progress,0,.85);
      rig.position.y=-.12*fold;rig.rotation.z=side*fold*.92;
      legs.forEach((leg,i)=>{leg.rotation.z=(i<2?1:-1)*fold*.90;leg.rotation.x=fold*(i%2?.28:-.24)});
      shadow(root.position.y);
    },
    animate(time,stride,travel,pose,flinch){
      const height=root.position.y;
      rig.position.y=-.115*pose+.013*Math.sin(time*3.1);
      rig.rotation.x=.22*pose-height*.18-flinch*.18;
      legs.forEach((leg,i)=>{
        const gait=Math.sin(stride+(i===1||i===2?Math.PI:0));
        leg.rotation.x=gait*.23*travel+(i%2?.25:-.35)*pose;
        leg.rotation.z=(i<2?-1:1)*(.18*pose-height*.13);
      });
      shadow(height);
    }
  };
  root.traverse(object => { if (object.isMesh) object.userData.enemy = enemy; });
  return enemy;
}
