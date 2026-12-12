import { skylight } from './Atmosphere.js';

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
    shader.fragmentShader='varying vec3 stationPosition;uniform float wagonZ;\n'+skylight+shader.fragmentShader;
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
      wet=max(wet,.82*(1.-smoothstep(.09,.31,diffuseColor.g+.044*sin(floorXZ.y*.87)+.026*sin(floorXZ.x*1.7))));
      vec2 joint=abs(mod(floorXZ+.7,1.4)-.7);
      float grout=smoothstep(.002,.016+fwidth(floorXZ.y)*.15,min(joint.x,joint.y));
      diffuseColor.rgb*=mix(.53,1.,grout)*(1.-.38*wet)*vec3(.69,.81,.94);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.49,wet);');
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      float sky=roofLight(stationPosition);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*(sun*vec3(.68,.42,.18)+sky*vec3(2.42,1.48,.61));
      // Intersect a perturbed reflection with the glazed ridge instead of
      // drawing the entire station a second time for a planar mirror.
      vec3 incident=normalize(stationPosition-cameraPosition);
      vec3 wn=normalize(vec3(0.,1.,0.)+.19*(vec4(normal,0.)*viewMatrix).xyz);
      vec3 r=reflect(incident,wn);
      vec2 pane=floorXZ+r.xz*(7.5/max(.01,r.y));
      float sheen=(1.-smoothstep(5.9,6.6,abs(pane.x)))*(1.-smoothstep(17.,18.5,abs(pane.y-16.)));
      sheen*=.23+.77*smoothstep(.06,.19,abs(mod(pane.y+2.6,1.2)-.6));
      sheen*=.25+.75*smoothstep(.08,.27,abs(mod(pane.x+1.59,3.18)-1.59));
      reflectedLight.indirectSpecular+=sheen*(.024+.21*wet)*grout*vec3(.8,.96,1.16);
      `);
  };
  return wagonZ;
}
