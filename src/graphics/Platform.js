import * as THREE from 'three';
import { metreUV } from './IndustrialSurfaces.js';
import { rubbedMetal } from './Patina.js';

export function platform(world){
  const g=world.worldGroup,m=world.mats;
  const loader=new THREE.TextureLoader();
  const map=loader.load('assets/surfaces/ballast-color.webp');
  const normalMap=loader.load('assets/surfaces/ballast-normal.webp');
  map.colorSpace=THREE.SRGBColorSpace;
  for(const tex of [map,normalMap]){
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.anisotropy=4;
  }
  const stones=new THREE.MeshStandardMaterial({map,normalMap,color:0x848582,roughness:.98});
  const sleeper=m.concrete.clone();sleeper.color.setHex(0x958876);
  const rail=rubbedMetal(new THREE.MeshStandardMaterial({color:0x827e75,roughness:.49,metalness:.71}));
  const iron=rubbedMetal(new THREE.MeshStandardMaterial({color:0x394445,roughness:.68,metalness:.42}));
  const bronze=rubbedMetal(new THREE.MeshStandardMaterial({color:0xa27b4f,roughness:.61,metalness:.49}));
  const bulb=new THREE.MeshStandardMaterial({color:0xffe6c6,emissive:0xffe8c8,emissiveIntensity:2});
  function block(x,y,z,w,h,d,mat){
    const piece=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    piece.position.set(x,y,z);piece.receiveShadow=true;g.add(piece);
    return piece;
  }
  // The bed, flanged rails and clips are below the elevated tram deck.
  const bed=new THREE.Mesh(new THREE.PlaneGeometry(7.46,78.6),stones);
  bed.rotation.x=-Math.PI/2;bed.position.set(0,-.045,-286.2);bed.receiveShadow=true;
  g.add(bed);metreUV(bed,1.93);
  for(const side of [-1,1]){
    const x=side*2.7;
    for(const [w,y,h] of [[.22,.056,.043],[.071,.11,.08],[.14,.161,.032]]){
      block(x,y,-286.2,w,h,78.6,rail);
    }
    for(let i=0;i<75;i++){
      const z=-247.4-i*1.05;
      if(side===1)metreUV(block(0,-.006,z,6.84,.092,.218,sleeper),1.85);
      block(x,.046,z,.43,.048,.188,iron);
      for(const dx of [-.157,.157])block(x+dx,.082,z,.061,.052,.082,rail);
    }
    for(let z=-248;z>-326;z-=2)metreUV(block(side*3.93,-.016,z,.391,.107,1.973,m.concrete),2.08);
    // Conduit and a row of industrial wall luminaires under the masonry ribs.
    for(const y of [2.28,2.44,2.6])block(side*14.37,y,-268,.093,.092,50,iron);
    for(const z of [-248,-259,-270,-281]){
      block(side*14.33,2.86,z,.13,1.4,.15,iron);
      block(side*14.22,3.54,z,.23,.46,2.55,iron);
      block(side*14.09,3.54,z,.055,.23,2.31,bulb);
      for(let j=-4;j<=4;j++)block(side*14.046,3.54,z+j*.28,.033,.29,.024,rail);
      const light=new THREE.PointLight(side>0?0xffd998:0x93bed1,35,13);
      light.position.set(side*13.47,3.52,z);g.add(light);
    }
    for(const z of [-250.5,-262,-273.5,-285,-296.5,-308,-319.5]){
      block(side*5.2,5.75,z,.045,2.69,.048,iron);
      block(side*4.78,4.52,z,1.12,.094,.1,iron);
      for(const y of [4.57,4.73,4.89])block(side*4.49,y,z,.135,.079,.14,bronze);
    }
    block(side*4.49,4.38,-284,.042,.044,82,rail);
  }
  // A removable inspection walkway bridges the rails under the controls.
  for(const x of [-3.34,0,3.34]){
    const width=x===0?5.07:1;
    for(let i=0;i<8;i++){
      const z=-253.44-.418*i;
      metreUV(block(x,.06,z,width,.148,.408,sleeper),1.89);
      for(const dx of [-1,1])block(x+dx*(width*.5-.09),.136,z,.08,.008,.074,iron);
    }
    for(const z of [-253.27,-256.54])block(x,.134,z,width,.008,.046,bronze);
  }
  // Suspend the existing dispatch signs over the matching cabinets.
  for(const x of [0,5.4]){
    block(x,2.8,-255.28,2.354,.88,.136,iron);
    block(x,3.261,-255.2,2.41,.108,.41,iron);
    block(x,3.195,-255.045,2.19,.028,.052,bulb);
    for(const dx of [-.91,.91]){
      const top=4.18+3.45*Math.sqrt(1-((x+dx)/15.04)**2);
      block(x+dx,(top+3.3)/2,-255.23,.035,top-3.3,.035,rail);
    }
  }
}
