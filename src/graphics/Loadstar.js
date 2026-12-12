import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rubbedMetal } from './Patina.js';

// A salvage lifter from the Greywick railway workshops. Group small details
// by finish so the number of rivets and dial markings does not cost draws.
function batch(parent){
  const groups=new Map();
  function add(shape,material,x,y,z,rx=0,ry=0,rz=0){
    shape.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)));
    shape.translate(x,y,z);
    if(!groups.has(material))groups.set(material,[]);
    const faces=shape.index?shape.toNonIndexed():shape;
    if(faces!==shape)shape.dispose();
    groups.get(material).push(faces);
  }
  function finish(){
    for(const [material,parts] of groups){
      const shape=mergeGeometries(parts);
      const piece=new THREE.Mesh(shape,material);parent.add(piece);
      for(const part of parts)part.dispose();
    }
  }
  return {add,finish};
}

function casting(w,h,d,r){
  const s=new THREE.Shape(),a=w/2,b=h/2;
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
  s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
  s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
  s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  return new THREE.ExtrudeGeometry(s,{depth:d,bevelSegments:2,bevelSize:.003,bevelThickness:.003,curveSegments:5}).translate(0,0,-d/2);
}

function enamelFace(yard){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');g.translate(256,256);
  const wash=g.createRadialGradient(0,-64,40,0,0,257);
  wash.addColorStop(0,'#314845');wash.addColorStop(.82,'#112321');wash.addColorStop(1,'#060c0d');
  g.fillStyle=wash;g.fillRect(-256,-256,512,512);
  g.lineWidth=3;g.strokeStyle='#baa97d';g.beginPath();g.arc(0,0,224,0,Math.PI*2);g.stroke();
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<=40;i++){
    const a=3.46-i*.0945,major=i%5===0;
    g.fillStyle=i>=33?'#ff8b57':'#d6f1c7';
    g.save();g.rotate(-a);g.fillRect(major?169:187,-(major?4:2),major?39:19,major?8:4);g.restore();
    if(major){g.font='600 35px monospace';g.fillText(String(i/5),137*Math.cos(a),-137*Math.sin(a))}
  }
  g.fillStyle='#efe4c1';g.font='bold 34px Arial';g.fillText(yard?'SWITCHBACK':'LOADSTAR',0,92);
  g.fillStyle='#a5bba4';g.font='bold 22px monospace';g.fillText(yard?'BY   •   108':'GR   •   042',0,133);
  g.lineWidth=4;g.beginPath();g.arc(0,0,80,Math.PI+.2,Math.PI*2-.2);g.stroke();
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshBasicMaterial({map});
}

// The depot has a second, blue-grey rig for work on the points.
export function loadstarModel(root,mats,yard=false){
  const metal=(color,roughness,metalness)=>rubbedMetal(new THREE.MeshStandardMaterial({color,roughness,metalness}));
  const iron=metal(0x515956,.57,.67),rim=metal(0xb2b1a3,.36,.78),brass=metal(0xb8874a,.39,.69);
  const enamel=metal(yard?0x4e7586:0xa36229,.48,.41);
  // Project wear along the body rather than stretching one chip across
  // an entire side of an extrusion. High spots expose the primer first.
  const steelFinish=enamel.onBeforeCompile;
  enamel.onBeforeCompile=shader=>{
    steelFinish(shader);
    shader.vertexShader='varying float bevel;\n'+shader.vertexShader.replace('wearUV=uv;',`
      vec3 n=abs(normal);
      bevel=clamp(3.*(n.x+n.y+n.z-1.),0.,1.);
      wearUV=(n.x>n.y&&n.x>n.z?position.zy:n.y>n.z?position.xz:position.xy)*5.2;
    `);
    shader.fragmentShader='varying float bevel;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float chips=smoothstep(.68,.77,wear.g*.49+wear.r*.33+scuff*.18+.25*bevel);
      float grime=smoothstep(.35,.91,wear.b*.59+wear.r*.41);
      diffuseColor.rgb*=.68+.46*grime;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.074,.073,.06)+vec3(.22)*bevel,chips);
      #include <roughnessmap_fragment>
    `);
  };
  const rubber=new THREE.MeshStandardMaterial({color:0x34302b,roughness:.92,
    normalMap:mats.concrete.normalMap,normalScale:new THREE.Vector2(.29,.29)});
  const graphite=metal(0x2d393a,.59,.42);
  enamel.normalMap=mats.steel.normalMap;enamel.normalScale.set(.27,.27);
  const liner=new THREE.MeshStandardMaterial({color:0x100f10,roughness:.88});
  const light=new THREE.MeshStandardMaterial({color:0x65c8c0,emissive:yard?0x7dbaff:0x51e9db,emissiveIntensity:1.04});
  const main=batch(root);
  const add=main.add;
  const disc=(x,y,z,r,h,m,sides=40)=>add(new THREE.CylinderGeometry(r,r,h,sides),m,x,y,z,Math.PI/2);
  const rimAt=(x,y,z,r,d,m)=>add(new THREE.TorusGeometry(r,d,8,56),m,x,y,z);
  const hose=(points,r,m)=>{
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(path,24,r,9,false),m,0,0,0);
  };
  add(casting(.323,.247,.25,.053),graphite,0,0,.033);
  add(casting(.326,.249,.042,.055),iron,0,0,.147);
  add(casting(.307,.229,.017,.05),liner,0,0,.175);
  add(casting(.30,.223,.014,.047),enamel,0,0,.183);
  // Recessed, ribbed cover, flanked by two separate lengths of conduit.
  add(casting(.262,.061,.274,.021),iron,.009,.112,.021);
  add(casting(.167,.024,.195,.012),liner,.013,.141,.032);
  for(let i=0;i<11;i++){
    const z=-.053+i*.017;
    add(new THREE.BoxGeometry(.152,.012,.008),i===0||i===10?rim:graphite,.013,.154,z,-.27);
  }
  for(const s of [-1,1]){
    add(casting(.037,.035,.267,.015),enamel,s*.111+.01,.145,.021);
    for(const z of [-.08,.12])add(new THREE.CylinderGeometry(.009,.009,.005,6),brass,s*.111+.01,.166,z);
  }
  for(const s of [-1,1]){
    add(casting(.032,.176,.22,.011),enamel,s*.158,-.005,.028);
    for(let i=0;i<8;i++){
      add(new THREE.BoxGeometry(.012,.009,.094),liner,s*.172,-.055+i*.015,.038);
      add(new THREE.BoxGeometry(.012,.004,.094),rim,s*.173,-.052+i*.015,.038);
    }
    for(const y of [-.08,.08]){
      disc(s*.127,y,.195,.012,.008,iron,6);
      disc(s*.127,y,.2,.007,.004,rim,10);
      add(new THREE.BoxGeometry(.011,.002,.001),liner,s*.127,y,.2025,0,0,s*.45);
    }
  }
  // The rolled surround projects above the old square chassis. Only
  // the top part of the collar is exposed, like the hood on a station clock.
  const dx=-.024,dy=.028;
  disc(dx,dy,.127,.134,.106,graphite);
  disc(dx,dy,.168,.126,.048,enamel);
  for(let i=0;i<=12;i++){
    const a=.31+i*.21;
    add(new THREE.BoxGeometry(.009,.023,.049),iron,dx+.127*Math.cos(a),dy+.127*Math.sin(a),.164,0,0,a-Math.PI/2);
  }
  for(const [radius,depth,z,m] of [[.109,.006,.196,iron],[.106,.002,.202,brass]]){
    rimAt(dx,dy,z,radius,depth,m);
  }
  // An inset mechanical load meter with a separate moving hand.
  disc(dx,dy,.197,.101,.038,graphite);
  rimAt(dx,dy,.217,.092,.008,rim);
  disc(dx,dy,.221,.086,.011,liner);
  rimAt(dx,dy,.228,.081,.003,brass);
  add(new THREE.CircleGeometry(.078,56),enamelFace(yard),dx,dy,.228);
  const hand=new THREE.Mesh(new THREE.BoxGeometry(.079,.0034,.002).translate(.025,0,0),
    new THREE.MeshBasicMaterial({color:0xff9358}));
  hand.position.set(dx,dy,.231);hand.rotation.z=3.46;root.add(hand);
  disc(dx,dy,.234,.011,.008,brass);
  disc(dx,dy,.239,.004,.004,liner);
  // A faint crescent on the convex glass leaves the scale visible.
  add(new THREE.TorusGeometry(.074,.0018,6,36,1.3),new THREE.MeshBasicMaterial({color:0x8caa9f}),dx,dy,.236,0,0,1.13);
  add(casting(.045,.127,.013,.01),graphite,.099,.009,.198);
  const bars=new THREE.InstancedMesh(new THREE.BoxGeometry(.026,.01,.004),new THREE.MeshBasicMaterial(),5);
  for(let i=0;i<5;i++)bars.setMatrixAt(i,new THREE.Matrix4().makeTranslation(.099,-.031+i*.02,.208));
  const idle=new THREE.Color(0x394845),active=new THREE.Color(0x90efe2),full=new THREE.Color(0xffaf4f);
  let reading=-1;
  function showLoad(value){
    const count=Math.min(5,1+Math.round(value*4));
    if(count===reading)return;
    for(let i=0;i<5;i++)bars.setColorAt(i,i>=count?idle:i===4?full:active);
    bars.instanceColor.needsUpdate=true;reading=count;
  }
  showLoad(0);root.add(bars);
  // Braided return line, its retaining straps and a bakelite service plate.
  hose([[-.109,.105,.156],[-.17,.145,.12],[-.194,.126,.033],[-.181,.119,-.128],[-.102,.067,-.245]],.016,graphite);
  for(const z of [-.072,.013,.073])disc(-.19,.125,z,.021,.014,brass,12);
  add(casting(.046,.068,.018,.006),liner,.099,-.064,.196);
  add(casting(.039,.062,.015,.006),brass,.099,-.064,.202);
  for(let i=0;i<4;i++)add(new THREE.BoxGeometry(i===3?.016:.024,.004,.002),graphite,.099,-.047-i*.01,.212);
  for(const s of [-1,1]){
    // The top guard is bent from one length of dark steel.
    hose([[s*.121,.018,-.22],[s*.165,.081,-.23],[s*.155,.147,-.183],[s*.117,.158,-.119]],.016,iron);
    disc(s*.112,.152,-.116,.024,.036,brass,8);
  }

  // Return hoses and a worn glove.

  for(const s of [-1,1]){
    hose([[s*.12,.079,.09],[s*.17,.141,.06],[s*.186,.133,-.092],[s*.12,.051,-.23]],.018,rubber);
    hose([[s*.121,.085,.09],[s*.153,.138,.061],[s*.164,.14,-.082],[s*.113,.058,-.224]],.007,brass);
    disc(s*.12,.075,.088,.026,.057,rim,8);
  }
  hose([[-.12,-.07,.04],[-.194,-.062,.026],[-.195,-.036,-.205],[-.095,.004,-.22]],.023,iron);
  const palm=new THREE.SphereGeometry(1,16,12).scale(.052,.073,.106);
  add(palm,rubber,-.208,-.061,-.108,-.07,0,.23);
  for(let i=0;i<4;i++){
    add(new THREE.CapsuleGeometry(.019,.046,4,10),rubber,-.211,-.014,-.044-i*.039,.08,0,-1.23);
    add(new THREE.CapsuleGeometry(.013,.029,3,8),graphite,-.225,.005,-.044-i*.039,0,0,-1.19);
  }
  hose([[-.21,-.073,-.1],[-.23,-.163,.006],[-.27,-.238,.189]],.069,rubber);
  hose([[-.246,-.2,.069],[-.269,-.24,.188],[-.31,-.34,.32]],.089,graphite);

  for(let i=0;i<4;i++){
    const t=i*.017;
    add(new THREE.TorusGeometry(.074,.008,6,24),i===1?iron:rubber,-.236-t*.26,-.182-t*.42,.041+t,.41,-.19);
  }
  // Gathered sleeve at the wrist with a double seam and a brass cuff stud.
  for(const [t,r,m] of [[0,.09,liner],[.012,.094,rubber],[.039,.096,rubber],[.049,.092,iron]]){
    add(new THREE.TorusGeometry(r,.009,6,32),m,-.269-t*.36,-.24-t*.68,.19+t,.57,-.26);
  }
  disc(-.33,-.212,.243,.012,.012,brass,8);
  for(let i=0;i<5;i++){
    const z=-.101-i*.022;
    disc(0,.026,z,.123,.012,i%2===0?brass:graphite,28);
  }
  // Suspended gyroscope and open crescent frame. The rings precess under load.
  disc(0,0,-.139,.11,.128,liner);
  disc(0,0,-.2,.135,.027,iron);
  rimAt(0,0,-.224,.12,.011,light);
  const centre=new THREE.Group();centre.position.set(0,.118,-.394);root.add(centre);
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.044,20,12),light);centre.add(orb);
  const cage=batch(centre);
  for(let i=0;i<(yard?6:3);i++){
    cage.add(new THREE.TorusGeometry(.051,.004,6,28),yard?rim:brass,0,0,0,0,Math.PI*i/(yard?6:3));
  }
  cage.finish();
  if(yard){
    for(const s of [-1,1]){
      add(casting(.039,.044,.27,.012),rim,.01+s*.108,.17,.025);
      for(let i=0;i<4;i++)add(new THREE.BoxGeometry(.027,.005,.02),light,.01+s*.108,.196,-.052+.051*i);
    }
  }
  const rings=[];
  for(const [radius,thickness,mat,tilt] of [[.094,.008,brass,.6],[.121,.009,rim,-.57],[.134,.003,light,-.57]]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,thickness,8,56),mat);
    ring.rotation.set(tilt,.35,0);centre.add(ring);rings.push(ring);
  }
  const cradles=[],tips=[];
  for(const s of [-1,1]){
    const cradle=new THREE.Group();cradle.position.set(s*.102,.021,-.207);root.add(cradle);
    const build=batch(cradle);
    const curve=new THREE.CatmullRomCurve3([
      [0,0,0],[s*.071,.036,-.074],[s*.109,.073,-.231],[s*.087,.126,-.362],[s*.028,.159,-.412]
    ].map(p=>new THREE.Vector3(...p)));
    for(const [r,m,off] of [[.029,iron,0],[.016,enamel,.021],[.005,light,.037]]){
      build.add(new THREE.TubeGeometry(curve,24,r,9,false),m,0,off,0);
    }
    for(const [f,r,d,m] of [[.06,.046,.067,graphite],[.18,.038,.019,rim],[.22,.038,.011,brass],
      [.7,.039,.026,brass],[.78,.043,.039,graphite],[.88,.042,.064,enamel],[.96,.038,.022,rim]]){
      const p=curve.getPointAt(f),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),curve.getTangentAt(f));
      build.add(new THREE.CylinderGeometry(r,r,d,12).applyQuaternion(q),m,p.x,p.y+.006,p.z);
    }
    const p=curve.getPoint(1);
    const tip=new THREE.Object3D();tip.position.copy(p);cradle.add(tip);tips.push(tip);
    build.add(new THREE.SphereGeometry(.027,14,10),light,p.x,p.y+.006,p.z);
    build.finish();cradles.push(cradle);
  }
  main.finish();
  root.traverse(part=>{if(part.isMesh)part.layers.enable(1)});
  let previous=0,needle=0,velocity=0;
  return {tips,animate(t,load,kick){
    showLoad(load);
    // A damped coil lets the needle overshoot briefly when weight changes.
    const dt=t-previous;previous=t;
    if(dt<=0||dt>.12){needle=load;velocity=0}
    else for(let step=0;step<dt;){
      const h=Math.min(.008,dt-step);step+=h;
      velocity+=h*(420*(load-needle)-24*velocity);needle+=h*velocity;
    }
    hand.rotation.z=3.46-3.77*THREE.MathUtils.clamp(needle,0,1)-.08*kick;
    light.emissiveIntensity=.9+load*1.35+.19*kick;
    centre.rotation.y=.35*Math.sin(t*1.6)+load*.74;
    centre.position.y=.118+.007*Math.sin(t*2.7)+.031*load;
    for(let i=0;i<rings.length;i++){
      const sign=i===0?1:-1;
      rings[i].rotation.x=sign*(.59+.33*Math.sin(.94*t)+load*.41);
      rings[i].rotation.y=sign*.53*Math.cos(.82*t)+.23;
    }
    for(let i=0;i<2;i++)cradles[i].rotation.y=(i===0?1:-1)*(.18*load+.06*kick);
  }};
}
