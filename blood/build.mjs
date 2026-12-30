import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
mkdirSync('../work',{recursive:true});
execFileSync('blood',['build','battle','--target','wasm32-unknown-unknown','--emit','cdylib','--opt','1','-o','../work/battle.wasm'],{stdio:'inherit'});
const bytes=readFileSync('../work/battle.wasm');
writeFileSync('../battle-wasm.js',"// Generated from blood/lib.blood by node blood/build.mjs\nexport default '"+bytes.toString('base64')+"';\n");
