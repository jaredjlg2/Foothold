import {test} from 'node:test';
import assert from 'node:assert/strict';
import {select} from './release.mjs';
import {candidate,checkPull,report,passed} from './sync.mjs';

const repository={id:1517159057},fork={id:1517207800,owner:{id:179753005}},owner={id:247889117};
const sha='a'.repeat(40),head='b'.repeat(40);
const run={event:'push',head_repository:repository,head_branch:'main',head_sha:sha,conclusion:'success',path:'.github/workflows/check.yml'};
const pr={number:7,merged_by:fork.owner,changed_files:1,merged_at:'2026-12-29',base:{repo:repository,ref:'main'},head:{repo:fork,sha:head},merge_commit_sha:sha,user:fork.owner};
const approval={state:'APPROVED',commit_id:head,user:owner};
function route(change={},reviews=[approval],pulls=[pr],latest=sha,files=[{filename:'art.js',status:'modified'}]){
 return select('workflow_run',{repository,workflow_run:{...run,...change}},async path=>{
  if(path.endsWith('/commits/main'))return {sha:latest};
  if(path.includes('/reviews?'))return reviews;
  if(path.includes('/files?'))return files;
  if(path.endsWith('/pulls/7'))return pulls[0];
  if(path.includes('/pulls'))return pulls;
  throw Error('Unexpected request')
 })
}
test('A passed merge approved by Jared at the exact PR revision can go live',async()=>{
 assert.deepEqual(await route(),{target:'production',sha})
});
test('Untrusted merges, stale approvals, failed checks and old merges cannot release',async()=>{
 const untrusted={...pr,merged_by:{id:99}};
 for(const reviews of [[],[{...approval,user:fork.owner}],[{...approval,commit_id:sha}],
  [approval,{...approval,state:'DISMISSED'}],[approval,{...approval,state:'CHANGES_REQUESTED'}]])
  assert.equal(await route({},reviews,[untrusted]),undefined);
 assert.equal(await route({},[approval],[]),undefined);
 assert.equal(await route({conclusion:'failure'}),undefined);
 assert.equal(await route({head_branch:'other'}),undefined);
 assert.equal(await route({head_repository:fork}),undefined);
 assert.equal(await route({},[approval],[pr],head),undefined)
});
test('Jason may merge his own game-only PR without Jared’s approval',async()=>{
 assert.deepEqual(await route({},[]),{target:'production',sha});
 assert.deepEqual(await route({},[],[{...pr,merged_by:owner}]),{target:'production',sha});
 assert.deepEqual(await route({},[],[{...pr,user:owner,merged_by:owner}]),{target:'production',sha});
 for(const p of [{...pr,user:{id:99}},{...pr,head:{...pr.head,repo:{id:99}}},{...pr,merged_by:{id:99}},{...pr,merged_by:null}])
  assert.equal(await route({},[],[p]),undefined);
 assert.equal(await route({},[{...approval,state:'CHANGES_REQUESTED'}]),undefined);
});
test('Delegated releases cannot change deploy config, dependencies or remove existing tests',async()=>{
 for(const filename of ['.github/release.mjs','.github/workflows/check.yml','build.mjs','wrangler.jsonc','pnpm-lock.yaml'])
  assert.equal(await route({},[],[pr],sha,[{filename,status:'modified'}]),undefined);
 const file=(patch)=>({filename:'package.json',status:'modified',patch});
 const ok='@@ -2,1 +2,1 @@\n-    "test": "node --test test/a.test.mjs"\n+    "test": "node --test test/a.test.mjs test/blood.test.mjs"';
 assert.deepEqual(await route({},[],[pr],sha,[file(ok)]),{target:'production',sha});
 assert.equal(await route({},[],[pr],sha,[file(ok.replace('test/a.test.mjs test/blood.test.mjs','test/blood.test.mjs'))]),undefined);
 assert.equal(await route({},[],[pr],sha,[file(ok+'\n-  "three": "0.180.0"\n+  "three": "0.181.0"')]),undefined);
 assert.equal(await route({},[],[pr],sha,[{filename:'art.js',previous_filename:'.github/release.mjs',status:'renamed'}]),undefined);
 assert.equal(await route({},[],[{...pr,changed_files:2}],sha,[{filename:'art.js',status:'modified'}]),undefined);
});
test('Only Jason’s current open pull request can refresh the test site',async()=>{
 const preview={event:'pull_request',head_repository:fork,head_sha:head};
 assert.deepEqual(await route(preview,[],[{...pr,merged_at:null}]),{target:'test',sha:head});
 assert.equal(await route({...preview,head_repository:{id:33}}),undefined);
 assert.equal(await route({...preview,head_sha:sha}),undefined);
 assert.equal(await route(preview,[],[]),undefined)
});
test('Manual runs are restricted to Jared and Jason and always select the test Worker',async()=>{
 for(const sender of [owner,fork.owner,{id:99}]){
  const result=await select('workflow_dispatch',{repository,sender,ref:'main'},async p=>p.endsWith('/main')?{sha:head}:fork);
  assert.deepEqual(result,sender.id===99?undefined:{target:'test',sha:head})
 }
});

test('Direct original-main pushes by Jared or Jason release only after exact successful checks',async()=>{
 for(const actor of [owner,fork.owner]){
  assert.deepEqual(await route({actor},[],[]),{target:'production',sha});
  assert.equal(await route({actor,conclusion:'failure'},[],[]),undefined);
  assert.equal(await route({actor,head_repository:fork},[],[]),undefined);
  assert.equal(await route({actor,head_branch:'feature'},[],[]),undefined);
  assert.equal(await route({actor},[],[],head),undefined);
 }
 assert.equal(await route({actor:{id:99}},[],[]),undefined);
 assert.equal(await route({triggering_actor:owner},[],[]),undefined);
 assert.equal(await route({actor:fork.owner},[{...approval,state:'CHANGES_REQUESTED'}]),undefined);
});
test('Jason can work from a branch in the original repo without a fork',async()=>{
 assert.deepEqual(await route({},[],[{...pr,head:{...pr.head,repo:repository}}]),{target:'production',sha});
});

const base='1'.repeat(40),source='2'.repeat(40),tree='3'.repeat(40),bot={id:41898282};
const branch='sync-jason/'+base+'-'+source;
test('Require the specific successful Actions job, a matching status, and no failing checks',()=>{
 const p={head:{sha},mergeable:true,mergeable_state:'unstable'};
 const check={context:'Build and test Foothold',target_url:'https://github.com/jaredjlg2/Foothold/actions/runs/1/job/2'};
 const status={sha,state:'success',statuses:[{...check,state:'success'}]};
 const job={app:{id:15368},id:2,status:'completed',conclusion:'success',head_sha:sha,name:check.context};
 const runs={total_count:1,check_runs:[job]};
 assert.ok(passed(p,check,runs,status));
 assert.ok(!passed({...p,mergeable_state:'blocked'},check,runs,status));
 assert.ok(!passed(p,check,runs,{...status,state:'failure'}));
 for(const diff of [{head_sha:source},{conclusion:'failure'},{app:{id:77}},{id:3},{status:'queued'}])
  assert.ok(!passed(p,check,{...runs,check_runs:[{...job,...diff}]},status));
});
test('Only report an actual passing build of the exact staged SHA',()=>{
 const check={...run,id:1,event:'workflow_dispatch',head_branch:branch};
 const job={id:2,run_id:1,status:'completed',head_sha:sha,name:'Build and test Foothold',conclusion:'success'};
 assert.equal(report(check,job,sha,branch).target_url,'https://github.com/jaredjlg2/Foothold/actions/runs/1/job/2');
 for(const diff of [{conclusion:'failure'},{head_sha:source},{status:'queued'},{run_id:7},{name:'other'}])
  assert.throws(()=>report(check,{...job,...diff},sha,branch));
 assert.throws(()=>report({...check,path:'.github/workflows/release.yml'},job,sha,branch));
});
test('Sync ignores old commits, refuses conflicts and limits changes to regular gameplay files',()=>{
 const mock=(file,mode='100644')=>args=>args[0]==='merge-base'?base:args[0]==='merge-tree'?tree:
  ':100644 '+mode+' a b M\0'+file+'\0';
 assert.deepEqual(candidate(base,source,mock('sim.js')),{tree,branch});
 assert.equal(candidate(base,source,()=>source),undefined);
 for(const path of ['.github/workflows/check.yml','test/../build.mjs','package.json','wrangler.jsonc','build.mjs'])
  assert.throws(()=>candidate(base,source,mock(path)));
 assert.throws(()=>candidate(base,source,mock('sim.js','120000')));
 assert.throws(()=>candidate(base,source,()=>base+' conflict'));
});
test('Never merge a changed, draft, closed or substituted candidate',()=>{
 const expected={base,branch,revision:head,author:bot.id};
 const p={user:bot,state:'open',head:{repo:repository,ref:branch,sha:head},base:{repo:repository,ref:'main',sha:base}};
 checkPull(p,expected);
 for(const diff of [{user:owner},{draft:true},{state:'closed'},{head:{...p.head,sha:source}},{base:{...p.base,sha:sha}}])
  assert.throws(()=>checkPull({...p,...diff},expected));
});
test('Only an exact, tested automation merge can publish, and documentation stays offline',async()=>{
 const full={...pr,user:bot,merged_by:bot,head:{repo:repository,ref:branch,sha:head}};
 const dispatch={...run,id:23,status:'completed',repository,event:'workflow_dispatch',actor:bot};
 function release({change={},actor=bot,sender=bot,revision=tree,filename='world.js',pull=full}={}){
  return select('workflow_dispatch',{repository,sender,ref:'refs/heads/main',inputs:{sync_run:'23'}},async path=>{
   if(path.endsWith('/actions/runs/23'))return {...dispatch,actor,...change};
   if(path.endsWith('/commits/main'))return {sha};
   if(path.endsWith('/pulls'))return [full];
   if(path.includes('/reviews?'))return [];
   if(path.endsWith('/pulls/7'))return pull;
   if(path.includes('/files?'))return [{filename}];
   if(path.endsWith('/git/commits/'+head))return {parents:[{sha:base},{sha:source}],tree:{sha:tree}};
   if(path.endsWith('/git/commits/'+sha))return {parents:[{sha:base},{sha:head}],tree:{sha:revision}};
   throw Error('Unexpected lookup')
  })
 }
 assert.deepEqual(await release(),{target:'production',sha});
 assert.equal(await route({...dispatch}),undefined);
 for(const diff of [{actor:owner},{sender:owner},{change:{id:24}},{change:{repository:fork}},{change:{event:'push'}},
  {change:{status:'queued'}},{change:{conclusion:'failure'}},{revision:head},{filename:'CONTRIBUTING.md'},
  {filename:'package.json'},{pull:{...full,merged_by:owner}},{change:{head_branch:branch}}])
  assert.equal(await release(diff),undefined);
});
