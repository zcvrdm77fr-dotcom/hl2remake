// Rebuild the English radio reel with FFmpeg's local Flite voices.
// Run from the repository root with Node 22 and FFmpeg built with libflite.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';

const story=readFileSync('lost-hour/story.js','utf8');
const lines=runInNewContext(story+'\ndialogue');
const cast={arthur:'awb',piper:'slt',finch:'rms',control:'kal16',watchmaker:'awb'};
const reel=[],index={},hz=22050;
const dir=mkdtempSync(join(tmpdir(),'greywick-'));
let samples=0;
try{
  for(const [id,[who,text]] of Object.entries(lines)){
    writeFileSync(join(dir,'speech.txt'),text);
    const speed=who==='watchmaker'?.90:who==='arthur'?.97:1;
    const fx='asetrate='+Math.round(16000*speed)+',aresample='+hz+
      ',highpass=f=260,lowpass=f=3500,acompressor=threshold=0.07:ratio=3:makeup=2,'+
      'aecho=0.88:0.87:44:0.12,alimiter=limit=0.93';
    const audio=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i',
      'flite=textfile=speech.txt:voice='+cast[who],'-af',fx,'-ac','1','-f','s16le','pipe:1'],{cwd:dir});
    const n=audio.length/2;
    if(n<hz||n>18*hz)throw Error('Unexpected radio clip length for '+id);
    index[id]=[+(samples/hz).toFixed(5),+(n/hz).toFixed(5)];
    const gap=Math.round(hz*.28);
    reel.push(audio,Buffer.alloc(2*gap));
    samples+=n+gap;
  }
  execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(hz),'-ac','1','-i','pipe:0',
    '-codec:a','libmp3lame','-b:a','40k','lost-hour/assets/radio.mp3'],{input:Buffer.concat(reel)});
  writeFileSync('lost-hour/radio-clips.js',"'use strict';\nconst radioClips = "+JSON.stringify(index,null,2)+';\n');
  console.log(Object.keys(index).length+' English radio clips, '+(samples/hz).toFixed(2)+' seconds');
}finally{rmSync(dir,{recursive:true,force:true})}
