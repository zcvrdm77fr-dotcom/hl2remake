import { reflectedHalls } from './graphics/FloorReflection.js';
import { weatherWalls } from './graphics/Patina.js';
import { depotLight } from './graphics/DepotLight.js?v=patina-1';
import { Crossing } from './Crossing.js';
import { crossingWorks } from './graphics/CrossingWorks.js?v=freight-2';
import { dispatchScreens } from './graphics/DispatchScreens.js?v=works-3';
import { detailStation } from './graphics/StationDetails.js?v=freight-2';
import { atmosphere } from './graphics/Atmosphere.js?v=dawn-1';
import { weaponContact, contactChips } from './WeaponContact.js';
import { suitLight } from './graphics/SuitLamp.js';
import { gravityViewmodel, installCheckpoint } from './CityCheckpoint.js?v=works-3';
import { gravityCarry } from './GravityCarry.js?v=siding-3';
import { buildRailYard } from './graphics/RailYard.js?v=dawn-1';
import { buildNightLine } from './NightLine.js?v=freight-2';
import { detailAnnex, batchArchitecture } from './graphics/AnnexArchitecture.js?v=works-3';
import { poolFixtures } from './fixture-lights.js';
import { dressAnnex } from './annex-art.js?v=freight-2';
import { buildPulse } from './resonance.js?v=crossing-1';
import { bindTouchControls } from './touch.js?v=crossing-1';
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { SourceMovement } from './physics.js?v=crossing-1';
import { buildSector, openDoor, openLiftCar, animateSector } from './world.js?v=dawn-1';
import { buildChapterTwo, activatePumps, closePressureValve, startTram, animateChapterTwo, ventHeat } from './chapter2.js?v=freight-2';
import { makeHeadcrabZombie, makeHeadcrab, makeCrowbar, makePistol } from './entities.js?v=crossing-1';
import { STORY, OBJECTIVES } from './story.js?v=works-3';
import { RetroAudio } from './audio/RetroAudio.js?v=dawn-1';

const audio = new RetroAudio();
const coarsePointer=matchMedia('(pointer:coarse)');
let touchInput=coarsePointer.matches || (navigator.maxTouchPoints>0 && matchMedia('(hover:none)').matches);
function setInputMode(touch){
  touchInput=touch;
  document.documentElement.classList.toggle('touch-input',touch);
}
setInputMode(touchInput);
// A convertible can report a fine primary pointer even when the player starts by touch.
document.addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch')setInputMode(true);
  if(event.pointerType==='mouse')setInputMode(false);
},{capture:true,passive:true});
coarsePointer.addEventListener('change',event=>setInputMode(event.matches));

const $ = (id) => document.getElementById(id);
const ui = {
  start: $('startScreen'), pause: $('pauseScreen'), end: $('endScreen'), hud: $('hud'),
  startButton: $('startButton'), resume: $('resumeButton'), retry: $('retryButton'), fade: $('levelFade'),
  objective: $('objectiveTitle'), detail: $('objectiveDetail'),
  health: $('healthValue'), healthFill: $('healthFill'),
  ammo: $('ammoValue'), ammoReadout: $('ammoReadout'), weaponName: $('weaponName'),
  prompt: $('interactionPrompt'), promptLabel: $('promptLabel'), subtitles: $('subtitles'), subtitleName: $('subtitleName'),
  subtitleText: $('subtitleText'), toast: $('toast'), hit: $('hitFlash'), weaponLabel: $('weaponLabel')
};

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
function renderScale() {
  const touch=touchInput, limit=touch?1040:1900;
  return Math.min(devicePixelRatio || 1,touch?1.25:1.5,limit/Math.max(innerWidth,innerHeight));
}
let resolutionScale=1, averageFrame=.022, budgetWindow=0, samples=0;
renderer.setPixelRatio(renderScale());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.domElement.id = 'gameCanvas';
$('gameRoot').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const world = buildSector(scene);
world.lower = buildChapterTwo(world, scene);
detailAnnex(world,scene);
world.checkpointField=installCheckpoint(world);
const updateYard=buildRailYard(world,scene,soundAt);
const nightLine=buildNightLine(world);
const crossing=new Crossing();
const animateCrossing=crossingWorks(world);
animateCrossing(crossing,0);
const screens=dispatchScreens(world);
depotLight(world);
const groundShadows=detailStation(world);
groundShadows();
new THREE.TextureLoader().load('assets/surfaces/workshop-light.webp',texture=>{
  texture.mapping=THREE.EquirectangularReflectionMapping;
  texture.colorSpace=THREE.SRGBColorSpace;
  scene.environment=texture;
});
scene.environmentIntensity=.36;
weatherWalls(world.mats);
const animateAnnex=dressAnnex(world);
batchArchitecture(world);
const pulse=buildPulse(scene,world);
const lightFixtures=poolFixtures(scene);
const walkFov=68;
const camera = new THREE.PerspectiveCamera(walkFov, window.innerWidth / window.innerHeight, 0.08, 126);
const optics=atmosphere(renderer,scene,camera);
const quality=$('quality');
let economy=false;
try {
  const saved=localStorage.getItem('helix.graphics');
  if(['lean','auto','high'].includes(saved))quality.value=saved;
}catch{}
if(!optics.available){quality.value='lean';quality.disabled=true}
quality.onchange=()=>{
  try{localStorage.setItem('helix.graphics',quality.value)}catch{}
};
function renderFrame(){
  // Fade the outdoor key into the corridor once the roof is out of sight.
  world.keyLight.intensity=.82+1.88*THREE.MathUtils.smoothstep(camera.position.z,-10,1);
  if(resolutionScale<.62) economy=true;
  else if(resolutionScale>.85) economy=false;
  const enhanced=quality.value==='high' || (quality.value==='auto' && !touchInput && !economy);
  reflectFloor(optics.available && enhanced && (quality.value==='high'||resolutionScale>=.85));
  optics.render(enhanced);
}
camera.rotation.order = 'YXZ';
scene.add(camera);
const suitLamp=suitLight(camera);
const controls = new PointerLockControls(camera, renderer.domElement);

const physics = new SourceMovement(camera, world.colliders);
const weapon = makeCrowbar(camera);
const pistol = makePistol(camera);
const manipulator=gravityViewmodel(camera,world.mats);
manipulator.root.scale.setScalar(.72);
const reflectFloor=reflectedHalls(renderer,scene,camera,world);
function soundAt(name,position,level,range){
  const distance=position.distanceTo(camera.position);if(distance>=range)return;
  const dx=position.x-camera.position.x,dz=position.z-camera.position.z;
  const pan=THREE.MathUtils.clamp((dx*Math.cos(camera.rotation.y)-dz*Math.sin(camera.rotation.y))/Math.max(1,distance),-.9,.9);
  audio.play(name,level*(1-distance/range),pan);
}
const carry=gravityCarry(world,camera,physics,(prop,speed)=>{
  soundAt(prop.kind==='crate'?'woodFall':'metalFall',prop.root.position,Math.min(1.35,speed*.13),22);
});
pistol.root.visible = false;
const raycaster = new THREE.Raycaster();
const screenCenter = new THREE.Vector2(0, 0);
const viewDirection = new THREE.Vector3();
const enemies = [];
const aimWeapon=weaponContact(world,camera,enemies),chips=contactChips(scene);
const movementKeys = new Set();

let started = false, running = false, finished = false;
let stage = 0, hasBadge = false, hasCoil = false, hasFuse = false, hasPistol = false;
let labStalker = null, activeWeapon = 'gravity', pistolAmmo = 18, pistolShotClock = 0;
let lowerChapterStarted = false, tramRide = false, tramLastZ = 0, deflectHintShown=false;
let health = 100, elapsed = 0, previousTime = performance.now();
let attackCooldown = 0, invulnerability = 0, hitFlash = 0, footstepClock = 0;
let subtitleClock = 0, toastClock = 0, objectiveClock = 0;
let muted = false;
const startQuality=$('startQuality');
startQuality.disabled=quality.disabled;
startQuality.value=quality.value;
startQuality.onchange=()=>{
  quality.value=startQuality.value;
  quality.dispatchEvent(new Event('change'));
};
const volume=$('volume'),sensitivity=$('sensitivity');
function saveSetting(key,value){
  try{localStorage.setItem('greywick.'+key,value)}catch{}
}
function readSetting(key,fallback){
  try{return localStorage.getItem('greywick.'+key)??fallback}catch{return fallback}
}
volume.value=readSetting('volume',72);
sensitivity.value=readSetting('sensitivity',100);
muted=readSetting('muted','false')==='true';
let lookScale=1;
function updatePreferences(){
  lookScale=Number(sensitivity.value)/100;
  controls.pointerSpeed=.82*lookScale;
  const audible=!muted&&Number(volume.value)>0;
  audio.muted=!audible;
  audio.volume=Number(volume.value)/100;
  if(audio.master)audio.master.gain.setTargetAtTime(audible?audio.volume:0,audio.context.currentTime,.025);
  $('soundIcon').setAttribute('href',audible?'#sound':'#mute');
  $('soundBtn').setAttribute('aria-pressed',String(audible));
  $('soundName').textContent=$('soundBtn').title=audible?'Sound on':'Sound off';
  $('volumeNumber').value=audible?volume.value+'%':'Off';
  $('sensitivityNumber').value=sensitivity.value+'%';
}
$('soundBtn').onclick=()=>{
  muted=!audio.muted;
  if(!muted&&volume.value==='0'){volume.value='72';saveSetting('volume',volume.value)}
  saveSetting('muted',muted);updatePreferences();
};
volume.oninput=()=>{
  muted=false;saveSetting('muted',false);saveSetting('volume',volume.value);updatePreferences();
};
sensitivity.oninput=()=>{saveSetting('sensitivity',sensitivity.value);updatePreferences()};
updatePreferences();

let transmitted=false, coilMessageDelay=0, heardLobbyRing=false;
const journal=new Set();
const saveKey='helix.checkpoint.v1';
const checkpointNames={4:'Bell Works',5:'Marlow Shaft',7:'Bell Yard',9:'Fen Line'};
function readCheckpoint(){
  try{
    const c=JSON.parse(localStorage.getItem(saveKey));
    if(c && [4,5,7,9].includes(c.stage) && Number.isFinite(c.elapsed) && c.elapsed>=0 &&
       Number.isInteger(c.ammo) && c.ammo>=0 && c.ammo<=60 && Array.isArray(c.journal) &&
       c.journal.every(id=>Object.hasOwn(STORY,id)))return c;
  }catch{}
  return null;
}
let checkpoint=readCheckpoint();

function saveCheckpoint(){
  checkpoint={stage,elapsed,ammo:pistolAmmo,pistol:hasPistol,weapon:activeWeapon,transmitted,journal:[...journal],
    usedAmmo:world.lower.ammoPickups.map(item=>!item.visible),usedMedkit:!world.lower.medkit.visible};
  try{localStorage.setItem(saveKey,JSON.stringify(checkpoint))}catch{}
}
// Preserve optional evidence found between safe spawn points without moving the spawn.
function saveJournalProgress(){
  if(!checkpoint)return;
  checkpoint.journal=[...journal];
  try{localStorage.setItem(saveKey,JSON.stringify(checkpoint))}catch{}
}
function clearCheckpoint(){
  checkpoint=null;
  try{localStorage.removeItem(saveKey)}catch{}
}
function restoreCheckpoint(c){
  world.checkpointField.disable();
  stage=c.stage;elapsed=c.elapsed;hasBadge=true;hasCoil=true;
  world.badge.visible=false;world.coil.visible=false;world.powerOn=true;
  for(const name of ['security','lift'])openDoor(world,name);
  world.redAlarm.visible=true;world.sideAlarm.visible=true;
  for(const id of c.journal)journal.add(id);
  lowerChapterStarted=stage>=5;hasFuse=stage>=7;
  transmitted=stage===9 && c.transmitted===true && journal.has('shaftLog') && journal.has('freightLog');
  if(transmitted)world.lower.uplink.userData.statusLight.material=world.mats.cyanGlow;
  if(hasFuse)world.lower.fuse.visible=false;
  if(stage===7)spawnEnemy(makeHeadcrabZombie,-3.5,-188.2);
  hasPistol=c.pistol===true;pistolAmmo=c.ammo;
  world.lower.pistolPickup.visible=!hasPistol;
  world.lower.ammoPickups.forEach((item,i)=>{item.visible=c.usedAmmo?.[i]!==true});
  world.lower.medkit.visible=c.usedMedkit!==true;
  if(journal.has('scaleSet')){
    crossing.latch();world.lower.bypass=true;animateCrossing(crossing,elapsed);
  }
  if(lowerChapterStarted)openLiftCar(world);
  if(stage===9){activatePumps(world.lower,world);closePressureValve(world.lower,world,true)}
  animateSector(world,2,elapsed);
  const spawn={4:[0,0,-85],5:[0,0,-119],7:[9,0,-178],9:[0,0,-247]}[stage];
  physics.reset(new THREE.Vector3(...spawn));camera.rotation.set(0,0,0);
  setWeapon(c.weapon==='crowbar'?'crowbar':hasPistol&&c.weapon==='pistol'?'pistol':'gravity');setObjective();
}
function usePulse(){
  if(!running||tramRide||!pulse.fire(physics.feet,enemies))return;
  objectiveClock=7;ui.detail.hidden=false;
  if(physics.feet.distanceTo(world.checkpointField.scanner.rig.position)<7)world.checkpointField.scanner.blind();
  if(stage===3 && journal.has('nightCall') && labStalker?.alive &&
      physics.feet.distanceTo(nightLine.horn.position)<7){
    nightLine.route();labStalker.windup=0;toast('Lab speaker on');
  }
  audio.tone(195,.52,'sine',.10,660);audio.tone(830,.7,'sine',.045,-420);
}
function refreshLog(){
  const list=$('radioLog');list.replaceChildren();
  for(const id of [...journal].reverse()){
    const entry=document.createElement('p'),label=document.createElement('strong');
    label.textContent=STORY[id].speaker;entry.append(label,document.createTextNode(STORY[id].line));list.append(entry);
  }
  $('journal').open=false;
  $('logCount').textContent=Number(journal.has('shaftLog'))+Number(journal.has('freightLog'))+' / 2 records';
}

let liftEndingClock = 0, tramEndingClock = 0, steamDamageClock = 0, outroSpoken = false;

function turn(yaw,pitch){
  camera.rotation.y+=yaw;
  camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x+pitch,-1.48,1.48);
}
const touch=bindTouchControls({
  canvas:renderer.domElement,isRunning:()=>running,
  look:(dx,dy)=>turn(-dx*.005*lookScale,-dy*.005*lookScale),
  attack,interact,pause:openPause,swap:()=>{const slots=hasPistol?['gravity','crowbar','pistol']:['gravity','crowbar'];setWeapon(slots[(slots.indexOf(activeWeapon)+1)%slots.length])}
});

function setObjective() {
  screens(stage,journal,transmitted);
  objectiveClock=9;ui.detail.hidden=false;
  const item = OBJECTIVES[Math.max(0, Math.min(OBJECTIVES.length - 1, stage))];
  if(stage===2 && world.checkpointField.active){
    ui.objective.textContent='Ashgate';
    ui.detail.textContent='Pull the orange plug with the Loadstar.';
  }else{
    ui.objective.textContent=item[0];
    ui.detail.textContent=stage===9 && transmitted?'Frank has the records. Board at dispatch.':item[1];
  }
  $('pauseObjective').textContent=ui.objective.textContent+' — '+ui.detail.textContent;
  $('chapterLabel').textContent=stage===10?'Lock Nine':stage>=5?'02  /  Bell Yard':'01  /  Greywick Central';
}
function toast(message, seconds = 2.4) {
  ui.toast.textContent = message; ui.toast.classList.add('visible'); toastClock = seconds;
}
function say(message, seconds = 6.5) {
  const id=Object.keys(STORY).find(key=>STORY[key]===message);
  if(id)journal.add(id);
  ui.subtitleName.textContent = message.speaker;
  ui.subtitleText.textContent = message.line;
  ui.subtitles.classList.add('visible'); subtitleClock = seconds;
  if (!muted && message!==STORY.shaftLog && message!==STORY.freightLog) audio.play('radio');
}
function ensureAudio() { if (!muted) audio.unlock(); }
function radioBlip() { audio.play('radio'); }
function impactSound() { audio.play('impact'); }

// A valve can be used through the gaps between its spokes. Give similarly
// small pickups a little tolerance while keeping the same reach and aim ray.
const useBounds=new Map(), useHit=new THREE.Vector3();
function getLookedAtInteractable() {
  raycaster.setFromCamera(screenCenter,camera);
  let nearest=null, range=3.35;
  for(const node of world.interactables){
    if(!node.visible||Math.abs(node.position.z-camera.position.z)>5||Math.abs(node.position.x-camera.position.x)>5)continue;
    if(!useBounds.has(node))useBounds.set(node,new THREE.Box3().setFromObject(node).expandByScalar(.09));
    if(!raycaster.ray.intersectBox(useBounds.get(node),useHit))continue;
    const distance=camera.position.distanceTo(useHit);
    if(distance<=range){range=distance;nearest=node}
  }
  return nearest?{node:nearest,distance:range}:null;
}

function updatePrompt() {
  if(tramRide){
    ui.prompt.classList.toggle('visible',crossing.ready);
    if(crossing.ready)ui.promptLabel.textContent='Ring bell '+(crossing.rings+1)+' / 2';
    return;
  }
  if(!running){ui.prompt.classList.remove('visible');return}
  const target=getLookedAtInteractable();
  if(!target){
    const prop=activeWeapon==='gravity'&&!carry.held?carry.target():null;
    const gravityLabel=carry.held?'Drop':prop?.anchored?'Pull plug':prop?'Pick up':null;
    ui.prompt.classList.toggle('visible',!!gravityLabel);
    if(gravityLabel)ui.promptLabel.textContent=gravityLabel;
    return;
  }
  let label=target.node.userData.label||'Use';
  if(target.node.userData.kind==='nightPhone'){
    label=journal.has('nightCall')?'Listen again':stage<=3?'Answer phone':'Line disconnected';
  }
  if(target.node.userData.kind==='badge') label=hasBadge?'Pass collected':'Take pass';
  if(target.node.userData.kind==='scanner') label=stage>=2?'Gate open':hasBadge?'Scan pass':'Pass needed';
  if(target.node.userData.kind==='coil') label='Take coil';
  if(target.node.userData.kind==='power') label=world.powerOn?'Power on':hasCoil?'Fit coil':'Coil missing';
  if(target.node.userData.kind==='lift') label=world.powerOn?'Call lift':'Lift power off';
  if(target.node.userData.kind==='fuse') label=hasFuse?'Fuse collected':'Take fuse';
  if(target.node.userData.kind==='pistol') label=hasPistol?'Rook collected':'Take Rook';
  if(target.node.userData.kind==='ammo') label='Take magazine';
  if(target.node.userData.kind==='pump') label=world.lower.pumpOn?'Pump running':hasFuse?'Start pump':'Fuse missing';
  if(target.node.userData.kind==='valve') label=world.lower.valveClosed?'Valve shut':world.lower.pumpOn?'Shut valve':'Pump off';
  if(target.node.userData.kind==='tram') label=world.lower.valveClosed?'Board tram':'Valve open';
  if(target.node.userData.kind==='recording')label=journal.has('freightLog')?'Read wagon list':'Copy wagon list';
  if(target.node.userData.kind==='medkit')label='Use medkit';
  if(target.node.userData.kind==='shaftRecording') label=journal.has('shaftLog')?'Read order':'Copy order';
  if(target.node.userData.kind==='uplink'){
    const tapes=Number(journal.has('shaftLog'))+Number(journal.has('freightLog'));
    label=transmitted?'Records sent':stage<9?'Power off':tapes<2?'Records: '+tapes+'/2':'Send to Frank';
  }
  ui.promptLabel.textContent=label; ui.prompt.classList.add('visible');
}

function spawnEnemy(factory,x,z) {
  const created=factory(scene,x,z);
  created.windup=0;created.stun=0;created.flinch=0;created.recovery=0;created.repulsion=0;created.stride=created.phase;
  created.leap=new THREE.Vector2();created.struck=false;
  enemies.push(created);
  return created;
}

function setWeapon(type) {
  if(tramRide)return;
  if(type==='pistol' && !hasPistol){toast('Rook unavailable.');return}
  if(type!=='gravity')carry.release();
  activeWeapon=type;
  manipulator.root.visible=type==='gravity';
  weapon.root.visible=type==='crowbar';
  pistol.root.visible=type==='pistol';
  $('touchAttack').textContent=type==='gravity'?(carry.held?'Launch':'Pull'):type==='pistol'?'Fire':'Strike';
  $('touchSwitch').hidden=false;
  ui.weaponName.textContent=type==='gravity'?'Loadstar':type==='pistol'?'Rook':'Railjack';
  ui.ammoReadout.classList.toggle('hidden',type!=='pistol');
  updateAmmo();
}
function updateAmmo(){
  ui.ammo.textContent=String(pistolAmmo);
}
function enterLowerChapter(){
  carry.release();liftEndingClock=0;lowerChapterStarted=true;running=false;touch.clear();
  ui.fade.classList.add('active');
  window.setTimeout(()=>{
    movementKeys.clear();camera.rotation.set(0,0,0);
    physics.reset(new THREE.Vector3(0,0,-119));
    stage=5;setObjective();saveCheckpoint();
    toast('Game saved',3.5);
    running=true;previousTime=performance.now();
    if(document.hidden||!document.hasFocus())openPause();
    window.setTimeout(()=>ui.fade.classList.remove('active'),90);
  },270);
}

function interact() {
  if(!running)return;
  if(tramRide){
    if(crossing.ring()){
      audio.play('crossingBell');
      animateCrossing(crossing,elapsed);
      updatePrompt();
    }
    return;
  }
  const target=getLookedAtInteractable();
  if(!target){if(activeWeapon==='gravity' && useGravity(false))return;toast('Nothing to use here.');return}
  const node=target.node,kind=node.userData.kind;

  if(kind==='nightPhone'){
    if(stage>3 && !journal.has('nightCall')){toast('No dial tone.');return}
    const first=!journal.has('nightCall');
    say(STORY.nightCall,9.5);
    if(first && stage===3 && labStalker?.alive){labStalker.windup=0;nightLine.route()}
    return;
  }
  if(kind==='badge') {
    if(stage!==0){toast('Pass already collected.');return}
    hasBadge=true;world.badge.visible=false;stage=1;setObjective();audio.play('pickup');
    say(STORY.warning,8.5);return;
  }
  if(kind==='scanner') {
    if(!hasBadge){toast('Pass needed.');return}
    if(stage>1){toast('The service door is already open.');return}
    stage=2;openDoor(world,'security');setObjective();audio.play('door');
    say(STORY.card,8.2);return;
  }
  if(kind==='coil') {
    if(stage<2){toast('The door is still locked.');return}
    if(world.checkpointField.active){toast('Disconnect the Authority gate first.');return}
    if(hasCoil){toast('The coolant coil is already secured.');return}
    hasCoil=true;world.coil.visible=false;stage=3;setObjective();audio.play('pickup');
    world.redAlarm.visible=true;world.sideAlarm.visible=true;
    labStalker=spawnEnemy(makeHeadcrabZombie,world.enemySpawn.x,world.enemySpawn.z);
    if(journal.has('nightCall'))nightLine.route();
    say(STORY.breach,8.0);
    coilMessageDelay=6;return;
  }
  if(kind==='power') {
    if(!hasCoil||stage<3){toast('Coil missing.');return}
    if(world.powerOn){toast('Backup power is already online.');return}
    world.powerOn=true;stage=4;openDoor(world,'lift');audio.play('door');
    setObjective();toast('Game saved');say(STORY.power,8.5);saveCheckpoint();return;
  }
  if(kind==='lift') {
    if(stage>=5)return;
    if(!world.powerOn||stage<4){toast('Lift power off.');return}
    stage=5;setObjective();openLiftCar(world);audio.play('door');say(STORY.liftStart,8.0);
    liftEndingClock=4.0;return;
  }
  if(kind==='fuse') {
    if(stage<6){toast('Search the freight hall first.');return}
    if(hasFuse){toast('You already have the spare fuse.');return}
    hasFuse=true;world.lower.fuse.visible=false;stage=7;setObjective();audio.play('pickup');
    toast('Game saved');say(STORY.fuseFound,7.8);saveCheckpoint();return;
  }
  if(kind==='pistol') {
    if(hasPistol){toast('The Rook is already secured.');return}
    hasPistol=true;world.lower.pistolPickup.visible=false;pistolAmmo=Math.max(pistolAmmo,18);audio.play('pickup');
    setWeapon('pistol');say(STORY.pistolFound,6.5);return;
  }
  if(kind==='ammo') {
    if(!hasPistol){toast('Find the Rook first.');return}
    node.visible=false;pistolAmmo=Math.min(60,pistolAmmo+12);updateAmmo();audio.play('pickup');
    toast('+12 rounds');return;
  }
  if(kind==='medkit') {
    if(health>=100){toast('Health full.');return}
    node.visible=false;setHealth(Math.min(100,health+35));audio.play('pickup');toast('First aid applied');impactSound();return;
  }
  if(kind==='recording') {
    say(STORY.freightLog,10.5);screens(stage,journal,transmitted);saveJournalProgress();return;
  }
  if(kind==='shaftRecording') {
    say(STORY.shaftLog,10.5);screens(stage,journal,transmitted);saveJournalProgress();return;
  }
  if(kind==='pump') {
    if(!hasFuse||stage<7){toast('The pumps need a replacement fuse.');return}
    if(world.lower.pumpOn){toast('The pumps are already running.');return}
    activatePumps(world.lower,world);stage=8;setObjective();audio.play('alarm');audio.play('door');
    spawnEnemy(makeHeadcrab,-8.6,-230.5);
    say(STORY.pumpStarted,8.2);return;
  }
  if(kind==='valve') {
    if(!world.lower.pumpOn||stage<8){toast('Start the pumps before closing the valve.');return}
    if(world.lower.valveClosed){toast('Valve already shut.');return}
    closePressureValve(world.lower,world);stage=9;setObjective();audio.play('door');
    toast('Game saved');say(STORY.valveClosed,8.0);saveCheckpoint();return;
  }
  if(kind==='uplink'){
    if(transmitted){toast('Frank has both records. Board at dispatch.');return}
    if(stage!==9){toast('The platform needs power.');return}
    if(!journal.has('shaftLog')||!journal.has('freightLog')){
      toast(!journal.has('shaftLog')?'Transfer order missing. Check by the lift.':'Wagon list missing. Check the west desk.',4);return;
    }
    transmitted=true;node.userData.statusLight.material=world.mats.cyanGlow;
    say(STORY.broadcast,8);
    setObjective();saveCheckpoint();return;
  }
  if(kind==='tram') {
    if(tramRide)return;
    if(!world.lower.valveClosed||stage<9){toast('The flood door is shut.');return}
    stage=10;setObjective();startTram(world.lower,world,transmitted);audio.play('tram');
    carry.release();tramRide=true;tramLastZ=world.lower.tram.position.z;movementKeys.clear();
    camera.rotation.set(0,0,0);physics.reset(new THREE.Vector3(0,0,-273));
    weapon.root.visible=pistol.root.visible=manipulator.root.visible=false;
    ui.hud.classList.add('aboard');
    toastClock=0;
    $('touchUse').textContent='Bell';
    $('touchUse').hidden=!crossing.latched;
    if(crossing.latched){
      ui.detail.textContent='Ring once at each white signal.';
      $('pauseObjective').textContent='Redbank crossing — '+ui.detail.textContent;
    }
    say(crossing.latched?STORY.bellRun:transmitted?STORY.boarding:STORY.tramStarted,4);
    tramEndingClock=12;outroSpoken=false;
  }
}

function damageEnemy(target,damage){
  target.health-=damage;target.flinch=.22;
  impactSound();
  if(target.health<=0){
    target.alive=false;target.windup=0;target.fallTime=0;
    const pos=target.root.position,heading=target.root.rotation.y;
    const side=pos.x>physics.feet.x?-1:1;
    const blockedOn=s=>blockedEnemy(pos.x-s*Math.cos(heading)*1.12,pos.z+s*Math.sin(heading)*1.12,.8);
    target.fallSide=blockedOn(side)?(blockedOn(-side)?side*.38:-side):side;
  }
  $('crosshair').classList.add('confirmed');
}
function strikeSurface(hit,force){
  if(hit.prop&&!hit.prop.anchored)hit.prop.velocity.addScaledVector(camera.getWorldDirection(viewDirection),force/hit.prop.mass);
  chips.emit(hit);
  const clip=hit.surface==='steel'?'metalFall':hit.surface==='wood'?'woodFall':hit.surface==='field'?'relay':'stoneChip';
  soundAt(clip,hit.point,.9,16);
}
function firePistol(){
  if(!hasPistol)return;
  if(pistolAmmo<=0){attackCooldown=.22;audio.play('emptyClick');toast('Empty',.75);return}
  attackCooldown=.24;pistolAmmo--;updateAmmo();pistol.recoil=1;pistol.muzzle.intensity=3.6;
  ensureAudio();audio.play('pistol');
  const hit=aimWeapon(38);
  if(hit?.enemy)damageEnemy(hit.enemy,1);
  else if(hit)strikeSurface(hit,5.2);
}
function useGravity(launch){
  if(carry.held){
    carry.release(launch);manipulator.fire();audio.play(launch?'gravLaunch':'gravGrab');
  }else{
    const prop=carry.target();if(!prop)return false;
    if(prop.anchored){
      if(stage!==2){toast('The reader is still locked.');return true}
      world.checkpointField.disable();setObjective();say(STORY.fieldDown,7);
    }
    carry.grab(prop);manipulator.fire();audio.play('gravGrab');
  }
  $('touchAttack').textContent=carry.held?'Launch':'Pull';return true;
}
function deflectHeadcrab(){
  if(!enemies.some(e=>e.alive&&e.kind==='crawler'&&e.windup>0&&e.root.position.y>.1))return false;
  const hit=aimWeapon(4.3),enemy=hit?.enemy;
  if(enemy?.kind!=='crawler'||enemy.root.position.y<=.1||enemy.windup<=0)return false;
  const direction=camera.getWorldDirection(viewDirection);
  enemy.leap.set(direction.x,direction.z).normalize();
  enemy.windup=0;enemy.stun=.85;enemy.recovery=.29;enemy.attackCooldown=1.12;enemy.repulsion=5.6;
  manipulator.fire();audio.play('gravLaunch',.82);return true;
}
function attack() {
  if(!running||tramRide||attackCooldown>0)return;
  if(activeWeapon==='gravity'){
    attackCooldown=.23;
    if(!carry.held&&deflectHeadcrab())return;
    if(!useGravity(true)){manipulator.fire();audio.play('gravGrab',.4)}
    return;
  }
  if(activeWeapon==='pistol'){firePistol();return}
  attackCooldown=.48;weapon.swing=1;weapon.contact=false;audio.play('barSwing');
  const hit=aimWeapon(2.75);
  if(!hit)return;
  weapon.contact=true;
  if(hit.enemy)damageEnemy(hit.enemy,1);
  else strikeSurface(hit,4.6);
}

function blockedEnemy(x,z,height) {
  const radius=.34;
  for(const c of world.colliders) {
    if(height<=c.minY || 0>=c.maxY)continue;
    const nx=THREE.MathUtils.clamp(x,c.minX,c.maxX),nz=THREE.MathUtils.clamp(z,c.minZ,c.maxZ);
    if((x-nx)**2+(z-nz)**2<radius*radius)return true;
  }
  return false;
}

const enemySight=new THREE.Ray(),obstacle=new THREE.Box3(),contact=new THREE.Vector3(),chest=new THREE.Vector3();
function clearToPlayer(creature){
  const pos=creature.root.position;
  enemySight.origin.copy(pos);enemySight.origin.y+=creature.kind==='crawler'?.39:1.28;
  chest.copy(physics.feet);chest.y+=physics.height*.47;
  const length=chest.distanceTo(enemySight.origin);
  enemySight.direction.subVectors(chest,enemySight.origin).normalize();
  return !world.colliders.some(c=>{
    obstacle.min.set(c.minX,c.minY,c.minZ);obstacle.max.set(c.maxX,c.maxY,c.maxZ);
    return enemySight.intersectBox(obstacle,contact)&&contact.distanceTo(enemySight.origin)<length-.012;
  });
}

function enemyContact(creature,radius,height){
  const p=creature.root.position,dx=physics.feet.x-p.x,dz=physics.feet.z-p.z,d=Math.hypot(dx,dz);
  if(d>radius||physics.feet.y>p.y+height||physics.feet.y+physics.height<p.y||invulnerability>0||!clearToPlayer(creature))return;
  creature.struck=true;invulnerability=.7;setHealth(health-(creature.damage||16));hitFlash=.22;
  physics.velocity.x+=dx/Math.max(.1,d)*2.8;physics.velocity.z+=dz/Math.max(.1,d)*2.8;impactSound();
}

function updateEnemies(dt){
  if(!running||tramRide)return;
  for(const creature of enemies){
    if(!creature.alive){
      if(creature.fallTime<.72){
        creature.fallTime=Math.min(.72,creature.fallTime+dt);
        if(creature.kind==='crawler')creature.root.position.y=Math.max(0,creature.root.position.y-4*dt);
        creature.fall(creature.fallTime/.72,creature.fallSide);
      }
      continue;
    }
    const pos=creature.root.position,crab=creature.kind==='crawler',height=crab?.73:1.82;
    const diverted=creature===labStalker && nightLine.active;
    const target=diverted?nightLine.horn.position:physics.feet;
    const dx=target.x-pos.x,dz=target.z-pos.z,distance=Math.hypot(dx,dz);
    creature.attackCooldown=Math.max(0,creature.attackCooldown-dt);
    creature.flinch=Math.max(0,creature.flinch-dt);
    if(creature.stun>0){
      if(creature.repulsion>.03){
        const drift=creature.repulsion*dt,nx=pos.x+creature.leap.x*drift,nz=pos.z+creature.leap.y*drift;
        if(!blockedEnemy(nx,nz,height)){pos.x=nx;pos.z=nz}else creature.repulsion=0;
        creature.repulsion*=Math.exp(-dt*5);
      }
      creature.stun=Math.max(0,creature.stun-dt);pos.y=Math.max(0,pos.y-dt*4);
      creature.animate(elapsed,creature.stride,0,.85,0);continue;
    }
    if(distance>64)continue;
    if(crab&&distance<7&&!deflectHintShown&&activeWeapon==='gravity'&&!carry.held){
      deflectHintShown=true;toast(touchInput?'Tap Pull when it jumps.':'Click when it jumps to knock it back.',3.1);
    }
    creature.growlClock-=dt;
    if(distance<13&&creature.growlClock<=0){soundAt('monster',pos,.9,18);creature.growlClock=5+Math.random()*5}
    let pose=0,travel=0;
    if(creature.windup>0){
      const remaining=creature.windup;
      creature.windup=Math.max(0,remaining-dt);
      if(crab){
        const age=.77-creature.windup,flight=THREE.MathUtils.clamp((age-.24)/.53,0,1);
        pose=age<.24?age/.24:1-flight;
        if(age>.24){
          const step=(Math.min(remaining,.53)-creature.windup)*5.15;
          const nx=pos.x+creature.leap.x*step,nz=pos.z+creature.leap.y*step;
          if(!blockedEnemy(nx,nz,height)){pos.x=nx;pos.z=nz}else creature.leap.set(0,0);
          pos.y=4*flight*(1-flight)*1.02;
          if(!creature.struck)enemyContact(creature,.79,.64);
        }
      }else{
        pose=Math.sin(Math.PI*(1-creature.windup/.68));
        if(creature.windup<.13&&!creature.struck)enemyContact(creature,1.92,1.72);
      }
      if(!creature.windup){
        creature.attackCooldown=1.12;creature.recovery=crab?.29:.18;pos.y=0;
        if(crab)soundAt('crabLand',pos,.68,10);
      }
    }else if(creature.recovery>0){
      creature.recovery=Math.max(0,creature.recovery-dt);pose=creature.recovery*.87;
    }else if(!diverted&&creature.attackCooldown<=0&&distance<(crab?2.75:1.74)&&
        physics.feet.y<height+(crab?.7:0)&&clearToPlayer(creature)){
      creature.windup=crab?.77:.68;creature.struck=false;
      creature.leap.set(dx,dz).normalize();creature.root.rotation.y=Math.atan2(-dx,-dz);
      soundAt(crab?'crabCall':'monster',pos,.7,15);
    }else if(distance>1.3){
      const step=Math.min(creature.speed*dt,distance-1.3),startX=pos.x,startZ=pos.z;
      const nx=pos.x+dx/distance*step,nz=pos.z+dz/distance*step;
      if(!blockedEnemy(nx,pos.z,height))pos.x=nx;
      if(!blockedEnemy(pos.x,nz,height))pos.z=nz;
      const moved=Math.hypot(pos.x-startX,pos.z-startZ);
      creature.stride+=moved*(crab?5.3:3.85);
      travel=Math.min(1,moved/Math.max(.001,creature.speed*dt));
      creature.root.rotation.y=Math.atan2(-dx,-dz);
    }
    creature.animate(elapsed+creature.phase,creature.stride,travel,pose,creature.flinch/.22);
  }
}

function setHealth(value) {
  health=Math.max(0,Math.min(100,value));
  ui.health.textContent=Math.round(health); ui.healthFill.style.width=health+'%';
  if(health<=0 && running) finishGame(false);
}

function releaseInputs(){
  movementKeys.clear();touch.clear();
  if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();
}
function requestLook(){
  if(touchInput||!renderer.domElement.requestPointerLock||navigator.userActivation?.isActive===false)return;
  try{
    renderer.domElement.requestPointerLock()?.catch(()=>{});
  }catch{ /* Keyboard look stays available in restricted embeds. */ }
}
function finishGame(won) {
  running=false;finished=true;tramRide=false;audio.yardRain(0,0);releaseInputs();
  ui.hud.classList.remove('active'); ui.weaponLabel.classList.remove('active');
  ui.end.classList.remove('hidden');
  ui.subtitles.classList.remove('visible');ui.prompt.classList.remove('visible');
  $('endTitle').textContent=won?(transmitted?'All Twenty-Three':'The Through Train'):'Signal lost';
  $('endDescription').textContent=won
    ? (transmitted?'The freight train leaves wagon six behind. Frank counts twenty-three people off the ladder.':'The tram clears the points. On the other track, wagon six keeps going.')
    : (checkpoint?'Checkpoint available at '+checkpointNames[checkpoint.stage]+'.':'Restart at the station.');
  if(won && crossing.rescued)$('endDescription').textContent+=' Ned rolls in alongside you. Two bells answer from the yellow cab.';
  else if(won && crossing.latched)$('endDescription').textContent+=' Ned leaves his trolley and climbs out on foot.';
  else if(won && (journal.has('nightShift')||journal.has('recognized')))$('endDescription').textContent+=' The night trolley is still in the flood cut.';
  if(won)clearCheckpoint();
  $('retryButton').textContent=won?'Play again':'Back to menu';
  $('endTime').textContent='TIME '+Math.floor(elapsed/60)+':'+String(Math.floor(elapsed%60)).padStart(2,'0');
}
function openPause() {
  audio.yardRain(0,0);
  if(!running) return;
  running=false;releaseInputs();refreshLog();ui.pause.classList.remove('hidden');ui.resume.focus();
}
function resumeGame() {
  if(!started || finished || health<=0) return;
  ui.pause.classList.add('hidden');running=true;previousTime=performance.now();requestLook();
}
function pushPropsFromPlayer(dt){
  if(!physics.wish.lengthSq())return;
  for(const prop of world.physicsProps){
    if(prop.carried||prop.anchored||prop.collider.maxY<=physics.feet.y+.01||prop.root.position.y>physics.feet.y+1.6)continue;
    const dx=prop.root.position.x-physics.feet.x,dz=prop.root.position.z-physics.feet.z;
    const distance=Math.hypot(dx,dz),reach=physics.radius+prop.radius+.18;
    if(distance>reach||distance<.001)continue;
    const toward=(physics.wish.x*dx+physics.wish.z*dz)/distance;
    if(toward>0)prop.velocity.addScaledVector(new THREE.Vector3(dx/distance,0,dz/distance),toward*4.6*dt/prop.mass);
  }
}
function enterFreightHall(){
  if(stage!==5||physics.feet.z>-153)return;
  stage=6;setObjective();
  say(STORY.freightArrival,8.5);
  spawnEnemy(makeHeadcrabZombie,-3.5,-188.2);
}
function startGame(useSave=true) {
  if (started) return;

  // The level starts even if the browser rejects pointer lock.
  started = true;
  running = true;
  finished = false;
  elapsed = 0;
  ui.start.classList.add('hidden');
  ui.pause.classList.add('hidden');
  ui.end.classList.add('hidden');
  ui.hud.classList.add('active');
  ui.weaponLabel.classList.add('active');
  previousTime = performance.now();

  ensureAudio();
  if(useSave&&checkpoint){
    restoreCheckpoint(checkpoint);
    say(stage===4?STORY.power:stage===5?STORY.liftStart:stage===7?STORY.fuseFound:transmitted?STORY.broadcast:STORY.valveClosed);
    toast('Resumed at '+checkpointNames[stage]);
  }else{clearCheckpoint();camera.rotation.y=-.07;say(STORY.intro,8)}
  requestLook();
}

window.__startGame = startGame;
ui.startButton.disabled=false;
ui.startButton.textContent=checkpoint?'Continue · '+checkpointNames[checkpoint.stage]:'Start campaign';
$('newCampaign').hidden=!checkpoint;
$('newCampaign').onclick=()=>startGame(false);
$('touchPulse').onclick=usePulse;
function toggleSuitLight(){
  if(!running)return;
  const on=suitLamp.toggle();
  $('touchLight').setAttribute('aria-pressed',String(on));
  audio.play('lampSwitch');
}
$('touchLight').onclick=toggleSuitLight;

let lastSignal=-1,replyBells=0;
function updateCrossing(dt){
  const z=physics.feet.z;
  const inYard=stage>=6 && z<-152 && z>-197;
  const hint=$('crossingHint');
  let line='';
  if(inYard&&!crossing.latched){
    if(!journal.has('nightShift')&&!journal.has('recognized') && (subtitleClock<=0||z< -163)){
      say(journal.has('nightCall')?STORY.recognized:STORY.nightShift,7.2);
      saveJournalProgress();
    }
    line=crossing.pressure>0?'Redbank scale · '+Math.floor(100*crossing.pressure)+'%':'Optional · Drop a striped drum on the lit scale.';
  }
  if(!crossing.latched && stage>=6 && !tramRide && crossing.weigh(world.physicsProps,dt)){
    world.lower.bypass=true;
    audio.play('relay');say(STORY.scaleSet,8);
    saveJournalProgress();
    toast('Points locked · Steam diverted',3);
  }
  if(crossing.latched && (inYard||stage===9))line='Redbank crossing · Bell circuit ready';
  if(tramRide){
    crossing.distance=-273-world.lower.tram.position.z;
    if(crossing.rescued && replyBells<2 && crossing.distance>=39+replyBells*2.15){
      audio.play('crossingBell',.52,-.58);replyBells++;
    }
    if(crossing.window!==lastSignal){
      lastSignal=crossing.window;
      if(crossing.ready)audio.play('lampSwitch');
    }
    if(crossing.latched){
      line=crossing.rescued?'Trolley clear':crossing.missed?'Signal missed':
        (crossing.ready?'White light':'Wait for white')+' · '+crossing.rings+' / 2 bells';
      const done=crossing.missed||crossing.rescued;
      if($('touchUse').hidden!==done)$('touchUse').hidden=done;
      if((crossing.missed||crossing.rescued) && !journal.has('trolleyClear') && !journal.has('trolleyLate')){
        say(crossing.rescued?STORY.trolleyClear:STORY.trolleyLate,4);
        if(crossing.rescued)audio.play('relay',.8,-.4);
      }
    }
  }
  if(hint.textContent!==line)hint.textContent=line;
  if(hint.hidden!==(line===''))hint.hidden=!line;
  animateCrossing(crossing,elapsed);
}
function update(dt) {
  elapsed+=dt;
  updateYard(elapsed,physics.feet);
  const scanner=world.checkpointField.scanner;
  if(scanner.update(dt,elapsed,physics.feet,physics.height-.29))soundAt('scannerShutter',scanner.rig.position,1,16);
  if(!heardLobbyRing && stage<=1 && elapsed>9 && subtitleClock<=0 && physics.feet.z>0 && !journal.has('nightCall')){
    heardLobbyRing=true;toast('[Telephone ringing by the west window]',4);
  }
  nightLine.update(dt,elapsed,physics.feet,camera.rotation.y,journal.has('nightCall'),stage,audio);
  animateAnnex(elapsed,stage,physics.feet,journal,transmitted);
  pulse.update(dt,stage,camera,$('pulseState'),$('touchPulse'));
  if(coilMessageDelay>0){
    coilMessageDelay-=dt;if(coilMessageDelay<=0&&stage===3)say(journal.has('nightCall')?STORY.coilRouted:STORY.coil,7);
  }
  world.checkpointField.screen.material.uniforms.clock.value=elapsed;
  attackCooldown=Math.max(0,attackCooldown-dt);
  invulnerability=Math.max(0,invulnerability-dt);
  hitFlash=Math.max(0,hitFlash-dt);
  subtitleClock=Math.max(0,subtitleClock-dt);
  toastClock=Math.max(0,toastClock-dt);
  if(subtitleClock<=0) ui.subtitles.classList.remove('visible');
  if(toastClock<=0) ui.toast.classList.remove('visible');
  objectiveClock=Math.max(0,objectiveClock-dt);
  ui.detail.hidden=objectiveClock===0;

  turn((Number(movementKeys.has('ArrowLeft'))-Number(movementKeys.has('ArrowRight')))*dt*1.8,
    (Number(movementKeys.has('PageUp'))-Number(movementKeys.has('PageDown')))*dt*1.2);
  const input={
    forward:Number(movementKeys.has('KeyW')||movementKeys.has('ArrowUp'))-Number(movementKeys.has('KeyS')||movementKeys.has('ArrowDown'))+touch.input.forward,
    right:Number(movementKeys.has('KeyD'))-Number(movementKeys.has('KeyA'))+touch.input.right
  };
  const direction=camera.getWorldDirection(viewDirection);
  const result=tramRide
    ? {speed:0,grounded:true,verticalSpeed:0,jumpHeight:physics.feet.y}
    : physics.update(dt,direction,input,touch.input.jump||movementKeys.has('Space'),touch.input.sprint||movementKeys.has('ShiftLeft')||movementKeys.has('ShiftRight'),touch.input.duck||movementKeys.has('KeyC'));
  if(tramRide){movementKeys.clear();physics.velocity.set(0,0,0)}
  carry.update(dt,enemies,damageEnemy);
  manipulator.update(dt,elapsed,carry.held,physics.viewBob);
  pushPropsFromPlayer(dt);
  groundShadows();
  if(result.slideStarted)audio.play('skid');
  if(result.grounded&&!physics.slideTime&&result.speed>1.3){
    footstepClock-=dt;
    if(footstepClock<=0){footstepClock=result.speed>7.6?.34:.48;footstepSound(result.speed)}
  }else footstepClock=Math.min(footstepClock,.08);

  chips.update(dt);
  weapon.swing=Math.max(0,weapon.swing-dt*(weapon.contact?5.5:4.4));
  const swing=Math.sin((1-weapon.swing)*Math.PI)*weapon.swing*(weapon.contact?.66:1);
  weapon.root.position.copy(weapon.basePosition); weapon.root.rotation.copy(weapon.baseRotation);
  weapon.root.rotation.x-=swing*0.96; weapon.root.rotation.z-=swing*1.45;
  weapon.root.position.y-=swing*0.18;
  weapon.root.position.x+=Math.sin(elapsed*10)*(result.grounded?0.012:0.004);
  pistol.recoil=Math.max(0,pistol.recoil-dt*8.5);
  pistol.slide.position.z=(pistolAmmo===0?1:pistol.recoil)*.087;
  pistol.muzzle.intensity=Math.max(0,pistol.muzzle.intensity-dt*28);
  pistol.root.position.copy(pistol.basePosition);
  pistol.root.rotation.copy(pistol.baseRotation);
  pistol.root.position.z+=pistol.recoil*.085;
  pistol.root.rotation.x-=pistol.recoil*.11;

  updateEnemies(dt);
  enterFreightHall();
  animateSector(world,dt,elapsed);
  animateChapterTwo(world.lower,dt,elapsed);
  if(tramRide){
    const z=world.lower.tram.position.z;
    physics.feet.z+=z-tramLastZ;tramLastZ=z;physics.syncCamera();
    const fov=walkFov-(walkFov-56)*THREE.MathUtils.smoothstep(-273-z,28,43);
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }
  updateCrossing(dt);
  updatePrompt();
  if(world.lower.pumpOn&&!world.lower.valveClosed&&!world.lower.bypass){
    steamDamageClock=Math.max(0,steamDamageClock-dt);
    const hot=world.lower.steamZones.some((zone,i)=>ventHeat(elapsed,world.lower.steamClouds[i].phase)>.40&&Math.hypot(physics.feet.x-zone.x,physics.feet.z-zone.z)<zone.radius);
    if(hot&&steamDamageClock<=0){steamDamageClock=1.45;setHealth(health-5);hitFlash=.12;audio.play('steam');toast('Steam burn',.8)}
  }
  if(liftEndingClock>0){liftEndingClock-=dt;if(liftEndingClock<=0&&running)enterLowerChapter()}
  if(tramEndingClock>0){
    tramEndingClock-=dt;
    if(tramEndingClock<(crossing.latched?3.5:5.6)&&!outroSpoken){outroSpoken=true;say(transmitted?STORY.ridgeEnding:STORY.ending,5.8)}
    if(tramEndingClock<=0&&running)finishGame(true);
  }

  lightFixtures(dt,camera.position);
  if(attackCooldown<.12)$('crosshair').classList.remove('confirmed');
  ui.hit.classList.toggle('visible',hitFlash>0);
  ui.hud.classList.toggle('lowHealth',health<=35);
}



function footstepSound(speed){
  ensureAudio();
  const {x,y,z}=physics.feet;
  const wet=y<.02&&world.lower.spills.disturb(x,z,elapsed);
  let clip=wet?'wetStep':'footstep';
  if(y>.05){
    const atop=world.physicsProps.find(p=>Math.abs(p.collider.maxY-y)<.015&&physics.overlaps(p.collider,x,z));
    if(atop)clip=atop.kind==='crate'?'crateStep':'grateStep';
    else if(z>=-211.2&&z<=-204.8&&x>=3.8&&x<=6.4)clip='grateStep';
  }
  audio.play(clip,Math.min(1.55,.65+speed/12));
}

let previousArtRevision=-1, shadowClock=0, shadowWasMoving=false;
function adjustRendering(frameTime) {
  // Clip distant corridors behind closed doors in coarse steps.
  const z=physics.feet.z;
  const facingWest=camera.getWorldDirection(viewDirection).x<.58;
  // Leave the whole siding in range when the west windows can be seen.
  let far=126;
  if(z>=-1.7&&!world.doors[0].opening)far=facingWest?86:54;
  else if(z< -13 && z> -80 && !world.doors[1].opening)far=92;
  else if(z<=-112 && z> -241 && !world.lower.valveClosed)far=104;
  else if(z<=-241 && !tramRide)far=86;
  if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}

  // The directional shadow volume surrounds the arrival hall. Redraw for
  // incoming geometry, moving doors and nearby characters inside that volume.
  shadowClock-=frameTime;
  const revision=world.worldGroup.userData.artRevision || 0;
  const moving=world.doors.some(door=>door.opening && !door.open) ||
    enemies.some(actor=>actor.alive && actor.root.position.z>-38) ||
    (z>-38 && world.physicsProps.some(prop=>prop.velocity.lengthSq()>.01));
  if(revision!==previousArtRevision || (moving && shadowClock<=0) || (shadowWasMoving && !moving)){
    renderer.shadowMap.needsUpdate=true;previousArtRevision=revision;shadowClock=.16;
  }

  shadowWasMoving=moving;
  if(frameTime<=0)return;
  const sample=Math.min(.15,frameTime);
  averageFrame+=.14*(sample-averageFrame);
  budgetWindow+=sample;samples++;
  if(budgetWindow<1 || samples<8)return;
  const previous=resolutionScale;
  if(averageFrame>.034)resolutionScale=Math.max(.60,resolutionScale-.12);
  else if(averageFrame<.019 && budgetWindow>=3)resolutionScale=Math.min(1,resolutionScale+.06);
  if(previous!==resolutionScale)renderer.setPixelRatio(renderScale()*resolutionScale);
  if(previous!==resolutionScale || budgetWindow>=3){budgetWindow=0;samples=0}
}

function startLoop() {
  function frame(time) {
    requestAnimationFrame(frame);
    const frameTime=Math.max(0,(time-previousTime)/1000);
    const elapsedFrame=Math.min(.12,frameTime);
    previousTime=time;
    if(running){
      // Physics caps its step at 1/30 s. Subdivide slow frames so walking,
      // attack warnings and the player's pulse stay on the same clock.
      const steps=Math.max(1,Math.ceil(elapsedFrame*30));
      for(let i=0;i<steps&&running;i++)update(elapsedFrame/steps);
      adjustRendering(frameTime);
      renderFrame();
    }
  }
  requestAnimationFrame(frame);
}
function pauseToMenu() { window.location.reload(); }

function onKeyDown(event) {
  if(event.code==='Escape'){
    if(event.repeat)return;
    if(running)openPause();else if(!ui.pause.classList.contains('hidden'))resumeGame();
    return;
  }
  if(!running)return;
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Space','KeyC','ShiftLeft','ShiftRight','KeyE','KeyF','Digit1','Digit2','Digit3'].includes(event.code))event.preventDefault();
  movementKeys.add(event.code);
  if(event.code==='KeyQ'&&!event.repeat)usePulse();
  if(event.code==='KeyL'&&!event.repeat)toggleSuitLight();
  if(event.code==='KeyE'&&!event.repeat)interact();
  if(event.code==='KeyF'&&!event.repeat)attack();
  if(event.code==='Digit1'&&!event.repeat)setWeapon('crowbar');
  if(event.code==='Digit2'&&!event.repeat)setWeapon('pistol');
  if(event.code==='Digit3'&&!event.repeat)setWeapon('gravity');
}
document.addEventListener('keydown',onKeyDown);
document.addEventListener('keyup',event=>movementKeys.delete(event.code));
document.addEventListener('contextmenu',event=>event.preventDefault());

renderer.domElement.addEventListener('pointerdown',event=>{
  if(!running || event.pointerType!=='mouse') return;
  if(!controls.isLocked)requestLook();
  if(event.button===0) attack();
  if(event.button===2) interact();
});
let pointerLockHasWorked = false;
controls.addEventListener('lock', () => { pointerLockHasWorked = true; });
controls.addEventListener('unlock', () => {
  movementKeys.clear();
  if (pointerLockHasWorked && running) openPause();
});
document.addEventListener('pointerlockerror', () => {
  if (running) toast('Arrow keys to turn · Page Up / Down to aim', 4);
});

ui.startButton.addEventListener('click', (event) => {
  event.preventDefault();
  startGame();
});
ui.resume.addEventListener('click',resumeGame);
ui.retry.addEventListener('click',pauseToMenu);
$('pauseQuitButton').addEventListener('click',pauseToMenu);

function resize() {
  camera.aspect=window.innerWidth/Math.max(1,window.innerHeight);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(renderScale()*resolutionScale);
  renderer.setSize(window.innerWidth,window.innerHeight);
}
window.addEventListener('resize',resize);
window.addEventListener('blur',openPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)openPause()});

setObjective();
ui.health.textContent='100';ui.healthFill.style.width='100%';
setWeapon('gravity');
startLoop();
