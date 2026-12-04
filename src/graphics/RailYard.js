import * as THREE from 'three';
import { metreUV } from './IndustrialSurfaces.js';

const paneStart=3, paneEnd=25;

// Use one instanced draw per repeated shape and finish, including on the moving wagons.
function batch(parent,geometry,material,transforms){
  const mesh=new THREE.InstancedMesh(geometry,material,transforms.length);
  const object=new THREE.Object3D();
  transforms.forEach(([x,y,z,sx,sy,sz,rx=0,ry=0,rz=0],i)=>{
    object.position.set(x,y,z);object.scale.set(sx,sy,sz);object.rotation.set(rx,ry,rz);
    object.updateMatrix();mesh.setMatrixAt(i,object.matrix);
  });
  mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

function glassMap(){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const g=c.getContext('2d');
  let state=7243;
  const random=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296};
  for(let i=0;i<520;i++){
    const x=random()*512,y=random()*256,r=.38+random()**3*1.6;
    g.fillStyle='rgba(16,31,42,.49)';
    g.beginPath();g.ellipse(x,y,r,.95+r,0,0,Math.PI*2);g.fill();
    g.fillStyle='rgba(214,238,240,.68)';g.fillRect(x+.1,y-r*.63,Math.max(.5,r*.76),.75);
    if(i%11===0){
      const h=3+random()*21,grad=g.createLinearGradient(0,y-h,0,y);
      grad.addColorStop(0,'rgba(182,211,219,0)');grad.addColorStop(1,'rgba(182,211,219,.28)');
      g.fillStyle=grad;g.fillRect(x,y-h,.7,h);
    }
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;map.repeat.x=4;return map;
}

export function buildRailYard(world,scene){
  const yard=new THREE.Group();yard.name='west-siding';scene.add(yard);
  const cube=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,32);
  const steel=new THREE.MeshStandardMaterial({color:0x506671,roughness:.5,metalness:.55});
  const rubber=new THREE.MeshStandardMaterial({color:0x242c2d,roughness:.86});
  const paint=new THREE.MeshStandardMaterial({vertexColors:true,normalMap:world.mats.steel.normalMap,
    normalScale:new THREE.Vector2(.36,.36),roughnessMap:world.mats.steel.roughnessMap,roughness:.73,metalness:.30});
  const lit=new THREE.MeshBasicMaterial({color:0xffcc88});
  const bars=[],rails=[],sleepers=[],posts=[],bulbs=[];
  for(let z=paneStart;z<=paneEnd+.1;z+=2.75)bars.push([-15.40,2.52,z,.23,2.75,.075]);
  for(const y of [1.32,3.14,3.92])bars.push([-15.40,y,14,.26,.085,22.1]);
  batch(yard,cube,steel,bars);
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(22,2.58),new THREE.MeshBasicMaterial({
    map:glassMap(),transparent:true,opacity:.68,depthWrite:false,side:THREE.DoubleSide
  }));
  pane.rotation.y=Math.PI/2;pane.position.set(-15.53,2.62,14);yard.add(pane);

  const ballast=new THREE.Mesh(new THREE.PlaneGeometry(29,105),world.mats.tile);
  ballast.rotation.x=-Math.PI/2;ballast.position.set(-29,-1.34,12);yard.add(ballast);metreUV(ballast,4);
  for(const x of [-21.2,-28.5]){
    for(const side of [-.76,.76])rails.push([x+side,-1.19,12,.10,.14,99]);
    for(let z=-36;z<=60;z+=1.1)sleepers.push([x,-1.26,z,2.5,.10,.24]);
  }
  for(const z of [-17,5,27,49]){
    posts.push([-25.3,1.63,z,.13,5.9,.13],[-24.6,4.52,z,1.5,.13,.14]);
    bulbs.push([-23.97,4.40,z,.66,.095,.34]);
  }
  batch(yard,cube,steel,[...rails,...posts]);batch(yard,cube,rubber,sleepers);batch(yard,cube,lit,bulbs);
  const skyline=new THREE.TextureLoader().load('aikakatkos/assets/city17.webp');
  skyline.colorSpace=THREE.SRGBColorSpace;
  skyline.repeat.y=(1672/941)/(140/32);skyline.offset.y=.34;
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(140,32),new THREE.MeshBasicMaterial({map:skyline,color:0x9caebd}));
  sky.rotation.y=Math.PI/2;sky.position.set(-39,9,13);yard.add(sky);

  const wagons=new THREE.Group();yard.add(wagons);
  const c=document.createElement('canvas');c.width=512;c.height=144;
  const g=c.getContext('2d');g.fillStyle='#d5cfb2';g.font='bold 54px monospace';
  g.fillText('C17   TANK 04',8,57);g.fillRect(8,69,443,3);
  g.font='24px monospace';g.fillText('NOVA PROSPEKT   /   19.8 T',9,110);
  const lettering=new THREE.CanvasTexture(c);lettering.colorSpace=THREE.SRGBColorSpace;
  const stencil=new THREE.MeshBasicMaterial({map:lettering,transparent:true,opacity:.83,depthWrite:false});
  const markings=[];
  const shell=[],ends=[],rims=[],frames=[],wheels=[],walkway=[],steps=[];
  for(let i=0;i<8;i++){
    const z=(i-3)*9.4;
    shell.push([0,1.29,z,2.68,6.20,2.68,Math.PI/2]);
    for(const sign of [-1,1]){
      ends.push([0,1.29,z+sign*3.1,1.34,1.34,.64]);
      for(const az of [.59,-.59])wheels.push([0,-.52,z+sign*2.35+az,.84,2.04,.84,0,0,Math.PI/2]);
      rims.push([0,1.29,z+sign*2.32,2.72,.085,2.72,Math.PI/2]);
    }
    markings.push([1.345,1.52,z+.85,1.82,.52,1,0,Math.PI/2]);
    frames.push([0,-.10,z,1.93,.27,8.35],[0,-.19,z+4.32,.35,.20,.70]);
    walkway.push([.63,2.56,z,.55,.09,4.4],[0,2.68,z,.82,.16,.74]);
    for(const dz of [-.22,.22])walkway.push([1.37,1.33,z+dz,.052,2.7,.052]);
    for(let n=0;n<9;n++)steps.push([1.38,.13+n*.29,z,.055,.038,.44]);
  }
  batch(wagons,new THREE.PlaneGeometry(1,1),stencil,markings);
  // Soot and brake dust accumulate on the underside of each painted tank.
  function weatherTank(geometry,vertical,scale){
    const points=geometry.attributes.position,colors=[];
    const top=new THREE.Color(0x9bb6af),under=new THREE.Color(0x50443d),color=new THREE.Color();
    for(let i=0;i<points.count;i++){
      const h=vertical==='y'?points.getY(i):-points.getZ(i);
      color.copy(under).lerp(top,THREE.MathUtils.smoothstep(h*scale,-.85,.58));
      colors.push(color.r,color.g,color.b);
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return geometry;
  }
  batch(wagons,weatherTank(cylinder.clone(),'z',2),paint,shell);
  batch(wagons,weatherTank(new THREE.SphereGeometry(1,24,16),'y',1),paint,ends);
  batch(wagons,cylinder,steel,rims);batch(wagons,cube,rubber,frames);batch(wagons,cylinder,rubber,wheels);
  batch(wagons,cube,steel,[...walkway,...steps]);wagons.position.x=-21.2;

  const drops=[],startHeights=[];
  for(let i=0;i<360;i++){
    const x=-16.1-((i*7.319)%13),y=((i*3.163)%9)-1.4,z=-9+((i*11.37)%48);
    drops.push(x,y,z,x-.055,y+.28,z+.04);startHeights.push(y,y);
  }
  const rainGeometry=new THREE.BufferGeometry();
  rainGeometry.setAttribute('position',new THREE.Float32BufferAttribute(drops,3));
  rainGeometry.setAttribute('dropHeight',new THREE.Float32BufferAttribute(startHeights,1));
  const rainTime={value:0};
  const rainMaterial=new THREE.LineBasicMaterial({color:0xafcbd3,transparent:true,opacity:.28,depthWrite:false});
  rainMaterial.onBeforeCompile=shader=>{
    shader.uniforms.rainTime=rainTime;
    shader.vertexShader='uniform float rainTime;\nattribute float dropHeight;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.y += mod(dropHeight+1.4-rainTime*4.15,9.0)-1.4-dropHeight;');
  };
  const rain=new THREE.LineSegments(rainGeometry,rainMaterial);
  yard.add(rain);
  return function updateYard(time,feet){
    yard.visible=feet.z>-13 && feet.z<38;
    if(!yard.visible)return;
    wagons.position.z=10+(time*.95)%9.4;
    rainTime.value=time;
  };
}
