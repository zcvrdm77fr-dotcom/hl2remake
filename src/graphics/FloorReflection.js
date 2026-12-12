import * as THREE from 'three';

// Both halls share one low-resolution capture. Reproject from world space so
// the image stays on the floor between updates and while turning the head.
const reflection={
  mirrorView:{value:new THREE.Matrix4()},
  mirrorColour:{value:null},
  mirrorLevel:{value:0}
};

export function floorReflection(shader){
  Object.assign(shader.uniforms,reflection);
  shader.fragmentShader=/* glsl */`
    uniform sampler2D mirrorColour;
    uniform mat4 mirrorView;
    uniform float mirrorLevel;
    vec3 wetReflection(vec3 position,vec3 worldNormal,float wet,vec3 fallback){
      if(mirrorLevel==0. || wet<.005)return fallback;
      vec4 q=mirrorView*vec4(position,1.);
      if(q.w<.01)return fallback;
      vec2 uv=.5+.5*q.xy/q.w;
      float edge=max(abs(uv.x-.5),abs(uv.y-.5));
      float coverage=mirrorLevel*(1.-smoothstep(.435,.49,edge));
      // The rough substrate shows through at the shallow edges of a pool.
      uv+=worldNormal.xz*mix(.19,.035,wet);
      vec3 image=texture2D(mirrorColour,clamp(uv,.002,.998)).rgb;
      float grazing=1.-clamp(normalize(cameraPosition-position).y,0.,1.);
      float intensity=.095+.52*pow(grazing,3.);
      return mix(fallback,min(image,vec3(2.5))*wet*intensity,coverage);
    }
  `+shader.fragmentShader;
}

export function reflectedHalls(renderer,scene,camera,world){
  const mirror=new THREE.PerspectiveCamera();
  mirror.rotation.order='YXZ';
  const skip=[],last=new THREE.Vector3(),orientation=new THREE.Quaternion();
  // Never sample the attachment while writing to it. Keep the same lights
  // as the main view so reflection draws reuse the compiled shader variants.
  scene.traverse(node=>{
    if(node.material===world.mats.tile||node.material===world.arrivalsFloor.material)skip.push(node);
  });
  for(const child of camera.children)if(!child.isLight)skip.push(child);
  const hidden=[];
  let target,then=-Infinity;
  return function capture(enabled){
    const z=camera.position.z;
    const active=z>=-2&&z<=34 || z<=-152&&z>=-198;
    if(!enabled||!active){
      reflection.mirrorLevel.value=0;
      if(target){
        target.dispose();target=null;reflection.mirrorColour.value=null;
      }
      return;
    }
    const now=performance.now();
    const moved=camera.position.distanceToSquared(last)>.005 || orientation.angleTo(camera.quaternion)>.035;
    // A portal transition or quick turn can move the entire scene out of
    // the previous capture, so refresh immediately in those cases.
    if(target&&camera.aspect===mirror.aspect&&camera.position.distanceToSquared(last)<4&&
       orientation.angleTo(camera.quaternion)<.32&&now-then<(moved?90:240))return;
    if(!target)target=new THREE.WebGLRenderTarget(384,216,{type:THREE.HalfFloatType});
    then=now;last.copy(camera.position);orientation.copy(camera.quaternion);
    mirror.aspect=camera.aspect;mirror.fov=camera.fov+14;
    mirror.near=.12;mirror.far=52;
    mirror.position.copy(camera.position);
    mirror.position.y=2*(z>=-2?-.08:-.075)-camera.position.y;
    mirror.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z);
    mirror.layers.mask=camera.layers.mask;
    mirror.updateProjectionMatrix();mirror.updateMatrixWorld();
    reflection.mirrorView.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const previous=renderer.getRenderTarget();
    try{
      for(const node of skip)if(node.visible){hidden.push(node);node.visible=false}
      renderer.setRenderTarget(target);
      renderer.render(scene,mirror);
      reflection.mirrorColour.value=target.texture;
      reflection.mirrorLevel.value=1;
    }finally{
      renderer.setRenderTarget(previous);
      for(const node of hidden)node.visible=true;
      hidden.length=0;
    }
  };
}
