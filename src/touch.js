// Look and movement own separate pointer IDs so a thumb can aim while the other moves.
export function bindTouchControls({canvas, isRunning, look, attack, interact, swap, pause}) {
  const pad=document.getElementById('movePad');
  const stick=pad.firstElementChild;
  const input={forward:0,right:0,jump:false,sprint:false,duck:false};
  let moveId=null, lookId=null, lastX=0, lastY=0;

  function move(e) {
    if(e.pointerId!==moveId)return;
    const rect=pad.getBoundingClientRect(), limit=rect.width*.36;
    const x=(e.clientX-rect.left-rect.width/2)/limit;
    const y=(e.clientY-rect.top-rect.height/2)/limit;
    const magnitude=Math.hypot(x,y), scale=Math.max(1,magnitude);
    input.right=x/scale;input.forward=-y/scale;input.sprint=magnitude>.93;
    stick.style.transform='translate('+input.right*limit+'px,'+(-input.forward)*limit+'px)';
  }
  function releaseMove() {
    input.right=0;input.forward=0;input.sprint=false;moveId=null;stick.style.transform='';
  }
  pad.onpointerdown=e=>{
    if(!isRunning()||moveId!==null)return;
    pad.setPointerCapture(e.pointerId);moveId=e.pointerId;move(e);
  };
  pad.onpointermove=move;
  pad.onlostpointercapture=e=>{if(e.pointerId===moveId)releaseMove()};
  canvas.addEventListener('pointerdown',e=>{
    if(!isRunning()||e.pointerType==='mouse'||lookId!==null)return;
    canvas.setPointerCapture(e.pointerId);lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==lookId||!isRunning())return;
    look(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY;
  });
  canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===lookId)lookId=null});
  const duck=document.getElementById('touchCrouch');
  duck.onpointerdown=e=>{if(isRunning()){duck.setPointerCapture(e.pointerId);input.duck=true}};
  duck.onlostpointercapture=()=>{input.duck=false};
  const jump=document.getElementById('touchJump');
  jump.onpointerdown=e=>{if(isRunning()){jump.setPointerCapture(e.pointerId);input.jump=true}};
  jump.onlostpointercapture=()=>{input.jump=false};
  for(const [id,act] of Object.entries({touchAttack:attack,touchUse:interact,touchSwitch:swap,touchPause:pause})){
    document.getElementById(id).onclick=()=>{if(isRunning())act()};
  }
  return {input,clear(){releaseMove();lookId=null;input.jump=false;input.duck=false}};
}
