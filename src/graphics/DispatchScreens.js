import * as THREE from 'three';

const enamel=new THREE.MeshStandardMaterial({color:0x445652,roughness:.48,metalness:.29});
const lip=new THREE.MeshStandardMaterial({color:0x192323,roughness:.63});
const trim=new THREE.MeshStandardMaterial({color:0xc2a575,roughness:.49,metalness:.45});
const box=new THREE.BoxGeometry(1,1,1);
function part(parent,x,y,z,w,h,d,material){
  const piece=new THREE.Mesh(box,material);
  piece.scale.set(w,h,d);piece.position.set(x,y,z);parent.add(piece);return piece;
}

function display(root,station,index){
  const extended=!!root.userData.screen;
  const panel=new THREE.Group();
  panel.position.set(0,extended?1.79:1.67,extended?-.16:.35);
  panel.rotation.x=extended?-.12:0;
  root.add(panel);
  const c=document.createElement('canvas');c.width=512;c.height=288;
  const ctx=c.getContext('2d');
  const map=new THREE.CanvasTexture(c);map.anisotropy=4;map.colorSpace=THREE.SRGBColorSpace;
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.744,.4185),new THREE.MeshBasicMaterial({map}));
  part(panel,0,0,0,.92,.59,.12,enamel);
  part(panel,0,0,.071,.813,.49,.032,lip);
  screen.position.z=.09;panel.add(screen);
  for(const sign of [-1,1])part(panel,sign*.43,.21,.067,.017,.017,.018,trim);
  if(!extended){
    part(root,0,.74,.32,.82,1.08,.054,enamel);
    part(root,0,1.18,.4,.9,.13,.31,lip);
    for(let i=0;i<5;i++){
      part(root,-.3,.49+i*.066,.36,.15,.028,.027,lip);
      part(root,.04,.49+i*.066,.36,.39,.028,.027,lip);
      part(root,-.29+i*.108,1.259,.443,.078,.04,.097,i===4?trim:enamel);
    }
    root.userData.statusLight.position.set(.32,1.24,.49);
    part(root,0,.09,0,1,.21,.7,lip);
  }
  let previous;
  return (status,ready)=>{
    if(status===previous)return;
    previous=status;
    const gradient=ctx.createRadialGradient(241,147,2,256,150,322);
    gradient.addColorStop(0,ready?'#214a40':'#473021');gradient.addColorStop(1,'#06100e');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,512,288);
    ctx.font='bold 22px monospace';ctx.fillStyle=ready?'#a1e2b9':'#efc084';
    ctx.fillText('W / '+String(index+1).padStart(2,'0')+'    '+station,24,44);
    ctx.fillRect(24,62,464,2);
    ctx.fillStyle=ready?'#bbffcd':'#ffce87';ctx.font='bold 50px monospace';ctx.fillText(status,24,161,465);
    ctx.font='24px monospace';ctx.fillText(ready?'●  CONTACT CLOSED':'○  STANDBY',24,243);
    for(let i=0;i<13;i++)ctx.fillRect(337+i*11,225,6,17);
    ctx.fillStyle='#06110d40';
    for(let i=0;i<288;i+=4)ctx.fillRect(0,i,512,1);
    map.needsUpdate=true;
  };
}

export function dispatchScreens(world){
  const l=world.lower;
  const entries=[
    [world.scanner,'NORTH GATE'],[world.powerConsole,'GENERATOR'],[world.liftConsole,'WEST SHAFT'],
    [l.shaftRecorder,'DISPATCH'],[l.recorder,'BELL YARD'],[l.pumpConsole,'DRAINAGE'],
    [l.uplink,'LOCK NINE'],[l.tramConsole,'FEN LINE']
  ].map(([node,label],i)=>display(node,label,i));
  let revision='';
  return (stage,journal,sent)=>{
    const shaft=journal.has('shaftLog'),list=journal.has('freightLog');
    const key=[stage,shaft,list,sent].join('/');
    if(revision===key)return;
    revision=key;
    entries[0](stage>=2?'OPEN':stage===1?'SCAN PASS':'STAFF ONLY',stage>=1);
    entries[1](stage>=4?'ONLINE':stage===3?'FIT COIL':'NO POWER',stage>=3);
    entries[2](stage>=5?'CALLED':stage>=4?'CALL LIFT':'OFFLINE',stage>=4);
    entries[3](shaft?'COPIED':'ORDER  61',shaft);
    entries[4](list?'COPIED':'WAGON  06',list);
    entries[5](stage>=8?'PUMPING':stage===7?'FIT FUSE':'NO FUSE',stage>=7);
    entries[6](sent?'SENT':stage<9?'OFFLINE':shaft&&list?'SEND':'FILES  '+(Number(shaft)+Number(list))+'/2',stage>=9&&shaft&&list);
    entries[7](stage>=10?'EN ROUTE':stage>=9?'BOARD':'TRACK WET',stage>=9);
  };
}
