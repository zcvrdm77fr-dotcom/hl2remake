import * as THREE from 'three';
import { concourse } from './Concourse.js?v=freight-2';
import { rubbedMetal } from './Patina.js';
import { metreUV } from './IndustrialSurfaces.js';
import { placeProp } from './SurveyProps.js?v=survey-3';

const brass=new THREE.MeshStandardMaterial({color:0x908061,roughness:.57,metalness:.64});
const enamel=new THREE.MeshStandardMaterial({color:0x334748,roughness:.65,metalness:.32});
const charcoal=new THREE.MeshStandardMaterial({color:0x222a2c,roughness:.58,metalness:.37});
const opal=new THREE.MeshStandardMaterial({color:0xffe6ad,emissive:0xffba70,emissiveIntensity:2.6});
const paper=new THREE.MeshStandardMaterial({color:0xe9d7b6,roughness:.87,side:THREE.DoubleSide});
const plane=new THREE.PlaneGeometry(1,1);
function part(parent,x,y,z,w,h,d,mat){
  const piece=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  piece.position.set(x,y,z);piece.receiveShadow=true;parent.add(piece);
  return piece;
}
function print(parent,x,y,z,w,h,paint,lit=false){
  const c=document.createElement('canvas');
  c.width=640;c.height=Math.round(640*h/w);
  paint(c.getContext('2d'),c.width,c.height);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const mat=lit?new THREE.MeshBasicMaterial({map}):new THREE.MeshStandardMaterial({map,roughness:.76});
  const sheet=new THREE.Mesh(plane,mat);sheet.position.set(x,y,z);sheet.scale.set(w,h,1);
  parent.add(sheet);return sheet;
}

function kiosk(world){
  const g=world.worldGroup;
  // The teller's worktop and the pass stay accessible from both aisles.
  const x=10.96,z=11.73;
  const back=part(g,x,1.56,z,5.84,3.28,.27,enamel);
  world.colliders.push({minX:x-2.95,maxX:x+2.95,minY:0,maxY:3.3,minZ:z-.18,maxZ:z+.18});
  back.castShadow=true;
  const glass=new THREE.MeshStandardMaterial({
    map:world.mats.concrete.map,color:0x96a9a4,metalness:.21,roughness:.46,
    normalMap:world.mats.dado.normalMap,normalScale:new THREE.Vector2(.21,.21),emissive:0x32443e,emissiveIntensity:.31
  });
  // Narrow glazing beads, an iron kick rail and recessed sill.
  part(g,x,.021,z+.18,5.86,.19,.28,charcoal);
  for(const y of [1.01,2.88,3.075])part(g,x,y,z+.204,5.84,.045,.112,charcoal);
  for(const s of [-1,0,1]){
    const a=x+s*1.87;
    part(g,a,1.98,z+.141,1.71,1.76,.04,glass);
    for(let i=-2;i<=2;i++)part(g,a+i*.34,1.98,z+.176,.027,1.77,.035,brass);
    for(const y of [1.08,2.38,2.86])part(g,a,y,z+.185,1.81,.048,.045,brass);
    for(let i=-3;i<=3;i++)part(g,a+i*.232,.5,z+.155,.055,.92,.035,charcoal);
  }
  for(const a of [x-2.82,x-.93,x+.93,x+2.82]){
    part(g,a,1.58,z+.16,.109,3.2,.19,enamel);
    part(g,a,.32,z+.19,.17,.76,.23,brass);
  }
  part(g,x,1.04,z+.21,5.87,.078,.31,brass);
  part(g,x,3.39,13.07,6.14,.28,3.01,enamel).castShadow=true;
  for(const y of [3.23,3.53])part(g,x,y,13.07,6.25,.04,3.11,brass);
  part(g,x,3.17,13.55,4.2,.039,.095,opal);
  for(const side of [-1,1]){
    const pole=x+side*2.85;
    part(g,pole,1.57,14.4,.142,3.32,.142,enamel);
    for(const y of [.15,1.0,3.07])part(g,pole,y,14.4,.19,.14,.19,brass);
    world.colliders.push({minX:pole-.1,maxX:pole+.1,minY:0,maxY:3.27,minZ:14.3,maxZ:14.5});
  }
  print(g,x,3.39,14.585,5.54,.291,(ctx,w,h)=>{
    ctx.fillStyle='#212f2e';ctx.fillRect(0,0,w,h);
    ctx.font='bold 22px Arial';ctx.textAlign='center';ctx.fillStyle='#d5c6a9';
    ctx.fillText('0 2       /       T I C K E T S      &      P A R C E L S',w/2,h*.75);
  });
  for(const a of [x-2.85,x+2.85]){
    const dir=Math.sign(a-x);
    for(const z of [14.4,12.0]){
      const brace=part(g,a-dir*.33,2.95,z,.071,.85,.063,enamel);
      brace.rotation.z=dir*.91;
    }
    part(g,a,3.19,13.13,.14,.08,2.79,charcoal);
    part(g,a,2.95,14.4,.175,.064,.175,charcoal);
  }
  for(const y of [3.214,3.56])part(g,x,y,14.55,6.27,.043,.144,charcoal);
  // A timetable behind glass and a small stack of tickets by the radio.
  print(g,9.12,2.04,z+.22,1.05,1.37,(ctx,w,h)=>{
    ctx.fillStyle='#e7d6b3';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#263a39';ctx.font='bold 65px sans-serif';ctx.fillText('FEN LINE',34,94);
    for(let i=0;i<13;i++){
      ctx.fillStyle=i===3?'#ae4728':i%2?'#d8c8a9':'#bcb8a1';ctx.fillRect(25,139+i*51,590,49);
      ctx.fillStyle='#242e29';ctx.font='29px monospace';
      ctx.fillText(String(6+Math.floor(i/3)).padStart(2,'0')+'.'+['18','32','44'][i%3]+'   '+['LOCK NINE','NORTHAM','EASTMERE'][i%3]+'   '+(i===3?2:i%4+1),44,175+i*51,545);
    }
  });
  // The teller kept the envelopes behind the bars, beside the timetable.
  for(let row=0;row<3;row++)for(let col=0;col<4;col++){
    const a=11.94+col*.409,y=1.28+row*.36;
    part(g,a,y,z+.242,.398,.347,.15,charcoal);
    part(g,a,y,z+.322,.369,.309,.021,enamel);
    part(g,a,y+.045,z+.341,.18,.082,.022,brass);
    part(g,a,y+.045,z+.354,.156,.054,.009,paper);
    part(g,a,y-.065,z+.36,.118,.043,.051,brass);
  }
  for(let i=0;i<4;i++){
    const leaf=part(g,11.02,1.014+i*.002,14.86,.34,.002,.25,paper);
    leaf.rotation.y=.27+i*.055;
  }
  part(g,11.04,1.024,14.83,.21,.012,.012,brass).rotation.y=-.14;
  for(const [a,b,ang] of [[-8.5,15.95,.36],[-6.94,8.14,-.27],[13.2,12.46,-.1]]){
    placeProp(g,'case',a,-.076,b,[.71,.31,.43],ang);
    world.colliders.push({minX:a-.38,maxX:a+.38,minY:0,maxY:.25,minZ:b-.26,maxZ:b+.26});
  }
}

// A repeating physical motif connects the relief crossing and the 07.18.
function poster(g,side,z,palette){
  const {ink,sun,sky,title}=palette;
  const sheet=print(g,side*15.32,2.77,z,1.63,2.36,(c,w,h)=>{
    c.fillStyle='#d9c694';c.fillRect(0,0,w,h);
    c.fillStyle=sky;c.fillRect(15,15,w-30,h-30);
    c.fillStyle=sun;c.beginPath();c.arc(377,329,197,0,Math.PI*2);c.fill();
    c.fillStyle=ink;
    for(const [x,y,a,b] of [[15,398,610,170],[142,306,52,98],[205,255,21,161],[455,280,89,158],[480,177,22,175],[37,340,86,75]]){
      c.fillRect(x,y,a,b);
    }
    for(let i=0;i<12;i++){
      c.fillStyle=i%3?'#dec58f':ink;c.fillRect(32+i*50,456,35,45);
    }
    function polygon(color,points){
      c.fillStyle=color;c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.closePath();c.fill();
    }
    polygon(ink,[[15,554],[625,554],[625,782],[15,782]]);
    for(const x of [51,151,344,532]){
      polygon(sun,[[305,566],[x,770],[x+40,770],[310,566]]);
    }
    c.fillStyle=ink;c.font='bold 92px Arial';c.fillText(title,46,122,537);
    c.fillRect(15,770,610,141);
    c.font='bold 31px Arial';c.fillStyle='#f9deac';c.fillText('W E S T    /    0 7 . 1 8',44,851);
    for(let i=0;i<2600;i++){
      c.fillStyle=i%2?'#10191c38':'#f9deac33';
      c.fillRect(i*31.7%w,i*i*7.7%h,1+i%4,1+i%3);
    }
    c.fillStyle='#cabb9444';c.fillRect(0,h*.5,w,5);c.fillRect(317,0,4,h);
  });
  sheet.rotation.y=-side*Math.PI/2;
}

export function detailStation(world){
  const g=world.worldGroup;
  for(const mat of [brass,enamel,charcoal])rubbedMetal(mat);
  concourse(world);
  kiosk(world);
  poster(g,1,16.1,{ink:'#202f36',sun:'#feaa47',sky:'#ba653f',title:'REDBANK'});
  poster(g,1,9.6,{ink:'#252c38',sun:'#F0BC7D',sky:'#62958a',title:'LOCKS'});
  poster(g,-1,27.1,{ink:'#173337',sun:'#eee0a1',sky:'#d38148',title:'REDBANK'});
  // Close the returns at changes in room width. Otherwise one can simply
  // walk into the empty space outside the shell and around the sluice.
  for(const [z,from,to] of [[-34,6.18,16.5],[-80,6,7.5],[-152,7.03,17],[-198,11.9,17],[-242,11.85,15.2],[-112,0,7.4]]){
    for(const side of [-1,1]){
      const x=side*(to+from)*.5,w=to-from;
      metreUV(part(g,x,2.34,z,w,4.86,.34,world.mats.masonry),3.2);
      world.colliders.push({minX:x-w*.5,maxX:x+w*.5,minY:0,maxY:4.8,minZ:z-.17,maxZ:z+.17});
    }
  }
  // The ceiling-mounted work lights share a cable, slack between each pair.
  const cable=new THREE.MeshStandardMaterial({color:0x23201c,roughness:.77});
  for(const [x,a,b,h] of [[-5.8,-39,-78,4.44],[6.8,-38,-77,4.4],[-8.9,-153,-192,4.38],[8.9,-153,-192,4.38]]){
    for(let i=0;i<2;i++){
      const points=[];
      for(let j=0;j<=32;j++)points.push(new THREE.Vector3(x+i*.13,h-(.65+i*.32)*Math.abs(Math.sin(j*Math.PI/8)),a+(b-a)*j/32));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),64,.018,6,false),cable));
    }
  }
  for(const [x,z,rgb] of [[-7.9,-60,0x86e1e3],[8.1,-70,0xff8844],[5.65,-142,0x56bfb9],[-14,-162,0x76c7c7],
    [12.4,-178,0xff973e],[-8.7,-224,0xff8c4c],[0,-254,0xe9b971],[5.4,-254,0x77c8e8],[-1,-313,0xffb05f]]){
    const lamp=new THREE.PointLight(rgb,11,8);
    lamp.position.set(x,2.65,z+1.24);g.add(lamp);
  }
  const shade=document.createElement('canvas');shade.width=shade.height=96;
  const c=shade.getContext('2d'),grad=c.createRadialGradient(48,48,1,48,48,48);
  grad.addColorStop(0,'rgba(0,0,0,.92)');grad.addColorStop(.51,'rgba(0,0,0,.69)');grad.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=grad;c.fillRect(0,0,96,96);
  const map=new THREE.CanvasTexture(shade);
  function shadow(x,z,w,d){
    const mesh=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.83}));
    mesh.position.set(x,-.063,z);mesh.rotation.x=-Math.PI/2;mesh.scale.set(w,d,1);
    g.add(mesh);return mesh;
  }
  // Bake contact under fixed furniture into one instanced draw per chamber.
  const fixed=new Map();
  for(const col of world.colliders){
    const w=col.maxX-col.minX,d=col.maxZ-col.minZ;
    if(col.minY>.05||w>4||d>4||world.physicsProps.some(p=>p.collider===col))continue;
    const z=(col.maxZ+col.minZ)*.5,x=(col.maxX+col.minX)*.5;
    const section=Math.floor(z/35);
    if(!fixed.has(section))fixed.set(section,[]);
    const obj=new THREE.Object3D();obj.rotation.x=-Math.PI/2;obj.position.set(x,-.064,z);obj.scale.set(w*1.66+.48,d*1.66+.48,1);
    obj.updateMatrix();fixed.get(section).push(obj.matrix);
  }
  const mat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.75});
  for(const items of fixed.values()){
    const mesh=new THREE.InstancedMesh(plane,mat,items.length);
    items.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));g.add(mesh);
  }
  const moving=world.physicsProps.map(p=>({p,patch:shadow(0,0,p.radius*3.65,p.radius*3.65)}));
  return ()=>{
    for(const {p,patch} of moving){
      const {x,y,z}=p.root.position;
      patch.visible=!p.anchored && y<1.6;
      patch.position.set(x,-.06,z);patch.material.opacity=.95/(1+y*4);
    }
  };
}
