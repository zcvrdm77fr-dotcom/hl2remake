'use strict';
const $=id=>document.getElementById(id), home=$('home'), arena=$('arena'), panel=$('panel'), content=$('panelContent');
const icons=name=>'<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const prefs=Object.assign({sound:true,volume:65,sensitivity:50},read('lambda.settings',{}));
const radio=new CampaignRadio($('radio'),prefs);
let game=null,view='',parentView='',previousFocus=null,inGame=false,audioCtx,master,drone,toastTimer,practice=false,footBuffer;
let progress=read('lambda.progress',null),drag=null,padPointer=null;
const coarse=()=>matchMedia('(pointer:coarse)').matches;
function soundInit(){
  if(!prefs.sound)return;
  try{if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();master=audioCtx.createGain();master.connect(audioCtx.destination);drone=audioCtx.createOscillator();const hum=audioCtx.createGain();hum.gain.value=.016;drone.frequency.value=54.5;drone.type='sine';drone.connect(hum).connect(master);drone.start()}radio.connect(audioCtx,master);audioCtx.resume().catch(()=>{});master.gain.setTargetAtTime(prefs.volume/100,audioCtx.currentTime,.03)}catch{}
}
function tone(pitch){
  if(!prefs.sound||!audioCtx||!master)return;
  const n=audioCtx.currentTime,os=audioCtx.createOscillator(),v=audioCtx.createGain();os.type='sine';os.frequency.setValueAtTime(pitch,n);os.frequency.exponentialRampToValueAtTime(pitch*.64,n+.15);v.gain.setValueAtTime(.13,n);v.gain.exponentialRampToValueAtTime(.0001,n+.22);os.connect(v).connect(master);os.start();os.stop(n+.24);
}
function pulse(){
  if(!prefs.sound||!audioCtx||!master)return;
  const now=audioCtx.currentTime,osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();
  osc.type='sawtooth';osc.frequency.setValueAtTime(240,now);osc.frequency.exponentialRampToValueAtTime(48,now+.11);
  filter.type='lowpass';filter.frequency.setValueAtTime(2600,now);filter.frequency.exponentialRampToValueAtTime(380,now+.13);
  gain.gain.setValueAtTime(.16,now);gain.gain.exponentialRampToValueAtTime(.001,now+.14);
  osc.connect(filter).connect(gain).connect(master);osc.start();osc.stop(now+.15);
}
function footstep(){
  if(!prefs.sound||!audioCtx||!master)return;
  if(!footBuffer){
    footBuffer=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*.085),audioCtx.sampleRate);
    const samples=footBuffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/samples.length*5);
  }
  const source=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();
  source.buffer=footBuffer;filter.type='lowpass';filter.frequency.value=game?.encounter?620:950;
  gain.gain.value=.105;source.connect(filter).connect(gain).connect(master);source.start();
}
function reflectSound(){const on=prefs.sound;$('soundIcon').setAttribute('href',on?'#sound':'#mute');$('soundName').textContent=on?'Sound on':'Sound off';$('soundBtn').setAttribute('aria-pressed',String(on));$('soundBtn').setAttribute('aria-label',on?'Mute sound':'Enable sound');if($('soundToggle')){$('soundToggle').textContent=on?'On':'Off';$('soundToggle').setAttribute('aria-pressed',String(on))}}
function toggleSound(){prefs.sound=!prefs.sound;if(prefs.sound){soundInit();tone(240)}else if(master)master.gain.setTargetAtTime(0,audioCtx.currentTime,.025);radio.playClip();reflectSound();write('lambda.settings',prefs)}
function toast(text){$('toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3200)}
function choice(id,title,sub,primary=false,icon=''){return '<button class="choice '+(primary?'primary':'')+'" id="'+id+'"><span><strong>'+title+'</strong><small>'+sub+'</small></span>'+icons(icon||'play')+'</button>'}
function openPanel(name){
  if(!panel.open){previousFocus=document.activeElement;panel.showModal()}view=name;renderPanel();
}
function closePanel(){if(panel.open)panel.close();view='';parentView='';if(!inGame&&previousFocus?.isConnected)previousFocus.focus({preventScroll:true})}
function back(){if(view==='restartStory'){openPanel('pause');return}if(view==='pause'){resume();return}if(view==='winner'||view==='defeat'||view==='trialResult'){mainMenu();return}if(view==='controls'||view==='settings'){if(parentView==='pause'){openPanel('pause');return}}closePanel()}
function row(label,keys){return '<div class="row"><span>'+label+'</span><span>'+keys.map(k=>'<kbd>'+k+'</kbd>').join(' ')+'</span></div>'}
function renderPanel(){
  const name=view;let html='',heading='';
  if(name==='original'){
    heading='Original release';html='<p class="helper">The following links open Valve’s original game. You will need a copy in your Steam library.</p><a class="choice primary" href="https://play.geforcenow.com/" target="_blank" rel="noopener"><span><strong>Open GeForce NOW</strong><small>Cloud gaming · Opens in a new tab</small></span>'+icons('play')+'</a><a class="choice" href="steam://rungameid/220"><span><strong>Launch with Steam</strong><small>Open the installed game</small></span>'+icons('play')+'</a><a class="textlink" href="https://store.steampowered.com/app/220/HalfLife_2/" target="_blank" rel="noopener">View the original on Steam</a>';
  }else if(name==='controls'){
    heading='Controls';html='<p class="fieldlabel">THE LOST HOUR</p>'+row('Move',['W','A','S','D'])+row('Look around',['Mouse'])+row('Turn',['←','→'])+row('Sprint',['Shift'])+row('Pick up, release or interact',['E','Left click'])+row('Fire Switchback',['Left click','F'])+row('Reload',['R'])+row('Dash and dodge',['Space'])+row('Pause',['Esc'])+'<p class="helpfooter">Use the left pad to move and swipe to look. Tap the diamond to interact or catch an orb. In the yard, hold the action button. Dash in the direction you are moving.</p>';
  }else if(name==='settings'){
    heading='Settings';html='<div class="row"><span>Sound</span><button id="soundToggle" class="toggle"></button></div><div class="row"><label for="volume">Volume<small id="volumeValue"></small></label><input id="volume" type="range" min="0" max="100" value="'+Number(prefs.volume)+'"></div><div class="row"><label for="sensitivity">Mouse sensitivity<small id="sensValue"></small></label><input id="sensitivity" type="range" min="1" max="100" value="'+Number(prefs.sensitivity)+'"></div><p class="helpfooter">Settings are saved in this browser.</p>';
  }else if(name==='pause'){
    heading='Paused';html='<p class="fieldlabel">'+(game?.relay?'ECHO SHAFT · RELAY '+(game.relay.reached+1):game?.encounter?'PLATFORM ZERO · WATCHMAKER':game?.yard?'BELL YARD · NIGHT CREW':'GREYWICK · CINDER SQUARE')+'</p>'+choice('continue','Resume','Return to the current chapter',true)+choice('pauseControls','Controls','Movement and actions',false,'keys')+choice('pauseSettings','Settings','Sound and mouse sensitivity',false,'gear')+'<button id="toMenu" class="closealt">'+(practice?'End practice':'Save and return to menu')+'</button>';
    if(game.relay?.trial)html+=choice('trialAgain','Restart trial','Return to the start');
    if(!practice)html+='<button id="restartStory" class="closealt">Restart campaign</button>';
  }else if(name==='restartStory'){
    heading='Return to Greywick?';
    html='<p class="helper">Starting over replaces your save in this browser. You’ll meet the dispatcher on the first platform.</p>'+choice('newGame','Start over','Cinder Square · Chapter 1',true)+'<button id="cancelRestart" class="closealt">Back to pause menu</button>';
  }else if(name==='defeat'){
    heading='Time stands still.';
    if(game.yard){
      const num=game.yard.wave+1;
      html='<p class="fieldlabel">BELL YARD · WAVE '+num+'/3</p><p class="helper">Piper is holding the points. Return to the yard at full health.</p>'+choice('retry','Try again','Restart wave '+num,true)+'<button id="toMenu" class="closealt">Main menu</button>';
    }else{
    const phase=game.encounter.phase+1;
    html='<p class="fieldlabel">WATCHMAKER · PHASE '+phase+'/3</p><p class="helper">Catch the blue orb up close. Return it to the golden ring. Dash clear of the fracture.</p>'+choice('retry','Try again','Retry phase '+phase+' at full health',true)+'<button id="toMenu" class="closealt">Main menu</button>';
    }
  }else if(name==='trialResult'){
    const run=game.relay;
    heading=run.record?'New record!':'Echo Shaft cleared';
    const comparison=run.previousBest;
    html='<p class="fieldlabel">ECHO SHAFT · TIME TRIAL</p><p class="finishTime">'+runTime(run.splits.at(-1))+'</p>';
    html+='<ol class="splits">'+run.splits.map((time,i)=>{
      const delta=comparison ? time-comparison[i] : 0;
      const diff=comparison ? '<small class="'+(delta<=0?'faster':'slower')+'">'+(delta<=0?'−':'+')+Math.abs(delta).toFixed(2)+' s</small>' : '';
      return '<li><span>Relay 0'+(i+1)+'</span><b>'+runTime(time)+'</b>'+diff+'</li>';
    }).join('')+'</ol>';
    if(comparison)html+='<p class="helpfooter">Splits compared with your previous best.</p>';
    html+=choice('trialAgain','Run again','The clock starts when you move',true)+'<button id="toMenu" class="closealt">Main menu</button>';
  }else if(name==='winner'){
    heading='The Next Minute';
    const seconds=Math.floor(game.elapsed);
    html='<p class="fieldlabel">PLATFORM ZERO · THE LAST DEPARTURE</p><p class="helper">The last orb breaks the loop. A briefcase hits the platform. As the train clears the points, the dispatcher puts out his lamp.</p>'+row(practice?'Practice time':'Campaign time',[Math.floor(seconds/60)+' min '+seconds%60+' s'])+choice('replay',practice?'Practise again':'New campaign',practice?'Return to phase one':'Return to Cinder Square',true)+'<button id="toMenu" class="closealt">Main menu</button>';
  }
  content.innerHTML='<h2 id="panelTitle" tabindex="-1">'+heading+'</h2>'+html;
  const bind=(id,fn)=>{if($(id))$(id).onclick=fn};
  bind('trialAgain',()=>begin('trial'));bind('soundToggle',toggleSound);bind('restartStory',()=>openPanel('restartStory'));bind('newGame',()=>begin('fresh'));bind('cancelRestart',()=>openPanel('pause'));
  bind('replay',()=>begin(practice?'practice':'fresh'));bind('retry',retry);bind('continue',resume);bind('toMenu',mainMenu);
  bind('pauseControls',()=>{parentView='pause';openPanel('controls')});bind('pauseSettings',()=>{parentView='pause';openPanel('settings')});
  if(name==='settings'){
    reflectSound();const update=()=>{$('volumeValue').textContent=prefs.volume+' %';$('sensValue').textContent=prefs.sensitivity+' %'};update();
    $('volume').oninput=e=>{prefs.volume=Number(e.target.value);if(prefs.sound)soundInit();update();write('lambda.settings',prefs)};$('volume').onchange=()=>tone(220);
    $('sensitivity').oninput=e=>{prefs.sensitivity=Number(e.target.value);update();write('lambda.settings',prefs)};
  }
  $('panelTitle').focus({preventScroll:true});
}
function readBestSplits(){
  const times=read('lambda.relayBest',null);
  return Array.isArray(times)&&times.length===relays.length&&times.every((n,i)=>Number.isFinite(n)&&n>0&&(i===0||n>times[i-1]))?times:null;
}
function finishTrial(splits){
  const best=readBestSplits();
  const record=!best||splits.at(-1)<best.at(-1);
  if(record)write('lambda.relayBest',splits);
  game.relay.previousBest=best;
  game.relay.record=record;
  unlock();openPanel('trialResult');
}
function checkpoint(){if(practice||!game||game.completed)return;progress=game.serialize();write('lambda.progress',progress)}
function getGame(){
  if(!game)game=new CityGame($('world'),{
    radio,pulse,kind:$('weaponKind'),act:$('actBtn'),mission:$('mission'),weapon:$('weaponState'),interact:$('interaction'),notice:$('notice'),
    section:$('sectionName'),bossHud:$('bossHud'),bossBar:$('bossBar'),bossStage:$('bossStage'),
    vitals:$('vitals'),health:$('health'),healthBar:$('healthBar'),bearing:$('bearing'),dash:$('dashState'),
    phaseSplash:$('phaseSplash'),warning:$('hazardWarning'),aim:$('crosshair'),arena,
    tone,footstep,finishTrial,save:checkpoint,finish:win,lose:defeat
  });
  return game;
}
function lock(){
  if(coarse()||document.pointerLockElement||!$('world').requestPointerLock)return;
  try{const promise=$('world').requestPointerLock();if(promise?.catch)promise.catch(()=>{})}catch{}
}
function unlock(){if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock()}
function begin(mode='continue'){
  practice=mode==='practice'||mode==='yardPractice'||mode==='trial';
  const g=getGame();g.reset();inGame=true;closePanel();home.hidden=true;arena.hidden=false;soundInit();
  if(mode==='trial')g.openRelay(0,true);
  else if(mode==='yardPractice')g.openYard();
  else if(practice)g.openTerminal();
  else if(mode==='continue'&&progress)g.restore(progress);
  g.start();$('world').focus();
  if(g.relay)g.tell('Reach all three relays. Dash through the orange curtain or wait for a gap.');
  else if(g.encounter)g.tell('Catch the orb and return it to the Watchmaker.');
  else if(g.yard)g.tell(g.yard.armed?'Follow the yard signal.':'Piper is waving you over.');
  else g.tell(g.held>=0?'Take the cell to the blue relay.':g.done===2?'Head for the green gate.':'Bring both orange cells to the blue relay.');
  checkpoint();lock();
}
function retry(){
  closePanel();if(game.yard)game.openYard(game.yard.checkpoint());else game.openTerminal(game.encounter.checkpoint);game.start();$('world').focus();lock();
}
function defeat(){checkpoint();unlock();openPanel('defeat')}
function updatePlayLabel(){
  $('playText').textContent=progress?'Continue campaign':'Start campaign';
  const best=readBestSplits();
  $('trialBest').textContent=best?'Personal best  '+runTime(best.at(-1)):'Three relays · Race the clock';
}
function pause(){if(!game?.running)return;game.stop();drag=null;releasePad();checkpoint();unlock();openPanel('pause')}
function resume(){closePanel();game.start();$('world').focus();soundInit();lock()}
function mainMenu(){radio.clear();if(game?.running)game.stop();if(inGame&&!game.completed)checkpoint();inGame=false;unlock();arena.hidden=true;home.hidden=false;closePanel();practice=false;updatePlayLabel();$('playBtn').focus()}
function win(){if(!practice){progress=null;write('lambda.progress',null)}tone(540);unlock();openPanel('winner')}
$('playBtn').onclick=()=>begin();$('trialBtn').onclick=()=>begin('trial');$('yardBtn').onclick=()=>begin('yardPractice');$('practiceBtn').onclick=()=>begin('practice');$('originalBtn').onclick=()=>openPanel('original');$('settingsBtn').onclick=()=>{parentView='home';openPanel('settings')};$('controlsBtn').onclick=()=>{parentView='home';openPanel('controls')};$('soundBtn').onclick=toggleSound;$('closePanel').onclick=back;$('pauseBtn').onclick=pause;
panel.addEventListener('cancel',e=>{e.preventDefault();back()});
panel.addEventListener('click',e=>{if(e.target!==panel)return;const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back()});
$('fullBtn').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('This browser does not support fullscreen.')}catch{toast('Fullscreen is unavailable in this view.')}};
document.addEventListener('fullscreenchange',()=>{let label=document.fullscreenElement?'Exit fullscreen':'Fullscreen';$('fullBtn').setAttribute('aria-label',label);$('fullBtn').title=label;$('fullIcon').setAttribute('href',document.fullscreenElement?'#shrink':'#full')});
document.addEventListener('keydown',e=>{
  if(panel.open)return;
  if(game?.running){
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape','KeyE','KeyF','KeyR','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault();
    if(e.code==='Escape'){pause();return}if(e.code==='Space'&&!e.repeat){game.dash();return}if(e.code==='KeyR'&&!e.repeat){game.yard?.reload();return}if(e.code==='KeyF'&&!e.repeat){game.yard?.fire()}if(e.code==='KeyE'&&!e.repeat){game.action();return}game.keys.add(e.code);return;
  }
  const nav=[...document.querySelectorAll('.navitem,#trialBtn,#yardBtn,#practiceBtn')],i=nav.indexOf(document.activeElement);
  if(e.code==='ArrowDown'||e.code==='ArrowUp'){e.preventDefault();nav[(i<0?(e.code==='ArrowDown'?0:nav.length-1):(i+(e.code==='ArrowDown'?1:-1)+nav.length)%nav.length)].focus()}
  if(e.key==='Enter'&&document.activeElement===document.body){e.preventDefault();$('playBtn').click()}
});
document.addEventListener('keyup',e=>game?.keys.delete(e.code));
function look(dx,dy){if(!game?.running)return;const sense=.00055+prefs.sensitivity*.00004;game.angle+=dx*sense;game.cameraPitch=Math.min(.29,Math.max(-.29,game.cameraPitch-dy*sense*.5))}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===$('world'))look(e.movementX,e.movementY)});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&game?.running)pause()});
$('world').addEventListener('pointerdown',e=>{
  if(!game?.running||e.button!==0)return;
  if(document.pointerLockElement===$('world')){const y=game.yard;if(y?.armed)y.trigger=true;game.action(true);return}
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0};$('world').setPointerCapture(e.pointerId);
});
$('world').addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);look(dx,dy);drag.x=e.clientX;drag.y=e.clientY});
$('world').addEventListener('pointerup',e=>{if(e.pointerId!==drag?.id)return;if(drag.moved<6&&e.pointerType!=='touch'){game.action(true);lock()}drag=null});
document.addEventListener('pointerup',()=>{if(game?.yard)game.yard.trigger=false});
document.addEventListener('pointercancel',()=>{if(game?.yard)game.yard.trigger=false;drag=null});
$('actBtn').onpointerdown=e=>{
  if(!game?.running)return;e.preventDefault();$('actBtn').setPointerCapture(e.pointerId);
  if(game.yard?.armed)game.yard.trigger=true;game.action(true);
};
$('actBtn').onclick=e=>{if(e.detail===0)game?.action(true)};$('dashBtn').onclick=()=>game?.dash();
function movePad(e){if(e.pointerId!==padPointer)return;const r=$('pad').getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,lim=Math.max(31,Math.hypot(dx,dy));game.joy.x=dx/lim;game.joy.y=dy/lim;$('stick').style.transform='translate('+game.joy.x*29+'px,'+game.joy.y*29+'px)'}
function releasePad(){padPointer=null;if(game)game.joy={x:0,y:0};$('stick').style.transform=''}
$('pad').onpointerdown=e=>{if(!game?.running)return;padPointer=e.pointerId;$('pad').setPointerCapture(e.pointerId);movePad(e)};$('pad').onpointermove=movePad;$('pad').onpointerup=releasePad;$('pad').onpointercancel=releasePad;
window.addEventListener('blur',()=>{if(game?.running)pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(game?.running)pause();if(audioCtx)audioCtx.suspend().catch(()=>{})}else if(prefs.sound&&audioCtx)soundInit()});
window.addEventListener('pagehide',()=>{if(inGame)checkpoint()});
setInterval(()=>{if(game?.running)checkpoint()},5000);
drawCourseChart($('courseChart'));
reflectSound();
updatePlayLabel();
