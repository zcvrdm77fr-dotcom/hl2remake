import * as THREE from 'three';
import { plate, windows } from '../Crossing.js';
import { rubbedMetal } from './Patina.js';
import { metreUV } from './IndustrialSurfaces.js';

const iron=new THREE.MeshStandardMaterial({color:0x303738,metalness:.57,roughness:.55});
const paint=new THREE.MeshStandardMaterial({color:0x9b622f,metalness:.23,roughness:.69});
const line=new THREE.MeshStandardMaterial({color:0x979b92,metalness:.64,roughness:.35});
const dark=new THREE.MeshStandardMaterial({color:0x182628,roughness:.64});
const bulb=new THREE.MeshStandardMaterial({color:0xffe6c6,emissive:0xffd694,emissiveIntensity:4});
for(const finish of [iron,paint,line])rubbedMetal(finish);
function part(parent,x,y,z,geo,material){
  const piece=new THREE.Mesh(geo,material);
  piece.position.set(x,y,z);parent.add(piece);piece.receiveShadow=true;return piece;
}
function block(parent,x,y,z,w,h,d,m){
  return part(parent,x,y,z,new THREE.BoxGeometry(w,h,d),m);
}
function wheel(parent,x,y,z,r,d,m){
  const mesh=part(parent,x,y,z,new THREE.CylinderGeometry(r,r,d,24),m);
  mesh.rotation.x=Math.PI/2;return mesh;
}
function label(parent,x,y,z,w,h,title,small){
  const c=document.createElement('canvas');c.width=640;c.height=200;
  const g=c.getContext('2d');g.fillStyle='#18292b';g.fillRect(0,0,640,200);
  g.strokeStyle='#c48c4a';g.lineWidth=6;g.strokeRect(4,4,632,192);
  g.textAlign='center';g.fillStyle='#ffcb73';g.font='bold 73px sans-serif';g.fillText(title,320,92,592);
  g.font='bold 38px monospace';g.fillStyle='#d5d9bb';g.fillText(small,320,157,591);
  for(let i=0;i<940;i++){
    g.fillStyle=i%2?'#100b082e':'#c3ab812f';
    g.fillRect(i*89.71%640,(i*i*31.37)%200,1+i%6,1+i%3);
  }
  for(const x of [17,623])for(const y of [17,183]){
    g.fillStyle='#867863';g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fill();
    g.fillStyle='#292421';g.fillRect(x-4,y-1,8,2);
  }
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  return part(parent,x,y,z,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture}));
}

function weighbridge(world){
  const g=world.worldGroup,m=world.mats;
  const {x,z,radius}=plate;
  // An old hoist above the scale still carries its snatch block.
  for(const a of [-.89,.89]){
    block(g,x+a,4.14,z,.19,.39,5.6,iron);
    block(g,x+a,3.98,z,.31,.058,5.65,paint);
    wheel(g,x+a,3.69,z,.22,.71,line);
    block(g,x+a,3.23,z,.024,1.12,.025,dark);
  }
  for(const side of [-1,1]){
    for(const y of [4.31,4.03])block(g,x+side*.89,y,z,.34,.052,5.74,line);
    for(const offset of [-2,2])block(g,x+side*.89,4.51,z+offset,.12,.43,.17,iron);
    for(const [r,d,depth,mat] of [[.174,.043,.374,iron],[.117,.05,.403,line],[.056,.053,.445,dark]]){
      wheel(g,x+side*.89,3.69,z+depth,r,d,mat);
    }
    for(let j=0;j<7;j++)block(g,x+side*(.29+j*.058),3.64,z+.24,.029,.185,.021,dark);
  }
  block(g,x,3.62,z,2.52,.47,.47,paint);
  block(g,x,2.99,z,2.68,.82,.16,iron);
  label(g,x,2.99,z+.084,2.64,.8,'REDBANK','LOAD ONE DRUM');
  block(g,x,3.41,z+.134,2.76,.062,.243,iron);
  block(g,x,3.38,z+.185,2.17,.029,.067,bulb);
  const lamp=bulb.clone();
  for(const a of [-1.22,1.22])wheel(g,x+a,3.54,z+.28,.08,.105,lamp);
  const deck=new THREE.Group();
  deck.position.set(x,-.044,z);g.add(deck);
  part(deck,0,0,0,new THREE.CylinderGeometry(radius,radius,.06,72),iron);
  const band=part(g,x,-.042,z,new THREE.RingGeometry(radius,radius+.07,84),lamp);
  band.rotation.x=-Math.PI/2;
  for(let i=0;i<32;i++){
    const a=2*Math.PI*i/32;
    const stripe=block(g,x+Math.sin(a)*1.78,-.042,z+Math.cos(a)*1.78,.13,.012,.22,paint);
    stripe.rotation.y=a+.33;
  }
  for(let i=-6;i<=6;i++){
    block(deck,i*.218,.035,0,.046,.008,2*Math.sqrt(radius*radius-i*i*.218*.218),line);
  }
  const lampLight=new THREE.PointLight(0xff9f2d,15,7);
  lampLight.position.set(x,2.36,z+.27);g.add(lampLight);
  const drumPaint=paint.clone();drumPaint.color.setHex(0xe6a338);rubbedMetal(drumPaint);
  for(const p of world.physicsProps){
    if(p.kind!=='drum'||p.root.position.z>-153)continue;
    for(const y of [.34,.68]){
      part(p.root,0,y,0,new THREE.CylinderGeometry(.421,.421,.084,36,1,true),drumPaint);
    }
    label(p.root,0,.51,.43,.45,.144,'R / 02','COUNTERWEIGHT');
  }
  return (state,time)=>{
    const on=state.latched;
    lamp.emissive.setHex(on?0x52ebb4:0xff8616);
    lamp.color.setHex(on?0x69c6a9:0xef8d3b);
    lamp.emissiveIntensity=on?1.55:1.08+state.pressure*3+.32*Math.sin(time*3);
    lampLight.color.copy(lamp.emissive);
    lampLight.intensity=on?13:14+state.pressure*7;
    deck.position.y=-.044-.014*state.pressure;
  };
}

function inspectionCar(world){
  const g=world.worldGroup,body=new THREE.Group();
  g.add(body);
  for(const z of [-332.9,-331.1])block(g,0,.063,z,41,.115,.09,line);
  for(const a of [-1,1]){
    for(const b of [-1,1]){
      wheel(body,a*1.14,.42,b*.9,.315,.16,iron);
      wheel(body,a*1.14,.42,b*1.01,.159,.07,line);
    }
    block(body,a*1.42,1.24,0,.085,1.66,1.83,paint);
    block(body,a*1.31,1.24,.96,.073,1.66,.08,paint);
    wheel(body,a*1.2,1.06,1.05,.079,.07,bulb);
  }
  block(body,0,.71,0,3.28,.25,2.14,iron);
  block(body,0,1.01,0,2.91,.56,1.97,paint);
  block(body,0,1.73,-.87,2.9,1.05,.16,dark);
  block(body,0,1.73,.95,.084,1.02,.08,paint);
  block(body,0,2.22,0,3.2,.17,2.29,iron);
  block(body,0,2.121,0,2.38,.043,.15,bulb);
  label(body,0,1.03,1.014,.9,.29,'REDBANK','NIGHT CREW');
  part(body,0,2.46,0,new THREE.CylinderGeometry(.104,.156,.3,14),bulb);
  // A driver seen in silhouette through the warm cab.
  const jacket=new THREE.MeshStandardMaterial({color:0x544d37,roughness:.91});
  function oval(x,y,z,w,h,d,m){
    const obj=part(body,x,y,z,new THREE.SphereGeometry(1,12,10),m);obj.scale.set(w,h,d);
  }
  oval(-.63,1.39,.38,.245,.31,.145,jacket);
  oval(-.63,1.79,.4,.115,.151,.117,iron);
  oval(-.63,1.91,.435,.148,.07,.155,dark);
  const cabin=new THREE.PointLight(0xffc674,5,4);
  cabin.position.set(0,1.94,.72);body.add(cabin);
  const beacon=new THREE.PointLight(0xff9e33,6,6);
  beacon.position.set(0,2.79,0);body.add(beacon);
  body.visible=false;
  return state=>{
    body.visible=state.rescued;
    if(!body.visible)return;
    const t=THREE.MathUtils.smoothstep(state.distance,29,44);
    body.position.set(-11+8.8*t,.013*Math.sin(state.distance*3),-332);
    beacon.intensity=4+3*Math.sin(state.distance*1.65);
  };
}

function cab(world){
  const tram=world.lower.tram,m=world.mats;
  const green=m.steel.clone();green.color.setHex(0x687d72);
  for(const side of [-1,1]){
    const x=side*1.93;
    for(const z of [-5.7,-3.3,-.9,1.5,3.9]){
      metreUV(block(tram,x,1.11,z,.13,1.61,2.39,green),2.3);
      block(tram,x,2.47,z,.12,1.11,2.31,iron);
      block(tram,x-side*.071,2.47,z,.048,.87,2.07,dark);
      block(tram,x-side*.12,1.94,z,.09,.072,2.27,paint);
      block(tram,x-side*.1,1.37,z,.06,2.43,.064,line);
    }
    block(tram,side*1.6,3,-2.16,.09,.068,8.46,bulb);
    block(tram,side*1.8,1.96,-6.32,.15,2.55,.18,iron);
  }
  const rubber=m.dado.clone();rubber.color.setHex(0x68706d);rubber.roughness=.85;
  metreUV(block(tram,0,.31,0,4,.028,13,rubber),2.65);
  for(const x of [-1.12,1.12])block(tram,x,.69,-2.99,.083,.9,.13,iron);
  for(const x of [-1.5,1.5])block(tram,x,.328,-1.69,.13,.012,8.74,paint);
  block(tram,0,1.19,-2.94,2.44,.22,.33,green);
  const dials=label(tram,-.52,1.38,-2.87,.98,.30,'WEST  02','CROSSING BELL');
  dials.rotation.x=-.26;
  for(let i=0;i<8;i++)block(tram,-.91+i*.132,1.18,-2.72,.079,.047,.16,i===3?paint:iron);
  const lamps=windows.map((_,i)=>{
    const lens=bulb.clone();
    const x=.28+i*.38;
    wheel(tram,x,1.39,-2.901,.161,.16,iron);
    wheel(tram,x,1.39,-2.804,.114,.05,lens);
    return lens;
  });
  const lamp=new THREE.PointLight(0xffc78d,3.6,5);lamp.position.set(.66,2.61,-2.21);tram.add(lamp);
  const light=new THREE.PointLight(0xbae2ff,0,5);light.position.set(-.54,1.89,-3.5);tram.add(light);
  const signals=windows.map(([,to],i)=>{
    const z=-273-to-7;
    const lens=bulb.clone();
    for(const sign of [-1,1]){
      const x=sign*5.45;
      block(world.worldGroup,x,2.12,z,.17,4.24,.17,iron);
      block(world.worldGroup,x,1.95,z,1.06,2,.42,paint);
      wheel(world.worldGroup,x,2.17,z+.24,.43,.19,iron);
      wheel(world.worldGroup,x,2.17,z+.37,.32,.11,lens);
      label(world.worldGroup,x,1.32,z+.22,1,.31,'0'+(i+1),'BELL');
    }
    // A repeater over the running rail is visible through the narrow cab.
    block(world.worldGroup,0,3.8,z,11.1,.22,.21,iron);
    block(world.worldGroup,0,3.29,z,.92,.99,.24,dark);
    wheel(world.worldGroup,0,3.18,z+.19,.326,.15,paint);
    wheel(world.worldGroup,0,3.18,z+.29,.256,.1,lens);
    return lens;
  });
  return state=>{
    light.intensity=state.ready?5:0;
    for(let i=0;i<lamps.length;i++){
      const active=state.window===i&&state.ready;
      for(const lens of [lamps[i],signals[i]]){
        lens.emissive.setHex(i<state.rings?0x33edac:active?0xe7fbff:0x462307);
        lens.color.copy(lens.emissive);
        lens.emissiveIntensity=active?3.9:i<state.rings?.76:.28;
      }
    }
  };
}

export function crossingWorks(world){
  const scale=weighbridge(world),car=inspectionCar(world),lamps=cab(world);
  return (state,time)=>{
    scale(state,time);car(state);lamps(state);
  };
}
