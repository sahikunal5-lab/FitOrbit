import test from 'node:test';
import assert from 'node:assert/strict';
import PushupDetector from '../src/features/workout/detectors/PushupDetector.js';
const TOP = [[100,100],[100,150],[100,200],[250,130],[325,145],[400,160]];
const DOWN = [[50,150],[100,150],[100,200],[225,155],[312.5,157.5],[400,160]];
const copy = p => p.map(q=>[...q]);
function frame(d, points, side='left', visibility=1) {
  const ids = side==='left' ? [11,13,15,23,25,27] : [12,14,16,24,26,28];
  const landmarks = Array.from({length:33},()=>({x:0,y:0,visibility:0}));
  points.forEach(([x,y],i)=>landmarks[ids[i]]={x:x/640,y:y/480,visibility});
  return d.process(landmarks,640,480);
}
const seq=(d,...poses)=>poses.map(p=>frame(d,p)).at(-1);
test('complete rep and repeated top frames',()=>{const d=new PushupDetector(); assert.equal(seq(d,TOP,DOWN,TOP,TOP).reps,1);});
test('two full reps',()=>{const d=new PushupDetector(); assert.equal(seq(d,TOP,DOWN,TOP,DOWN,TOP).reps,2);});
test('starting at bottom does not count',()=>{const d=new PushupDetector(); assert.equal(seq(d,DOWN,TOP).reps,0);});
test('partial bend does not count',()=>{const d=new PushupDetector(); const p=copy(TOP); p[1]=[125,150]; assert.equal(seq(d,TOP,p,TOP).reps,0);});
test('standing arm bend rejected',()=>{const d=new PushupDetector(); const p=[[100,100],[150,120],[100,150],[100,220],[100,300],[100,380]]; assert.equal(frame(d,p).movementStatus,'GET_IN_PLANK'); assert.equal(seq(d,TOP,p,TOP).reps,0);});
test('sagging hips cancels armed rep',()=>{const d=new PushupDetector(); const p=copy(DOWN); p[3][1]+=40; assert.equal(seq(d,TOP,DOWN,p).movementStatus,'HIP_SAG'); assert.equal(frame(d,TOP).reps,0);});
test('piked hips rejected',()=>{const d=new PushupDetector(); const p=copy(DOWN); p[3][1]-=40; assert.equal(seq(d,TOP,p).movementStatus,'HIP_PIKE'); assert.equal(frame(d,TOP).reps,0);});
test('bent knees rejected',()=>{const d=new PushupDetector(); const p=copy(DOWN); p[4][1]+=50; assert.equal(seq(d,TOP,p).movementStatus,'STRAIGHTEN_LEGS'); assert.equal(frame(d,TOP).reps,0);});
test('tracking loss cancels rep',()=>{const d=new PushupDetector(); seq(d,TOP,DOWN); d.process([],640,480); assert.equal(frame(d,TOP).reps,0);});
test('side switch cancels rep',()=>{const d=new PushupDetector(); seq(d,TOP,DOWN); assert.equal(frame(d,TOP,'right').reps,0);});
test('low visibility rejected',()=>{const d=new PushupDetector(); assert.equal(frame(d,TOP,'left',.5).tracking,false);});
test('wrist movement cancels rep',()=>{const d=new PushupDetector(); const p=copy(DOWN); p[2][0]+=100; assert.equal(seq(d,TOP,p).movementStatus,'ANCHOR_MOVED'); assert.equal(frame(d,TOP).reps,0);});
test('elbow bend without shoulder drop rejected',()=>{const d=new PushupDetector(); const p=copy(TOP); p[1]=[160,150]; assert.equal(seq(d,TOP,p).movementStatus,'LOWER_CHEST'); assert.equal(frame(d,TOP).reps,0);});
test('reset clears reps',()=>{const d=new PushupDetector(); seq(d,TOP,DOWN,TOP); d.reset(); assert.equal(d.reps,0); assert.equal(d.stage,'waiting');});
