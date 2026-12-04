import * as THREE from 'three';

export function suitLight(camera){
  // The lens has a diffuse outer spill and a warmer focused core.
  const c=document.createElement('canvas');c.width=c.height=160;
  const g=c.getContext('2d'),image=g.createImageData(160,160);
  for(let y=0;y<160;y++)for(let x=0;x<160;x++){
    const dx=(x-79.5)/80,dy=(y-79.5)/80,r=Math.hypot(dx,dy);
    const falloff=1-THREE.MathUtils.smoothstep(r,.64,1);
    const bulb=.39+.55*Math.exp(-r*r*5.7)+.032*Math.exp(-((r-.55)**2)/.009);
    const v=255*bulb*falloff,i=4*(y*160+x);
    image.data[i]=v;image.data[i+1]=v*(.98+.015*r);image.data[i+2]=v*(.94+.052*r);image.data[i+3]=255;
  }
  g.putImageData(image,0,0);
  const beam=new THREE.SpotLight(0xffefd7,48,27,.56,.63,1.35);
  beam.map=new THREE.CanvasTexture(c);
  beam.position.set(.18,-.07,-1.08);beam.target.position.set(0,-.08,-7);
  camera.add(beam,beam.target);
  return {beam,on:true,toggle(){
    this.on=!this.on;beam.intensity=this.on?48:0;
    return this.on;
  }};
}
