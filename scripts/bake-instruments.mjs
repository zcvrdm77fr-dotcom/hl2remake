// The Lost Hour uses a software raycaster. Render the workshop models once
// so phones can display them without a second live WebGL renderer.
import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage();
  const problems=[];
  page.on('console',m=>{if(m.type()==='error')problems.push(m.text())});
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    const path=resolve(root,'.'+url.pathname);
    if(url.origin!=='http://workshop.local'||!path.startsWith(root)||!root.endsWith(sep))return route.abort();
    if(url.pathname==='/index.html'){
      const html=await readFile(path,'utf8');
      return route.fulfill({contentType:'text/html',body:html.match(/<script type="importmap">[\s\S]*?<\/script>/)[0]});
    }
    await route.fulfill({path});
  });
  await page.goto('http://workshop.local/index.html');
  const data=await page.evaluate(async()=>{
    const T=await import('three');
    const {loadstarModel}=await import('/src/graphics/Loadstar.js');
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    const w=480,h=336;
    renderer.setSize(w,h);renderer.toneMapping=T.ACESFilmicToneMapping;
    const strip=document.createElement('canvas');strip.width=5*w;strip.height=2*h;
    const ctx=strip.getContext('2d');
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(78,16/9,.06,8);
    camera.setViewOffset(1280,720,590,345,w,h);
    scene.add(new T.HemisphereLight(0xfff3dd,0x8097a4,1.8));
    function lamp(col,power,x,y,z){
      const light=new T.DirectionalLight(col,power);light.position.set(x,y,z);scene.add(light);
    }
    lamp(0xffecd4,2.4,-3,3,1);
    lamp(0xd0eeff,4.6,2,2,-2);
    lamp(0x9bd6ed,.65,.1,.7,1);
    const loader=new T.TextureLoader();
    async function surface(id){
      const normalMap=await loader.loadAsync('/assets/surfaces/'+id+'-normal.webp');
      normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;
      return {normalMap};
    }
    const mats={steel:await surface('enamel'),concrete:await surface('slab')};
    for(let i=0;i<2;i++){
      const rig=new T.Group();scene.add(rig);
      const model=loadstarModel(rig,mats,i===1);
      for(let j=0;j<=4;j++){
        const load=j/4;
        rig.position.set(.352,-.356+load*.03,-.787);
        rig.rotation.set(-.06+load*.095,.29,-.095+.065*load);
        model.animate(1+j*.31,load,0);
        renderer.render(scene,camera);
        ctx.drawImage(renderer.domElement,j*w,i*h);
      }
      scene.remove(rig);
    }
    renderer.dispose();
    return strip.toDataURL('image/webp',.94);
  });
  if(problems.length||!data.startsWith('data:image/webp;'))throw Error(problems.join('\n')||'WebP export failed');
  await writeFile(resolve(root,'lost-hour/assets/instruments.webp'),Buffer.from(data.split(',')[1],'base64'));
} finally {
  await browser.close();
}
