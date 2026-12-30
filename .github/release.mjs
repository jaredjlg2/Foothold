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
// Jason may release his own game PR after the same successful main-branch checks.
// The explicit merge is the release decision; other contributors still need Jared's review.
function delegated(pr,sha){
 return valid(sha)&&!!pr.merged_at&&pr.base?.repo?.id===parent&&pr.base.ref==='main'&&
  pr.merge_commit_sha===sha&&valid(pr.head?.sha)&&[fork,parent].includes(pr.head.repo?.id)&&
  [owner,jason].includes(pr.user?.id)&&[owner,jason].includes(pr.merged_by?.id)
}
function addedTests(patch){
 if(typeof patch!=='string')return false;
 const lines=patch.split('\n');
 const old=lines.filter(l=>l.startsWith('-')&&!l.startsWith('---'));
 const next=lines.filter(l=>l.startsWith('+')&&!l.startsWith('+++'));
 if(old.length!==1||next.length!==1)return false;
 function testPaths(line){
  const m=line.slice(1).match(/^\s*"test":\s*"(node --test(?: test\/[\w./-]+\.test\.mjs)+)"\s*,?\s*$/);
  if(!m)return null;
  const paths=m[1].slice('node --test '.length).split(' ');
  return paths.every(p=>!p.split('/').includes('..'))?paths:null
 }
 const a=testPaths(old[0]),b=testPaths(next[0]);
 return !!a&&!!b&&b.length>=a.length&&a.every((p,i)=>p===b[i])
}
export function gamePath(path){
 return typeof path==='string'&&(
  /^[\w.-]+\.js$/.test(path)||path==='index.html'||path==='style.css'||
  path==='README.md'||path==='CONTRIBUTING.md'||
  /^(?:assets|test|blood|commander)\/[\w./-]+$/.test(path)
 )&&!path.split('/').some(part=>!part||part==='.'||part==='..')
}
async function gameOnly(pr,get,automatic=false){
 // Deploy settings, dependency changes and trusted build scripts still require Jared.
 // The one-page bound fails closed for unusually large PRs.
 const files=await get(repo+'/pulls/'+pr.number+'/files?per_page=100');
 if(!Array.isArray(files)||files.length===0||files.length>=100||
    files.length!==pr.changed_files)return false;
 if(automatic)return files.every(f=>gamePath(f.filename)&&(!f.previous_filename||gamePath(f.previous_filename)))&&
  files.some(f=>!['README.md','CONTRIBUTING.md'].includes(f.filename));
 function allowed(path,file){
  if(path==='package.json')return file.status==='modified'&&addedTests(file.patch);
  return gamePath(path)
 }
 return files.every(f=>allowed(f.filename,f)&&(!f.previous_filename||allowed(f.previous_filename,f)))
}
export async function select(event,data,get){
 if(data.repository?.id!==parent)return;
 const bot=41898282;
 const syncId=data.inputs?.sync_run;
 let run=data.workflow_run;
 const automatic=event==='workflow_dispatch'&&!!syncId;
 if(automatic){
  if(data.sender?.id!==bot||!['main','refs/heads/main'].includes(data.ref)||!/^\d{1,16}$/.test(syncId))return;
  run=await get(repo+'/actions/runs/'+syncId);
  if(String(run.id)!==syncId||run.event!=='workflow_dispatch'||run.actor?.id!==bot||
     run.repository?.id!==parent||run.status!=='completed')return;
  console.log('Verified sync check identity for '+run.head_sha);
 }else if(event==='workflow_dispatch'){
  if(![jason,owner].includes(data.sender?.id)||!['main','refs/heads/main'].includes(data.ref))return;
  const info=await get('jasonjbg22/Foothold');
  if(info.id!==fork||info.owner?.id!==jason)throw Error('Unexpected fork');
  const sha=(await get('jasonjbg22/Foothold/commits/main')).sha;
  if(valid(sha))return {target:'test',sha}
 }
 if(!automatic&&event!=='workflow_run')return;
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
 if((!automatic&&run.event!=='push')||run.head_branch!=='main'||run.head_repository?.id!==parent)return;
 if(run.event==='push'&&run.head_commit?.message?.includes('[no deploy]'))return;
 if((await get(repo+'/commits/main')).sha!==sha)return;
 const pulls=await get(repo+'/commits/'+sha+'/pulls');
 // A push straight to the original main by either trusted maintainer is
 // a release decision too. Require GitHub’s own authenticated workflow actor,
 // not commit author strings, and never bypass a merged PR's review route.
 if(!automatic&&[owner,jason].includes(run.actor?.id)&&Array.isArray(pulls)&&!pulls.some(p=>p.merged_at&&p.merge_commit_sha===sha))
  return {target:'production',sha};
 for(const pr of pulls){
  if(!pr.merged_at||pr.merge_commit_sha!==sha||!Number.isSafeInteger(pr.number))continue;
  const reviews=await get(repo+'/pulls/'+pr.number+'/reviews?per_page=100');
  if(reviews.length>=100)continue;
  if(automatic){
   const full=await get(repo+'/pulls/'+pr.number);
   const match=/^sync-jason\/([0-9a-f]{40})-([0-9a-f]{40})$/.exec(full.head?.ref);
   if(!match||!full.merged_at||full.merge_commit_sha!==sha||full.user?.id!==bot||
      full.merged_by?.id!==bot||full.head.repo?.id!==parent||!valid(full.head.sha)||
      full.base?.repo?.id!==parent||full.base.ref!=='main'||reviews.some(r=>r.state==='CHANGES_REQUESTED'))continue;
   const staged=await get(repo+'/git/commits/'+full.head.sha);
   const merged=await get(repo+'/git/commits/'+sha);
   if(staged.parents.map(p=>p.sha).join(' ')!==match[1]+' '+match[2]||
      merged.parents.map(p=>p.sha).join(' ')!==match[1]+' '+full.head.sha||
      !valid(merged.tree?.sha)||merged.tree.sha!==staged.tree?.sha)continue;
   if(await gameOnly(full,get,true))return {target:'production',sha};
   console.log('Verified automated merge with no eligible gameplay changes.');
   continue
  }
  if(reviewed(pr,reviews,sha))return {target:'production',sha};
  const full=await get(repo+'/pulls/'+pr.number);
  if(!delegated(full,sha))continue;
  const last=reviews.filter(r=>r.user?.id===owner&&['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state)).at(-1);
  if(last?.state==='CHANGES_REQUESTED'&&last.commit_id===full.head.sha)continue;
  if(await gameOnly(full,get))return {target:'production',sha}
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
