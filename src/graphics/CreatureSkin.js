import * as THREE from 'three';

let hideMap,clothMap,shadowMap;
export function parasiteHide(color){
  if(!hideMap){
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d'),img=g.createImageData(256,256);
    for(let j=0;j<256;j++)for(let i=0;i<256;i++){
      const u=i/256*Math.PI*2,v=j/256*Math.PI*2;
      const crease=Math.pow(.5+.5*Math.cos(v*15+2.3*Math.sin(u*3)+.8*Math.sin(v*3-u*2)),8);
      const freckles=Math.max(0,Math.sin(19*u+2*Math.cos(v*8))*Math.sin(23*v+.8*Math.cos(u*14))-.61);
      const mottling=10*Math.sin(5*u+1.6*Math.cos(3*v))+6*Math.cos(7*v-2*u);
      const tone=mottling-22*crease-42*freckles,k=4*(256*j+i);
      img.data[k]=207+tone;img.data[k+1]=172+tone*1.13;img.data[k+2]=139+tone*1.14;img.data[k+3]=255;
    }
    g.putImageData(img,0,0);hideMap=new THREE.CanvasTexture(c);hideMap.colorSpace=THREE.SRGBColorSpace;
    hideMap.wrapS=hideMap.wrapT=THREE.RepeatWrapping;hideMap.anisotropy=4;
  }
  return new THREE.MeshStandardMaterial({map:hideMap,color,roughness:.65,bumpMap:hideMap,bumpScale:.012});
}

export function workFabric(color){
  if(!clothMap){
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d');g.fillStyle='#cec9b9';g.fillRect(0,0,128,128);
    for(let i=0;i<128;i+=2){
      g.strokeStyle=i%4?'#c2beaf':'#e0dbca';g.beginPath();g.moveTo(i,0);g.lineTo(i,128);g.stroke();
      g.fillStyle='rgba(69,63,52,.16)';g.fillRect(0,i,128,1);
    }
    clothMap=new THREE.CanvasTexture(c);clothMap.colorSpace=THREE.SRGBColorSpace;
    clothMap.wrapS=clothMap.wrapT=THREE.RepeatWrapping;clothMap.repeat.set(3,3);clothMap.anisotropy=4;
  }
  return new THREE.MeshStandardMaterial({color,map:clothMap,roughness:.94});
}

export function contactShadow(root,w,d){
  if(!shadowMap){
    const c=document.createElement('canvas');c.width=c.height=64;
    const g=c.getContext('2d'),gradient=g.createRadialGradient(32,32,1,32,32,31);
    gradient.addColorStop(0,'rgba(9,8,7,.82)');gradient.addColorStop(.42,'rgba(9,8,7,.49)');
    gradient.addColorStop(1,'rgba(9,8,7,0)');g.fillStyle=gradient;g.fillRect(0,0,64,64);
    shadowMap=new THREE.CanvasTexture(c);shadowMap.colorSpace=THREE.SRGBColorSpace;
  }
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({
    map:shadowMap,transparent:true,opacity:.58,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }));
  shade.rotation.order='YXZ';shade.rotation.x=-Math.PI/2;root.parent.add(shade);
  // Do not let a decorative shadow become a second enemy hitbox.
  shade.raycast=()=>{};
  return (height,fall=0)=>{
    shade.rotation.y=root.rotation.y;
    shade.position.set(root.position.x-.59*fall*Math.cos(root.rotation.y),.006,
      root.position.z+.59*fall*Math.sin(root.rotation.y));
    shade.scale.set(1+height*.48+Math.abs(fall)*.55,1+height*.48,1);
    shade.material.opacity=.58/(1+height*1.8);
  };
}
