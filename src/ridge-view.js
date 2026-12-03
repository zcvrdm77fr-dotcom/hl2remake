// The same weather camera seen in the guard room supplies the title-screen still.
export function paintRidge(g,w,h){
  g.save();g.scale(w/1200,h/510);
  let seed=197706;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const sky=g.createLinearGradient(0,0,0,510);
  sky.addColorStop(0,'#1d3346');sky.addColorStop(.38,'#747f88');sky.addColorStop(.67,'#d3a386');sky.addColorStop(1,'#e1ba96');
  g.fillStyle=sky;g.fillRect(0,0,1200,510);
  const sunset=g.createRadialGradient(765,243,4,765,243,295);
  sunset.addColorStop(0,'#ffdeaa');sunset.addColorStop(.09,'#f9c894ca');sunset.addColorStop(1,'#e9a47e00');
  g.fillStyle=sunset;g.fillRect(0,0,1200,510);
  g.fillStyle='#ffddb0';g.beginPath();g.arc(765,243,17,0,Math.PI*2);g.fill();
  for(let i=0;i<80;i++){
    const x=rand()*1250,y=40+rand()*200,r=rand()*125+24;
    const band=g.createRadialGradient(0,0,0,0,0,1);
    band.addColorStop(0,'#67798924');band.addColorStop(1,'#75818c00');
    g.save();g.translate(x,y);g.scale(r,4+rand()*6);g.fillStyle=band;g.fillRect(-1,-1,2,2);g.restore();
  }
  function ridge(y,color,rough,phase,trees){
    const hill=x=>y+Math.sin(x*.006+phase)*rough+Math.sin(x*.013+phase*2)*rough*.42+Math.sin(x*.036)*rough*.12;
    g.fillStyle=color;g.beginPath();g.moveTo(-2,510);
    for(let x=-2;x<=1204;x+=3)g.lineTo(x,hill(x));
    g.lineTo(1204,510);g.fill();
    for(let x=-2;x<1202;x+=3+rand()*4){
      const base=hill(x)+1, height=2+rand()*trees;
      g.beginPath();g.moveTo(x-height*.22,base);g.lineTo(x,base-height);g.lineTo(x+height*.24,base);g.fill();
    }
  }
  ridge(256,'#878992',27,1.3,3);ridge(288,'#687782',18,.6,6);
  ridge(320,'#526573',15,2.1,10);
  // Relay masts and overhead cables above the quarry.
  function mast(x,y,height){
    const top=y-height,b=height*.13;
    g.strokeStyle='#384b56';g.lineWidth=2;
    g.beginPath();g.moveTo(x-b,y);g.lineTo(x,top);g.lineTo(x+b,y);
    for(let i=1;i<=6;i++){
      const n=i/6,z=top+height*n,width=b*n;
      g.moveTo(x-width,z);g.lineTo(x+width,z);g.lineTo(x-b*(n-1/6),z-height/6);
    }
    g.moveTo(x,top);g.lineTo(x,top-12);g.stroke();
    g.fillStyle='#ffd2a0';g.fillRect(x-1.6,top-14,3.2,2.3);
    return top;
  }
  const left=mast(298,315,80),right=mast(553,337,148),far=mast(1045,330,68);
  g.lineWidth=1;g.beginPath();g.moveTo(298,left+14);g.quadraticCurveTo(412,left+46,553,right+23);
  g.quadraticCurveTo(762,right+109,1045,far+13);g.stroke();
  ridge(355,'#3b505b',19,2.7,13);
  for(const [x,y,w,h] of [[608,366,114,26],[748,369,62,18],[697,367,31,37]]){
    g.fillStyle='#334853';g.fillRect(x,y-h,w,h);g.fillStyle='#b8b7ae';g.fillRect(x-2,y-h,w+4,2);
    for(let i=6;i<w-3;i+=10){g.fillStyle=rand()>.23?'#e4b887':'#717d7e';g.fillRect(x+i,y-h+7,5,3)}
  }
  ridge(419,'#263b45',32,1.6,27);ridge(492,'#172a32',42,2.5,61);
  g.restore();
}
