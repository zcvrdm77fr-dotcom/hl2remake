import * as THREE from 'three';

export function weaponContact(world,camera,enemies){
  const cast=new THREE.Raycaster(),centre=new THREE.Vector2(),bounds=new THREE.Box3();
  const point=new THREE.Vector3(),normal=new THREE.Vector3();
  const props=new Map(world.physicsProps.map(p=>[p.collider,p]));
  const insideVisibleObject=mesh=>{
    for(let n=mesh;n;n=n.parent)if(!n.visible)return false;
    return true;
  };
  return function aim(range){
    camera.updateWorldMatrix(true,false);cast.setFromCamera(centre,camera);cast.far=range;
    let distance=range,hit=null;
    const floor=cast.ray.direction.y<-.001?(-.06-cast.ray.origin.y)/cast.ray.direction.y:Infinity;
    if(floor>0&&floor<distance){
      distance=floor;hit={point:cast.ray.at(floor,new THREE.Vector3()),normal:new THREE.Vector3(0,1,0),surface:'stone'};
    }
    for(const c of world.colliders){
      if(props.has(c))continue;
      bounds.min.set(c.minX,c.minY,c.minZ);bounds.max.set(c.maxX,c.maxY,c.maxZ);
      if(!cast.ray.intersectBox(bounds,point))continue;
      const d=point.distanceTo(cast.ray.origin);if(d>=distance)continue;
      distance=d;
      if(Math.abs(point.x-c.minX)<.001)normal.set(-1,0,0);
      else if(Math.abs(point.x-c.maxX)<.001)normal.set(1,0,0);
      else if(Math.abs(point.z-c.minZ)<.001)normal.set(0,0,-1);
      else if(Math.abs(point.z-c.maxZ)<.001)normal.set(0,0,1);
      else normal.set(0,Math.abs(point.y-c.minY)<.001?-1:1,0);
      hit={point:point.clone(),normal:normal.clone(),surface:c.surface||'stone'};
    }
    cast.far=distance;
    const objects=[...world.physicsProps.map(p=>p.root),...enemies.filter(e=>e.alive).map(e=>e.root)];
    const contact=cast.intersectObjects(objects,true).find(h=>h.face&&insideVisibleObject(h.object));
    if(!contact)return hit;
    const enemy=contact.object.userData.enemy;
    if(enemy)return {enemy,point:contact.point};
    let owner=contact.object;
    while(owner&&!owner.userData.physicsProp)owner=owner.parent;
    const prop=owner?.userData.physicsProp;
    if(!prop)return hit;
    return {prop,surface:prop.kind==='crate'?'wood':'steel',point:contact.point,
      normal:contact.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(contact.object.matrixWorld))};
  };
}

// A single pool serves every impact. Metal flecks fall quickly and the finer
// dust on a concrete wall hangs briefly in front of the surface.
export function contactChips(scene){
  const count=64,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
  const sizes=new Float32Array(count),life=new Float32Array(count),speed=new Float32Array(count*3);
  const geometry=new THREE.BufferGeometry();let next=0;
  for(const [name,data,size] of [['position',positions,3],['color',colors,3],['diameter',sizes,1]]){
    const attribute=new THREE.BufferAttribute(data,size);attribute.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute(name,attribute);
  }
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,
    vertexShader:`attribute float diameter; varying vec3 tint;void main(){
      tint=color;vec4 eye=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(diameter/max(.15,-eye.z),0.,10.);if(diameter<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:`varying vec3 tint;void main(){float r=length(gl_PointCoord-.5);
      if(r>.5)discard;gl_FragColor=vec4(tint,1.-smoothstep(.15,.5,r));
      #include <colorspace_fragment>
    }`
  });
  const points=new THREE.Points(geometry,material);points.frustumCulled=false;points.visible=false;scene.add(points);
  return {emit(hit){
    const {point,normal,surface}=hit;
    const base=surface==='steel'?[1,.49,.18]:surface==='field'?[.21,.66,1]:surface==='wood'?[.45,.25,.10]:[.48,.46,.39];
    for(let i=0;i<8;i++){
      const n=next,j=n*3;next=(next+1)%count;
      const launch=.7+Math.random()*1.8,shade=.62+Math.random()*.38;
      for(let k=0;k<3;k++){
        positions[j+k]=point.getComponent(k)+.017*normal.getComponent(k);
        speed[j+k]=normal.getComponent(k)*launch+(Math.random()-.5)*1.24;
        colors[j+k]=base[k]*shade;
      }
      speed[j+1]+=.55;life[n]=.22+Math.random()*.28;sizes[n]=8+Math.random()*7;
    }
    geometry.attributes.color.needsUpdate=true;geometry.attributes.position.needsUpdate=true;
    geometry.attributes.diameter.needsUpdate=true;points.visible=true;
  },update(dt){
    if(!points.visible)return;
    let active=false;
    for(let n=0;n<count;n++){
      if(life[n]<=0)continue;
      life[n]-=dt;
      if(life[n]<=0){sizes[n]=0;continue}
      const j=n*3;speed[j+1]-=5.8*dt;
      for(let k=0;k<3;k++)positions[j+k]+=speed[j+k]*dt;
      sizes[n]*=Math.exp(-2.2*dt);active=true;
    }
    geometry.attributes.position.needsUpdate=true;geometry.attributes.diameter.needsUpdate=true;points.visible=active;
  }};
}
