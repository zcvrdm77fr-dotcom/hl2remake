import * as THREE from 'three';

export function freightWater(group){
  const spills=[[-1,-184,8,5],[8,-177,3.5,2.4],[-8,-165,2.8,1.8]];
  const edge=(a,x,z)=>.79+.12*Math.sin(a*3+x)+.09*Math.cos(a*7+z);
  const hits=Array.from({length:4},()=>new THREE.Vector3(0,0,-12));
  const time={value:0},ink=new THREE.MeshPhysicalMaterial({
    color:0x546560,roughness:.13,metalness:.20,clearcoat:1,clearcoatRoughness:.11,
    transparent:true,opacity:.66,depthWrite:false
  });
  ink.onBeforeCompile=shader=>{
    shader.uniforms.stepTime=time;shader.uniforms.ringHits={value:hits};
    shader.vertexShader='varying vec2 slipXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',
      'slipXZ=(modelMatrix*vec4(transformed,1.)).xz;\n#include <project_vertex>');
    shader.fragmentShader='varying vec2 slipXZ;uniform float stepTime;uniform vec3 ringHits[4];\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 slope=.009*vec2(sin(slipXZ.y*4.+stepTime),cos(slipXZ.x*3.1-stepTime*.8));
      for(int i=0;i<4;i++){
        float age=stepTime-ringHits[i].z;
        vec2 delta=slipXZ-ringHits[i].xy;float r=length(delta);
        float d=r-age*.97;
        float echo=sin(d*42.)*exp(-45.*d*d-2.0*clamp(age,0.,2.));
        slope+=.40*delta/max(.03,r)*echo*step(0.,age)*(1.-smoothstep(1.0,1.45,age));
      }
      normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
    `);
  };
  for(const [x,z,w,d] of spills){
    const outline=new THREE.Shape();
    for(let i=0;i<80;i++){
      const angle=i*Math.PI/40,r=edge(angle,x,z);
      const px=.5*w*Math.cos(angle)*r,py=.5*d*Math.sin(angle)*r;
      if(i===0)outline.moveTo(px,py);else outline.lineTo(px,py);
    }
    outline.closePath();
    const water=new THREE.Mesh(new THREE.ShapeGeometry(outline),ink);
    water.rotation.x=-Math.PI/2;water.position.set(x,-.055,z);group.add(water);
  }
  let next=0;
  return {update(elapsed){time.value=elapsed},disturb(x,z,elapsed){
    if(z< -190||z> -161)return false;
    const wet=spills.some(([cx,cz,w,d])=>{
      const dx=2*(x-cx)/w,dy=2*(cz-z)/d;
      return Math.hypot(dx,dy)<edge(Math.atan2(dy,dx),cx,cz);
    });
    if(!wet)return false;
    hits[next].set(x,z,elapsed);next=(next+1)%hits.length;return true;
  }};
}
