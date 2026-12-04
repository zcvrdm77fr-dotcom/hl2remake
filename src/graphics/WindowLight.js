// Project the west windows onto the photographed floor. The tanker shadow uses
// the same wagon offset as the mesh, including the wrap at one coupling pitch.
export function lightArrivalsFloor(floor){
  const wagonZ={value:0};
  const mat=floor.material.clone();floor.material=mat;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.wagonZ=wagonZ;
    shader.vertexShader='varying vec3 stationPosition;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      'stationPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
    shader.fragmentShader='varying vec3 stationPosition;uniform float wagonZ;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 floorXZ=stationPosition.xz;
      float fromWindow=floorXZ.x+15.48;
      float atPane=floorXZ.y+fromWindow*.27;
      float h=fromWindow*.18;
      float windowMask=smoothstep(1.30,1.43,h)*(1.-smoothstep(3.83,4.0,h));
      windowMask*=smoothstep(2.98,3.18,atPane)*(1.-smoothstep(24.85,25.08,atPane));
      float mullion=abs(mod(atPane-3.+1.375,2.75)-1.375);
      windowMask*=mix(.12,1.,smoothstep(.033,.14,mullion));
      windowMask*=mix(.16,1.,smoothstep(.025,.11,abs(h-3.14)));
      float atTrack=floorXZ.y+(fromWindow+5.72)*.27;
      float wagon=abs(mod(atTrack-wagonZ+4.7,9.4)-4.7);
      float roof=2.65-.64*smoothstep(2.85,3.74,wagon);
      float behindTank=(1.-smoothstep(roof-.13,roof+.13,h+1.03))*(1.-smoothstep(3.52,3.84,wagon));
      float sun=windowMask*(1.-.91*behindTank);
      // Rain tracked in from the window-side passage dries toward the room centre.
      vec2 wetUV=(floorXZ-vec2(-12.4,17.1))/vec2(2.15,5.6);
      float wet=(1.-smoothstep(.35,1.02,length(wetUV)+.13*sin(floorXZ.y*2.7)+.11*sin(floorXZ.x*4.4)));
      wet*=smoothstep(.18,.57,diffuseColor.g);
      diffuseColor.rgb*=1.-.22*wet;
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.24,wet);');
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
      '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=sun*diffuseColor.rgb*vec3(.69,.46,.24);');
  };
  return wagonZ;
}
