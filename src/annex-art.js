import { stationSign } from './graphics/StationSigns.js';
import { stationClock } from './graphics/StationClock.js';
import * as THREE from 'three';

function panel(parent,position,size,paint){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;
  const g=canvas.getContext('2d');paint(g);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshStandardMaterial({map:tex,roughness:.77,metalness:.09}));
  mesh.position.set(...position);parent.add(mesh);return mesh;
}

function lightPool(){
  const c=document.createElement('canvas');c.width=128;c.height=128;
  const g=c.getContext('2d'),glow=g.createRadialGradient(64,64,2,64,64,63);
  glow.addColorStop(0,'rgba(255,255,255,.62)');glow.addColorStop(.28,'rgba(255,255,255,.26)');
  glow.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=glow;g.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(c);
}

// Resistance spotters point out the route through the occupied station.
function signalman(parent){
  const rig=new THREE.Group();parent.add(rig);
  const coat=new THREE.MeshStandardMaterial({color:0x575f55,roughness:.94});
  const trousers=new THREE.MeshStandardMaterial({color:0x434a4b,roughness:.93});
  const boots=new THREE.MeshStandardMaterial({color:0x38352e,roughness:.74});
  const skin=new THREE.MeshStandardMaterial({color:0xa58065,roughness:.86});
  const hair=new THREE.MeshStandardMaterial({color:0x4c433b,roughness:.95});
  const round=new THREE.SphereGeometry(1,16,12);
  function shape(owner,x,y,z,sx,sy,sz,material){
    const part=new THREE.Mesh(round,material);part.scale.set(sx,sy,sz);
    part.position.set(x,y,z);owner.add(part);part.castShadow=part.receiveShadow=true;return part;
  }
  for(const side of [-1,1]){
    shape(rig,side*.112,.69,side*.032,.101,.267,.115,trousers).rotation.z=side*.035;
    shape(rig,side*.116,.32,side*.043,.081,.235,.096,trousers);
    shape(rig,side*.116,.102,.056+side*.043,.093,.106,.161,boots);
  }
  shape(rig,0,.91,0,.22,.174,.144,trousers);
  shape(rig,0,1.16,-.015,.247,.302,.163,coat);
  shape(rig,0,1.365,0,.284,.118,.145,coat);
  for(const side of [-1,1]){
    shape(rig,side*.137,1.23,.113,.063,.071,.018,coat);
    shape(rig,side*.092,1.411,.075,.092,.032,.066,coat).rotation.z=side*.37;
  }
  shape(rig,0,1.46,0,.077,.085,.081,skin);
  const head=new THREE.Group();head.position.y=1.61;rig.add(head);
  shape(head,0,0,.006,.117,.157,.109,skin);
  shape(head,0,.005,.105,.031,.043,.039,skin);
  shape(head,0,-.071,.055,.091,.069,.069,skin);
  shape(head,0,.014,-.046,.121,.136,.092,hair);
  for(const side of [-1,1]){
    shape(head,side*.114,-.006,.002,.022,.042,.024,skin);
    shape(head,side*.046,.032,.102,.021,.005,.006,hair);
  }
  shape(head,-.004,.112,-.007,.128,.071,.122,trousers);
  shape(head,0,.081,.097,.117,.016,.105,trousers);
  const arms=[];
  for(const side of [-1,1]){
    const shoulder=new THREE.Group();shoulder.position.set(side*.24,1.355,0);rig.add(shoulder);arms.push(shoulder);
    shape(shoulder,side*.032,-.124,-.01,.082,.168,.085,coat);
    shape(shoulder,side*.044,-.342,.021,.061,.142,.069,coat).rotation.x=-.19;
    shape(shoulder,side*.044,-.489,.054,.047,.079,.049,skin);
  }
  rig.visible=false;
  return function update(time,stage,feet,log,transmitted){
    let pos=null;
    if(stage===4)pos=[2.5,-100];
    else if(stage>=5&&stage<=9&&!log.has('shaftLog')&&feet.z>-154)pos=[4.2,-142];
    else if(stage>=6&&stage<=9&&!log.has('freightLog')&&feet.z<-151&&feet.z>-196)pos=[-13,-162];
    else if(stage===9&&!transmitted&&log.has('shaftLog')&&log.has('freightLog'))pos=[6.9,-255];
    rig.visible=!!pos&&Math.hypot(feet.x-pos[0],feet.z-pos[1])<31;
    if(!rig.visible)return;
    rig.position.set(pos[0],.025,pos[1]);
    const bearing=Math.atan2(feet.x-pos[0],feet.z-pos[1]);
    rig.rotation.y=pos[0]>0?-.75:.85;
    head.rotation.y=THREE.MathUtils.clamp(Math.atan2(Math.sin(bearing-rig.rotation.y),Math.cos(bearing-rig.rotation.y)),-.8,.8);
    arms[1].rotation.x=-.54+.022*Math.sin(time*1.35);arms[0].rotation.x=-.08;
    rig.rotation.z=.012;
  };
}

export function dressAnnex(world){
  const group=world.worldGroup;
  const animateSignalman=signalman(group);
  const tickClock=stationClock(group);tickClock(0);
  // Fixed train times are painted on hinged leaves. Each row has a separate departure.
  const board=panel(group,[-9.6,2.95,-1.62],[6.3,1.95],g=>{
    g.fillStyle='#3a3b36';g.fillRect(0,0,768,256);
    g.strokeStyle='#686963';g.lineWidth=4;g.strokeRect(3,3,762,250);
    g.textAlign='left';g.fillStyle='#ddd7c3';g.font='26px Arial';g.fillText('Departures',24,39);
    g.font='15px Arial';g.fillText('TRACK',568,40);g.fillText('STATUS',646,40);
    const rows=[['07.10','EAST DEPOT','3','GONE'],['07.18','CANAL JCT','2','HELD'],['07.42','SOUTH YARD','1','']];
    rows.forEach(([time,place,track,status],i)=>{
      const y=54+i*63;
      g.fillStyle='#222522';g.fillRect(16,y,735,52);g.font='30px monospace';g.fillStyle='#d6d1bc';
      g.fillText(time,29,y+36);g.fillText(place,175,y+36);g.fillText(track,583,y+36);
      g.font='19px monospace';g.fillStyle=i===1?'#e1ba76':'#bfc4b6';g.fillText(status,648,y+33);
      g.fillStyle='#181b184d';g.fillRect(17,y+25,734,2);
    });
  });
  board.receiveShadow=true;
  stationSign(group,9.3,2.95,-1.67,4.2,1.28,0,'Pass control','Present one pass per person');
  stationSign(group,-10.6,3,-79.67,3.4,1.02,0,'Evidence store','Collect keys at the desk');
  const pumpBoard=stationSign(group,-7,3.1,-240.77,3.0,.95,0,'Flood door','Shut valve before opening');
  world.lower.sluice.attach(pumpBoard);
  const pool=lightPool(), floor=new THREE.PlaneGeometry(1,1);
  const pools=[
    [10,14.4,8,7,0xf5b86b],[0,-1,8,5,0xe3a05d],[0,-57.3,14,14,0x55ded7],
    [-8,-60.2,6,6,0x80e9e3],[0,-133,7,16,0x7bbec9],[12,-178,7,8,0xf9af5d],
    [0,-216,12,16,0x6bbec0],[0,-255,8,12,0xffac69]
  ];
  for(const [x,z,w,d,color] of pools){
    const light=new THREE.Mesh(floor,new THREE.MeshBasicMaterial({map:pool,color,transparent:true,opacity:.27,depthWrite:false,blending:THREE.AdditiveBlending}));
    light.rotation.x=-Math.PI/2;light.position.set(x,.004,z);light.scale.set(w,d,1);group.add(light);
  }

  // Inlaid wayfinding strip leads from arrivals to the security desk.
  const stripe=new THREE.MeshStandardMaterial({color:0xa89462});
  for(const [x,z,width,depth] of [[2.3,22.4,.13,8.0],[5.3,18.45,6.12,.13],[8.3,17.1,.13,2.8]]){
    const strip=new THREE.Mesh(floor,stripe);strip.position.set(x,-.055,z);
    strip.rotation.x=-Math.PI/2;strip.scale.set(width,depth,1);group.add(strip);
  }
  const core=world.reactorCore.parent;
  const coils=new THREE.Group();core.add(coils);
  for(const [offset,color] of [[0,0xa0ffed],[Math.PI,0xee9855]]){
    const points=[];
    for(let i=0;i<=80;i++){
      const a=i/80*Math.PI*4+offset;
      points.push(new THREE.Vector3(1.38*Math.cos(a),.89+i/80*2.7,1.38*Math.sin(a)));
    }
    const curve=new THREE.CatmullRomCurve3(points);
    coils.add(new THREE.Mesh(new THREE.TubeGeometry(curve,64,.055,6,false),new THREE.MeshBasicMaterial({color})));
  }
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:pool,color:0x5ceae0,opacity:.38,
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  glow.position.y=2.3;glow.scale.set(6,5,1);core.add(glow);

  const places=[];
  for(let i=0;i<420;i++){
    const z=29-((i*137.29)%350),x=Math.sin(i*17.27)*6.0;
    places.push(x,.25+((i*1.637)%4),z);
  }
  const dustGeometry=new THREE.BufferGeometry();
  dustGeometry.setAttribute('position',new THREE.Float32BufferAttribute(places,3));
  const dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xe6cbac,map:pool,size:.033,
    opacity:.20,transparent:true,depthWrite:false}));
  group.add(dust);
  return function animate(time,stage,feet,journal,transmitted){
    if(feet.z>-13)tickClock(time);
    animateSignalman(time,stage,feet,journal,transmitted);
    coils.rotation.y=time*(world.powerOn?.46:.18);
    glow.material.opacity=(world.powerOn?.53:.31)+.06*Math.sin(time*2.4);
    dust.position.x=.16*Math.sin(time*.28);dust.position.y=.12*Math.sin(time*.36);
  };
}
