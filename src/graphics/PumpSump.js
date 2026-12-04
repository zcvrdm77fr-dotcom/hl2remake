import * as THREE from 'three';
import { metreUV } from './IndustrialSurfaces.js';

// The open settling tank sits above the tiled floor. Its inlet is visible
// from the approach and the waterline can be read against the enamel scale.
export function buildPumpSump(world){
  const rig=new THREE.Group(),m=world.mats;rig.position.set(5.1,0,-208);
  world.worldGroup.add(rig);
  function slab(x,y,z,w,h,d,material){
    const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    part.position.set(x,y,z);part.receiveShadow=true;part.castShadow=true;rig.add(part);return part;
  }
  for(const z of [-3.1,3.1])metreUV(slab(0,.54,z,2.52,1.08,.18,m.concrete),2.1);
  for(const x of [-1.17,1.17])metreUV(slab(x,.54,0,.18,1.08,6.1,m.concrete),2.1);
  slab(0,.055,0,2.28,.07,6.2,m.dark);
  const c={minX:3.84,maxX:6.36,minY:0,maxY:1.08,minZ:-211.19,maxZ:-204.81};
  // The ledge and its bolted grating support the player across the whole tank.
  world.colliders.push(c);
  const bars=new THREE.InstancedMesh(new THREE.BoxGeometry(2.42,.045,.032),m.lightSteel,42);
  const matrix=new THREE.Matrix4();
  for(let i=0;i<42;i++)bars.setMatrixAt(i,matrix.makeTranslation(0,1.062,-3.015+i*.147));
  bars.receiveShadow=true;rig.add(bars);
  for(const x of [-.8,.8])slab(x,1.028,0,.044,.063,6.1,m.dark);
  slab(-.72,.59,-2.99,.19,.88,.025,m.ivory);
  for(let i=0;i<9;i++)slab(-.75,.22+i*.085,-2.965,i%2===0?.125:.065,.018,.013,m.dark);
  const bend=new THREE.CatmullRomCurve3([new THREE.Vector3(1.43,.17,2.01),new THREE.Vector3(1.41,1.34,2.01),
    new THREE.Vector3(1.25,1.53,2.01),new THREE.Vector3(.91,1.50,2.01),new THREE.Vector3(.75,1.28,2.01)]);
  const pipe=new THREE.Mesh(new THREE.TubeGeometry(bend,22,.097,12,false),m.steel);
  pipe.castShadow=true;rig.add(pipe);
  const waterTime={value:0},load={value:0};
  const surface=new THREE.MeshPhysicalMaterial({color:0x567169,roughness:.18,metalness:.18,clearcoat:1,clearcoatRoughness:.11});
  surface.onBeforeCompile=shader=>{
    shader.uniforms.waterTime=waterTime;shader.uniforms.pumpLoad=load;
    shader.vertexShader='varying vec2 tankUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntankUV=position.xy;');
    shader.fragmentShader='varying vec2 tankUV; uniform float waterTime; uniform float pumpLoad;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 offset=tankUV-vec2(.75,-2.01);
      float distanceToInlet=max(length(offset),.015);
      float ring=cos(distanceToInlet*22.-waterTime*6.)*exp(-distanceToInlet*1.14);
      vec2 slope=vec2(.015*sin(tankUV.x*5.+tankUV.y*2.+waterTime),.016*cos(tankUV.y*4.-waterTime*.9));
      slope+=offset/distanceToInlet*ring*(.026+.13*pumpLoad);
      normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,-slope.y));
    `);
  };
  const water=new THREE.Mesh(new THREE.PlaneGeometry(2.19,6.04),surface);
  water.rotation.x=-Math.PI/2;water.position.y=.89;rig.add(water);
  const feed=new THREE.Mesh(new THREE.CylinderGeometry(.036,.054,1,9),new THREE.MeshStandardMaterial({
    color:0x8eaaa0,transparent:true,opacity:.57,roughness:.18,metalness:.16,depthWrite:false
  }));
  feed.position.set(.75,1.1,2.01);rig.add(feed);feed.visible=false;
  return {water,update(time,drained,pumping){
    waterTime.value=time;load.value=pumping?1:0;
    water.position.y=.89-.69*drained;
    feed.visible=pumping;
    feed.scale.y=1.28-water.position.y;feed.position.y=(1.28+water.position.y)/2;
  }};
}

export function pressureDial(parent,steel,needleMaterial){
  const face=document.createElement('canvas');face.width=face.height=256;
  const g=face.getContext('2d');g.translate(128,128);
  g.fillStyle='#c9c4aa';g.fillRect(-128,-128,256,256);
  const angle=value=>(135+value*27)*Math.PI/180;
  g.lineWidth=7;g.strokeStyle='#9c4d34';g.beginPath();g.arc(0,0,97,angle(7.5),angle(10));g.stroke();
  g.lineWidth=2;g.fillStyle=g.strokeStyle='#302f29';g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<=40;i++){
    const a=angle(i/4),dx=Math.cos(a),dy=Math.sin(a),major=i%4===0;
    g.beginPath();g.moveTo(dx*102,dy*102);g.lineTo(dx*(major?83:94),dy*(major?83:94));g.stroke();
    if(major&&i%8===0){g.font='bold 20px sans-serif';g.fillText(String(i/4),dx*68,dy*68)}
  }
  g.font='16px sans-serif';g.fillText('bar',0,40);
  const map=new THREE.CanvasTexture(face);map.colorSpace=THREE.SRGBColorSpace;
  const casework=new THREE.Mesh(new THREE.CylinderGeometry(.33,.31,.14,36),steel);
  casework.rotation.x=Math.PI/2;parent.add(casework);
  const dial=new THREE.Mesh(new THREE.CircleGeometry(.295,40),new THREE.MeshStandardMaterial({map,roughness:.61}));
  dial.position.z=.075;parent.add(dial);
  const needle=new THREE.Group();needle.position.z=.088;parent.add(needle);
  const hand=new THREE.Mesh(new THREE.BoxGeometry(.215,.014,.014),needleMaterial);
  hand.position.x=.078;needle.add(hand);
  const hub=new THREE.Mesh(new THREE.CircleGeometry(.026,14),steel);hub.position.z=.011;needle.add(hub);
  return value=>{needle.rotation.z=-angle(value)};
}
