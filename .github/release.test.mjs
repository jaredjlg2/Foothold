import {test} from 'node:test';
import assert from 'node:assert/strict';
import {select} from './release.mjs';

const repository={id:1517159057},fork={id:1517207800,owner:{id:179753005}},owner={id:247889117};
const sha='a'.repeat(40),head='b'.repeat(40);
const run={event:'push',head_repository:repository,head_branch:'main',head_sha:sha,conclusion:'success',path:'.github/workflows/check.yml'};
const pr={number:7,merged_at:'2026-12-29',base:{repo:repository,ref:'main'},head:{repo:fork,sha:head},merge_commit_sha:sha,user:fork.owner};
const approval={state:'APPROVED',commit_id:head,user:owner};
function route(change={},reviews=[approval],pulls=[pr],latest=sha){
 return select('workflow_run',{repository,workflow_run:{...run,...change}},async path=>{
  if(path.endsWith('/commits/main'))return {sha:latest};
  if(path.includes('/reviews?'))return reviews;
  if(path.includes('/pulls'))return pulls;
  throw Error('Unexpected request')
 })
}
test('A passed merge approved by Jared at the exact PR revision can go live',async()=>{
 assert.deepEqual(await route(),{target:'production',sha})
});
test('Unreviewed pushes, other reviewers, stale approvals, failed checks and old merges cannot release',async()=>{
 for(const reviews of [[],[{...approval,user:fork.owner}],[{...approval,commit_id:sha}],
  [approval,{...approval,state:'DISMISSED'}],[approval,{...approval,state:'CHANGES_REQUESTED'}]])
  assert.equal(await route({},reviews),undefined);
 assert.equal(await route({},[approval],[]),undefined);
 assert.equal(await route({conclusion:'failure'}),undefined);
 assert.equal(await route({head_branch:'other'}),undefined);
 assert.equal(await route({head_repository:fork}),undefined);
 assert.equal(await route({},[approval],[pr],head),undefined)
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
