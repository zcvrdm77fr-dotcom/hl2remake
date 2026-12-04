import * as THREE from 'three';

const stageSignals=['badge','scanner','coil','power','lift',null,'fuse','pump','valve','tram'];
const freightEntrance=new THREE.Vector3(0,1.4,-156);
const beaconPosition=new THREE.Vector3();

export function buildPulse(scene,world){
  const ring=new THREE.Mesh(new THREE.RingGeometry(.94,1,80),
    new THREE.MeshBasicMaterial({color:0x84ffdb,transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);
  const marker=new THREE.Group();
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(.27)),
    new THREE.LineBasicMaterial({color:0xc2ffe8,transparent:true,opacity:.96,depthTest:false,depthWrite:false}));
  edge.renderOrder=12;marker.add(edge);scene.add(marker);marker.visible=false;
  const direction=new THREE.Vector3();
  let cooldown=0, age=Infinity;

  function target(stage){
    if(stage===2 && world.checkpointField.active){
      world.checkpointField.plug.root.getWorldPosition(beaconPosition);beaconPosition.y+=.32;return beaconPosition;
    }
    if(stage===5)return freightEntrance;
    const node=world.interactables.find(item=>item.userData.kind===stageSignals[stage]);
    if(!node)return null;
    node.getWorldPosition(beaconPosition);beaconPosition.y+=2.35;return beaconPosition;
  }

  return {
    fire(feet,enemies){
      if(cooldown>0)return false;
      cooldown=8;age=0;
      ring.position.set(feet.x,.06,feet.z);
      for(const enemy of enemies){
        if(enemy.alive && Math.hypot(feet.x-enemy.root.position.x,feet.z-enemy.root.position.z)<=7){
          enemy.stun=2.2;enemy.windup=0;enemy.attackCooldown=1;
        }
      }
      return true;
    },
    update(dt,stage,camera,readout,button){
      cooldown=Math.max(0,cooldown-dt);age+=dt;
      ring.visible=age<.85;
      if(ring.visible){ring.scale.setScalar(.3+age*12);ring.material.opacity=.8*(1-age/.85)}
      const point=age<4.2?target(stage):null;
      marker.visible=!!point;
      let label=cooldown?'Pulse · '+Math.ceil(cooldown)+' s':'Pulse ready';
      if(point){
        marker.position.copy(point);edge.rotation.y+=dt*2;
        camera.getWorldDirection(direction);
        const dx=point.x-camera.position.x,dz=point.z-camera.position.z;
        const bearing=Math.atan2(dx* -direction.z+dz*direction.x,dx*direction.x+dz*direction.z);
        label=(Math.abs(bearing)<.21?'Ahead':bearing>0?'Turn right':'Turn left')+' · '+Math.round(Math.hypot(dx,dz))+' m';
      }
      if(readout.textContent!==label)readout.textContent=label;
      button.disabled=cooldown>0;
    }
  };
}
