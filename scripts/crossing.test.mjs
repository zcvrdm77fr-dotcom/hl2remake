import test from 'node:test';
import assert from 'node:assert/strict';
import { Crossing, plate, windows } from '../src/Crossing.js';

const drum=()=>({
  mass:1.45,radius:.445,velocity:{lengthSq:()=>0},
  root:{position:{x:plate.x,y:0,z:plate.z}}
});

test('only heavy, supported props fully on the scale can latch it',()=>{
  const state=new Crossing();
  for(const p of [{carried:true},{anchored:true},{mass:1},{velocity:{lengthSq:()=>2}},
    {root:{position:{...plate,y:.2}}},{root:{position:{x:plate.x+1.4,y:0,z:plate.z}}}]){
    assert.equal(state.weigh([{...drum(),...p}],2),false);
    assert.equal(state.pressure,0);
  }
  assert.equal(state.weigh([drum()],.6),false);
  assert.equal(state.pressure,.5);
  state.weigh([],.5);
  assert.equal(state.pressure,0);
  for(let i=0;i<40;i++)state.weigh([drum()],1/30);
  assert.ok(state.latched);
  assert.equal(state.weigh([],4),false);
  assert.equal(state.pressure,1);
});

test('one ring per window, including after a checkpoint restore',()=>{
  const state=new Crossing();
  state.distance=windows[0][0];
  assert.equal(state.ring(),false);
  state.latch();
  assert.ok(state.ring());
  assert.equal(state.ring(),false);
  state.distance=windows[0][1]+.5;
  assert.equal(state.ring(),false);
  assert.equal(state.missed,false);
  state.distance=windows[1][0];
  assert.ok(state.ring());
  assert.equal(state.ring(),false);
  state.distance=45;
  assert.ok(state.rescued);
  assert.equal(state.missed,false);
});

test('a late or skipped ring cannot count for another signal',()=>{
  for(const first of [true,false]){
    const state=new Crossing();
    state.latch();
    state.distance=windows[0][0]+1;
    if(first)state.ring();
    state.distance=windows[first?1:0][1];
    assert.ok(state.missed);
    state.distance=windows[1][0]+.5;
    if(!first)assert.equal(state.ring(),false);
    state.distance=45;
    assert.ok(state.missed);
    assert.equal(state.rescued,false);
  }
});
