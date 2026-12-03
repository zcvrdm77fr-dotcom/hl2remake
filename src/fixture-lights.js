import * as THREE from 'three';

// Reuse a fixed set of GPU lights as the player travels between rooms.
// Individual fixtures keep their authored colour, flicker and range.
export function poolFixtures(scene,count=8){
  const fixtures=[];
  scene.updateMatrixWorld(true);
  scene.traverse(node=>{
    if(!node.isPointLight)return;
    const position=node.getWorldPosition(new THREE.Vector3());
    fixtures.push({node,position,weight:0});
    node.layers.disable(0);
  });
  const lamps=Array.from({length:count},()=>{
    const light=new THREE.PointLight(0xffffff,0,1,2);
    scene.add(light);return light;
  });
  let remaining=0;
  return function update(dt,position){
    remaining-=dt;
    if(remaining<=0){
      remaining=.14;
      for(const fixture of fixtures){
        const n=fixture.node;
        n.getWorldPosition(fixture.position);
        let parent=n;
        while(parent && parent.visible)parent=parent.parent;
        const distance=position.distanceTo(fixture.position);
        fixture.weight=parent||distance>n.distance+16?0:Math.max(.15,n.intensity)/(5+distance*distance);
      }
      fixtures.sort((a,b)=>b.weight-a.weight);
    }
    for(let i=0;i<lamps.length;i++){
      const fixture=fixtures[i], lamp=lamps[i];
      if(!fixture?.weight){lamp.intensity=0;continue}
      const source=fixture.node;
      lamp.position.copy(fixture.position);lamp.intensity=source.intensity;lamp.distance=source.distance;
      lamp.color.copy(source.color);
    }
  };
}
