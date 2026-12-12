import { floorReflection } from './FloorReflection.js';
import { weatherMap } from './Patina.js';
import * as THREE from 'three';
import { metreUV } from './IndustrialSurfaces.js';

// Light wells on the upper courses of the west wall. The glass, bars and
// their projection across the floor use the same metre grid in each hall.
export const wells=[
  {x:-16.06,start:-71,bays:3,colour:0xb3edff},
  {x:-16.81,start:-191,bays:4,colour:0xffdeb2},
  {x:-11.82,start:-236,bays:4,colour:0x9beae4}
];

function factoryGlass(){
  const c=document.createElement('canvas');c.width=512;c.height=128;
  const g=c.getContext('2d');
  const wash=g.createLinearGradient(0,0,0,128);
  wash.addColorStop(0,'#939793');wash.addColorStop(.38,'#fdfbf4');wash.addColorStop(1,'#808a85');
  g.fillStyle=wash;g.fillRect(0,0,512,128);
  let seed=5;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<8;i++){
    g.fillStyle='rgba(20,30,30,'+(random()*.36)+')';g.fillRect(64*i,0,64,128);
  }
  g.fillStyle='#28333224';
  for(let i=0;i<2000;i++){
    const x=random()*512,leak=i%9===0;
    g.fillRect(x,leak?0:random()*128,random()*2,leak?random()*96:random()*3);
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

export function depotLight(world){
  const g=world.worldGroup,m=world.mats;
  const glass=factoryGlass();
  const trim=new THREE.MeshStandardMaterial({color:0x343e3f,roughness:.66});
  function block(x,y,z,w,h,d,mat){
    const piece=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    piece.position.set(x,y,z);piece.receiveShadow=true;g.add(piece);
  }
  for(const {x,start,bays,colour} of wells){
    const panel=new THREE.MeshBasicMaterial({map:glass,color:new THREE.Color(colour).multiplyScalar(2.6)});
    for(let i=0;i<bays;i++){
      const z=start+i*9;
      const frame=new THREE.Mesh(new THREE.PlaneGeometry(5.6,1.21),panel);
      frame.rotation.y=Math.PI/2;frame.position.set(x,3.54,z);g.add(frame);
      block(x-.046,3.54,z,.072,1.37,5.83,trim);
      for(let j=-4;j<=4;j++)block(x+.034,3.54,z+j*.7,.091,1.25,.056,trim);
      block(x+.04,3.63,z,.11,.056,5.7,trim);
      block(x+.035,2.9,z,.32,.11,5.96,trim);
      const bounce=new THREE.PointLight(colour,24,10);
      bounce.position.set(x+1.12,3.17,z);g.add(bounce);
    }
  }
  const floor=world.mats.tile;
  // The station uses a separate material. No extra draw calls on this floor.
  floor.onBeforeCompile=shader=>{
    floorReflection(shader);
    shader.uniforms.weather={value:weatherMap()};
    shader.vertexShader='varying vec3 floorPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
      'floorPoint=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
    shader.fragmentShader='uniform sampler2D weather; varying vec3 floorPoint;\n'+shader.fragmentShader;
    const project=wells.map(({x,start,bays,colour})=>{
      const c=new THREE.Color(colour).toArray().join(',');
      return `if(p.y>${start-5}. && p.y<${start+(bays-1)*9+10}.){
        float d=p.x-(${x});
        float pane=p.y-d*.34-(${start}.);
        float centre=clamp(floor(pane/9.+.5),0.,${bays-1}.);
        float z=pane-centre*9.;
        float height=d*.293;
        float bounds=(1.-smoothstep(2.69,2.93,abs(z)))*(1.-smoothstep(.51,.73,abs(height-3.54)));
        float bars=smoothstep(.018,.087,abs(mod(z+.35,.7)-.35))*smoothstep(.018,.084,abs(height-3.63));
        shaft=vec3(${c})*(bounds*(.38+2.15*bars)+.13*exp(-.027*d*d));
      }`;
    }).join('\n');
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=floorPoint.xz;
      vec3 shaft=vec3(0.);
      ${project}
      // Field of darker maintenance tiles with worn edges and damp seams.
      vec2 seam=abs(mod(p+1.6,3.2)-1.6);
      float rim=smoothstep(.0,.016,min(seam.x,seam.y));
      vec3 wear=texture2D(weather,p*.223).rgb;
      float soil=texture2D(weather,p*.053).r;
      float damp=smoothstep(.56,.72,.51*soil+.34*wear.r+.16*wear.g);
      float lane=abs(abs(p.x+2.3)-.77);
      float tread=(1.-smoothstep(.078,.181,lane))*(.2+.65*wear.g);
      diffuseColor.rgb*=mix(vec3(.86,.95,.97),vec3(.58,.65,.68),damp)*mix(.6,1.,rim);
      diffuseColor.rgb*=.49+.44*soil+.52*wear.g-.36*tread;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(max(roughnessFactor,.55)+.07*wear.r,.28+.17*wear.g,damp);
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      reflectedLight.indirectDiffuse+=shaft*diffuseColor.rgb;
      vec3 baseNormal=(vec4(normal,0.)*viewMatrix).xyz;
      reflectedLight.indirectSpecular+=rim*wetReflection(floorPoint,baseNormal,damp,vec3(0.));
    `);
  };

  // Give the stationary end of the service tram a recognisable face.
  const tram=world.lower.tram;
  function coach(x,y,z,w,h,d,material){
    const detail=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    detail.position.set(x,y,z);tram.add(detail);
    if(material.map)metreUV(detail,2.25);
  }
  const glassPaint=new THREE.MeshStandardMaterial({color:0x16292e,metalness:.45,roughness:.19});
  const red=new THREE.MeshStandardMaterial({color:0xeb3c1f,emissive:0xfa2709,emissiveIntensity:3.6});
  for(const x of [-2.77,0,2.77]){
    coach(x,2.13,6.43,2.61,1.43,.09,trim);
    coach(x,2.13,6.49,2.42,1.28,.067,glassPaint);
    coach(x,2.48,6.54,2.44,.05,.033,m.lightSteel);
    coach(x,2.64,6.54,1.35,.034,.05,m.lightGlow);
  }
  // Gaskets, centre door and a recessed lower skirt on the trailing end.
  for(const x of [-4.12,-1.38,1.38,4.12])coach(x,2.15,6.55,.09,1.95,.092,trim);
  for(const y of [1.435,2.88])coach(0,y,6.53,8.35,.065,.09,trim);
  coach(0,3.13,6.51,8.86,.153,.29,trim);
  for(const side of [-1,1]){
    coach(side*1.39,.924,6.59,.055,1.05,.076,trim);
    for(const x of [1.65,2.85])coach(side*x,.868,6.62,.041,.59,.056,m.lightSteel);
    for(let i=0;i<5;i++)coach(side*2.25,.78+i*.069,6.59,.72,.034,.083,trim);
  }
  coach(0,1.22,6.5,8.86,.19,.15,m.amber);
  coach(0,.52,6.55,8.94,.37,.31,trim);
  for(const side of [-1,1]){
    for(const [r,z,mat] of [[.28,6.59,trim],[.176,6.68,red]]){
      const lamp=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.144,20),mat);
      lamp.position.set(side*3.48,.94,z);lamp.rotation.x=Math.PI/2;tram.add(lamp);
    }
    const light=new THREE.PointLight(0xff431d,6,6);
    light.position.set(side*3.48,.96,6.99);tram.add(light);
  }
  for(const x of [-4.3,4.3]){
    for(const offset of [-.055,.055])block(x+offset,.01,-256,.05,.08,17,trim);
    block(x,-.045,-256,.4,.037,17,m.hazard);
  }
}
