import * as THREE from 'three';

// Bake tileable fields only once. Red is broad staining, green fine pitting,
// blue elongated rain runs. All three are linear data, shared across finishes.
let weather;
export function weatherMap(){
  if(weather)return weather;
  const n=256, pixels=new Uint8Array(n*n*4);
  let seed=127;
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const fields=new Float32Array(pixels.length);
  function octave(channel,width,height,weight){
    const grid=Float32Array.from({length:width*height},noise);
    const smooth=x=>x*x*(3-2*x);
    for(let i=0;i<n;i++){
      const v=i*height/n,y=Math.floor(v),t=smooth(v-y);
      const a=y*width,b=((y+1)%height)*width;
      for(let j=0;j<n;j++){
        const u=j*width/n,x=Math.floor(u),s=smooth(u-x),x1=(x+1)%width;
        const lo=grid[a+x]*(1-s)+grid[a+x1]*s,hi=grid[b+x]*(1-s)+grid[b+x1]*s;
        fields[(i*n+j)*4+channel]+=weight*((1-t)*lo+t*hi);
      }
    }
  }
  for(const [w,f] of [[4,.43],[8,.25],[16,.14],[32,.09],[64,.06],[128,.03]])octave(0,w,w,f);
  for(const [w,f] of [[32,.4],[64,.25],[128,.2],[256,.15]])octave(1,w,w,f);
  for(const [w,f] of [[16,.37],[64,.35],[128,.21],[256,.07]])octave(2,w,w/8,f);
  for(let i=0;i<pixels.length;i+=4){
    for(let k=0;k<3;k++)pixels[i+k]=Math.min(255,Math.max(0,128+420*(fields[i+k]-.5)));
    pixels[i+3]=255;
  }
  weather=new THREE.DataTexture(pixels,n,n);
  weather.wrapS=weather.wrapT=THREE.RepeatWrapping;
  weather.generateMipmaps=true;
  weather.minFilter=THREE.LinearMipmapLinearFilter;weather.magFilter=THREE.LinearFilter;
  weather.needsUpdate=true;
  return weather;
}

// Stable world-space seams across the static wall pieces, including those
// merged into one draw. Keep the centre of each wall relatively dry.
export function weatherWalls(mats){
  for(const material of [mats.concrete,mats.dado,mats.masonry,mats.ceiling]){
    material.onBeforeCompile=shader=>{
      shader.uniforms.weather={value:weatherMap()};
      shader.vertexShader='varying vec3 stationWall;\n'+shader.vertexShader.replace('#include <project_vertex>',
        'stationWall=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
      shader.fragmentShader='varying vec3 stationWall; uniform sampler2D weather;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float height=stationWall.y+.08;
        vec2 face=vec2(dot(stationWall.xz,vec2(1.0)),height);
        vec3 patina=texture2D(weather,face/vec2(5.3,4.7)).rgb;
        float soil=texture2D(weather,stationWall.xz*.08+height*.09).r;
        float weep=smoothstep(.43,.88,patina.b+.41*(soil-.5));
        float splash=1.-smoothstep(.0,.32+soil*.51,height+patina.g*.21);
        float leak=smoothstep(2.2,4.56,height+patina.r-.53)*weep*(1.-smoothstep(4.3,4.7,height));
        float film=.26*patina.r+.29*patina.g+.76*leak+.7*splash;
        diffuseColor.rgb*=mix(vec3(1.14),vec3(.31,.28,.22),min(1.,film));
        diffuseColor.rgb*=.49+.51*smoothstep(0.,.39,height);
      `);
    };
  }
}

// Local UVs keep the wear on moving surfaces. Oxidised areas are dull,
// while the exposed metal catches small irregular glints.
export function rubbedMetal(material){
  material.onBeforeCompile=shader=>{
    shader.uniforms.weather={value:weatherMap()};
    shader.vertexShader='varying vec2 wearUV;\n'+shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nwearUV=uv;');
    shader.fragmentShader='varying vec2 wearUV; uniform sampler2D weather;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 wear=texture2D(weather,wearUV*vec2(1.,.75)).rgb;
        float scuff=texture2D(weather,wearUV.yx*vec2(1.7,.26)).b;
        float bare=smoothstep(.78,.97,wear.g*.55+scuff*.51+.22*(wear.r-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb*(.43+.64*wear.r+.41*wear.g),vec3(.39,.385,.348),bare);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.3*(wear.b-.4)-.19*bare,.25,.95);
      `);
  };
  return material;
}
