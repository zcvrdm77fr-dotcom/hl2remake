import { floorReflection } from './FloorReflection.js';
import { weatherMap } from './Patina.js';
import { skylight } from './Atmosphere.js?v=patina-1';

// Project the west windows onto the photographed floor. The tanker shadow uses
// the same wagon offset as the mesh, including the wrap at one coupling pitch.
export function lightArrivalsFloor(floor,impact){
  const wagonZ={value:0};
  const mat=floor.material.clone();floor.material=mat;
  mat.onBeforeCompile=shader=>{
    floorReflection(shader);
    shader.uniforms.weather={value:weatherMap()};
    shader.uniforms.wagonZ=wagonZ;
    shader.uniforms.impact={value:impact};
    shader.vertexShader='varying vec3 stationPosition;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      'stationPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
    shader.fragmentShader='uniform vec3 impact[3]; uniform sampler2D weather; varying vec3 stationPosition;uniform float wagonZ;\n'+skylight+shader.fragmentShader;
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
      vec3 fleck=texture2D(weather,floorXZ/5.68).rgb;
      float stain=texture2D(weather,floorXZ/16.2).r;
      float edge=1.-smoothstep(0.,2.8,min(15.45-abs(floorXZ.x),17.85-abs(floorXZ.y-16.)));
      float runoff=1.-smoothstep(.5,3.6,abs(floorXZ.x+12.4));
      float wet=smoothstep(.55,.684,.52*stain+.33*fleck.r+.12*fleck.g+.24*runoff+.06*edge);
      vec2 drip=(floorXZ-vec2(-.83,20.56))/vec2(2.14,1.64);
      wet=max(wet,1.-smoothstep(.74,.97,length(drip)+.66*(fleck.r-.5)+.37*(fleck.g-.5)));
      vec2 grid=floorXZ/1.05;
      float tone=fract(52.982*fract(dot(floor(grid),vec2(.06711056,.00583715))));
      vec2 joint=abs(fract(grid+.5)-.5);
      vec2 pixel=fwidth(grid);
      vec2 line=1.-smoothstep(vec2(.001),.008+.55*pixel,joint);
      float grout=1.-max(line.x/(1.+35.*pixel.x),line.y/(1.+35.*pixel.y));
      float dry=(.71+.28*fleck.g+.24*stain+.13*tone-.34*edge)*mix(.37,1.,grout);
      diffuseColor.rgb*=dry*(1.-.28*wet)*vec3(.72,.79,.87);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor=mix(max(.67,roughnessFactor)+.09*fleck.r,.23+.1*fleck.g,wet);');
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      float sky=roofLight(stationPosition);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*(sun*vec3(.46,.51,.55)+sky*vec3(.23,.20,.16));
      // Project the glazed ridge analytically outside the capture or in lean mode.
      vec3 incident=normalize(stationPosition-cameraPosition);
      vec3 baseNormal=(vec4(normal,0.)*viewMatrix).xyz;
      // A packet of short waves bends both the live reflection and the
      // fallback skylight. Fade it before its wavelength falls below a pixel.
      vec2 slope=vec2(0.);
      if(dot(drip,drip)<1.&&wet>.01){
        for(int i=0;i<3;i++){
          vec2 offset=floorXZ-impact[i].xy;
          float d=length(offset),t=impact[i].z;
          float wave=d-.76*t;
          float envelope=(1.-smoothstep(.0,.14,abs(wave)))*(1.-smoothstep(.21,1.12,t));
          slope+=offset/max(.025,d)*sin(86.*wave)*envelope;
        }
        slope*=wet*(1.-smoothstep(.016,.052,max(pixel.x,pixel.y)));
        baseNormal.xz+=slope*.36;
        reflectedLight.indirectSpecular+=vec3(.05,.07,.08)*abs(slope.y);
      }
      vec3 wn=normalize(vec3(0.,1.,0.)+mix(.72,.15,wet)*baseNormal);
      vec3 r=reflect(incident,wn);
      vec2 pane=floorXZ+r.xz*(7.5/max(.01,r.y));
      float sheen=(1.-smoothstep(5.9,6.6,abs(pane.x)))*(1.-smoothstep(17.,18.5,abs(pane.y-16.)));
      sheen*=.23+.77*smoothstep(.06,.19,abs(mod(pane.y+2.6,1.2)-.6));
      sheen*=.25+.75*smoothstep(.08,.27,abs(mod(pane.x+.765,1.53)-.765));
      vec3 ridge=sheen*(.008+.23*wet)*vec3(.8,.96,1.16);
      reflectedLight.indirectSpecular+=grout*wetReflection(stationPosition,baseNormal,wet,ridge);
      `);
  };
  return wagonZ;
}
