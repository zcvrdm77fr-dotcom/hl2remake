import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rubbedMetal } from './Patina.js';

// A repeated cast-iron bay, assembled once. Feet meet the floor below the
// walking plane. The newel and its collision footprint share the same centre.
export function concourse(world){
  const g=world.worldGroup;
  const iron=rubbedMetal(new THREE.MeshStandardMaterial({color:0x445454,roughness:.65,metalness:.39}));
  const trim=rubbedMetal(new THREE.MeshStandardMaterial({color:0x867661,roughness:.6,metalness:.57}));
  const stone=world.mats.concrete;
  const profile=[[.285,.12],[.285,.17],[.225,.21],[.21,.26],[.192,.31],[.192,.73],[.22,.76],[.22,.81],
    [.19,.84],[.178,.9],[.16,.94],[.143,3.33],[.169,3.36],[.17,3.44],[.154,3.48],[.183,3.74],
    [.246,3.94],[.24,3.98],[.284,4.03],[.286,4.12],[.32,4.16],[.32,4.19]];
  const shaft=[new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),24)];
  const accents=[];
  const solid=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
  for(const [h,r] of [[.205,.23],[.8,.222],[.935,.168],[3.4,.175],[3.98,.25],[4.15,.317]]){
    accents.push(new THREE.CylinderGeometry(r,r,.027,24).translate(0,h,0));
  }
  for(let i=0;i<12;i++){
    const angle=Math.PI*i/6;
    shaft.push(new THREE.CylinderGeometry(.012,.017,2.31,5).translate(0,2.13,.15).rotateY(angle));
  }
  shaft.push(solid(.69,.09,.69,0,4.22,0),solid(.58,.066,.58,0,.112,0));
  // Swept knee braces with open spandrels, tied into both beams.
  for(let i=0;i<4;i++){
    const angle=Math.PI*i*.5;
    const curve=new THREE.CubicBezierCurve3(
      new THREE.Vector3(.13,3.25,0),new THREE.Vector3(.27,3.96,0),
      new THREE.Vector3(.9,4.25,0),new THREE.Vector3(1.63,4.3,0));
    shaft.push(new THREE.TubeGeometry(curve,22,.046,8,false).rotateY(angle));
    for(const [x,r] of [[.42,.206],[.77,.111],[1.04,.057]]){
      const hoop=new THREE.TorusGeometry(r,.024,6,20);
      shaft.push(hoop.translate(x,4.24-r,0).rotateY(angle));
    }
    shaft.push(solid(1.42,.066,.12,.89,4.26,0).rotateY(angle));
    accents.push(new THREE.CylinderGeometry(.033,.033,.036,6).translate(.235,.16,.235).rotateY(angle));
  }
  const locations=[];
  for(const x of [-6.6,6.6]){
    for(const z of [5.2,12.4,19.6,26.8]){
      locations.push([x,z]);
      world.colliders.push({minX:x-.32,maxX:x+.32,minZ:z-.32,maxZ:z+.32,minY:0,maxY:4.48});
    }
    for(const [y,w,h] of [[4.29,.34,.052],[4.4,.115,.2],[4.5,.34,.041]]){
      const beam=new THREE.Mesh(new THREE.BoxGeometry(w,h,35.35),iron);
      beam.position.set(x,y,16);beam.castShadow=beam.receiveShadow=true;g.add(beam);
    }
    // A lightly sagging cable links the suspended shades along each aisle.
    const wire=[];
    for(let i=0;i<=80;i++){
      const z=1.6+i*.36;
      wire.push(new THREE.Vector3(x-Math.sign(x)*.32,4.38-.4*Math.abs(Math.sin((z-5.2)*Math.PI/7.2)),z));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire),80,.018,6,false),iron));
  }
  for(const [pieces,material] of [[shaft,iron],[accents,trim],[[solid(.64,.19,.64,0,.017,0)],stone]]){
    const geometry=mergeGeometries(pieces);
    for(const piece of pieces)piece.dispose();
    const batch=new THREE.InstancedMesh(geometry,material,locations.length);
    locations.forEach(([x,z],i)=>batch.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,0,z)));
    batch.castShadow=batch.receiveShadow=true;g.add(batch);
  }
  // Banner hangers and the clock bracket must actually reach the steelwork.
  for(const [x,z] of [[-4.3,9.3],[4.3,4.0]]){
    const rail=new THREE.Mesh(new THREE.BoxGeometry(1.775,.063,.071),iron);
    rail.position.set(x+Math.sign(x)*1.46,4.61,z);g.add(rail);
  }
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.061,.074,.72),iron);
  arm.position.set(9.8,3.87,14.53);g.add(arm);
  const post=new THREE.Mesh(new THREE.BoxGeometry(.074,.36,.09),iron);
  post.position.set(9.8,3.69,14.24);g.add(post);

  // The main gate retracts behind a stationary lintel and two flanged jambs.
  for(const x of [-4.33,4.33]){
    for(const [dz,w,d] of [[0,.22,.33],[.18,.38,.07]]){
      const jamb=new THREE.Mesh(new THREE.BoxGeometry(w,4.69,d),iron);
      jamb.position.set(x,2.27,-1.63+dz);g.add(jamb);
    }
  }
  for(const [y,h,d] of [[4.66,.25,.32],[4.52,.04,.47],[4.81,.06,.47]]){
    const lintel=new THREE.Mesh(new THREE.BoxGeometry(9.12,h,d),iron);
    lintel.position.set(0,y,-1.62);g.add(lintel);
  }
  discardedPaper(g);
}

// Small, creased paper silhouettes. A few bunches on the lee side of
// furniture give the hall a human scale without filling every metre.
function discardedPaper(g){
  const c=document.createElement('canvas');c.width=384;c.height=512;
  const ink=c.getContext('2d');
  ink.fillStyle='#b8ad96';ink.fillRect(0,0,384,512);
  ink.fillStyle='#4b4339';ink.font='bold 43px Georgia';ink.fillText('Greywick Post',25,58,327);
  ink.fillRect(18,70,348,6);ink.fillRect(18,82,348,2);
  ink.font='bold 31px Georgia';ink.fillText('LAST TRAIN WEST',21,122,337);
  ink.fillStyle='#635e52';ink.fillRect(24,134,212,137);
  let seed=327;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<14;i++){
    const h=13+rand()*83;
    ink.fillStyle=i%2?'#38362f':'#474237';ink.fillRect(26+i*15,270-h,14,h);
  }
  for(let col=0;col<3;col++)for(let y=139;y<488;y+=7){
    if(y<281&&col<2)continue;
    ink.fillStyle='#4d473e';ink.fillRect(23+col*116,y,rand()>.89?rand()*83:105,3);
  }
  ink.fillStyle='#3c302338';ink.fillRect(0,257,384,4);
  const print=new THREE.CanvasTexture(c);print.colorSpace=THREE.SRGBColorSpace;print.anisotropy=4;
  const stock=new THREE.MeshStandardMaterial({map:print,roughness:.98,side:THREE.DoubleSide});
  const news=new THREE.PlaneGeometry(1,1,6,6);
  const v=news.attributes.position;
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i);
    v.setZ(i,.056*(.5-Math.abs(y))+.2*Math.pow(Math.max(0,x+y-.6),2)+.012*rand());
  }
  news.computeVertexNormals();
  for(const spots of [
    [[-4.7,16.3,6],[-6.93,19.8,3],[7.83,15.38,4],[12.32,16.12,6],[-1.71,20.86,3],[-3.97,1.1,4],[8.19,10.8,3]],
    [[-14.4,-163,4],[9.4,-168,5],[12.86,-178,6],[-8.23,-183,4]]
  ]){
    const copies=new THREE.InstancedMesh(news,stock,spots.reduce((n,spot)=>n+spot[2],0));
    const obj=new THREE.Object3D();
    let i=0;
    for(const [x,z,count] of spots)for(let j=0;j<count;j++){
      const w=j===0?.34:.068+rand()*.125;
      obj.position.set(x+(rand()-.5)*1.6,-.050+.002*j,z+(rand()-.5)*1.16);
      obj.rotation.set(-Math.PI/2,0,rand()*6.28);
      obj.scale.set(w,w*(1.12+.6*rand()),w);
      obj.updateMatrix();copies.setMatrixAt(i,obj.matrix);
      copies.setColorAt(i++,new THREE.Color().setScalar(.46+rand()*.54));
    }
    copies.receiveShadow=true;g.add(copies);
  }
}
