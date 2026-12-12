import * as THREE from 'three';
import { rubbedMetal } from './Patina.js';

function wood(){
  const c=document.createElement('canvas');c.width=768;c.height=512;
  const g=c.getContext('2d');
  let seed=501;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  g.fillStyle='#594432';g.fillRect(0,0,768,512);
  for(let i=0;i<8;i++){
    const y=i*64;
    g.fillStyle=['#a38a6a','#ae9473','#aa926f','#988062','#a89175'][Math.floor(random()*5)];
    g.fillRect(0,y,768,62);
    const knot=random()*768;
    for(let j=0;j<180;j++){
      const dy=random()*59-29,x=random()*884-120;
      g.strokeStyle=random()>.36?'#40251226':'#edd4a222';
      g.lineWidth=.2+random()*1.7;g.beginPath();
      for(let u=x;u<x+195;u+=10){
        const ring=(u-knot)/46;
        g.lineTo(u,y+31+dy+Math.sign(dy)*12*Math.exp(-ring*ring-Math.abs(dy)*.10)+Math.cos(u*.035+j)*1.6);
      }
      g.stroke();
    }
    g.fillStyle='#3c26184f';
    g.beginPath();g.ellipse(knot,y+31,13,6,.1,0,Math.PI*2);g.fill();
    g.fillStyle='#ead4ad98';g.fillRect(0,y,768,1);
    for(const x of [18,748])for(const dy of [12,47]){
      g.fillStyle='#483c31';g.beginPath();g.arc(x,y+dy,2.4,0,Math.PI*2);g.fill();
    }
  }
  g.fillStyle='#302c27c9';g.font='bold 44px monospace';g.fillText('R / 06',320,391);
  g.fillStyle='#c2baa4';g.fillRect(308,114,142,107);g.fillStyle='#34312c';
  g.font='bold 29px monospace';g.fillText('BELL YARD',319,148,122);
  for(let x=318;x<441;x+=4)g.fillRect(x,163,1+2*random(),39);
  const map=new THREE.CanvasTexture(c);map.anisotropy=4;map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0018,roughness:.89});
}

// Keep the dimensions and stacking surface of each fixed obstacle. Skids
// extend to the rendered deck, 75 mm below the walker's reference plane.
export function stackFreight(world){
  const pine=wood();
  const strap=rubbedMetal(new THREE.MeshStandardMaterial({color:0x394244,roughness:.56,metalness:.57}));
  const lumber=rubbedMetal(new THREE.MeshStandardMaterial({color:0x83684b,roughness:.93}));
  const g=world.worldGroup;
  function block(x,y,z,w,h,d,m){
    const piece=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
    piece.position.set(x,y,z);piece.receiveShadow=true;g.add(piece);
  }
  for(const [x,z,w=1.35,h=1.3] of [[-13,-166],[-13,-170],[-10,-166],[12,-165],[12,-169],
    [9,-190],[-14,-190],[11,-182,1.75,1.7],[13,-185],[-13,-185,1.5,1.45]]){
    const mid=h/2+.047;
    block(x,mid,z,w,h-.116,w,pine);
    for(const offset of [-.38,0,.38])block(x+w*offset,-.011,z,.14,.128,w+.044,lumber);
    block(x,.076,z,w+.055,.05,w+.055,lumber);
    for(const y of [.158,h-.083])block(x,y,z,w+.049,.11,w+.049,lumber);
    for(const side of [-1,1]){
      const offset=side*w*.313;
      block(x+offset,mid,z,.038,h-.094,w+.057,strap);
      block(x,mid,z+offset,w+.057,h-.094,.038,strap);
      for(const face of [-1,1]){
        block(x+offset,h*.56,z+face*(w*.5+.034),.062,.081,.017,strap);
      }
    }
    const half=w*.5+.05;
    world.colliders.push({minX:x-half,maxX:x+half,minZ:z-half,maxZ:z+half,minY:0,maxY:h});
  }

  // The travelling crane runs the length of the building above two ranks
  // of flanged supports. The main aisle and the trolley path stay open.
  const rail=rubbedMetal(new THREE.MeshStandardMaterial({color:0x666762,roughness:.59,metalness:.52}));
  const oxide=rubbedMetal(new THREE.MeshStandardMaterial({color:0x955d34,roughness:.76,metalness:.29}));
  const glass=new THREE.MeshStandardMaterial({emissive:0xffe6be,emissiveIntensity:2,color:0xfff4da});
  for(const side of [-1,1]){
    const x=side*9.65;
    block(x,4.16,-174,.195,.44,42,rail);
    for(const y of [3.95,4.36])block(x,y,-174,.53,.066,42,oxide);
    for(const z of [-160.8,-175.5,-187.8]){
      block(x,1.93,z,.105,4,.45,rail);
      for(const dz of [-.22,.22]){
        block(x,1.94,z+dz,.47,4.02,.054,rail);
        for(const y of [.37,.83])block(x,y,z+dz,.48,.23,.065,oxide);
      }
      for(const y of [.04,3.8])block(x,y,z,.71,.22,.71,strap);
      for(const dx of [-.46,.46]){
        const support=new THREE.Mesh(new THREE.BoxGeometry(.145,1.21,.19),rail);
        support.position.set(x+dx,3.56,z);support.rotation.z=-Math.sign(dx)*.93;g.add(support);
      }
      world.colliders.push({minX:x-.355,maxX:x+.355,minZ:z-.355,maxZ:z+.355,minY:0,maxY:4});
    }
    for(const z of [-164,-181,-192]){
      const a=x-side*2.35;
      block(a,3.97,z,2.3,.12,.43,rail);
      for(const dx of [-.8,.8])block(a+dx,4.35,z,.018,.77,.018,strap);
      for(const dz of [-.11,.11])block(a,3.894,z+dz,2.18,.042,.053,glass);
      const light=new THREE.PointLight(side>0?0xffdbac:0xc2dce8,25,11);
      light.position.set(a,3.69,z);g.add(light);
    }
  }
}
