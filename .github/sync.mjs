// Only run this controller from the trusted parent. Never check out or execute the fork here.
import {execFileSync} from 'node:child_process';
import {readFileSync,appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {gamePath} from './release.mjs';

const parent='jaredjlg2/Foothold', fork='jasonjbg22/Foothold';
const mainUrl='https://github.com/'+parent+'.git';
const forkUrl='https://github.com/'+fork+'.git';
const sha=s=>/^[0-9a-f]{40}$/.test(s);
function requireThat(ok,message){if(!ok)throw Error(message)}
function git(args,options={}){
 const {GH_TOKEN,GITHUB_TOKEN,...env}=process.env;
 return execFileSync('git',args,{encoding:'utf8',maxBuffer:8*1024*1024,
  env:{...env,GIT_TERMINAL_PROMPT:'0',...options}}).trimEnd()
}

export function candidate(base,source,run=git){
 requireThat(sha(base)&&sha(source),'Invalid commit ID');
 if(run(['merge-base',base,source])===source)return;
 // merge-tree detects conflicts without populating a working tree or running scripts.
 const tree=run(['merge-tree','--write-tree',base,source]);
 requireThat(sha(tree),'Resolve merge conflicts manually');
 const raw=run(['diff-tree','-r','--no-commit-id','--no-renames','--raw','-z',base,tree]);
 if(!raw)return;
 const changes=raw.split('\0');
 requireThat(changes.pop()===''&&changes.length%2===0&&changes.length<200,'Use a reviewed pull request for large or invalid changes');
 for(let i=0;i<changes.length;i+=2){
  const [before,after]=changes[i].slice(1).split(' ');
  requireThat([before,after].every(mode=>['000000','100644','100755'].includes(mode))&&gamePath(changes[i+1]),
   'Only regular game files can sync automatically. Use a reviewed pull request for other files.');
 }
 return {tree,branch:'sync-jason/'+base+'-'+source}
}

async function api(path,method='GET',body,missing=false){
 const res=await fetch('https://api.github.com/repos/'+path,{
  method,redirect:'error',headers:{Authorization:'Bearer '+process.env.GH_TOKEN,
   Accept:'application/vnd.github+json','Content-Type':'application/json'},
  body:body?JSON.stringify(body):undefined});
 if(res.status===404&&missing)return null;
 if(!res.ok)throw Error(method+' '+path+' failed with HTTP '+res.status);
 return res.status===204?null:res.json()
}

async function heads(){
 const info=await api(fork);
 requireThat(info.id===1517207800&&info.owner?.id===179753005&&info.parent?.id===1517159057,'Unexpected fork identity');
 const [base,source]=await Promise.all([parent,fork].map(async r=>(await api(r+'/commits/main')).sha));
 requireThat(sha(base)&&sha(source),'Missing branch tip');
 return {base,source}
}

export function checkPull(pr,{base,branch,revision,author}){
 requireThat(pr.state==='open'&&!pr.draft&&pr.user?.id===author&&
  pr.base?.repo?.id===1517159057&&pr.base.ref==='main'&&pr.base.sha===base&&
  pr.head?.repo?.id===1517159057&&pr.head.ref===branch&&pr.head.sha===revision,
  'The pull request changed or is no longer eligible');
}

async function checked(branch,revision){
 const route=parent+'/actions/workflows/check.yml';
 const list=await api(route+'/runs?event=workflow_dispatch&head_sha='+revision+'&per_page=10');
 let run=list.workflow_runs.find(r=>r.head_sha===revision&&r.head_branch===branch);
 if(!run){
  const result=await api(route+'/dispatches','POST',{ref:branch,return_run_details:true});
  requireThat(Number.isSafeInteger(result?.workflow_run_id),'No check run ID. The next sync will check again.');
  run={id:result.workflow_run_id};
 }
 for(let n=0;n<48;n++){
  const current=await api(parent+'/actions/runs/'+run.id);
  requireThat(current.head_sha===revision&&current.head_branch===branch&&current.event==='workflow_dispatch','The check targets another revision');
  if(current.status==='completed'){
   requireThat(current.conclusion==='success','Checks did not pass. Fix the fork or rerun '+current.html_url);
   const jobs=await api(parent+'/actions/runs/'+current.id+'/jobs');
   if(jobs.total_count===1&&jobs.jobs[0]?.status==='completed'&&jobs.jobs[0]?.conclusion==='success')
    return {result:report(current,jobs.jobs[0],revision,branch),id:current.id};
   console.log('Waiting for the completed job record.');
  }
  await delay(10000)
 }
 throw Error('Tests still running. The next sync will check again.')
}

// GitHub omits workflow_dispatch runs from a PR's check rollup. Link the real
// check on this exact commit, without approving the duplicate bot-triggered run.
export function report(run,job,revision,branch){
 requireThat(run.head_sha===revision&&run.head_branch===branch&&run.event==='workflow_dispatch'&&
  run.path?.split('@')[0]==='.github/workflows/check.yml'&&run.conclusion==='success'&&
  job?.head_sha===revision&&job.run_id===run.id&&job.name==='Build and test Foothold'&&
  job.conclusion===run.conclusion&&job.status==='completed'&&Number.isSafeInteger(job.id),
  'Missing verified game check: '+JSON.stringify([run.path,run.id,job?.id,job?.run_id,job?.head_sha,job?.name,job?.status,job?.conclusion]));
 const url='https://github.com/'+parent+'/actions/runs/'+run.id+'/job/'+job.id;
 return {state:job.conclusion,context:job.name,target_url:url,
  description:'Verified Game checks for '+revision.slice(0,12)+' (job '+job.id+')'}
}

function commit(tree,parents,message){
 return git(['-c','user.name=Foothold Sync','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com',
  'commit-tree',tree,...parents.flatMap(p=>['-p',p]),'-m',message])
}

export function passed(pr,check,runs,status){
 // GitHub labels the PR unstable when the redundant pull_request trigger
 // awaits permission. Never rely on that label as proof the build passed.
 if(!pr.mergeable||!['clean','unstable'].includes(pr.mergeable_state))return false;
 return status.state==='success'&&status.sha===pr.head.sha&&
  status.statuses.some(s=>s.state==='success'&&s.context===check.context&&s.target_url===check.target_url)&&
  runs.total_count===runs.check_runs.length&&runs.check_runs.length>0&&
  runs.check_runs.every(j=>j.head_sha===pr.head.sha&&j.status==='completed'&&j.conclusion==='success')&&
  runs.check_runs.some(j=>j.app?.id===15368&&j.name===check.context&&check.target_url.endsWith('/job/'+j.id))
}

export async function sync(){
 requireThat(process.env.GH_TOKEN&&process.env.GITHUB_REPOSITORY===parent&&process.env.GITHUB_REF==='refs/heads/main','Run from the parent main workflow');
 const {base,source:observed}=await heads();
 console.log('Parent '+base+' / Jason '+observed);
 const verify=process.env.VERIFY==='true';
 let source=observed;
 requireThat(git(['rev-parse','HEAD'])===base,'Parent changed. Retry on current main.');
 if(verify){
  // A one-time onboarding check uses only a fixed documentation change.
  const guide=readFileSync('CONTRIBUTING.md','utf8');
  if(guide.includes('### Confirm a synced release'))return console.log('Guide already merged.');
  if(!guide.includes('## Automatic releases from Jason'))appendFileSync('CONTRIBUTING.md','\n'+readFileSync('.github/sync-guide.md','utf8'));
  appendFileSync('CONTRIBUTING.md','\n### Confirm a synced release\n\nOpen **Actions → Foothold releases → Verify merged sync and publish**. A published game shows the merge commit in the run summary. Documentation-only updates leave the live version unchanged. If GitHub also shows a duplicate pull request check waiting for approval, use the linked Game checks job on the exact revision to see its result.\n');
  git(['add','--','CONTRIBUTING.md']);
  source=commit(git(['write-tree']),[base],'Document automatic game releases');
 }else{
  if(base===source)return console.log('Already synchronized.');
  const compare=await api(parent+'/compare/'+base+'...jasonjbg22:'+source+'?per_page=1');
  if(compare.ahead_by===0)return console.log('Already included.');
  requireThat(compare.ahead_by>0,'Unexpected comparison');
  if(git(['rev-parse','--is-shallow-repository'])==='true')
   git(['fetch','--no-tags','--unshallow',mainUrl,'refs/heads/main']);
  git(['fetch','--no-tags',forkUrl,'refs/heads/main']);
  requireThat(git(['rev-parse','FETCH_HEAD'])===source,'Fork moved during fetch');
 }
 const plan=candidate(base,source);
 if(!plan)return console.log('No game changes to publish.');
 const {tree,branch}=plan;
 const ref=parent+'/git/ref/heads/'+branch;
 const exists=await api(ref,'GET',null,true);
 let revision=exists?.object?.sha;
 if(exists){
  requireThat(sha(revision),'Missing candidate');
  const commit=await api(parent+'/git/commits/'+revision);
  requireThat(commit.tree.sha===tree&&commit.parents.map(p=>p.sha).join(' ')===base+' '+source,'Unexpected candidate contents');
 }else{
  revision=commit(tree,[base,source],verify?'Verify tested sync with the publishing guide':'Integrate Jason main '+source);
  requireThat(sha(revision),'Failed to stage game changes');
  const auth=Buffer.from('x-access-token:'+process.env.GH_TOKEN).toString('base64');
  git(['push',mainUrl,revision+':refs/heads/'+branch],{
   GIT_CONFIG_COUNT:'1',GIT_CONFIG_KEY_0:'http.https://github.com/.extraheader',GIT_CONFIG_VALUE_0:'Authorization: Basic '+auth})
 }
 console.log('Testing combined revision '+revision);
 const {result:check}=await checked(branch,revision);
 const fresh=await heads();
 if(fresh.base!==base||(!verify&&fresh.source!==source))return console.log('New commits available. Waiting for the next sync.');
 const pulls=await api(parent+'/pulls?state=all&base=main&head=jaredjlg2:'+branch);
 let pr=pulls[0];
 if(!pr)pr=await api(parent+'/pulls','POST',{base:'main',head:branch,
  title:verify?'Document and verify automatic Foothold releases':'Sync Jason main '+source.slice(0,10),
  body:verify?'Test the automatic merge with a documentation change only.':'Automated game update from jasonjbg22/Foothold@'+source+'. The combined revision passed Game checks.'});
 const author=41898282;
 const expected={base,branch,revision,author};
 checkPull(pr,expected);
 await api(parent+'/statuses/'+revision,'POST',check);
 for(let n=0;n<16;n++){
  const latest=await api(parent+'/pulls/'+pr.number);
  checkPull(latest,expected);
  if(['clean','unstable'].includes(latest.mergeable_state)){
   const url=parent+'/commits/'+revision;
   const [runs,status]=await Promise.all([api(url+'/check-runs'),api(url+'/status')]);
   if(passed(latest,check,runs,status))break
  }
  requireThat(latest.mergeable!==false&&n<15,'GitHub requires attention on '+pr.html_url);
  await delay(4000)
 }
 const now=await heads();
 requireThat(now.base===base&&(verify||now.source===source),'Branch moved before merge. Retry at new tip.');
 const result=await api(parent+'/pulls/'+pr.number+'/merge','PUT',{sha:revision,merge_method:'merge'});
 requireThat(result.merged&&sha(result.sha),'GitHub did not merge the tested version');
 console.log('Merged '+pr.html_url+' at '+result.sha);
 // GitHub suppresses push and workflow_run events originating from an Actions token.
 // Explicitly dispatch both steps. The release workflow authenticates the run again.
 if((await heads()).base!==result.sha)return console.log('Newer main already exists.');
 const tested=await checked('main',result.sha);
 if((await heads()).base!==result.sha)return console.log('Newer main already exists.');
 await api(parent+'/actions/workflows/release.yml/dispatches','POST',{ref:'main',inputs:{sync_run:String(tested.id)}});
 console.log('Requested release verification for tested merge '+result.sha);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 sync().catch(error=>{console.error(error.message);process.exitCode=1})
}
