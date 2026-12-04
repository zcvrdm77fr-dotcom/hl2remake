import * as THREE from 'three';

export function gravityCarry(world,camera,player,onImpact){
  const raycaster=new THREE.Raycaster(),centre=new THREE.Vector2(),box=new THREE.Box3();
  const point=new THREE.Vector3(),goal=new THREE.Vector3(),toward=new THREE.Vector3();
  let held=null;
  for(const p of world.physicsProps)p.height??=p.collider.maxY-p.collider.minY;

  function target(){
    camera.updateWorldMatrix(true,false);raycaster.setFromCamera(centre,camera);
    let nearest=null,distance=9;
    for(const prop of world.physicsProps){
      box.min.set(prop.collider.minX,prop.collider.minY,prop.collider.minZ);
      box.max.set(prop.collider.maxX,prop.collider.maxY,prop.collider.maxZ);
      if(!raycaster.ray.intersectBox(box,point))continue;
      const d=camera.position.distanceTo(point);
      if(d<distance){nearest=prop;distance=d}
    }
    if(!nearest)return null;
    for(const c of world.colliders){
      if(c===nearest.collider)continue;
      box.min.set(c.minX,c.minY,c.minZ);box.max.set(c.maxX,c.maxY,c.maxZ);
      if(raycaster.ray.intersectBox(box,point)&&camera.position.distanceTo(point)<distance-.02)return null;
    }
    return nearest;
  }
  function sync(p){
    const c=p.collider,{x,y,z}=p.root.position;
    c.minX=x-p.radius;c.maxX=x+p.radius;c.minZ=z-p.radius;c.maxZ=z+p.radius;c.minY=y;c.maxY=y+p.height;
  }
  function free(p,x,y,z){
    if(y<0||y+p.height>4.65)return false;
    if(y+p.height>player.feet.y+.01 && y<player.feet.y+player.height){
      const dx=player.feet.x-x,dz=player.feet.z-z;
      if(dx*dx+dz*dz<(player.radius+p.radius)**2)return false;
    }
    return !world.colliders.some(c=>{
      if(c===p.collider||y>=c.maxY-.001||y+p.height<=c.minY+.001)return false;
      const dx=x-THREE.MathUtils.clamp(x,c.minX,c.maxX),dz=z-THREE.MathUtils.clamp(z,c.minZ,c.maxZ);
      return dx*dx+dz*dz<p.radius*p.radius;
    });
  }
  function release(launch=false){
    if(!held)return false;
    const p=held;held=null;p.carried=false;p.launched=launch;
    p.velocity.set(0,0,0);
    if(launch)p.velocity.copy(camera.getWorldDirection(toward)).multiplyScalar(15/Math.sqrt(p.mass));
    return true;
  }
  function grab(p){
    if(!p||p.anchored)return false;
    held=p;p.carried=true;p.launched=false;p.velocity.set(0,0,0);
    return true;
  }
  function update(dt,enemies,damage){
    for(const p of world.physicsProps){
      if(p.anchored)continue;
      const pos=p.root.position,v=p.velocity;
      p.impactCooldown=Math.max(0,(p.impactCooldown||0)-dt);
      let impact=0;
      if(p===held){
        const direction=camera.getWorldDirection(toward);
        goal.copy(camera.position).addScaledVector(direction,2.38);goal.y=THREE.MathUtils.clamp(goal.y-p.height*.5,0,4.63-p.height);
        v.copy(goal).sub(pos).multiplyScalar(10).clampLength(0,14);
      }else{
        if(pos.y===0 && v.lengthSq()<.002){v.set(0,0,0);p.launched=false;continue}
        v.y-=13*dt;
        const drag=Math.exp(-(pos.y<.03?2.9:.22)*dt);v.x*=drag;v.z*=drag;
      }
      const steps=Math.max(1,Math.ceil(v.length()*dt/.15)),step=dt/steps;
      for(let n=0;n<steps;n++){
        const nextY=THREE.MathUtils.clamp(pos.y+v.y*step,0,4.65-p.height);
        if(free(p,pos.x,nextY,pos.z)){pos.y=nextY;if((nextY===0&&v.y<0)||(nextY>=4.65-p.height&&v.y>0)){impact=Math.max(impact,Math.abs(v.y));v.y=0}}
        else{impact=Math.max(impact,Math.abs(v.y));v.y=0}
        if(free(p,pos.x+v.x*step,pos.y,pos.z))pos.x+=v.x*step;else{impact=Math.max(impact,Math.abs(v.x));v.x=0}
        if(free(p,pos.x,pos.y,pos.z+v.z*step))pos.z+=v.z*step;else{impact=Math.max(impact,Math.abs(v.z));v.z=0}
        if(p.launched && v.lengthSq()>12){
          for(const e of enemies){
            if(!e.alive)continue;
            const q=e.root.position,height=e.kind==='crawler'?.86:2.15;
            if(pos.y>q.y+height||pos.y+p.height<q.y)continue;
            if(Math.hypot(pos.x-q.x,pos.z-q.z)>p.radius+.52)continue;
            damage(e,3);e.stun=.95;e.windup=0;p.launched=false;v.multiplyScalar(.24);break;
          }
        }
      }
      if(impact>2 && p!==held && !p.impactCooldown){onImpact?.(p,impact);p.impactCooldown=.16}
      sync(p);
      if(p===held && pos.distanceTo(camera.position)>10)release();
    }
  }
  return {target,grab,release,update,get held(){return held}};
}
