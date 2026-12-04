import * as THREE from 'three';
import { metreUV } from './IndustrialSurfaces.js';

const span=15.04,spring=4.18,rise=3.45;
function block(parent,x,y,z,w,h,d,material){
  const piece=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  piece.position.set(x,y,z);piece.receiveShadow=true;parent.add(piece);return piece;
}

function vault(world){
  const group=world.worldGroup,m=world.mats;
  const brick=m.masonry.clone();brick.color.setHex(0xb9b3a5);
  const position=[],uv=[],indices=[];
  let arcLength=0,previousX=span,previousY=spring;
  for(let i=0;i<=48;i++){
    const a=Math.PI*i/48,x=span*Math.cos(a),y=spring+rise*Math.sin(a);
    arcLength+=Math.hypot(x-previousX,y-previousY);previousX=x;previousY=y;
    for(const z of [-242,-326]){position.push(x,y,z);uv.push(-z/3.2,arcLength/3.2)}
    const left=i*2;
    if(i<48)indices.push(left,left+2,left+1,left+1,left+2,left+3);
  }
  const geo=new THREE.BufferGeometry();geo.setIndex(indices);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const roof=new THREE.Mesh(geo,brick);roof.name='Canal brick vault';roof.receiveShadow=true;group.add(roof);
  // One mould for the transverse arch ribs, with an open centre above the rails.
  const shape=new THREE.Shape();
  shape.moveTo(span,0);shape.absellipse(0,0,span,rise,0,Math.PI,false,0);
  shape.lineTo(-span+.35,0);shape.absellipse(0,0,span-.35,rise-.25,Math.PI,0,true,0);shape.closePath();
  const stone=m.concrete.clone();stone.color.setHex(0xbfb9a6);
  const ribGeometry=new THREE.ExtrudeGeometry(shape,{depth:.38,bevelEnabled:false,curveSegments:26});
  const ribPrototype=new THREE.Mesh(ribGeometry,stone);metreUV(ribPrototype,2.4);
  for(const z of [-242.5,-250.5,-262,-273.5,-285,-296.5,-308,-319.5,-325.8]){
    const rib=new THREE.Mesh(ribGeometry,stone);rib.position.set(0,spring,z);rib.receiveShadow=true;group.add(rib);
    for(const side of [-1,1]){
      metreUV(block(group,side*14.77,2.09,z+.19,.51,4.18,.54,stone),2.4);
      block(group,side*14.66,4.02,z+.19,.74,.30,.87,stone);
      world.colliders.push({minX:side*14.77-.255,maxX:side*14.77+.255,minY:0,maxY:spring,minZ:z-.08,maxZ:z+.46});
    }
  }
  // Fill the masonry above the old door frames to close both ends of the vault.
  const tympanum=new THREE.Shape();tympanum.moveTo(span,0);
  tympanum.absellipse(0,0,span,rise,0,Math.PI,false,0);tympanum.lineTo(span,0);
  const endWall=new THREE.ShapeGeometry(tympanum,40),endMat=m.masonry.clone();endMat.side=THREE.DoubleSide;
  for(const z of [-242,-290,-326]){
    const wall=new THREE.Mesh(endWall,endMat);wall.position.set(0,4.47,z);
    group.add(wall);metreUV(wall,3.2);wall.receiveShadow=true;
  }
  for(const z of [-249,-266,-284,-300,-311,-322]){
    for(const x of [-.54,.54])block(group,x,5.97,z,.027,3.07,.027,m.dark);
  }
}

function wagon(world){
  const m=world.mats,car=new THREE.Group(),paint=m.steel.clone();
  paint.color.setHex(0x916a4b);paint.roughness=.85;
  const body=(x,y,z,w,h,d,mat=paint)=>metreUV(block(car,x,y,z,w,h,d,mat),2.8);
  body(0,.71,0,10.8,.31,3.02,m.dark);
  body(0,1.94,-1.31,10.35,2.33,.16);
  body(0,.94,0,10.35,.17,2.82,m.dark);
  for(const x of [-5.13,5.13])body(x,1.99,0,.13,2.36,2.84);
  for(const x of [-3.34,3.34])body(x,1.99,1.34,3.73,2.28,.13);
  // A low barrel roof gives the goods van its characteristic silhouette.
  const points=[],indices=[];
  for(let i=0;i<=16;i++){
    const a=i/16*Math.PI;
    for(const x of [-5.28,5.28])points.push(x,3.13+.39*Math.sin(a),1.49*Math.cos(a));
    const k=2*i;if(i<16)indices.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  const roof=new THREE.BufferGeometry();roof.setIndex(indices);
  roof.setAttribute('position',new THREE.Float32BufferAttribute(points,3));roof.computeVertexNormals();
  const tar=new THREE.MeshStandardMaterial({color:0x575955,roughness:.88,side:THREE.DoubleSide});
  car.add(new THREE.Mesh(roof,tar));
  const door=new THREE.Group();car.add(door);door.position.z=1.48;
  metreUV(block(door,0,1.98,0,3.1,2.29,.12,paint),2.8);
  for(const x of [-1.38,1.38])block(door,x,1.99,.083,.086,2.17,.064,m.dark);
  for(const x of [-4.94,-3.04,-1.57,1.57,3.03,4.94])body(x,2,1.45,.086,2.3,.09,m.dark);
  for(const y of [.89,3.08])body(0,y,1.50,10.45,.092,.10,m.lightSteel);
  for(const x of [-3.97,-2.61,2.61,3.97]){
    for(const side of [-1,1]){
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.445,.445,.13,20),m.dark);
      wheel.position.set(x,.43,side*1.14);wheel.rotation.x=Math.PI/2;car.add(wheel);
    }
  }
  const c=document.createElement('canvas');c.width=256;c.height=128;
  const g=c.getContext('2d');g.fillStyle='#252b28';g.fillRect(0,0,256,128);g.fillStyle='#d9d4bf';
  g.font='bold 80px monospace';g.fillText('06',17,79);g.font='23px monospace';g.fillText('C17 / GOODS',19,109);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(1.33,.67),new THREE.MeshStandardMaterial({map,roughness:.75}));
  plate.position.set(-2.31,2.38,1.52);car.add(plate);return {car,door};
}

// A porter waits on the ballast at wagon six. His ladder only reaches the
// moving door once the wagon has stopped against the points.
function boardingLadder(yard,m){
  const rig=new THREE.Group();yard.add(rig);
  const wood=m.wood;
  for(const x of [-.25,.25])block(rig,x,.72,0,.066,1.52,.07,wood);
  for(let i=0;i<5;i++)block(rig,0,.16+i*.265,0,.5,.047,.067,m.lightSteel);
  rig.rotation.x=-.31;rig.position.set(.13,.01,1.96);rig.visible=false;
  const person=new THREE.Group();yard.add(person);
  const cloth=new THREE.MeshStandardMaterial({color:0x5b625e,roughness:.95});
  const coat=new THREE.MeshStandardMaterial({color:0x384b57,roughness:.87});
  const skin=new THREE.MeshStandardMaterial({color:0xa27d63,roughness:.89});
  const round=new THREE.SphereGeometry(1,12,9);
  function bulk(owner,x,y,z,w,h,d,material){
    const part=new THREE.Mesh(round,material);part.position.set(x,y,z);part.scale.set(w,h,d);owner.add(part);return part;
  }
  bulk(person,0,1.17,0,.214,.33,.138,coat);
  bulk(person,0,1.62,0,.109,.149,.106,skin);
  bulk(person,0,1.72,-.012,.12,.064,.123,cloth);
  const legs=[];
  for(const side of [-1,1]){
    const hip=new THREE.Group();hip.position.set(side*.095,.91,0);person.add(hip);legs.push(hip);
    bulk(hip,0,-.224,0,.098,.26,.105,cloth);bulk(hip,0,-.624,.012,.072,.237,.082,cloth);
    bulk(hip,0,-.823,.050,.077,.071,.128,m.dark);
    const arm=bulk(person,side*.208,1.18,.047,.076,.238,.082,coat);arm.rotation.x=-.24;
    bulk(person,side*.206,.955,.111,.048,.077,.051,skin);
  }
  person.visible=false;
  return time=>{
    rig.visible=time>7.5;person.visible=time>8;
    const descent=THREE.MathUtils.smoothstep(time,8,10.6),walk=THREE.MathUtils.smoothstep(time,10.3,12);
    person.position.set(.12+walk*1.72,.94*(1-descent),1.34+.87*descent+.57*walk);
    person.rotation.y=.57+walk*.81;
    legs.forEach((leg,i)=>leg.rotation.x=.25*Math.sin(descent*Math.PI*4+walk*5+i*Math.PI));
  };
}

export function buildCanalJunction(world){
  vault(world);
  const m=world.mats,yard=new THREE.Group();yard.position.z=-337;world.worldGroup.add(yard);
  const skyTexture=new THREE.TextureLoader().load('assets/yard-horizon.webp');skyTexture.colorSpace=THREE.SRGBColorSpace;
  skyTexture.offset.set(.05,.46);skyTexture.repeat.set(.48,.33);
  const horizon=new THREE.Mesh(new THREE.PlaneGeometry(106,25),new THREE.MeshBasicMaterial({map:skyTexture,color:0xdae2de,fog:false}));
  horizon.position.set(0,8,-33);yard.add(horizon);
  const apron=block(yard,0,-.22,-7,77,.36,42,m.tile);metreUV(apron,4.1);
  for(const z of [-.89,.89])block(yard,0,.08,z,72,.13,.09,m.lightSteel);
  for(const x of [-19,-9,12,25]){
    block(yard,x,3.84,-5,.17,7.68,.22,m.dark);
    block(yard,x,7.49,-4.1,.14,.12,2.18,m.dark);
  }
  for(const x of [-2.7,2.7])block(yard,x,.08,6.1,.12,.14,10.8,m.lightSteel);
  const line=new THREE.MeshStandardMaterial({color:0x383c3b,roughness:.68});
  block(yard,0,7.52,-3.4,72,.042,.042,line);
  const {car,door}=wagon(world);yard.add(car);car.position.x=-14;
  const skyLight=new THREE.PointLight(0xe4ddca,100,26,1.8);
  skyLight.position.set(-2.8,5.0,5.4);yard.add(skyLight);
  const lowerLadder=boardingLadder(yard,m);
  let rideTime=0;
  return {car,door,update(dt,rescued){
    rideTime+=dt;
    const brakeAt=5.1,speed=2.34;
    // When dispatch holds the last wagon, it loses speed over the final two metres.
    car.position.x=-14+speed*(rescued&&rideTime>brakeAt?
      brakeAt+.9*(1-Math.exp(-(rideTime-brakeAt)/.9)):rideTime);
    door.position.x=rescued?-3*THREE.MathUtils.smoothstep(rideTime,7.0,10.1):0;
    if(rescued)lowerLadder(rideTime);
  }};
}
