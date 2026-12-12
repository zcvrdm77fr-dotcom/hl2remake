import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';

const errors = [];
const badResponses = [];
const server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1'], {
  stdio: 'ignore',
  env: process.env
});
let browser;

try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Static server did not start')), 5000);
    server.once('spawn', () => { clearTimeout(timer); resolve(); });
    server.once('error', (error) => { clearTimeout(timer); reject(error); });
  });

  const launchOptions = {
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  };
  browser = await chromium.launch(launchOptions);
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', error => errors.push('PAGE: ' + error.stack));
  page.on('console', message => {
    if (message.type() === 'error') errors.push('CONSOLE: ' + message.text());
  });
  page.on('requestfailed', request => errors.push('REQUEST: ' + request.url() + ' :: ' + request.failure()?.errorText));
  page.on('response', response => {
    if (response.status() >= 400) badResponses.push(response.status() + ' ' + response.url());
  });

  // Test-side access keeps inspection and camera fixtures out of the shipping game.
  await page.route('**/src/main.js*', async route => {
    const module = await route.fetch();
    await route.fulfill({ response: module, body: (await module.text()) + `
      window.annexArtReady = () => {
        const names = new Set(world.worldGroup.children.map(child => child.name));
        const models = ['desk','bench','radio','pendant','compressor','trolley','case','rack'];
        const surfaces = ['concrete','tile','steel','dado','masonry'];
        return models.every(name => names.has(name)) && scene.environment?.image?.width &&
          surfaces.every(name => ['map','normalMap','roughnessMap'].every(channel => world.mats[name][channel]?.image?.width));
      };
      window.checkFinishes=()=>{
        // Force both paths even on machines that have already reduced resolution.
        const saved=quality.value;
        const draw=renderer.render;
        const before=manipulator.root.visible;
        const views=[];
        // Count only renders of the game scene. WebGL also uses render targets
        // for its internal shadow and environment maps in every quality mode.
        renderer.render=function(object,view){
          if(object===scene)views.push({view,target:renderer.getRenderTarget()});
          return draw.call(this,object,view);
        };
        function direct(){
          views.length=0;quality.value='lean';renderFrame();
          if(views.length!==1||views[0].view!==camera||views[0].target)
            throw Error('Performance mode must draw the main view directly');
        }
        try{
          camera.position.set(0,1.66,24);camera.lookAt(0,1.66,0);
          direct();
          if(optics.available){
            views.length=0;quality.value='high';renderFrame();
            if(!views.some(({view,target})=>view!==camera&&view.position.y<0&&target))
              throw Error('Missing floor reflection');
            if(manipulator.root.visible!==before||!world.arrivalsFloor.visible||renderer.getRenderTarget())
              throw Error('Reflection did not restore the main view');
            direct();
          }
        }finally{
          quality.value=saved;renderer.render=draw;
        }
      };
      window.checkStation = () => {
        running=true;
        const aim=(x,z,tx,ty,tz)=>{
          physics.reset(new THREE.Vector3(x,0,z));camera.lookAt(tx,ty,tz);scene.updateMatrixWorld(true);
          interact();
        };
        for(const [x,z] of [[6.6,12.4],[-6.6,19.6],[-9.65,-175.5],[9.65,-160.8]]){
          if(!physics.blocked(x,z))throw Error('Missing column collision at '+x+', '+z);
        }
        for(const [x,z] of [[0,12.4],[8.3,17.1],[9.87,16.3],[0,-160.8],[5.6,-168.7]]){
          if(physics.blocked(x,z))throw Error('Blocked aisle at '+x+', '+z);
        }
        aim(9.87,16.3,9.87,1.02,14.86);
        if(stage!==1||!hasBadge)throw Error('Kiosk blocks collection of the transit pass');
        aim(-5.1,.98,-5.1,1.79,-1.21);
        if(stage!==2||!world.doors[0].opening)throw Error('Gate reader is unreachable');
        for(const [x,z] of [[11,-34],[12,-152],[14,-198],[13,-242]]){
          if(!physics.blocked(x,z))throw Error('Open room boundary at '+z);
        }
        const fwd=new THREE.Vector3(0,0,-1);
        physics.reset(new THREE.Vector3(1,0,20));
        const move=duck=>physics.update(1/60,fwd,{forward:1,right:0},false,true,duck);
        for(let i=0;i<20;i++)move(false);
        if(!move(true).slideStarted||physics.height>1.2)throw Error('Sprint did not enter slide');
        const z=physics.feet.z;
        const beam={minX:-1,maxX:3,minZ:z-6,maxZ:z-.5,minY:1.25,maxY:4};
        world.colliders.push(beam);
        for(let i=0;i<43;i++)move(false);
        if(physics.feet.z>z-2||physics.height>=1.25)throw Error('Failed to slide under a low beam');
        for(let i=0;i<70;i++)move(false);
        if(physics.height<1.8)throw Error('Failed to stand up beyond beam');
        world.colliders.pop();running=false;
      };
      window.answerLobbyPhone = () => {
        running=true;
        const phone=nightLine.phone;
        physics.reset(new THREE.Vector3(phone.position.x+2.25,0,phone.position.z));
        camera.lookAt(phone.position.x,1.65,phone.position.z);scene.updateMatrixWorld(true);
        if(getLookedAtInteractable()?.node!==phone)throw Error('Night telephone is out of reach');
        interact();
        if(!journal.has('nightCall')||ui.subtitleText.textContent!==STORY.nightCall.line)throw Error('Missing phone caption or radio log');
        objectiveClock=.01;update(.02);
        if(!ui.detail.hidden)throw Error('Objective detail did not fade');
        // A pulse brings wayfinding instructions back after the initial hint.
        for(let i=0;i<9;i++)pulse.update(1,stage,camera,$('pulseState'),$('touchPulse'));
        usePulse();
        if(ui.detail.hidden||!$('pauseObjective').textContent.includes(ui.detail.textContent))throw Error('Objective detail cannot be recalled');
        running=false;
      };
      window.checkCombineField = () => {
        const {plug,screen}=world.checkpointField;
        if(activeWeapon!=='gravity'||!physics.blocked(0,-13))throw Error('Missing starter Loadstar or closed Authority gate');
        running=true;stage=2;
        physics.reset(new THREE.Vector3(4.6,0,-15));
        camera.lookAt(4.6,1.43,-10.20);scene.updateMatrixWorld(true);
        if(carry.target()===plug)throw Error('Cell can be pulled through the live field');
        physics.reset(new THREE.Vector3(4.6,0,-8));
        camera.lookAt(4.6,1.43,-10.20);scene.updateMatrixWorld(true);
        interact();
        if(screen.visible||physics.blocked(0,-13)||carry.held!==plug)throw Error('Pulling the power cell did not open the checkpoint');
        attackCooldown=0;attack();
        if(carry.held||!plug.launched||plug.velocity.z>=-10)throw Error('Loadstar did not launch the held cell');
        const zombie=spawnEnemy(makeHeadcrabZombie,4.6,-12.1),healthBefore=zombie.health;
        for(let i=0;i<30;i++)carry.update(1/60,enemies,damageEnemy);
        if(zombie.health!==healthBefore-3||!zombie.stun)throw Error('Launched cell did not strike the hollow once');
        running=false;
      };
      window.checkFreightFooting=()=>{
        const crate=world.physicsProps.find(p=>p.kind==='crate'&&p.root.position.z===18);
        const x=crate.root.position.x,z=crate.root.position.z;
        physics.reset(new THREE.Vector3(x,1.6,z));
        const forward=new THREE.Vector3(0,0,-1);
        for(let i=0;i<80;i++)physics.update(1/60,forward,{right:0,forward:0},false,false);
        if(!physics.grounded||Math.abs(physics.feet.y-crate.collider.maxY)>.002)throw Error('Fell through freight crate');
        for(let i=0;i<80;i++)physics.update(1/60,forward,{right:0,forward:1},false,false);
        if(!physics.grounded||physics.feet.y!==0)throw Error('Remained on crate after walking off');
      };
      window.checkScanner=()=>{
        const scanner=world.checkpointField.scanner,feet=new THREE.Vector3(-1.6,0,14.4);
        const wall={minX:-4,maxX:1,minY:0,maxY:4,minZ:12,maxZ:12.4};
        const observe=frames=>{
          let count=0;
          for(let i=0;i<frames;i++)if(scanner.update(1/60,0,feet))count++;
          return count;
        };
        scanner.blind();world.colliders.push(wall);
        if(observe(390))throw Error('Scanner photographed Jack through cover');
        world.colliders.pop();
        if(observe(32))throw Error('Scanner skipped focusing');
        scanner.blind();
        if(observe(180)||observe(110)!==1||observe(240))throw Error('Scanner interruption, exposure or retreat failed');
      };
      window.checkWaterworks=()=>{
        const lower=world.lower,initial=lower.sump.water.position.y;
        activatePumps(lower,world);
        for(let i=0;i<120;i++)animateChapterTwo(lower,1/60,i/60);
        if(lower.sump.water.position.y>=initial-.1||lower.pressure<6||!physics.blocked(0,-241))throw Error('Pump did not draw down or pressurize with gate shut');
        closePressureValve(lower,world);
        animateChapterTwo(lower,.4,2.4);
        if(!physics.blocked(0,-241)||lower.sluiceCollider.minY<=0)throw Error('Sluice opened instantly or failed to start');
        for(let i=0;i<240;i++)animateChapterTwo(lower,1/60,2.4+i/60);
        if(physics.blocked(0,-241)||lower.pressure>1.5||Math.abs(lower.sluice.position.y-2.25-lower.sluiceCollider.minY)>.001)throw Error('Sluice clearance or line pressure is wrong');
        closePressureValve(lower,world,true);
        if(lower.drained!==1||lower.gateTravel!==1||physics.blocked(0,-241))throw Error('Tram checkpoint restored a closed sluice');
      };
      window.checkCrossing=()=>{
        running=true;stage=6;setWeapon('gravity');
        physics.reset(new THREE.Vector3(5.6,0,-164));
        camera.lookAt(5.6,.6,-167);scene.updateMatrixWorld(true);
        interact();
        if(carry.held?.kind!=='drum')throw Error('Could not grab the striped drum');
        physics.reset(new THREE.Vector3(2.1,0,-170.62));
        camera.lookAt(2.1,1.66,-173);scene.updateMatrixWorld(true);
        function step(count){
          for(let i=0;i<count;i++){
            carry.update(1/60,enemies,damageEnemy);
            updateCrossing(1/60);
          }
        }
        step(100);
        if(crossing.latched||crossing.pressure)throw Error('Held prop pressed the scale');
        interact();step(150);
        if(!world.lower.bypass||!crossing.latched||!journal.has('scaleSet'))throw Error('Dropped drum did not latch the points');
        if(!JSON.parse(localStorage.getItem(saveKey)).journal.includes('scaleSet'))throw Error('Lost optional progress');
        running=false;
      };
      window.rideCanalTram=rescued=>{
        const lower=world.lower;
        if(rescued){stage=9;transmitted=true}
        else if(stage!==9||transmitted)throw Error('Unsent records did not restore at the tram');
        running=true;
        physics.reset(new THREE.Vector3(0,0,-253));
        camera.lookAt(0,1.35,-255);scene.updateMatrixWorld(true);
        if(getLookedAtInteractable()?.node!==lower.tramConsole)throw Error('Dispatch console cannot be reached');
        interact();
        if(!tramRide||!lower.tramRunning)throw Error('Could not board the service tram');
        for(let i=0;i<650;i++){
          animateChapterTwo(lower,1/60,i/60);updateCrossing(1/60);
          if(i===140||i===350){interact();interact()}
        }
        if(crossing.rescued!==rescued)throw Error('Tram bell response did not match the scale state');
        const door=lower.junction.door.position.x,wagon=lower.junction.car.position.x;
        if(rescued?(door> -2.95||Math.abs(wagon)>.3):(door!==0||wagon<10))throw Error('Wagon six took the wrong siding outcome');
        running=false;
        return [0,1.66,lower.tram.position.z,0,2.1,-337];
      };
      window.currentLight=()=>suitLamp.beam.intensity;
      window.checkSpill=()=>{
        const water=world.lower.spills;
        if(!water.disturb(-1,-184,elapsed)||water.disturb(5,-184,elapsed)||
          water.disturb(-1,15,elapsed))throw Error('Footsteps missed the spill outline');
      };
      window.checkHeadcrab=()=>{
        // Use the clear centre aisle and update exactly the same enemy tick as the live game.
        const crab=spawnEnemy(makeHeadcrab,0,20);
        for(const e of enemies)if(e!==crab)e.alive=false;
        running=true;invulnerability=0;setHealth(100);
        physics.reset(new THREE.Vector3(0,0,22.4));crab.attackCooldown=0;
        updateEnemies(1/60);
        if(crab.windup<=0)throw Error('Headcrab failed to commit to its leap');
        physics.reset(new THREE.Vector3(2.4,0,22.4));
        for(let i=0;i<50;i++)updateEnemies(1/60);
        if(health!==100||crab.root.position.x>.15||crab.root.position.z<22.4||crab.root.position.y!==0)throw Error('Headcrab homed after takeoff or failed to land');
        crab.root.position.set(0,0,20);crab.attackCooldown=0;physics.reset(new THREE.Vector3(0,0,22.4));
        const wall={minX:-2,maxX:2,minZ:20.9,maxZ:21.1,minY:0,maxY:3};world.colliders.push(wall);
        for(let i=0;i<75;i++)updateEnemies(1/60);
        if(health!==100||crab.windup||crab.root.position.z>=20.9)throw Error('Headcrab struck through a wall');
        world.colliders.pop();crab.root.position.set(0,0,20);crab.attackCooldown=0;
        for(let i=0;i<50;i++)updateEnemies(1/60);
        if(health!==88)throw Error('A clear leap should connect exactly once');
        crab.root.position.set(.13,0,18.1);crab.root.rotation.y=Math.PI;crab.animate(2,.6,1,.65,0);
        const host=spawnEnemy(makeHeadcrabZombie,-1.23,16.9);host.root.rotation.y=Math.PI;
        host.animate(2,.9,1,.35,0);running=false;
      };
      window.checkCombatTools=()=>{
        running=true;invulnerability=0;
        const crab=enemies.find(e=>e.kind==='crawler'&&e.alive);
        physics.reset(new THREE.Vector3(0,0,22.4));crab.root.position.set(0,.68,20.5);
        crab.windup=.27;crab.stun=0;camera.lookAt(0,1.08,20.5);scene.updateMatrixWorld(true);
        setWeapon('gravity');attackCooldown=0;
        const barrier={minX:-1,maxX:1,minY:0,maxY:3,minZ:21.35,maxZ:21.5,surface:'steel'};
        world.colliders.push(barrier);attack();
        if(crab.stun)throw Error('Loadstar deflected a parasite through cover');
        world.colliders.pop();attackCooldown=0;attack();
        updateEnemies(.10);
        if(crab.windup||crab.stun<=0||crab.root.position.z>=20.49)throw Error('Loadstar did not turn an airborne parasite back');
        scene.updateMatrixWorld(true);
        const hp=crab.health;hasPistol=true;pistolAmmo=2;setWeapon('pistol');
        camera.lookAt(crab.root.position.x,crab.root.position.y+.38,crab.root.position.z);
        scene.updateMatrixWorld(true);
        world.colliders.push(barrier);attackCooldown=0;attack();
        if(crab.health!==hp||pistolAmmo!==1)throw Error('Pistol hit a parasite behind a steel barrier');
        world.colliders.pop();attackCooldown=0;attack();
        if(crab.health!==hp-1||pistolAmmo!==0)throw Error('Pistol failed to hit an exposed parasite');
        physics.reset(new THREE.Vector3(0,0,22.4));camera.lookAt(0,1.15,21.4);
        world.colliders.push(barrier);scene.updateMatrixWorld(true);setWeapon('crowbar');attackCooldown=0;attack();
        if(!weapon.contact||crab.health!==hp-1)throw Error('Crowbar failed to rebound from cover');
        update(.03);renderer.render(scene,camera);world.colliders.pop();
        damageEnemy(crab,crab.health);
        for(let i=0;i<60;i++)updateEnemies(1/60);
        if(crab.alive||!crab.root.visible||crab.fallTime!==.72||aimWeapon(3)?.enemy===crab)throw Error('Defeated parasite did not settle or still takes hits');
        setWeapon('gravity');running=false;
      };
      window.repairLiftSupply=()=>{
        // Walk up to the two real interactables after the field has been disconnected.
        running=true;stage=2;hasCoil=false;world.powerOn=false;
        animateSector(world,1,elapsed);
        const rotor=world.generator.rotor,rest=rotor.rotation.z;
        animateSector(world,.1,elapsed);
        if(rotor.rotation.z!==rest||world.installedCoil.visible)throw Error('Idle motor is already running');
        physics.reset(new THREE.Vector3(-8,0,-58.1));
        camera.lookAt(-8,1.52,-60.2);scene.updateMatrixWorld(true);interact();
        if(!hasCoil||stage!==3||world.coil.visible)throw Error('Bench coil could not be collected at the bench');
        physics.reset(new THREE.Vector3(8.2,0,-68.5));
        camera.lookAt(8.2,1.51,-70.5);scene.updateMatrixWorld(true);interact();animateSector(world,.25,elapsed);
        if(stage!==4||!world.powerOn||!world.installedCoil.visible||rotor.rotation.z===rest)throw Error('Refitted coil did not start lift generator');
        running=false;
      };
      window.captureAnnex = ([x,y,z,tx,ty,tz],includePreview) => {
        running = false;
        camera.far=126;camera.updateProjectionMatrix();
        renderer.setPixelRatio(1);
        ui.pause.classList.add('hidden');
        camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);
        updateYard(7,camera.position);lightFixtures(1,camera.position);scene.updateMatrixWorld(true);
        ui.subtitles.classList.remove('visible');ui.toast.classList.remove('visible');
        renderFrame();
        const canvas=renderer.domElement;
        return {jpg:canvas.toDataURL('image/jpeg',.85),png:includePreview?canvas.toDataURL('image/png'):null};
      };
    ` });
  });

  const response = await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 30000 });
  if (!response || !response.ok()) throw new Error('Index did not load successfully');
  await page.waitForFunction(() => typeof window.__startGame === 'function', null, { timeout: 15000 });
  await page.getByRole('heading', { name: 'Night Freight' }).waitFor();
  async function checkMenu(tab,art){
    const valid=await tab.evaluate(async expected=>{
      const menu=document.querySelector('.front');
      const photo=menu.querySelector('img');
      await photo.decode();
      await document.fonts.ready;
      return photo.src.endsWith(expected) && photo.naturalWidth>=1500 &&
        document.fonts.check('700 84px Oswald') && document.fonts.check('16px "IBM Plex Sans"') &&
        menu.scrollWidth<=menu.clientWidth+1 && menu.scrollHeight<=menu.clientHeight+1;
    },art);
    if(!valid)throw Error('Missing artwork or clipped platform menu: '+art);
  }
  await checkMenu(page,'greywick-dawn.webp');
  await mkdir('artifacts',{recursive:true});
  await page.screenshot({path:'artifacts/menu.jpg'});
  await page.keyboard.press('ArrowDown');
  if(!await page.locator('.campaign-link:focus').count())throw Error('Keyboard campaign selection failed');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.locator('#bindings[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Settings'}).click();
  await page.locator('#sensitivity').fill('120');
  await page.locator('#volume').fill('60');
  if(await page.locator('#startQuality').isEnabled()){
    await page.locator('#startQuality').selectOption('lean');
    if(await page.locator('#quality').inputValue()!=='lean')throw Error('Graphics menus out of sync');
    await page.locator('#startQuality').selectOption('auto');
  }
  await page.keyboard.press('Escape');
  await page.locator('#soundBtn').click();
  if(await page.locator('#soundBtn').getAttribute('aria-pressed')!=='false')throw Error('Mute failed');
  await page.locator('#soundBtn').click();
  const boot = await page.evaluate(() => ({
    startType: typeof window.__startGame,
    canvasCount: document.querySelectorAll('canvas').length,
    bootError: window.__bootError || null,
    threeRevision: window.THREE?.REVISION || null
  }));
  console.log('BOOT:', JSON.stringify(boot));

  await page.getByRole('button', { name: 'Start campaign' }).click();
  await page.waitForTimeout(1200);
  const game = await page.evaluate(() => ({
    hudActive: document.getElementById('hud')?.classList.contains('active'),
    startHidden: document.getElementById('startScreen')?.classList.contains('hidden'),
    canvasCount: document.querySelectorAll('#gameCanvas').length,
    bootError: window.__bootError || null,
    lowerChapterExists: !!window.__gameDebug?.lowerChapter
  }));
  console.log('GAME:', JSON.stringify(game));

  await mkdir('artifacts', { recursive: true });
  if (!game.hudActive || !game.startHidden || game.canvasCount !== 1) {
    throw new Error('Start-game transition did not activate the game HUD');
  }
  if(await page.locator('#weaponName').textContent()!=='Loadstar')throw Error('Wrong starting instrument');
  await page.keyboard.press('KeyL');
  if(await page.evaluate(()=>window.currentLight())!==0)throw Error('Suit light did not switch off');
  await page.keyboard.press('KeyL');
  if(await page.evaluate(()=>window.currentLight())<=0)throw Error('Suit light did not switch on');
  await page.keyboard.press('KeyQ');
  await page.waitForFunction(() => /[0-9]+ m/.test(document.getElementById('pulseState').textContent));
  await page.keyboard.press('Escape');
  await page.locator('#journal summary').click();
  await page.waitForFunction(() => document.getElementById('radioLog').textContent.includes('Jack'));
  await page.locator('#resumeButton').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.locator('#pauseScreen').waitFor({ state: 'hidden' });

  await page.keyboard.press('Escape');
  await page.locator('#resumeButton').waitFor({state:'visible'});
  await page.waitForFunction(() => window.annexArtReady(), null, { timeout: 45000 });
  await page.evaluate(()=>window.checkFinishes());
  const views = {
    reception: [0,1.66,24,0,1.88,-1],
    security: [6,1.66,18,11,1.3,14],
    siding: [-9.5,1.66,20,-20,2,14],
    laboratory: [4,1.66,-44,0,2,-58],
    freight: [-2,1.66,-158,1,1.7,-178],
    pump: [2.4,1.83,-203.8,5.3,.74,-208],
    platform: [-5,1.66,-246,0,3,-268],
    scale: [2,1.66,-166,2,1.3,-173]
  };
  for (const [name,view] of Object.entries(views)) {
    const frame=await page.evaluate(([coords,preview])=>window.captureAnnex(coords,preview),[view,name==='reception']);
    await writeFile('artifacts/'+name+'.jpg',Buffer.from(frame.jpg.split(',')[1],'base64'));
    if(frame.png)await writeFile('artifacts/browser-smoke.png',Buffer.from(frame.png.split(',')[1],'base64'));
  }
  await page.evaluate(() => window.answerLobbyPhone());
  await page.evaluate(() => window.checkStation());
  await page.evaluate(() => window.checkCombineField());
  await page.evaluate(() => window.checkFreightFooting());
  await page.evaluate(() => window.checkScanner());
  await page.evaluate(() => window.checkWaterworks());
  await page.evaluate(()=>window.checkSpill());
  await page.evaluate(()=>window.checkHeadcrab());
  const encounter=await page.evaluate(()=>window.captureAnnex([.39,.89,20.6,-.26,.75,17.4],false));
  await writeFile('artifacts/headcrab.jpg',Buffer.from(encounter.jpg.split(',')[1],'base64'));
  await page.evaluate(()=>window.checkCombatTools());
  await page.evaluate(()=>window.repairLiftSupply());
  const generator=await page.evaluate(()=>window.captureAnnex([3.9,1.66,-52.7,-.15,1.55,-57.3],false));
  await writeFile('artifacts/lift-generator.jpg',Buffer.from(generator.jpg.split(',')[1],'base64'));
  await page.evaluate(()=>window.checkCrossing());
  const ride=await page.evaluate(()=>window.rideCanalTram(true));
  const ending=await page.evaluate(coords=>window.captureAnnex(coords,false),ride);
  await writeFile('artifacts/junction.jpg',Buffer.from(ending.jpg.split(',')[1],'base64'));
  await page.evaluate(()=>localStorage.setItem('helix.checkpoint.v1',JSON.stringify({stage:9,elapsed:110,ammo:18,journal:[],transmitted:false})));
  await page.reload({waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Continue · Fen Line'}).click();
  await page.evaluate(()=>window.rideCanalTram(false));
  console.log('Verified graphics mode switching, pillar collisions, open aisles, the ticket desk, gate, slide, drum latch, crossing bells, headcrab dodge and deflection, covered shots, crowbar impacts, lift repair, both wagon endings from dispatch, the Authority gate, Loadstar, crew telephone, freight footing, scanner cover, working sluice, five material sets, eight prop models and eleven in-game camera positions.');
  // The headless GPU gets one game at a time, just as on a player's device.
  await browser.close();
  browser=await chromium.launch(launchOptions);
  const mobile = await browser.newPage({ viewport: { width: 760, height: 430 }, hasTouch: true, isMobile: true });
  mobile.on('pageerror', error => errors.push('TOUCH: ' + error.stack));
  await mobile.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
  async function tapControl(locator){
    await locator.waitFor({state:'visible'});
    const rect=await locator.boundingBox();
    if(!rect)throw Error('Touch control has no visible hit area');
    await mobile.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  }
  await checkMenu(mobile,'greywick-dawn.webp');
  await tapControl(mobile.getByRole('button', { name: 'Start campaign' }));
  await mobile.waitForFunction(() => document.getElementById('hud').classList.contains('active'));
  await mobile.locator('#movePad').waitFor({ state: 'visible' });
  await tapControl(mobile.getByRole('button',{name:'Suit light'}));
  await mobile.waitForFunction(()=>document.getElementById('touchLight').getAttribute('aria-pressed')==='false');
  await tapControl(mobile.locator('#touchCrouch'));
  await tapControl(mobile.locator('#touchPulse'));
  await mobile.waitForFunction(() => document.getElementById('touchPulse').disabled);
  await tapControl(mobile.locator('#touchUse'));
  await mobile.waitForFunction(() => document.querySelector('#toast').textContent === 'Nothing to use here.');
  await tapControl(mobile.locator('#touchPause'));
  await tapControl(mobile.locator('#resumeButton'));
  await mobile.locator('#pauseScreen').waitFor({ state: 'hidden' });
  await mobile.close();

  // Exercise the alternate campaign and the compatibility redirect, including
  // a pre-rename save slot. Check the actual decoded reel against every cue.
  const hour=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  hour.on('pageerror',error=>errors.push('HOUR: '+error.stack));
  hour.on('response',response=>{if(response.status()>=400)badResponses.push(response.url())});
  await hour.addInitScript(()=>localStorage.setItem('lambda.progress',JSON.stringify({stage:'yard',armed:false,wave:0,elapsed:92})));
  await hour.goto('http://127.0.0.1:4173/aikakatkos/',{waitUntil:'commit'});
  await hour.waitForURL('**/lost-hour/');
  await hour.getByRole('heading',{name:'The Lost Hour'}).waitFor();
  await checkMenu(hour,'greywick-clock.webp');
  await hour.getByRole('button',{name:'Practice & extras'}).tap();
  await hour.locator('#trialBtn').waitFor();
  await hour.locator('#extras .back').tap();
  await hour.getByRole('button',{name:/Continue campaign/}).tap();
  await hour.waitForFunction(()=>radio.buffer||radio.fallback);
  await hour.evaluate(()=>game.instruments.decode());
  const english=await hour.evaluate(()=>{
    const clips=Object.keys(dialogue);
    return game.instruments.naturalWidth===2400 && game.instruments.naturalHeight===672 &&
      document.documentElement.lang==='en' && document.getElementById('sectionName').textContent==='BELL YARD' &&
      document.getElementById('mission').textContent.includes('Piper and Finch') &&
      clips.length===15 && radio.buffer && clips.every(id=>{
        const [start,length]=radioClips[id];
        return start>=0 && length>0 && start+length<radio.buffer.duration;
      });
  });
  if(!english)throw Error('The Lost Hour failed its dialogue or save compatibility check');
  await hour.evaluate(()=>game.openYard({armed:true,wave:0}));
  await hour.waitForFunction(()=>game.instrumentLoad>.9 && document.getElementById('weaponKind').textContent==='SWITCHBACK');
  await hour.close();
  if (errors.length || badResponses.length) {
    throw new Error('Browser reported errors or failed resources');
  }
  console.log('PASS: Chromium loaded the game module and started the game.');
} catch (error) {
  console.error('BROWSER SMOKE TEST FAILED:', error);
  console.error('BROWSER ERRORS:', JSON.stringify(errors, null, 2));
  console.error('BAD RESPONSES:', JSON.stringify(badResponses, null, 2));
  if (browser) {
    try {
      const pages = browser.contexts().flatMap(context => context.pages());
      if (pages[0]) {
        await mkdir('artifacts', { recursive: true });
        await pages[0].screenshot({ path: 'artifacts/browser-smoke.png', fullPage: true });
        console.error('BOOT ERROR:', await pages[0].evaluate(() => window.__bootError || null).catch(() => null));
      }
    } catch {}
  }
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
