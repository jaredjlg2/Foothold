import {build} from 'esbuild';
import {readFile,writeFile,readdir,mkdir,copyFile} from 'node:fs/promises';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const {outputFiles}=await build({entryPoints:['main.js'],bundle:true,minify:true,write:false,target:'es2021',format:'iife',legalComments:'none'});
let css=await read('style.css');
const equipment=(await readFile('commander/equipment.webp')).toString('base64');
css+='\n'+(await read('commander/dock.css')).replace('equipment.webp','data:image/webp;base64,'+equipment);
let cargo={};for(let file of await readdir('assets'))if(/\.(glb|webp|wav)$/.test(file))cargo[file]=(await readFile('assets/'+file)).toString('base64');
const {sources,textures}=JSON.parse(await read('assets/catalog.json'));
const list=Object.values(sources);
const adapted='For Foothold these models were scaled, reoriented, repacked and texture-compressed. Additional changes include posed arms, crouching and crawling poses, animated strides, first-person sight adjustments, weapon attachments, reduced tank meshes, separated turrets and barrels, field equipment and uniform variants, face shading, distance-based geometry, and revised materials and markings.';
const people=list.map(o=>[o.title,o.source,o.author.split(' (')[0],o.author.match(/https:[^)]+/)[0]]);
const refs=[
 ['Creative Commons Attribution 4.0','https://creativecommons.org/licenses/by/4.0/'],
 ['Objaverse','https://huggingface.co/datasets/allenai/objaverse'],
 ['ODC Attribution 1.0','https://opendatacommons.org/licenses/by/1-0/'],
 ['Poly Haven CC0','https://polyhaven.com/license']
];
const assets=Object.values(textures).map(n=>[n,'https://polyhaven.com/a/'+n]);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function credits(md){
 const link=([text,url])=>md?'['+text+']('+url+')':'<a href="'+url+'" target="_blank" rel="noopener">'+esc(text)+'</a>';
 const [cc,library,odc,ph]=refs.map(link);
 const rows=people.map(([t,url,a,p])=>link([t,url])+' by '+link([a,p]));
 const lines=['3D models under '+cc+'. Retrieved via '+library+' under '+odc+'.',adapted,md?rows.map(r=>'- '+r).join('\n'):'<ul>'+rows.map(r=>'<li>'+r+'</li>').join('')+'</ul>',
 'Surface textures and normal maps from '+ph+'. Adapted for real-time rendering.',assets.map(link).join(' · '),
 'Combat audio generated for Foothold with OpenAI Sound. The original effects reels were trimmed, normalized, converted to mono and split into 24 game cues. Foothold layers them with distance filtering, stereo positioning and synthesized accents.',
 'Rendered with Three.js under the MIT License. See the embedded notice in Foothold.html.'];
 return lines.join(md?'\n\n':'<br><br>')
}
await writeFile('CREDITS.md','# Foothold • Val de Saire\n\n'+credits(true)+'\n');
let html=(await read('index.html')).replace('<!-- CREDITS -->',()=>credits(false)).replace('/* SHEET */',()=>css).replace('/* SCRIPT */',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
let web=html;
html=html.replace('<script>',()=>'<script type="application/json" id="cargo">'+JSON.stringify(cargo)+'</script><script>');
const license=await read('node_modules/three/LICENSE');
await writeFile('Foothold.html',html+'\n<!-- Three.js\n'+license+'\n-->\n');
console.log('Built offline Foothold.html');
await mkdir('work/site/assets',{recursive:true});
const manifest={};
for(let file of Object.keys(cargo)){
 manifest[file]=null;
 await copyFile('assets/'+file,'work/site/assets/'+file)
}
web=web.replace('<script>',()=>'<script type="application/json" id="cargo">'+JSON.stringify(manifest)+'</script><script>');
await writeFile('work/site/index.html',web+'\n<!-- Three.js\n'+license+'\n-->\n');
await writeFile('work/site/_headers','/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  X-Robots-Tag: noindex\n/\n  Cache-Control: no-cache\n');
console.log('Built Cloudflare site with '+Object.keys(manifest).length+' assets');
