import * as THREE from 'three';

export function stationClock(hall){
  const rig=new THREE.Group();rig.position.set(9.8,2.52,14.86);rig.rotation.y=-.23;hall.add(rig);
  const steel=new THREE.MeshStandardMaterial({color:0x535853,roughness:.58,metalness:.48});
  const black=new THREE.MeshStandardMaterial({color:0x272a29,roughness:.78});
  const mount=new THREE.Mesh(new THREE.CylinderGeometry(.033,.033,1.08,12),steel);
  mount.position.y=.83;rig.add(mount);
  const casework=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.12,64),steel);
  casework.rotation.x=Math.PI/2;rig.add(casework);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=384;
  const g=canvas.getContext('2d');g.translate(192,192);
  const paper=g.createRadialGradient(-32,-52,10,0,0,193);
  paper.addColorStop(0,'#e5e0d1');paper.addColorStop(.9,'#c7c3af');paper.addColorStop(1,'#8e8d7e');
  g.fillStyle=paper;g.fillRect(-192,-192,384,384);g.fillStyle='#262e2b';
  for(let m=0;m<60;m++){g.save();g.rotate(m*Math.PI/30);const hour=m%5===0;
    g.fillRect(hour?-3:-1.3,-177,hour?6:2.6,hour?18:8);g.restore();}
  g.font='29px Arial';g.textAlign='center';g.textBaseline='middle';
  for(let n=1;n<=12;n++){const a=n*Math.PI/6;g.fillText(n,Math.sin(a)*137,-Math.cos(a)*137);}
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const dial=new THREE.Mesh(new THREE.CircleGeometry(.453,64),new THREE.MeshBasicMaterial({map,color:0xdfdbcb}));
  dial.position.z=.064;rig.add(dial);
  function hand(length,width,z,material){
    const part=new THREE.Mesh(new THREE.BoxGeometry(width,length,.009),material);
    part.geometry.translate(0,length*.4,0);part.position.z=z;rig.add(part);return part;
  }
  const hours=hand(.23,.028,.075,black),minutes=hand(.337,.020,.088,black);
  const seconds=hand(.35,.008,.102,new THREE.MeshStandardMaterial({color:0x804332}));
  return elapsed=>{
    const time=7*3600+12*60+Math.floor(elapsed);
    hours.rotation.z=-time*Math.PI/21600;minutes.rotation.z=-time*Math.PI/1800;seconds.rotation.z=-time*Math.PI/30;
  };
}
