import { lightArrivalsFloor } from './WindowLight.js?v=dawn-1';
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

// Drops accelerate from the split seam in the glazing. The streak, sound
// and surface normal all use the same impact time in game seconds.
function roofLeak(yard,impact,soundAt){
  const paths=[[-.84,20.56,1.93,.36],[-.65,20.51,2.77,1.25],[-1.28,20.56,3.83,.81]];
  const geometry=new THREE.BufferGeometry();
  const ends=new THREE.BufferAttribute(new Float32Array(paths.length*6),3);
  ends.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('position',ends);
  const stream=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({
    color:0xb4c7cf,opacity:.43,transparent:true,depthWrite:false
  }));
  stream.frustumCulled=false;yard.add(stream);
  const points=paths.map(([x,z])=>new THREE.Vector3(x,-.08,z));
  const fallTime=Math.sqrt(2*8.01/9.81);
  let previous=-1;
  return (time,feet)=>{
    stream.visible=Math.abs(feet.z-20.56)<16;
    paths.forEach(([x,z,period,offset],i)=>{
      const age=(time+offset)%period;
      impact[i].set(x,z,age);
      if(!stream.visible)return;
      if(age<time-previous&&previous>=0&&time-previous<.2)soundAt?.('drip',points[i],.67,7);
      const t=Math.max(0,age-period+fallTime);
      const y=7.93-4.905*t*t;
      ends.setXYZ(i*2,x,y,z);
      ends.setXYZ(i*2+1,x,y+.015+9.81*t/110,z);
    });
    ends.needsUpdate=stream.visible;previous=time;
  };
}

export function buildRailYard(world,scene,soundAt){
  const impact=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
  const windowWagons=lightArrivalsFloor(world.arrivalsFloor,impact);
  const yard=new THREE.Group();yard.name='west-siding';scene.add(yard);
  const fall=roofLeak(yard,impact,soundAt);
  const loader=new THREE.TextureLoader();
  const skyMap=loader.load('assets/yard-horizon.webp');skyMap.colorSpace=THREE.SRGBColorSpace;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(98,40,20),
    new THREE.MeshBasicMaterial({map:skyMap,color:0xbbc5c6,side:THREE.BackSide,fog:false,depthWrite:false}));
  // Keep the horizon at the far plane even as the renderer trims the lobby's viewing distance.
  sky.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\ngl_Position.z=gl_Position.w;');
  };
  sky.frustumCulled=false;
  sky.position.set(-5,.1,14);sky.rotation.y=-1.95;sky.renderOrder=-5;yard.add(sky);
  const cube=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,32);
  const steel=new THREE.MeshStandardMaterial({color:0x506671,roughness:.5,metalness:.55});
  const rubber=new THREE.MeshStandardMaterial({color:0x242c2d,roughness:.86});
  const paint=new THREE.MeshStandardMaterial({vertexColors:true,map:world.mats.steel.map,normalMap:world.mats.steel.normalMap,
    normalScale:new THREE.Vector2(.36,.36),roughnessMap:world.mats.steel.roughnessMap,roughness:.73,metalness:.30});
  const lit=new THREE.MeshBasicMaterial({color:0xffcc88});
  const bars=[],rails=[],sleepers=[],posts=[],bulbs=[];
  for(let z=paneStart;z<=paneEnd+.1;z+=2.75)bars.push([-15.40,2.52,z,.23,2.75,.075]);
  for(const y of [1.32,3.14,3.92])bars.push([-15.40,y,14,.26,.085,22.1]);
  batch(yard,cube,steel,bars);
  const rainTime={value:0};
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(22,2.58),new THREE.MeshBasicMaterial({
    map:glassMap(),transparent:true,opacity:.68,depthWrite:false,side:THREE.DoubleSide
  }));
  // Condensation around the putty, with clear tracks cut by running beads.
  pane.material.onBeforeCompile=shader=>{
    shader.uniforms.rainTime=rainTime;
    shader.fragmentShader='uniform float rainTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 glass=vMapUv*vec2(5.5,2.58);
      float col=floor(glass.x*8.);
      float seed=fract(sin(col*38.3)*437.4);
      float stream=fract(glass.y*.27+rainTime*(.037+.052*seed)+seed);
      float across=fract(glass.x*8.)-.22-.56*seed+.046*sin(glass.y*12.+seed*21.);
      vec2 rim=.5-abs(fract(glass/vec2(2.75,2.58))-.5);
      float fogged=(1.-smoothstep(.0,.115,min(rim.x,rim.y)))*.135;
      float aa=max(.02,fwidth(glass.x)*4.);
      float trail=(1.-smoothstep(.0,.023+aa,abs(across)))*(1.-smoothstep(.0,.092,stream));
      float lens=1.-smoothstep(.0,.044+aa,length(vec2(across,stream*12.)));
      float alpha=fogged+.18*trail+.47*lens;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.46,.49),clamp(alpha*5.,0.,1.));
      diffuseColor.a+=alpha;
    `);
  };
  pane.rotation.y=Math.PI/2;pane.position.set(-15.53,2.62,14);yard.add(pane);

  const stones=loader.load('assets/surfaces/ballast-color.webp'),relief=loader.load('assets/surfaces/ballast-normal.webp');
  stones.colorSpace=THREE.SRGBColorSpace;
  for(const image of [stones,relief]){image.wrapS=image.wrapT=THREE.RepeatWrapping;image.anisotropy=4}
  const ballast=new THREE.Mesh(new THREE.PlaneGeometry(46,111),new THREE.MeshStandardMaterial({
    map:stones,normalMap:relief,normalScale:new THREE.Vector2(.7,.7),roughness:.93,color:0xbbbbb2
  }));
  ballast.rotation.x=-Math.PI/2;ballast.position.set(-29,-1.34,12);yard.add(ballast);metreUV(ballast,2.1);
  for(const x of [-21.2,-28.5]){
    for(const side of [-.76,.76])rails.push([x+side,-1.19,12,.10,.14,99]);
    for(let z=-36;z<=60;z+=1.1)sleepers.push([x,-1.26,z,2.5,.10,.24]);
  }
  for(const z of [-17,5,27,49]){
    posts.push([-25.3,1.63,z,.13,5.9,.13],[-24.6,4.52,z,1.5,.13,.14]);
    bulbs.push([-23.97,4.40,z,.66,.095,.34]);
  }
  batch(yard,cube,steel,[...rails,...posts]);batch(yard,cube,rubber,sleepers);batch(yard,cube,lit,bulbs);
  // The tenements, signal bridge and tower stand at different depths beyond the tracks.
  const plaster=world.mats.concrete.clone();plaster.color.setHex(0xb4aea1);
  const ledges=[],framesOuter=[],panes=[],warm=[],roofMetal=[];
  for(const [x,z,width,stories,brick] of [[-45,-31,17,3,1],[-40,-13,15,2,0],[-45,3,15,3,0],[-49,29,25,4,1],[-43,53,18,3,0]]){
    const base=-1.38,h=stories*2.85+.9;
    const body=new THREE.Mesh(new THREE.BoxGeometry(6.6,h,width),brick?world.mats.masonry:plaster);
    body.position.set(x,base+h/2,z);yard.add(body);metreUV(body,3.8);
    const face=x+3.31;
    for(const [y,overhang,thickness] of [[base+.34,.09,.19],[base+h-.28,.16,.12],[base+h,.28,.22]]){
      ledges.push([face,y,z,overhang*2,thickness,width+.25]);
    }
    roofMetal.push([x,base+h+.14,z,6.93,.19,width+.44],[x+.5,base+h+.70,z+width*.24,.71,1.3,.91]);
    const cols=Math.floor(width/3.2);
    for(let row=0;row<stories;row++)for(let col=0;col<cols;col++){
      const wz=z+width*((col+.5)/cols-.5),wy=base+1.92+row*2.85;
      framesOuter.push([face+.042,wy,wz,.08,1.79,1.19]);
      (row===1&&col%4===2?warm:panes).push([face+.088,wy,wz,.018,1.56,1.01]);
      ledges.push([face+.11,wy-.88,wz,.39,.11,1.42]);
      roofMetal.push([face+.10,wy+.13,wz,.027,.053,1.04],[face+.11,wy,wz,.03,1.54,.043]);
    }
    roofMetal.push([face+.18,base+h*.5,z-width*.5+.27,.14,h,.14]);
  }
  batch(yard,cube,new THREE.MeshStandardMaterial({color:0x858073,roughness:.92}),ledges);
  batch(yard,cube,rubber,framesOuter);
  batch(yard,cube,new THREE.MeshStandardMaterial({color:0x354149,metalness:.25,roughness:.28}),panes);
  batch(yard,cube,new THREE.MeshStandardMaterial({color:0xbba27c,emissive:0x8c704a,emissiveIntensity:.42}),warm);
  batch(yard,cube,steel,roofMetal);
  const horizon=new THREE.MeshStandardMaterial({color:0x485564,metalness:.37,roughness:.72});
  const tower=new THREE.Group();tower.position.set(-80,-1.3,9);yard.add(tower);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(2.4,4.0,41,7),horizon);
  shaft.position.y=20.5;tower.add(shaft);
  const fins=[];
  for(const [x,z,h] of [[-2.7,.3,36],[-.6,2.4,42],[1.3,-1.9,46],[2.5,1.6,31]]){
    fins.push([x,h/2,z,.86,h,.95]);
  }
  batch(tower,cube,horizon,fins);
  const lineVerts=[];
  for(const height of [5.1,5.43])for(let z=-39;z<=27;z+=22){
    for(let j=0;j<12;j++){
      for(const t of [j/12,(j+1)/12])lineVerts.push(-25.3,height-.45*4*t*(1-t),z+t*22);
    }
  }
  const lines=new THREE.BufferGeometry();lines.setAttribute('position',new THREE.Float32BufferAttribute(lineVerts,3));
  yard.add(new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:0x333e40})));

  const wagons=new THREE.Group();yard.add(wagons);
  const c=document.createElement('canvas');c.width=512;c.height=144;
  const g=c.getContext('2d');g.fillStyle='#d5cfb2';g.font='bold 54px monospace';
  g.fillText('GR    TANK CAR',8,57);g.fillRect(8,69,443,3);
  g.font='24px monospace';g.fillText('TARE 19.8 t    48 000 l',9,110);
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
    const top=new THREE.Color(0xc0c0ad),under=new THREE.Color(0x6a574b),color=new THREE.Color();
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
    windowWagons.value=wagons.position.z;
    rainTime.value=time;
    fall(time,feet);
  };
}
