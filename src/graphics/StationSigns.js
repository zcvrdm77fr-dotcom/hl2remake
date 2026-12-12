import * as THREE from 'three';

export function stationSign(parent,x,y,z,width,height,yaw,title,detail,edge='#a89d7d'){
  const c=document.createElement('canvas');
  c.width=640;c.height=Math.round(640*height/width);
  const g=c.getContext('2d'),h=c.height;
  function paint(){
    g.fillStyle='#d5d1be';g.fillRect(0,0,640,h);
    g.fillStyle=edge;g.fillRect(0,0,12,h);
    g.strokeStyle='#7d7a70';g.lineWidth=2;g.strokeRect(4,4,632,h-8);
    g.fillStyle='#252b2b';g.font='700 '+Math.round(h*.37)+'px Oswald, sans-serif';
    g.fillText(title.toUpperCase(),30,h*.49,576);
    g.font=Math.round(h*.18)+'px "IBM Plex Sans", sans-serif';g.fillText(detail,32,h*.79,574);
    const grime=g.createLinearGradient(0,0,0,h);grime.addColorStop(0,'#372e221a');
    grime.addColorStop(.16,'#30241d00');grime.addColorStop(.84,'#30241d00');grime.addColorStop(1,'#44342426');
    g.fillStyle=grime;g.fillRect(0,0,640,h);
    // Only the folded edges and bottom screw holes collect rust.
    let seed=title.length*193+x*57|0;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    for(let i=0;i<200;i++){
      const u=rand()*640,v=(i%3===0?rand()*.028:1-rand()*.045)*h;
      g.fillStyle=i%4?'#62534459':'#7046279c';g.fillRect(u,v,1+rand()*5,rand()*2.2);
    }
    for(const a of [20,620])for(const b of [13,h-13]){
      g.fillStyle='#776850';g.beginPath();g.arc(a,b,3.8,0,Math.PI*2);g.fill();
      g.fillStyle='#d9cbac';g.fillRect(a-2,b-2,3,1);g.fillStyle='#403b32';g.fillRect(a-2,b,4,1);
    }
  }
  paint();
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  // A slow font download must not leave the enamel lettering in the fallback face.
  document.fonts.ready.then(()=>{paint();map.needsUpdate=true});
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({map,roughness:.64,metalness:.12,side:THREE.DoubleSide}));
  sign.position.set(x,y,z);sign.rotation.y=yaw;sign.receiveShadow=true;parent.add(sign);return sign;
}
