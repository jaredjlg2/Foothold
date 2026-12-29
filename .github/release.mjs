// This file runs only from the parent repository's default branch.
import {readFileSync,appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const owner=247889117, jason=179753005, parent=1517159057, fork=1517207800;
const repo='jaredjlg2/Foothold';
const valid=sha=>/^[a-f0-9]{40}$/.test(sha);
export function reviewed(pr,reviews,sha){
 if(!valid(sha)||!pr.merged_at||pr.base?.repo?.id!==parent||pr.base.ref!=='main'||
    pr.merge_commit_sha!==sha||!valid(pr.head?.sha))return false;
 const last=reviews.filter(r=>r.user?.id===owner&&['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state)).at(-1);
 return last?.state==='APPROVED'&&last.commit_id===pr.head.sha
}
export async function select(event,data,get){
 if(data.repository?.id!==parent)return;
 if(event==='workflow_dispatch'){
  if(![jason,owner].includes(data.sender?.id)||!['main','refs/heads/main'].includes(data.ref))return;
  const info=await get('jasonjbg22/Foothold');
  if(info.id!==fork||info.owner?.id!==jason)throw Error('Unexpected fork');
  const sha=(await get('jasonjbg22/Foothold/commits/main')).sha;
  if(valid(sha))return {target:'test',sha}
 }
 if(event!=='workflow_run')return;
 const run=data.workflow_run;
 if(run.conclusion!=='success'||!valid(run.head_sha)||run.path?.split('@')[0]!=='.github/workflows/check.yml')return;
 const sha=run.head_sha;
 if(run.event==='pull_request'){
  // Never select another contributor's code or a superseded revision.
  if(run.head_repository?.id!==fork)return;
  const pulls=await get(repo+'/pulls?state=open&base=main&per_page=100');
  if(pulls.some(p=>p.head?.repo?.id===fork&&p.head.sha===sha&&p.user?.id===jason))
   return {target:'test',sha};
  return
 }
 if(run.event!=='push'||run.head_branch!=='main'||run.head_repository?.id!==parent)return;
 if((await get(repo+'/commits/main')).sha!==sha)return;
 const pulls=await get(repo+'/commits/'+sha+'/pulls');
 for(const pr of pulls){
  if(!pr.merged_at||pr.merge_commit_sha!==sha||!Number.isSafeInteger(pr.number))continue;
  const reviews=await get(repo+'/pulls/'+pr.number+'/reviews?per_page=100');
  if(reviews.length<100&&reviewed(pr,reviews,sha))return {target:'production',sha}
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const env=process.env;
 const get=async path=>{
  const r=await fetch('https://api.github.com/repos/'+path,{headers:{Authorization:'Bearer '+env.GH_TOKEN,Accept:'application/vnd.github+json'},redirect:'error'});
  if(!r.ok)throw Error('GitHub returned '+r.status+' for '+path);
  return r.json()
 };
 const result=await select(env.GITHUB_EVENT_NAME,JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8')),get);
 if(!result)console.log('No eligible release. Leaving both games alone.');
 else{
  console.log('Selected '+result.target+' at '+result.sha);
  appendFileSync(env.GITHUB_OUTPUT,'target='+result.target+'\nsha='+result.sha+'\n')
 }
}
