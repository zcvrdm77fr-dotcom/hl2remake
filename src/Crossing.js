// The weighbridge trips a mechanical latch. Once closed, the drum can be
// retrieved and the latch survives a checkpoint independently of the prop.
export const plate={x:2.1,z:-173,radius:1.55};
export const windows=[[6,16],[20,30]]; // metres travelled by the service tram

export class Crossing {
  constructor(){
    this.latched=false;
    this.pressure=0;
    this.distance=0;
    this.rings=0;
  }
  weigh(props,dt){
    if(this.latched)return false;
    const loaded=props.some(prop=>{
      if(prop.carried||prop.anchored||prop.mass<1.4||prop.velocity.lengthSq()>.04)return false;
      const {x,y,z}=prop.root.position;
      return y<=.02 && Math.hypot(x-plate.x,z-plate.z)+prop.radius<=plate.radius;
    });
    this.pressure=Math.max(0,Math.min(1,this.pressure+(loaded?dt/1.2:-dt*2)));
    if(this.pressure<1)return false;
    this.latch();
    return true;
  }
  latch(){
    this.latched=true;
    this.pressure=1;
  }
  get window(){
    if(!this.latched)return -1;
    return windows.findIndex(([start,end])=>this.distance>=start&&this.distance<end);
  }
  get ready(){return this.window===this.rings}
  get missed(){return this.latched && !this.rescued && this.distance>=windows[this.rings][1]}
  get rescued(){return this.rings===windows.length}
  ring(){
    if(!this.ready)return false;
    this.rings++;
    return true;
  }
}
