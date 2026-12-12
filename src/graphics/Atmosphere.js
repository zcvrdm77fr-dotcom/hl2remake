import * as THREE from 'three';
import { wells } from './DepotLight.js?v=patina-1';

// The same roof projection drives the sun patches on the floor and the
// illuminated dust above them. Coordinates are in metres, not screen space.
export const skylight = /* glsl */ `
  float roofLight(vec3 p) {
    vec2 pane = p.xz - vec2(.64, .48) * (7.5 - p.y);
    float bounds = (1. - smoothstep(5.98, 6.35, abs(pane.x))) *
                   (1. - smoothstep(17.7, 18., abs(pane.y - 16.)));
    float frame = smoothstep(.034, .13, abs(mod(pane.y+2.6, 1.2)-.6));
    float rib = smoothstep(.085, .26, abs(mod(pane.y+5.2, 7.2)-3.6));
    float seam = smoothstep(.045,.15, abs(mod(pane.x+.765, 1.53)-.765));
    // Some wired panes have been plated over.
    float panelMask = smoothstep(.08,.30,abs(pane.x+.7)) *
                  (.34 + .66 * smoothstep(.15,.55,abs(mod(pane.y+.75,7.2)-3.6)));
    return bounds * frame * rib * seam * panelMask;
  }
`;

const vertexShader = /* glsl */ `
  varying vec2 coord;
  void main() {
    coord = uv;
    gl_Position = vec4(position.xy,0.,1.);
  }
`;

const blur = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 stepUV;
  varying vec2 coord;
  void main() {
    vec3 sum = texture2D(source,coord).rgb * .227027;
    for (int i=0;i<2;++i) {
      vec2 offset = stepUV * (i==0 ? 1.384615 : 3.230769);
      sum += (texture2D(source,coord+offset).rgb + texture2D(source,coord-offset).rgb)
             * (i==0 ? .316216 : .070270);
    }
    gl_FragColor=vec4(sum,1.);
  }
`;

const composite = /* glsl */ `
  uniform sampler2D source, depthMap, haze;
  uniform vec2 clip, viewScale, pixel;
  uniform vec3 eye,well,daylight;
  uniform mat3 basis;
  varying vec2 coord;
  ${skylight}
  float distanceAt(vec2 uv) {
    return clip.x * clip.y / mix(clip.y, clip.x, texture2D(depthMap,uv).r);
  }
  vec3 viewPoint(vec2 uv) {
    return vec3((2.*uv-1.)*viewScale,-1.)*distanceAt(uv);
  }
  // Estimate the amount of nearby geometry above the tangent plane.
  // Limit the radius in both metres and pixels to avoid halos at depth edges.
  float occlusion(vec3 p, float seed) {
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float dist=-p.z;
    if(dist>34. || dist<.2) return 1.;
    float radius=clamp(dist*.075,.055,.82);
    vec2 uvRadius=pixel*min(36.,radius/(2.*viewScale.y*pixel.y*dist));
    float angle=seed*6.283185;
    vec2 dir=vec2(cos(angle),sin(angle));
    float occ=0.;
    for(int i=1;i<=12;++i){
      vec3 delta=viewPoint(coord+dir*uvRadius*(float(i)/12.))-p;
      float r=length(delta);
      occ+=max(0.,dot(n,delta)/max(.0001,r)-.13)*(1.-smoothstep(.0,radius,r));
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    return 1.-min(.66,occ*.186)*(1.-smoothstep(20.,34.,dist));
  }
  void main() {
    vec3 view=viewPoint(coord);
    vec3 ray=basis*view;
    float seed=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 color=texture2D(source,coord).rgb * occlusion(view,seed);
    if(eye.z>-6. && length(ray)>1.){
      float lengthInRoom=min(length(ray),26.);
      vec3 stepRay=normalize(ray)*lengthInRoom/32.;
      float jitter=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*4375.5453);
      vec3 p=eye;
      float dust=0.;
      for(int i=0;i<32;i++) {
        vec3 samplePoint=p+stepRay*jitter;
        dust+=roofLight(samplePoint)*(1.-smoothstep(6.6,8.,samplePoint.y))*smoothstep(-2.,-1.6,samplePoint.z);
        jitter=fract(jitter+.618034);
        p+=stepRay;
      }
      color+=vec3(1.,.86,.68)*dust*lengthInRoom*.000079;
    }else if(well.z>0. && length(ray)>1.){
      // Integrate through the same west openings projected on the floor.
      float path=min(length(ray),34.);
      vec3 stride=normalize(ray)*path/20.;
      vec3 p=eye+seed*stride;
      float shaft=0.;
      for(int i=0;i<20;i++){
        float x=p.x-well.x;
        float z=p.z-.34*x-well.y;
        z-=9.*clamp(floor(z/9.+.5),0.,well.z-1.);
        float h=p.y+.293*x;
        float area=(1.-smoothstep(2.57,3.,abs(z)))*(1.-smoothstep(.41,.78,abs(h-3.54)));
        shaft+=area*smoothstep(-.1,.4,x)*(1.-smoothstep(5.,15.,x));
        p+=stride;
      }
      color+=daylight*shaft*path*.00051;
    }
    vec3 scatter=texture2D(haze,coord).rgb;
    // Let the brightest practical lights scatter into the haze. Keep dark
    // corners readable and preserve the white point on the ticket desk.
    color+=scatter*vec3(.19,.178,.165);
    float depth=length(view);
    float mist=.115*smoothstep(4.,38.,depth);
    color=mix(color,vec3(.112,.147,.175),mist);
    // Keep blue-grey shadows and amber practicals distinct in the lower halls.
    float lum=dot(color,vec3(.2126,.7152,.0722));
    color=mix(vec3(lum),color,.88)*mix(vec3(.87,.971,1.09),vec3(1.075,1.007,.929),smoothstep(.02,.53,lum));
    vec2 v=coord-.5;
    color*=1.045-.64*dot(v,v);
    gl_FragColor=vec4(max(vec3(.0),color),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Sub-LSB dither prevents banding in the deep gradients in the shafts.
    gl_FragColor.rgb+=(seed-.5)/255.;
  }
`;

// Use quarter-size buffers for light spill after rendering the main view.
// On devices without renderable float colour, retain the direct WebGL path.
export function atmosphere(renderer,scene,camera) {
  const available=renderer.extensions.has('EXT_color_buffer_float');
  const size=new THREE.Vector2();
  const postCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(2,2));
  surface.frustumCulled=false;
  const pass=(fragmentShader,uniforms)=>new THREE.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false
  });
  const extract=pass(`
    uniform sampler2D source;
    uniform vec2 pixel;
    varying vec2 coord;
    void main() {
      vec3 sum=vec3(0.);
      for(int i=0;i<4;i++){
        vec2 shift=vec2(i<2?-1.:1.,i%2==0?-1.:1.);
        vec3 c=texture2D(source,coord+pixel*shift).rgb;
        sum+=min(vec3(6.),max(vec3(0.),c-.62));
      }
      gl_FragColor=vec4(sum*.25,1.);
    }
  `,{source:{value:null},pixel:{value:new THREE.Vector2()}});
  const soften=pass(blur,{source:{value:null},stepUV:{value:new THREE.Vector2()}});
  const u={
    well:{value:new THREE.Vector3()},daylight:{value:new THREE.Color()},
    clip:{value:new THREE.Vector2()},viewScale:{value:new THREE.Vector2()},
    basis:{value:new THREE.Matrix3()},eye:{value:camera.position},
    source:{value:null},depthMap:{value:null},haze:{value:null},pixel:extract.uniforms.pixel
  };
  const finish=pass(composite,u);
  function draw(material,target){
    surface.material=material;
    renderer.setRenderTarget(target);
    renderer.render(surface,postCamera);
  }
  let frame,small,temp;
  function release(){
    frame?.dispose();small?.dispose();temp?.dispose();
    frame=small=temp=null;
  }
  function render(enabled) {
    if(!available||!enabled){
      if(frame)release();
      renderer.render(scene,camera);
      return;
    }
    renderer.getDrawingBufferSize(size);
    const w=Math.max(1,size.x),h=Math.max(1,size.y);
    const sw=Math.ceil(w/4),sh=Math.ceil(h/4);
    if(!frame||frame.width!==w||frame.height!==h){
      release();
      frame=new THREE.WebGLRenderTarget(w,h,{
        type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(w,h),samples:2
      });
      small=new THREE.WebGLRenderTarget(sw,sh,{type:THREE.HalfFloatType,depthBuffer:false});
      temp=small.clone();
      u.pixel.value.set(1/w,1/h);
      u.source.value=extract.uniforms.source.value=frame.texture;
      u.depthMap.value=frame.depthTexture;
      u.haze.value=small.texture;
    }
    renderer.setRenderTarget(frame);
    renderer.render(scene,camera);
    draw(extract,small);
    soften.uniforms.source.value=small.texture;
    soften.uniforms.stepUV.value.set(1.55/sw,0);
    draw(soften,temp);
    soften.uniforms.source.value=temp.texture;
    soften.uniforms.stepUV.value.set(0,1.55/sh);
    draw(soften,small);
    u.well.value.z=0;
    for(const {x,start,bays,colour} of wells){
      if(camera.position.z<start-12||camera.position.z>start+(bays-1)*9+14)continue;
      u.well.value.set(x,start,bays);u.daylight.value.setHex(colour);break;
    }
    u.basis.value.setFromMatrix4(camera.matrixWorld);
    u.clip.value.set(camera.near,camera.far);
    const projection=camera.projectionMatrix.elements;
    u.viewScale.value.set(1/projection[0],1/projection[5]);
    draw(finish,null);
  }
  return {render,available};
}
