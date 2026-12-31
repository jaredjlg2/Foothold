import {presets,savedPreset} from '../quality.js';
import {treadPose,runningGear} from '../tracks.js';
import {stride} from '../library.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {detailMap} from '../finish.js';
import {detailLevels} from '../figures.js';
import {groundCover} from '../foliage.js';
import {sack,bake,box,tri,mats} from '../mesh.js';

test('close materials use one repeatable mipmapped texture',()=>{
 const m=detailMap();
 assert.equal(detailMap(),m);
 assert.equal(m.image.data.byteLength,512*512*4);
 assert.equal(m.wrapS,T.RepeatWrapping);
 assert.equal(m.wrapT,T.RepeatWrapping);
 assert.ok(m.generateMipmaps);
 assert.ok(new Set(m.image.data.slice(0,2048)).size>100)
});

test('distant animated meshes share valid reduced geometry, restore on zoom and keep a stable threshold',()=>{
 const model=new T.Group(),g=new T.SphereGeometry(.22,100,36);
 g.morphAttributes.position=[g.attributes.position.clone()];
 const a=new T.Mesh(g),b=new T.Mesh(g);
 model.add(a,b);
 const update=detailLevels(model,false);
 update(24,1,false);assert.equal(a.geometry,g);
 update(30,1,false);
 const lod=a.geometry;
 assert.equal(lod,b.geometry);
 assert.ok(lod.index.count>0&&lod.index.count<g.index.count);
 assert.ok(lod.index.array.every(index=>index<g.attributes.position.count));
 assert.equal(lod.morphAttributes,g.morphAttributes);
 update(26,1,false);assert.equal(a.geometry,lod);
 update(30,1.8,false);assert.equal(a.geometry,g);
 update(26,1,false);assert.equal(a.geometry,g);
 update(26,1,true);assert.equal(a.geometry,lod)
});

test('ground detail stays fixed on return, avoids roads and scales down in performance mode',()=>{
 const p=new T.Group(),mask=new Uint8ClampedArray(512*512*4);
 const update=groundCover(p,{ground:()=>1.2,ridge:false},mask);
 update(0,0,1.6,false);
 assert.equal(p.children.length,3);
 const grass=p.children[0],n=grass.count,data=grass.instanceMatrix.array.slice(0,n*16);
 assert.ok(n>0&&n<=grass.instanceMatrix.count);
 assert.ok(data.every(Number.isFinite));
 update(0,0,1.6,true);assert.ok(grass.count<n);
 update(15,26,1.6,false);update(0,0,1.6,false);
 assert.equal(grass.count,n);
 assert.deepEqual(grass.instanceMatrix.array.slice(0,n*16),data);
 update(0,0,40,false);assert.ok(p.children.every(m=>!m.visible));
 mask.fill(255);update(8,8,1.6,false);
 assert.ok(grass.visible);assert.equal(grass.count,0)
});

test('static batches retain triangle order, transformed vertices, seams, normals and tints',()=>{
 mats.body=new T.MeshStandardMaterial({map:new T.Texture()});
 const p=new T.Group();p.position.x=100;
 const t=0xcc6644;
 const c=box(p,3,2,-1,2,3,4,t,'body',0,Math.PI/2);
 tri(p,[0,0,0,1,0,0,0,1,0],0xff0000,'body');
 c.updateMatrix();
 const expected=c.geometry.toNonIndexed().applyMatrix4(c.matrix);
 const g=bake(p,false).children[0].geometry;
 assert.equal(g.index.count,39);
 assert.equal(g.attributes.position.count,27);
 assert.equal(g.attributes.normal.normalized,true);
 assert.equal(g.attributes.color.normalized,true);
 assert.ok(Math.abs(g.attributes.color.getX(0)-new T.Color(t).r)<.00001);
 for(let i=0;i<36;i++){
  const vertex=g.index.getX(i);
  for(const key of ['position','normal']){
   const a=new T.Vector3().fromBufferAttribute(expected.attributes[key],i);
   const b=new T.Vector3().fromBufferAttribute(g.attributes[key],vertex);
   assert.ok(a.distanceTo(b)<.0001)
  }
  const scale=i<12?4:2;
  assert.ok(Math.abs(g.attributes.uv.getX(vertex)-expected.attributes.uv.getX(i)*scale*.48)<.0001)
 }
 assert.deepEqual(Array.from(g.index.array.slice(36)),[24,25,26]);
 assert.equal(g.attributes.color.getX(25),1)
});

test('sandbags share a finite surface and normals',()=>{
 const p=new T.Group(),bag=()=>sack(p,0,0,0,1.2,.3,.64,0xc3a884);
 const g=bag().geometry;
 assert.equal(bag().geometry,g);
 for(const key of ['position','normal'])assert.ok(g.attributes[key].array.every(Number.isFinite))
});


test('legacy settings and invalid preferences select supported profiles',()=>{
 assert.equal(savedPreset({performance:true,ultra:true}),'low');
 assert.equal(savedPreset({ultra:false}),'medium');
 assert.equal(savedPreset({graphics:'high'}),'high');
 assert.equal(savedPreset({graphics:'constructor'}),'ultra');
 assert.deepEqual(Object.keys(presets),['low','medium','high','ultra'])
});

test('tracks wrap continuously in both directions and follow the hull',()=>{
 mats.steel=new T.MeshStandardMaterial();
 const obj=new T.Object3D(),span=4.85,r=.5,loop=2*(span+Math.PI*r);
 for(const s of [0,span,span+Math.PI*r,2*span+Math.PI*r,loop]){
  const a=treadPose(s-.0001,span,r,obj).position.clone();
  assert.ok(a.distanceTo(treadPose(s+.0001-loop,span,r,obj).position)<.0003)
 }
 for(const axis of [0,1]){
  const hull=new T.Group(),gear=runningGear(hull,axis),pads=hull.children[0];
  const u={x:0,z:0,hull:0,hp:490,max:490};
  gear.update(u,true,.03,()=>0);
  const atRest=pads.instanceMatrix.array.slice();
  u.z=-.13;u.hp=110;gear.update(u,true,.03,()=>0);
  assert.notDeepEqual(pads.instanceMatrix.array,atRest);
  assert.ok(pads.instanceMatrix.array.every(Number.isFinite));
  assert.ok(hull.children[1].visible);
  gear.update(u,false,.03,()=>0);assert.equal(pads.visible,false);gear.dispose()
 }
});

test('passing foot lifts without moving the planted boot or upper body',()=>{
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-.1,.02,0,.1,.02,0,.1,1.6,0],3));
 stride(g);
 const [left,right]=g.morphAttributes.position.slice(7);
 assert.ok(left.getY(1)>right.getY(1)&&left.getY(0)<right.getY(0));
 for(const pose of [left,right])assert.equal(pose.getY(2),g.attributes.position.getY(2))
});

import {flatWater,turnBlur} from '../lighting.js';

test('turn blur skips pauses, camera cuts and small corrections and caps fast turns',()=>{
 const v=new T.Vector2(),start=new T.Quaternion();
 const yaw=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a);
 for(const [angle,dt] of [[.01,.016],[.1,0],[.3,.2],[1,.016]]){
  assert.equal(turnBlur(v,start,yaw(angle),dt).length(),0)
 }
 assert.equal(turnBlur(v,start,yaw(.2),.016).length(),4);
 assert.ok(turnBlur(v,start,yaw(-.04),.016).x<0)
});

test('river reflection is lazy, reuses its target and restores ordinary water outside the budget',()=>{
 const parent=new T.Group(),base=new T.Mesh(new T.PlaneGeometry(10,510));
 base.position.set(57,-.31,0);
 parent.add(base);
 flatWater(parent,base,false,new T.Texture());
 const camera=new T.PerspectiveCamera(),sun=new T.Vector3(0,1,0);
 const update=(x,enabled)=>{camera.position.set(x,2,0);parent.userData.updateWater(camera,sun,enabled,1)};
 update(0,true);update(56,false);assert.equal(parent.children.length,1);
 update(56,true);const mirror=parent.children[1];
 assert.ok(mirror.visible&&!base.visible);
 update(56,false);assert.ok(!mirror.visible&&base.visible);
 update(55,true);assert.equal(parent.children.length,2);
 update(100,true);assert.ok(!mirror.visible&&base.visible)
});
