'use strict';

const speakers = {
  arthur: {name:'Arthur Bell', channel:'STATION ARCHIVE', color:'#90e4d9'},
  piper: {name:'Grace Piper', channel:'NIGHT CREW · 09', color:'#f4ba70'},
  finch: {name:'Ellis Finch', channel:'NIGHT CREW · 09', color:'#bedb94'},
  control: {name:'Rail Control', channel:'INTERCEPT', color:'#ff9879'},
  watchmaker: {name:'The Watchmaker', channel:'UNLISTED FREQUENCY', color:'#adc4ed'}
};

const dialogue = {
  arrival: ['arthur','You heard it too? I made that announcement twenty years ago. You are the first person to answer.'],
  station: ['arthur','The Authority took the clocks. Two cells under the platform are still holding the last train here.'],
  firstCell: ['arthur','I remember that sound. I was the dispatcher. The train was full when a man with a briefcase stepped onto the platform.'],
  secondCell: ['arthur','That is Bell Yard on the radio. Piper and Finch are still waiting for the train. Go through the gate.'],
  greeting: ['piper','Over here! Is that Arthur on your radio? Ours has been playing the same second over and over.'],
  weapon: ['finch','Take the Switchback. Piper and I will get the points moving. Give us until the light turns green.'],
  incoming: ['control','Rail Control to all units. Someone is broadcasting from Bell Yard. Cut the line.'],
  drones: ['piper','Hear that buzzing? Rattlers on both tracks!'],
  lastWave: ['finch','The points are moving! One more patrol. I can see the headlights.'],
  clear: ['piper','Green light! We will hold this end. Get Arthur across the yard.'],
  gate: ['arthur','I used to count the wagons as they passed my window. Today I might just finish.'],
  boss: ['watchmaker','That train was meant to stay here, Mister Mercer. Who gave you permission to change the points?'],
  fracture: ['watchmaker','Listen carefully. The station clock just struck the same second twice.'],
  decoy: ['arthur','I saw him on that platform. Only the real one had a ring of gold around him.'],
  goodbye: ['arthur','The last wagon is past the signal. Thank you, Jack. This is Arthur Bell, signing off.']
};

class CampaignRadio {
  constructor(box, prefs) {
    this.box=box;
    this.name=box.querySelector('b');
    this.channel=box.querySelector('small');
    this.words=box.querySelector('p');
    this.prefs=prefs;
    this.queue=[];
    this.current=null;
    this.paused=true;
  }
  connect(ctx, output) {
    if(!ctx||!output)return;
    this.ctx=ctx;this.output=output;
    if(!this.loading){
      this.loading=fetch('assets/radio.mp3?v=freight-2').then(r=>{
        if(!r.ok)throw Error('radio');
        return r.arrayBuffer();
      }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{this.buffer=buffer;this.playClip()}).catch(()=>{this.fallback=true;this.playClip()});
    }
  }
  stopClip() {
    if(this.source){this.source.stop();this.source=null}
    if(this.utterance){window.speechSynthesis?.cancel();this.utterance=null}
  }
  playClip() {
    this.stopClip();
    if(!this.current||this.paused||!this.prefs.sound)return;
    const [offset,length]=radioClips[this.current];
    if(this.age>=length)return;
    if(this.buffer){
      const clip=this.ctx.createBufferSource();
      clip.buffer=this.buffer;clip.connect(this.output);
      // Start a newly downloaded first line from its beginning.
      if(!this.started)this.age=0;
      clip.start(0,offset+this.age,length-this.age);
      this.source=clip;this.started=true;
    }else if(this.fallback&&window.speechSynthesis){
      const u=new SpeechSynthesisUtterance(dialogue[this.current][1]);
      u.lang='en-GB';u.volume=this.prefs.volume/100;window.speechSynthesis.speak(u);this.utterance=u;
    }
  }
  clear() {this.stopClip();this.queue=[];this.current=null;this.box.hidden=true}
  pause() {this.paused=true;this.stopClip()}
  resume() {this.paused=false;this.playClip()}
  say(...ids) {
    this.queue.push(...ids);
    if(!this.current)this.next();
  }
  next() {
    this.stopClip();this.current=this.queue.shift();
    if(!this.current){this.box.hidden=true;return}
    const [who,line]=dialogue[this.current],person=speakers[who];
    this.started=false;this.age=0;
    this.box.style.setProperty('--voice',person.color);
    this.box.dataset.person=who;this.channel.textContent=person.channel;
    this.name.textContent=person.name;this.words.textContent=line;this.box.hidden=false;
    this.playClip();
  }
  update(dt) {
    if(!this.current||this.paused)return;
    this.age+=dt;
    if(this.age>radioClips[this.current][1]+.45)this.next();
  }
}
