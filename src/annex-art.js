import * as THREE from 'three';

function panel(parent,position,size,paint){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;
  const g=canvas.getContext('2d');paint(g);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({map:tex}));
  mesh.position.set(...position);parent.add(mesh);return mesh;
}

function lightPool(){
  const c=document.createElement('canvas');c.width=128;c.height=128;
  const g=c.getContext('2d'),glow=g.createRadialGradient(64,64,2,64,64,63);
  glow.addColorStop(0,'rgba(255,255,255,.62)');glow.addColorStop(.28,'rgba(255,255,255,.26)');
  glow.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=glow;g.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(c);
}

// A recorded light impression of Olli in the night shift's reflective jacket.
function signalman(parent){
  const rig=new THREE.Group();parent.add(rig);
  const cloth=new THREE.MeshBasicMaterial({color:0x67999a,transparent:true,opacity:.48,depthWrite:false});
  const tape=cloth.clone();tape.color.setHex(0xfac17a);
  const blue=cloth.clone();blue.color.setHex(0xbde6dc);
  function piece(geometry,material,x,y,z,owner=rig){
    const part=new THREE.Mesh(geometry,material);part.position.set(x,y,z);owner.add(part);return part;
  }
  for(const x of [-.14,.14]){
    piece(new THREE.CylinderGeometry(.112,.084,.79,7),cloth,x,.48,0);
    piece(new THREE.BoxGeometry(.20,.15,.30),cloth,x,.10,.045);
  }
  piece(new THREE.CylinderGeometry(.26,.31,.62,8),cloth,0,1.10,0);
  piece(new THREE.CylinderGeometry(.288,.29,.06,8),tape,0,1.10,0);
  piece(new THREE.SphereGeometry(.174,8,7),blue,0,1.63,.02);
  piece(new THREE.CylinderGeometry(.182,.184,.10,8),cloth,0,1.78,.02);
  piece(new THREE.BoxGeometry(.27,.035,.16),cloth,0,1.75,.16);
  const arm=new THREE.Group();arm.position.set(.26,1.36,0);rig.add(arm);
  piece(new THREE.CylinderGeometry(.086,.073,.50,7),cloth,0,-.22,0,arm);
  piece(new THREE.BoxGeometry(.16,.18,.15),tape,0,-.51,0,arm);
  piece(new THREE.CylinderGeometry(.09,.07,.50,7),cloth,-.30,1.13,0).rotation.z=-.12;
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
    rig.rotation.y=Math.atan2(feet.x-pos[0],feet.z-pos[1]);
    arm.rotation.x=-1.52+.25*Math.sin(time*2.7);arm.rotation.z=.35;
    cloth.opacity=.34+.09*Math.sin(time*3.1);blue.opacity=.5;tape.opacity=.72;
  };
}

export function dressAnnex(world){
  const group=world.worldGroup;
  const animateSignalman=signalman(group);
  // Enamel route boards with physical sector numbers, legible from the room entrance.
  const landscape=new THREE.TextureLoader().load('assets/surfaces/ridge-window.webp');
  landscape.colorSpace=THREE.SRGBColorSpace;
  const lookout=new THREE.Mesh(new THREE.PlaneGeometry(9.6,3.45),new THREE.MeshBasicMaterial({map:landscape,color:0xe9f3ff}));
  lookout.position.set(-9.8,2.57,-1.62);group.add(lookout);
  for (const x of [-4.84,-1.62,1.62,4.84]){
    const mullion=new THREE.Mesh(new THREE.BoxGeometry(.12,3.6,.19),world.mats.dark);
    mullion.position.set(x,0,.085);lookout.add(mullion);
  }
  const sill=new THREE.Mesh(new THREE.BoxGeometry(9.9,.18,.58),world.mats.lightSteel);
  sill.position.set(0,-1.75,.12);lookout.add(sill);
  const boards=[
    {pos:[9.3,3.05,-1.67],title:'SECURITY',number:'09',line:'KEYCARD DESK    /    EAST',color:'#f9ba74'},
    {pos:[-10.6,3,-79.67],title:'RESONANCE',number:'R2',line:'MAGNETIC CONTAINMENT',color:'#7defd8'},
    {pos:[-7,3.1,-240.77],title:'PUMP GALLERY',number:'B2',line:'MANUAL PRESSURE RETURN',color:'#e4bc6e'}
  ];
  for(const b of boards){
    const board=panel(group,b.pos,[7.8,2.6],g=>{
      g.fillStyle='#19292c';g.fillRect(0,0,768,256);g.fillStyle=b.color;g.fillRect(0,0,154,256);
      g.fillStyle='#17282a';g.font='bold 92px monospace';g.fillText(b.number,17,161);
      g.fillStyle='#edf0de';g.font='bold 51px sans-serif';g.fillText(b.title,183,126);
      g.fillStyle=b.color;g.font='23px monospace';g.fillText(b.line,185,173);
      g.fillRect(184,198,526,3);g.fillStyle='#879793';
      for(const x of [8,756])for(const y of [8,244])g.fillRect(x,y,4,4);
    });
    if(b.number==='B2')world.lower.sluice.attach(board);
  }
  const pool=lightPool(), floor=new THREE.PlaneGeometry(1,1);
  const pools=[
    [10,14.4,8,7,0xf5b86b],[0,-1,8,5,0xe3a05d],[0,-57.3,14,14,0x55ded7],
    [-8,-60.2,6,6,0x80e9e3],[0,-133,7,16,0x7bbec9],[12,-178,7,8,0xf9af5d],
    [0,-216,12,16,0x6bbec0],[0,-255,8,12,0xffac69]
  ];
  for(const [x,z,w,d,color] of pools){
    const light=new THREE.Mesh(floor,new THREE.MeshBasicMaterial({map:pool,color,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));
    light.rotation.x=-Math.PI/2;light.position.set(x,.004,z);light.scale.set(w,d,1);group.add(light);
  }

  // Inlaid wayfinding strip leads from arrivals to the security desk.
  const stripe=new THREE.MeshBasicMaterial({color:0xc2a16b});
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
  const dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xe6cbac,map:pool,size:.065,
    opacity:.5,transparent:true,depthWrite:false}));
  group.add(dust);
  return function animate(time,stage,feet,journal,transmitted){
    animateSignalman(time,stage,feet,journal,transmitted);
    coils.rotation.y=time*(world.powerOn?.46:.18);
    glow.material.opacity=(world.powerOn?.53:.31)+.06*Math.sin(time*2.4);
    dust.position.x=.16*Math.sin(time*.28);dust.position.y=.12*Math.sin(time*.36);
  };
}
