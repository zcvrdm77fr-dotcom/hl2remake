// Run from the repository root. Keep npm tooling in a separate directory.
import { mkdir, writeFile, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { flatten, join as joinMeshes, dedup, weld, simplify, prune, quantize, textureCompress } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const root=resolve(process.argv[2] || '.');
const scratch=resolve(process.env.RUNNER_TEMP || '.', 'annex-art-sources');
const surfaces=join(root,'assets/surfaces');
const props=join(root,'assets/props');
for (const dir of [scratch,surfaces,props]) await mkdir(dir,{recursive:true});

async function get(url){
  for(let attempt=0;attempt<4;attempt++){
    try {
      const response=await fetch(url,{headers:{'User-Agent':'Kallio-Annex-Art/1.0 (github.com/zcvrdm77fr-dotcom/hl2remake)'}});
      if(!response.ok)throw new Error(response.status+' '+url);
      return Buffer.from(await response.arrayBuffer());
    } catch(error){
      if(attempt===3)throw error;
      await new Promise(r=>setTimeout(r,900*(attempt+1)));
    }
  }
}
async function file(entry){
  const bytes=await get(entry.url);
  if(entry.md5 && createHash('md5').update(bytes).digest('hex')!==entry.md5)throw new Error('Checksum mismatch: '+entry.url);
  return bytes;
}
async function manifest(id){
  return JSON.parse(await get('https://api.polyhaven.com/files/'+id));
}
function variant(names,data){
  for(const name of names){
    const key=Object.keys(data).find(k=>k.toLowerCase()===name);
    const entry=data[key]?.['1k'];
    if(entry && (entry.jpg || entry.png))return entry.jpg || entry.png;
  }
  throw Error('Missing '+names.join('/')+' in '+Object.keys(data));
}

for(const [name,id] of Object.entries({slab:'concrete_floor_damaged_01',wall:'concrete_wall_006',dado:'painted_concrete',enamel:'rusty_painted_metal',brick:'factory_brick'})){
  const data=await manifest(id);
  const channels={color:['diffuse','diff','color','albedo'],normal:['nor_gl','normal','nor'],rough:['rough','roughness']};
  for(const [channel,keys] of Object.entries(channels)){
    const size=channel==='rough'?512:1024;
    const image=sharp(await file(variant(keys,data))).resize(size,size,{fit:'fill'});
    await image.webp({quality:channel==='normal'?85:80}).toFile(join(surfaces,name+'-'+channel+'.webp'));
  }
  console.log('Baked surface',name);
}

for(const [name,id] of [['workshop-light','abandoned_workshop'],['ridge-window','misty_pines']]){
  const data=await manifest(id);
  const bytes=await file(data.hdri['1k'].hdr);
  const hdr=new HDRLoader().setDataType(THREE.FloatType).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  const rgb=Buffer.alloc(hdr.width*hdr.height*3);
  const channels=hdr.data.length/(hdr.width*hdr.height);
  for(let i=0;i<hdr.width*hdr.height;i++)for(let j=0;j<3;j++){
    const c=Math.max(0,hdr.data[i*channels+j])*(name==='ridge-window'?.85:1.25);
    rgb[3*i+j]=Math.round(255*Math.pow(c/(1+c),1/2.2));
  }
  let out=sharp(rgb,{raw:{width:hdr.width,height:hdr.height,channels:3}});
  if(name==='ridge-window')out=out.extract({left:Math.round(hdr.width*.12),top:Math.round(hdr.height*.28),width:Math.round(hdr.width*.64),height:Math.round(hdr.height*.46)});
  await out.webp({quality:87}).toFile(join(surfaces,name+'.webp'));
}
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;
const items={desk:'metal_office_desk',bench:'painted_wooden_bench',radio:'vintage_radio_transceiver',pendant:'hanging_industrial_lamp',compressor:'old_military_compressor',trolley:'industrial_storage_cart',case:'old_military_crate',rack:'steel_frame_shelves_01'};
for(const [name,id] of Object.entries(items)){
  const data=await manifest(id),entry=data.gltf['1k'].gltf;
  const dir=join(scratch,name);
  await mkdir(dir,{recursive:true});
  const filename=join(dir,'source.gltf');
  await writeFile(filename,await file(entry));
  for(const [uri,asset] of Object.entries(entry.include || {})){
    const target=resolve(dir,uri);
    if(!target.startsWith(dir+'/'))throw Error('Invalid asset path '+uri);
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,await file(asset));
  }
  const doc=await io.read(filename);
  if(name==='case')for(const node of doc.getRoot().listNodes())if(node.getName().endsWith('_b'))node.dispose();
  await doc.transform(flatten(),joinMeshes(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.40,error:.0016}),prune(),dedup(),quantize(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[640,640],quality:79}));
  await io.write(join(props,name+'.glb'),doc);
  console.log('Baked prop',name);
}
const threeRoot=resolve(dirname(createRequire(import.meta.url).resolve('three')),'..');
for(const path of ['loaders/GLTFLoader.js','utils/BufferGeometryUtils.js','utils/SkeletonUtils.js']){
  const target=join(root,'vendor/three/addons',path);
  await mkdir(dirname(target),{recursive:true});
  await cp(join(threeRoot,'examples/jsm',path),target);
}
