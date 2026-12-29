import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recordStats,playerStats} from '../stats.js';

test('match stats come from the reporting seat and expire without new readings',()=>{
 const p={id:2},q={id:3};
 recordStats(p,{id:1,epoch:4,ping:190,fps:30},4,1000);
 recordStats(q,{epoch:4,ping:42,fps:70},4,1200);
 assert.deepEqual(playerStats([p,q],4,1300),[{id:2,ping:190,fps:30},{id:3,ping:42,fps:70}]);
 assert.deepEqual(playerStats([p,q],4,5010),[{id:3,ping:42,fps:70}]);
 assert.deepEqual(playerStats([p,q],5,1300),[]);
 assert.deepEqual(playerStats([{id:2}],4,1300),[])
});

test('stale matches, invalid readings and rapid reports cannot replace a useful sample',()=>{
 const p={id:2},report={epoch:1,ping:25,fps:58};
 recordStats(p,report,1,2000);
 recordStats(p,{...report,ping:700},1,2200);
 recordStats(p,{...report,epoch:0,ping:500},1,2800);
 recordStats(p,{...report,fps:'55'},1,2900);
 assert.deepEqual(playerStats([p],1,3000),[{id:2,ping:25,fps:58}]);
 recordStats(p,{...report,ping:-1},1,3400);
 assert.deepEqual(playerStats([p],1,3500),[{id:2,ping:null,fps:58}])
});
