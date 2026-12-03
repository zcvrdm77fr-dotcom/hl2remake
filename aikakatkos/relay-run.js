'use strict';

const relayMap = [
  '5555555555555555555555',
  '5555555555555555555555',
  '5500000050000050000055',
  '5500000050000050000055',
  '5500000000000050000055',
  '5500000000000050000055',
  '5500000000000050000055',
  '5500000050000050000055',
  '5500000050000050000055',
  '5500000050000000000055',
  '5500000050000000000055',
  '5500000050000000000055',
  '5500000050000050000055',
  '5500000050000050000055',
  '5555555555555555555555',
  '5555555555555555555555'
];
const relayStart = {x:3.3, y:8.2};
const relays = [{x:6.4,y:5.5}, {x:12.1,y:10.45}, {x:18.7,y:8.4}];
const curtains = [{x:8.5,y:5.5,offset:0}, {x:14.5,y:10.5,offset:2.1}];

function runTime(seconds) {
  const ticks = Math.floor(seconds * 100);
  return Math.floor(ticks / 6000) + ':' + String(Math.floor(ticks / 100) % 60).padStart(2,'0') +
    ',' + String(ticks % 100).padStart(2,'0');
}

class RelayRun {
  constructor(game, reached, trial) {
    this.game = game;
    this.reached = reached;
    this.trial = trial;
    this.clock = 0;
    this.started = false;
    this.splits = [];
    game.map = relayMap;
    this.respawn();
  }
  get target() { return relays[this.reached]; }
  get guide() {
    const gate = curtains[this.reached - 1];
    return gate && this.game.x < gate.x - .1 ? gate : this.target;
  }
  get hint() {
    if (!this.started && this.trial) return 'Kello käynnistyy, kun liikut';
    const gate = curtains.find(p => this.game.distance(p) < 3.3);
    if (!gate) return '';
    return this.sealed(gate) ? 'Verho kiinni · Syöksy tai odota' : 'Verho auki · Kulje läpi';
  }
  respawn() {
    const g = this.game, point = relays[this.reached - 1] || relayStart;
    g.x = point.x;
    g.y = point.y;
    const aim = curtains[this.reached - 1] || this.target;
    g.angle = Math.atan2(aim.y - g.y, aim.x - g.x);
    g.cameraPitch = 0;
    g.dashTime = 0;
    g.dashCooldown = 0;
  }
  sealed(gate) { return (this.clock + gate.offset) % 4.8 < 2.8; }
  update(previousX, previousY, dashing, seconds) {
    const g = this.game;
    if (g.x !== previousX || g.y !== previousY) this.started = true;
    if (this.started) this.clock += seconds;
    for (const gate of curtains) {
      if ((previousX < gate.x) === (g.x < gate.x)) continue;
      const t = (gate.x - previousX) / (g.x - previousX);
      if (Math.abs(previousY + (g.y - previousY) * t - gate.y) > 1.5) continue;
      if (this.sealed(gate) && !dashing) {
        this.respawn();
        g.ui.tone(80);
        g.tell('Verho palautti sinut. Odota aukkoa tai syöksy läpi.');
        return;
      }
    }
    if (g.distance(this.target) > .9) return;
    this.splits.push(this.clock);
    this.reached++;
    g.ui.tone(320 + this.reached * 120);
    if (this.reached === relays.length) {
      if (this.trial) {
        g.stop();
        g.ui.finishTrial(this.splits);
      } else {
        g.openTerminal();
      }
      return;
    }
    g.dashCooldown = 0;
    g.tell('Rele ' + this.reached + '/3 tahdistettu · Syöksy valmis');
    g.updateUI();
    g.ui.save();
  }
  sprites() {
    const items = relays.map((p,i) => ({
      ...p, type:'relay'+(i+1), height:2.1, aspect:.65,
      alpha:i === this.reached ? .95 + .05*Math.sin(this.clock*4) : .34
    }));
    for (const gate of curtains) {
      const sealed = this.sealed(gate);
      for (let i=-7;i<=7;i++) {
        const post = Math.abs(i) === 7;
        if (!post && !sealed) continue;
        items.push({x:gate.x, y:gate.y+i*.2,
          type:post ? (sealed ? 'postClosed':'postOpen') : 'fieldLine',
          height:2.55, aspect:post ? .09:.045});
      }
    }
    return items;
  }
}

function relayArt(game) {
  const canvas = game.makeCanvas(128,384), wall = canvas.getContext('2d');
  // Ribbed steel cladding, ceramic insulators and inset safety lights.
  wall.fillStyle = '#263a42'; wall.fillRect(0,0,128,384);
  for (let y=0;y<384;y+=64) {
    const metal = wall.createLinearGradient(0,y,0,y+64);
    metal.addColorStop(0,'#53717a'); metal.addColorStop(.08,'#30464e');
    metal.addColorStop(.82,'#23343d'); metal.addColorStop(1,'#111e24');
    wall.fillStyle=metal; wall.fillRect(2,y+2,124,60);
    wall.fillStyle='#19282d'; wall.fillRect(12,y+10,104,9);
    for(let x=14;x<115;x+=9){wall.fillStyle='#425861';wall.fillRect(x,y+11,5,7)}
    wall.fillStyle='#70858b';wall.fillRect(6,y+52,2,2);wall.fillRect(118,y+52,2,2);
  }
  wall.fillStyle='#11252d';wall.fillRect(0,243,128,12);
  wall.fillStyle='#64dfcc';wall.fillRect(4,247,90,3);
  wall.fillStyle='#c9f4de';wall.fillRect(94,247,6,3);
  game.textures[5] = wall.getImageData(0,0,128,384).data;
  for (let i=0;i<relays.length;i++) {
    const c=game.makeCanvas(128,196), g=c.getContext('2d');
    g.fillStyle='#172c32';g.fillRect(56,112,16,75);g.fillRect(36,184,56,9);
    g.fillStyle='#94e5d5';g.fillRect(61,115,3,68);
    const glow=g.createRadialGradient(64,68,24,64,68,63);
    glow.addColorStop(0,'#1c5e65');glow.addColorStop(.63,'#68e5ce66');glow.addColorStop(1,'#50ddcc00');
    g.fillStyle=glow;g.fillRect(0,4,128,128);
    g.beginPath();g.arc(64,68,40,0,2*Math.PI);g.fillStyle='#10272e';g.fill();
    g.strokeStyle='#93fbe2';g.lineWidth=5;g.stroke();
    g.fillStyle='#edfff1';g.font='bold 34px monospace';g.textAlign='center';g.fillText('0'+(i+1),64,80);
    game.sprites['relay'+(i+1)]=c;
  }
  for(const [name,color] of [['postClosed','#ff995d'],['postOpen','#74ffe0'],['fieldLine','#ffa168']]) {
    const c=game.makeCanvas(20,160), g=c.getContext('2d');
    if(name==='fieldLine'){
      g.fillStyle='#eb63374d';g.fillRect(0,0,20,160);
      g.fillStyle=color;g.fillRect(9,0,2,160);
      for(let y=8;y<160;y+=22)g.fillRect(4,y,12,2);
    }else{
      g.fillStyle='#192d34';g.fillRect(0,0,20,160);
      g.fillStyle=color;g.fillRect(6,4,8,152);
      g.fillStyle='#42535a';for(let y=22;y<160;y+=32)g.fillRect(1,y,18,5);
    }
    game.sprites[name]=c;
  }
}

// Use the playable floor plan for the route preview on the title screen.
function drawCourseChart(canvas) {
  const g=canvas.getContext('2d'), sx=12, sy=9;
  g.translate(230,6);
  for (let y=0;y<relayMap.length;y++) {
    for(let x=0;x<relayMap[y].length;x++){
      const wall=relayMap[y][x]!=='0';
      g.fillStyle=wall?'#3f5b5e':'#163238';
      g.fillRect(x*sx,y*sy,sx-1,sy-1);
    }
  }
  g.beginPath();
  const route=[relayStart,relays[0],curtains[0],relays[1],curtains[1],relays[2]];
  route.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x*sx,p.y*sy));
  g.strokeStyle='#98e8cf';g.lineWidth=2;g.setLineDash([4,4]);g.stroke();
  relays.forEach(p=>{
    g.beginPath();g.arc(p.x*sx,p.y*sy,5,0,Math.PI*2);
    g.fillStyle='#beffdd';g.fill();
  });
  for (const p of curtains){
    g.fillStyle='#ffae73';g.fillRect(p.x*sx-1,(p.y-1.5)*sy,3,3*sy);
  }
}
