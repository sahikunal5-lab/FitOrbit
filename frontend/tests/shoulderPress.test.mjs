import test from 'node:test';
import assert from 'node:assert/strict';
import ShoulderPressDetector from '../src/features/workout/detectors/ShoulderPressDetector.js';
import { LANDMARKS } from '../src/features/workout/utils/poseGeometry.js';
const W=400,H=400;
function pose(mode='down') {
  const p=Array.from({length:33},()=>({x:0,y:0,visibility:0}));
  for(const [side,x,dir] of [['LEFT',150,-1],['RIGHT',250,1]]) {
    const coords={SHOULDER:[x,200], HIP:[x,300], ELBOW:mode==='up'?[x,155]:mode==='hang'?[x,240]:[x+dir*40,200], WRIST:mode==='up'?[x,110]:mode==='hang'?[x,280]:[x+dir*40,160]};
    for(const [joint,[px,py]] of Object.entries(coords)) p[LANDMARKS[`${side}_${joint}`]]={x:px/W,y:py/H,visibility:1};
  }
  return p;
}
const frame=(d,p)=>d.process(typeof p==='string'?pose(p):p,W,H);
const seq=(d,...frames)=>frames.map(p=>frame(d,p)).at(-1);
test('complete rep',()=>assert.equal(seq(new ShoulderPressDetector(),'down','up','down').reps,1));
test('two reps',()=>assert.equal(seq(new ShoulderPressDetector(),'down','up','down','up','down').reps,2));
test('starts overhead',()=>assert.equal(seq(new ShoulderPressDetector(),'up','down').reps,0));
test('no full extension',()=>assert.equal(seq(new ShoulderPressDetector(),'down','down','down').reps,0));
test('single arm press',()=>{const p=pose('up');for(const j of ['ELBOW','WRIST'])p[LANDMARKS[`RIGHT_${j}`]]=pose('down')[LANDMARKS[`RIGHT_${j}`]];assert.equal(seq(new ShoulderPressDetector(),'down',p,'down').reps,0);});
test('arms hanging',()=>assert.equal(seq(new ShoulderPressDetector(),'down','hang','down').reps,0));
test('curl at waist',()=>{const p=pose('down');for(const side of ['LEFT','RIGHT']) {p[LANDMARKS[`${side}_ELBOW`]].y+=.2;p[LANDMARKS[`${side}_WRIST`]].y+=.2;}assert.equal(seq(new ShoulderPressDetector(),p,'up',p).reps,0);});
test('torso lean cancels incomplete rep',()=>{const p=pose('up');for(const side of ['LEFT','RIGHT'])p[LANDMARKS[`${side}_HIP`]].x+=.2;const d=new ShoulderPressDetector();assert.equal(seq(d,'down',p,'down').reps,0);});
test('missing arm cancels incomplete rep',()=>{const p=pose('up');p[LANDMARKS.LEFT_WRIST].visibility=0;assert.equal(seq(new ShoulderPressDetector(),'down','up',p,'down').reps,0);});
test('partial metric visible at .5 but not countable',()=>{const p=pose();p[LANDMARKS.LEFT_WRIST].visibility=.55;const m=frame(new ShoulderPressDetector(),p);assert.ok(Number.isFinite(m.leftAngle));assert.equal(m.tracking,false);});
test('empty landmarks safe',()=>{const m=frame(new ShoulderPressDetector(),[]);assert.equal(m.tracking,false);assert.equal(m.leftAngle,null);});
test('reset clears reps',()=>{const d=new ShoulderPressDetector();seq(d,'down','up','down');d.reset();assert.equal(frame(d,'down').reps,0);});
test('straight arms below shoulders not overhead',()=>assert.equal(seq(new ShoulderPressDetector(),'down','hang','down').reps,0));
test('completed reps survive tracking loss',()=>{const d=new ShoulderPressDetector();assert.equal(seq(d,'down','up','down',[]).reps,1);});
