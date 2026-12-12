import { weatherMap } from './Patina.js';
import * as THREE from 'three';
import { metreUV } from './IndustrialSurfaces.js';

const eaves=4.72,top=8.24,width=15.5;
const heightAt=x=>top-Math.abs(x)*(top-eaves)/width;

export function arrivalsRoof(group,m){
  const front=34,back=-2;
  const iron=m.steel.clone();iron.color.setHex(0x747c78);iron.roughness=.69;
  // Diffusing glass: vary the transmission of each pane, with cooler
  // replacement glass, settled dirt along the putty and rain down the pitch.
  const glass=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  glass.onBeforeCompile=shader=>{
    shader.uniforms.weather={value:weatherMap()};
    shader.vertexShader='varying vec3 roofPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
      'roofPoint=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
    shader.fragmentShader='varying vec3 roofPoint; uniform sampler2D weather;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=roofPoint.xz;
        vec2 cell=vec2(p.x/1.53,(p.y+2.)/1.2);
        float id=fract(52.982*fract(dot(floor(cell),vec2(.06711056,.00583715))));
        vec2 edge=.5-abs(fract(cell)-.5);
        float rim=min(edge.x,edge.y);
        vec3 soil=texture2D(weather,p.yx*vec2(.31,.18)).rgb;
        float mist=texture2D(weather,p*.063).r;
        float putty=1.-smoothstep(.0,.09+.13*soil.r,rim);
        float sun=exp(-.027*dot(p-vec2(-3.,14.),p-vec2(-3.,14.)));
        vec3 pane=mix(vec3(.48,.62,.68),vec3(1.34,1.3,1.08),.24*id+.8*sun);
        float transmittance=.63+id*.43+.46*mist-.22*soil.r-.27*soil.b-.21*soil.g;
        transmittance*=1.-putty*(.35+.44*soil.g);
        diffuseColor.rgb=pane*max(.044,transmittance)*(id<.075?.21:1.);
      `);
  };
  const girder=[],battens=[];
  const shape=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
  const up=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),v=new THREE.Vector3();
  function strut(list,start,end,w,d){
    a.set(...start);v.set(...end).sub(a);
    dummy.position.copy(a).addScaledVector(v,.5);const length=v.length();
    dummy.quaternion.setFromUnitVectors(up,v.normalize());dummy.scale.set(w,length,d);
    dummy.updateMatrix();list.push(dummy.matrix.clone());
  }
  function section(x1,x2,material){
    const y1=heightAt(x1),y2=heightAt(x2),a=Math.atan2(y2-y1,x2-x1);
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(x2-x1,y2-y1),front-back),material);
    panel.position.set((x1+x2)/2,(y1+y2)/2,(front+back)/2);
    panel.rotation.set(0,0,a);panel.rotateX(Math.PI/2);group.add(panel);
    metreUV(panel,3.8);panel.castShadow=material!==glass;panel.receiveShadow=true;return panel;
  }
  section(-width,-6.25,m.ceiling);section(-6.25,-.25,glass);
  section(-.25,.25,iron);section(.25,6.25,glass);section(6.25,width,m.ceiling);
  const e=new THREE.Shape();e.moveTo(-width,0);e.lineTo(0,top-eaves);e.lineTo(width,0);e.closePath();
  const masonry=m.masonry.clone();masonry.side=THREE.DoubleSide;
  const gable=new THREE.ShapeGeometry(e),prototype=new THREE.Mesh(gable,masonry);metreUV(prototype,3.35);
  for(const z of [back,front]){
    const face=new THREE.Mesh(gable,masonry);face.position.set(0,eaves,z);face.receiveShadow=true;group.add(face);
  }
  for(const z of [-1.6,5.2,12.4,19.6,26.8,33.6]){
    strut(girder,[-15.46,4.58,z],[15.46,4.58,z],.17,.048);
    for(const y of [4.49,4.67])strut(girder,[-15.46,y,z],[15.46,y,z],.026,.19);
    for(let i=-3;i<=3;i++){
      const x=i*3.77;
      strut(girder,[x,4.46,z],[x,4.91,z],.285,.122);
    }
    for(const side of [-1,1]){
      strut(girder,[side*15.46,eaves-.12,z],[0,top-.12,z],.21,.17);
      strut(girder,[side*15.27,.05,z],[side*15.27,eaves,z],.19,.24);
      strut(girder,[side*15.18,3.47,z],[side*13.72,4.58,z],.13,.14);
      for(let j=0;j<4;j++){
        const x1=side*3.77*j,x2=side*3.77*(j+1);
        strut(girder,[x1,4.58,z],[x2,heightAt(x2)-.16,z],.078,.082);
        if(j>0||side===1)strut(girder,[x1,4.58,z],[x1,heightAt(x1)-.13,z],.060,.073);
      }
    }
  }
  // The slim glazing bars follow the same 1.2 m grid as the putty in the shader.
  for(let z=back;z<=front;z+=1.2)for(const side of [-1,1])
    strut(battens,[side*.19,top-.064,z],[side*6.28,heightAt(6.28)-.045,z],.055,.046);
  for(const x of [-14,-10,-6.15,-4.59,-3.06,-1.53,0,1.53,3.06,4.59,6.15,10,14])
    strut(battens,[x,heightAt(x)-.076,back],[x,heightAt(x)-.076,front],.069,.082);
  for(const z of [7,18,29])for(const x of [-.61,.61])
    strut(battens,[x,4.55,z],[x,heightAt(x)-.1,z],.019,.019);
  for(const list of [girder,battens]){
    const batch=new THREE.InstancedMesh(shape,iron,list.length);
    list.forEach((transform,i)=>batch.setMatrixAt(i,transform));
    batch.castShadow=batch.receiveShadow=true;group.add(batch);
  }
}
