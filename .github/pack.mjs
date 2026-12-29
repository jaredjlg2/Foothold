// Use the trusted builder and dependencies. Only copy game inputs from the selected revision.
// No branch scripts, GitHub configuration, or Wrangler settings cross into the deploy job.
import {mkdir,copyFile,readdir,lstat,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {build} from 'esbuild';
const [src,dest,sha]=process.argv.slice(2);
if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Missing revision');
await mkdir(dest+'/assets',{recursive:true});
async function inputs(dir,pattern){
 const root=src+dir;
 if(!(await lstat(root)).isDirectory())throw Error('Expected game directory');
 for(const name of await readdir(root)){
  if(!pattern.test(name))continue;
  if(!(await lstat(root+'/'+name)).isFile())throw Error('Non-file game input');
  await copyFile(root+'/'+name,dest+dir+'/'+name)
 }
}
await inputs('',/^(?:[\w.-]+\.js|index\.html|style\.css)$/);
await inputs('/assets',/^(?:[\w.-]+\.(?:glb|webp|wav)|catalog\.json)$/);
await copyFile('build.mjs',dest+'/build.mjs');
await mkdir(dest+'/node_modules/three',{recursive:true});
await copyFile('node_modules/three/LICENSE',dest+'/node_modules/three/LICENSE');
execFileSync(process.execPath,['build.mjs'],{cwd:dest,stdio:'inherit'});
await build({absWorkingDir:resolve(dest),entryPoints:['worker.js'],bundle:true,
 outfile:'work/server/worker.mjs',platform:'neutral',format:'esm',target:'es2022',external:['cloudflare:workers']});
await writeFile(dest+'/work/site/revision.json',JSON.stringify({sha})+'\n');
