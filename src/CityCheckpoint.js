import { rubbedMetal } from './graphics/Patina.js';
import { looseProp, freightCrate } from './graphics/FreightProps.js?v=crossing-1';
import * as THREE from 'three';
import { makeGoldSrcTexture } from './graphics/GoldSrcSurface.js?v=art-2';

const steel=new THREE.MeshStandardMaterial({color:0x6a6e6c,roughness:.55,metalness:.68});
const dark=new THREE.MeshStandardMaterial({color:0x292d2c,roughness:.72,metalness:.27});
const copper=new THREE.MeshStandardMaterial({color:0x845d43,roughness:.53,metalness:.73});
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

export function gravityViewmodel(camera,materials){
  const shell=steel.clone();shell.map=materials.steel.map;shell.color.setHex(0x9a9e99);shell.roughnessMap=materials.steel.roughnessMap;
  shell.normalMap=materials.steel.normalMap;shell.normalScale.set(.27,.27);
  const woundCopper=copper.clone();woundCopper.roughnessMap=materials.steel.roughnessMap;
  const core=orange.clone();core.emissiveIntensity=.9;
  const tips=orange.clone();tips.emissiveIntensity=.7;
  const root=new THREE.Group();root.name='Zero Point Energy Field Manipulator';camera.add(root);
  root.position.set(.355,-.444,-.77);root.rotation.set(-.31,.24,-.14);
  const chamber=(z,r,length,mat)=>{
    const part=mesh(root,new THREE.CylinderGeometry(r,r,length,24),mat,0,0,z);
    part.rotation.x=Math.PI/2;return part;
  };
  chamber(.13,.129,.26,dark);chamber(-.04,.134,.18,woundCopper);chamber(-.18,.107,.18,core);
  for(const z of [-.30,-.25,-.20,-.15,-.10,.02,.22])chamber(z,.143,.018,shell);
  const winding=[];
  for(let i=0;i<=120;i++){
    const t=i/120,a=t*Math.PI*14;
    winding.push(new THREE.Vector3(.137*Math.cos(a),.137*Math.sin(a),.012-.107*t));
  }
  mesh(root,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(winding),144,.004,5,false),woundCopper,0,0,0);
  block(root,0,-.12,.13,.14,.12,.19,dark).rotation.x=.20;
  const glove=new THREE.MeshStandardMaterial({map:makeGoldSrcTexture('leather',1,1,4),color:0xab9987,roughness:.88});
  const housing=new THREE.MeshStandardMaterial({map:materials.steel.map,normalMap:materials.steel.normalMap,
    normalScale:new THREE.Vector2(.29,.29),color:0xafa290,roughnessMap:materials.steel.roughnessMap,roughness:.72,metalness:.32});
  for(const m of [steel,dark,copper,shell,woundCopper,housing])rubbedMetal(m);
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
  // The rear plate faces the operator. Its single instrument measures the load on the coil.
  chamber(.253,.132,.022,shell);
  mesh(root,new THREE.TorusGeometry(.117,.006,8,36),dark,0,0,.266);
  const dialCase=mesh(root,new THREE.CylinderGeometry(.069,.075,.015,32),woundCopper,-.018,.027,.275);
  dialCase.rotation.x=Math.PI/2;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const g=canvas.getContext('2d');g.translate(128,128);
  const paper=g.createRadialGradient(0,0,20,0,0,130);
  paper.addColorStop(0,'#e1d7ad');paper.addColorStop(.83,'#d7cba3');paper.addColorStop(1,'#96896a');
  g.fillStyle=paper;g.fillRect(-128,-128,256,256);
  const gaugeAngle=value=>2.79-value*2.39;
  g.strokeStyle='#9b4a30';g.lineWidth=7;g.beginPath();g.arc(0,0,94,-gaugeAngle(.78),-gaugeAngle(1));g.stroke();
  g.lineWidth=2;g.fillStyle=g.strokeStyle='#37362b';g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<=24;i++){
    const a=gaugeAngle(i/24),dx=Math.cos(a),dy=-Math.sin(a),major=i%4===0;
    g.beginPath();g.moveTo(100*dx,100*dy);g.lineTo((major?79:90)*dx,(major?79:90)*dy);g.stroke();
    if(major){g.font='17px monospace';g.fillText(String(i/4),dx*66,dy*66)}
  }
  g.font='bold 15px sans-serif';g.fillText('FIELD LOAD',0,40);
  const dialMap=new THREE.CanvasTexture(canvas);dialMap.colorSpace=THREE.SRGBColorSpace;
  const dial=mesh(root,new THREE.CircleGeometry(.060,36),new THREE.MeshStandardMaterial({
    map:dialMap,roughness:.54,emissive:0x362b18,emissiveIntensity:.23
  }),-.018,.027,.284);
  const needle=block(dial,0,0,.0018,.053,.0037,.001,dark);
  needle.geometry.translate(.017,0,0);needle.rotation.z=2.8;
  mesh(dial,new THREE.CircleGeometry(.006,14),woundCopper,0,0,.0027);
  for(const a of [.39,2.38,4.24,5.08]){
    const x=.104*Math.cos(a),y=.104*Math.sin(a);
    const bolt=mesh(root,new THREE.CylinderGeometry(.010,.012,.007,6),shell,x,y,.270);
    bolt.rotation.x=Math.PI/2;
    const slot=block(root,x,y,.274,.012,.002,.001,dark);slot.rotation.z=a*.7;
  }
  for(const x of [-.04,-.020,0,.02,.04])block(root,x,-.074,.271,.010,.030,.003,dark);
  const prongs=new THREE.Group(),emitters=[];root.add(prongs);
  for(let i=0;i<3;i++){
    const fork=new THREE.Group();fork.rotation.z=i*Math.PI*2/3+.28;prongs.add(fork);
    tube(fork,[[.09,0,-.03],[.18,0,-.17],[.25,0,-.32],[.255,0,-.49],[.177,0,-.64]],.024,steel);
    const jaw=block(fork,.219,0,-.568,.049,.043,.165,dark);jaw.rotation.y=.47;
    const hinge=mesh(fork,new THREE.CylinderGeometry(.040,.040,.050,12),copper,.25,0,-.46);
    hinge.rotation.x=Math.PI/2;
    tube(fork,[[.11,.025,-.03],[.144,.035,-.15],[.19,.025,-.29]],.011,copper);
    emitters.push(mesh(fork,new THREE.SphereGeometry(.029,12,8),tips,.178,0,-.64));
  }
  tube(root,[[-.10,.05,.22],[-.16,.11,.08],[-.13,.14,-.13],[-.09,.09,-.24]],.012,copper);
  root.traverse(part=>{if(part.isMesh)part.layers.enable(1)});
  const segments=9,wire=new THREE.BufferGeometry();
  const coords=new THREE.Float32BufferAttribute(new Float32Array(emitters.length*segments*6),3);
  coords.setUsage(THREE.DynamicDrawUsage);wire.setAttribute('position',coords);
  const arcs=new THREE.LineSegments(wire,new THREE.LineBasicMaterial({
    color:0xffae65,transparent:true,opacity:.58,depthWrite:false,blending:THREE.AdditiveBlending
  }));
  arcs.frustumCulled=false;arcs.visible=false;root.add(arcs);
  const tip=new THREE.Vector3(),end=new THREE.Vector3(),sample=new THREE.Vector3();
  let kick=0,load=0,lift=0,previousYaw=camera.rotation.y,sway=0;
  return {root,fire(){kick=1},update(dt,t,held,bob){
    const yaw=camera.rotation.y-previousYaw;previousYaw=camera.rotation.y;
    if(!root.visible){arcs.visible=false;load=0;kick=0;sway=0;lift=0;return}
    const smooth=1-Math.exp(-dt*12);
    sway+=smooth*(THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw))/Math.max(.001,dt),-2,2)-sway);
    load+=smooth*((held?Math.min(1,.4+.38*held.mass):0)-load);
    kick=Math.max(0,kick-dt*4);
    // Lower the instrument while walking. Bring the dial up into view under load.
    lift=THREE.MathUtils.damp(lift,held||kick>0?1:0,held||kick>0?14:4,dt);
    root.position.set(.355-sway*.009,-.444+.192*lift+bob*.33-load*.008,-.77+kick*.08+.055*lift);
    root.rotation.set(-.31+.35*lift,.24,-.14+.09*lift-sway*.027);
    needle.rotation.z=2.8-2.36*load-.22*kick;
    core.emissiveIntensity=.75+load*.85+kick*.65;
    tips.emissiveIntensity=.6+load*1.6;
    prongs.scale.setScalar(1+load*.12+kick*.055);
    prongs.rotation.z=.017*Math.sin(t*(held?9:2));
    arcs.visible=!!held;if(!held)return;
    held.root.getWorldPosition(end);end.y+=held.height*.52;root.worldToLocal(end);
    let at=0;
    for(let i=0;i<emitters.length;i++){
      emitters[i].getWorldPosition(tip);root.worldToLocal(tip);
      for(let j=0;j<=segments;j++){
        const f=j/segments,amp=.038*Math.sin(f*Math.PI);
        sample.lerpVectors(tip,end,f);
        sample.x+=amp*Math.sin(i*2.7+j*.97-t*11);
        sample.y+=amp*Math.cos(i*2.1+j*1.11+t*9);
        if(j>0)coords.setXYZ(at++,sample.x,sample.y,sample.z);
        if(j<segments)coords.setXYZ(at++,sample.x,sample.y,sample.z);
      }
    }
    coords.needsUpdate=true;
  }};
}

function patrolScanner(world){
  const hall=world.worldGroup;
  const rig=new THREE.Group();rig.name='City Scanner';rig.rotation.order='YXZ';hall.add(rig);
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
  const lensRing=mesh(rig,new THREE.TorusGeometry(.098,.012,8,24),copper,0,.03,.426);
  const flashBulb=mesh(rig,new THREE.CircleGeometry(.051,16),new THREE.MeshStandardMaterial({
    color:0xb8c3c0,emissive:0xffe6c6,emissiveIntensity:0,roughness:.22,metalness:.35
  }),-.19,.07,.372);
  const sight=new THREE.Ray(),bounds=new THREE.Box3(),hit=new THREE.Vector3(),face=new THREE.Vector3();
  const calmFlash=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let disabled=0,focus=0,retreat=0,flash=0;
  function canSee(distance){
    if(distance>9.6)return false;
    sight.origin.copy(rig.position);sight.direction.subVectors(face,rig.position).normalize();
    return !world.colliders.some(c=>{
      bounds.min.set(c.minX,c.minY,c.minZ);bounds.max.set(c.maxX,c.maxY,c.maxZ);
      return sight.intersectBox(bounds,hit)&&hit.distanceToSquared(rig.position)<distance*distance;
    });
  }
  return {rig,blind(){disabled=3.2;focus=0;flash=0},update(dt,t,feet,eyeHeight=1.53){
    disabled=Math.max(0,disabled-dt);retreat=Math.max(0,retreat-dt);flash=Math.max(0,flash-dt);
    rig.visible=feet.z>-9;
    if(!rig.visible){focus=0;return false}
    const away=Math.sin(Math.PI*retreat/8);
    rig.position.set(-1.6+Math.sin(t*.23)*2.65-away*3.1,2.52+.17*Math.sin(t*1.6)+away*.86,9.2+Math.cos(t*.17)*1.4-away*3.3);
    face.copy(feet);face.y+=eyeHeight;
    const distance=face.distanceTo(rig.position);
    const watching=!disabled&&!retreat&&canSee(distance);
    const heading=watching?Math.atan2(face.x-rig.position.x,face.z-rig.position.z):.55+1.25*Math.sin(t*.53);
    const turn=Math.atan2(Math.sin(heading-rig.rotation.y),Math.cos(heading-rig.rotation.y));
    rig.rotation.y+=turn*(1-Math.exp(-dt*4));
    const pitch=disabled?.46:watching?Math.asin((rig.position.y-face.y)/Math.max(.001,distance)):.06*Math.sin(t*1.4);
    rig.rotation.x=THREE.MathUtils.damp(rig.rotation.x,pitch,5,dt);
    rig.rotation.z=.075*Math.sin(t*1.1)+away*.15;
    focus=watching&&Math.abs(turn)<.22?Math.min(1,focus+dt/.95):Math.max(0,focus-3*dt);
    const captured=focus>=1;
    if(captured){retreat=8;flash=.21;focus=0}
    eye.visible=disabled===0;lensRing.scale.setScalar(1-focus*.27);
    eye.position.z=.44+.028*focus;
    const exposure=calmFlash?0:flash/.21;
    flashBulb.material.emissiveIntensity=exposure*2.7;
    lamp.intensity=disabled?0:2.1+focus*3.8+exposure*12;
    return captured;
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
  const seal={surface:'field',minX:-6.2,maxX:6.2,minZ:-13.15,maxZ:-12.85,minY:0,maxY:4.8};
  world.colliders.push(seal);
  const stand=new THREE.Group();stand.position.set(4.6,0,-10.65);hall.add(stand);
  block(stand,0,.72,0,.30,1.5,.32,dark);block(stand,0,1.42,0,.80,.62,.46,steel);
  tube(stand,[[.1,1.36,-.2],[.6,.15,-.72],[.97,.10,-1.7],[1.35,1.04,-2.27]],.054,dark);
  const cell=new THREE.Group();cell.position.set(4.6,1.14,-10.20);
  block(cell,0,.27,0,.38,.53,.26,copper);
  for(const x of [-.14,0,.14])block(cell,x,.29,.145,.041,.37,.025,orange);
  for(const y of [.04,.52])block(cell,0,y,0,.47,.075,.34,dark);
  const plug=looseProp(world,cell,.25,.58,'cell',.72);plug.anchored=true;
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
  for(const [x,z] of [[-2.8,18],[3.3,-7],[-4.8,-42]])freightCrate(world,x,z);
  const scanner=patrolScanner(world);
  const field={screen,plug,scanner,active:true,disable(){
    if(!field.active)return;
    field.active=false;screen.visible=false;seal.minY=7;seal.maxY=8;plug.anchored=false;
  }};
  return field;
}
