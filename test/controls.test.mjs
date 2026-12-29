import test from 'node:test';
import assert from 'node:assert/strict';
import {LookInput,movementKeys,RenderBudget} from '../controls.js';
import {drive,readyHands,look} from '../combat.js';
import {create} from '../sim.js';

test('multiple raw deltas precede one mousemove and apply exactly once',()=>{
 const input=new LookInput(),hands={},u={kind:'rifle',angle:0,pitch:0};
 readyHands(hands);
 for(const dx of [1,-1,2,4,5]){
  assert.ok(input.rawMove({pointerType:'mouse',movementX:dx,movementY:0}));
  look(hands,u,dx,0)
 }
 assert.equal(input.mouseMove(),false);
 assert.ok(Math.abs(u.angle-11*.00212)<1e-9);
 assert.equal(input.mouseMove(),true);
 assert.equal(input.rawMove({pointerType:'mouse',movementX:0,movementY:0}),false);
 assert.equal(input.rawMove({pointerType:'touch',movementX:15}),false);
 assert.equal(input.mouseMove(),true);
 input.rawMove({pointerType:'mouse',movementY:9});input.reset();
 assert.equal(input.mouseMove(),true)
});

test('auto-run uses standard movement, supports strafing and keeps aim steadying manual',()=>{
 const s=create(-2),u=s.men[0],hands={},physical=new Set(),effective=movementKeys(physical,hands);
 readyHands(hands);hands.autoRun=true;
 drive(s,hands,u,effective,.016);
 assert.ok(hands.run);assert.ok(effective.has('KeyW'));assert.equal(physical.size,0);
 physical.add('KeyA');hands.aim=true;
 drive(s,hands,u,effective,.016);
 assert.ok(hands.ads>0);assert.ok(!hands.run);assert.ok(hands.strafe<0);
 assert.equal(effective.has('ShiftLeft'),false);
 physical.add('ShiftLeft');assert.ok(effective.has('ShiftLeft'));
 readyHands(hands);assert.equal(effective.has('KeyW'),false);
 assert.equal(physical.size,2)
});

test('sensitivity survives control changes and still respects sight zoom and pitch limits',()=>{
 const f={sensitivity:1.5},u={kind:'rifle',pitch:0,angle:0};
 readyHands(f);look(f,u,100,0);
 const hip=u.angle;assert.ok(Math.abs(hip-.318)<1e-9);
 f.ads=1;look(f,u,100,-10000);
 assert.ok(Math.abs(u.angle-hip*1.51)<1e-9);assert.equal(u.pitch,1.3)
});

test('scene scaling ignores isolated stalls, responds to load and requires sustained recovery',()=>{
 const b=new RenderBudget();
 const frames=(n,hz)=>{for(let i=0;i<n;i++)b.sample(1/hz)};
 frames(120,60);frames(1,2);frames(120,144);
 assert.equal(b.scale,1);
 frames(25,24);assert.ok(b.scale<1);
 frames(240,35);assert.equal(b.scale,.64);
 frames(200,60);assert.equal(b.scale,.64);
 frames(1800,60);assert.equal(b.scale,1)
})
