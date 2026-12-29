const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const three = path.join(__dirname, 'node_modules', 'three');
const bundler = require.resolve('rolldown');
const read = name => fs.readFileSync(path.resolve(__dirname,name), 'utf8');
(async()=>{
  const {rolldown}=await import(pathToFileURL(bundler).href);
  const bundle = await rolldown({
    input: path.resolve(__dirname, 'src/main.js'),
    plugins:[{
      name:'three-path',resolveId(id){
        if(id==='three') return path.join(three,'build/three.module.js');
        if(id==='three/addons/loaders/GLTFLoader.js') return path.join(three,'examples/jsm/loaders/GLTFLoader.js');
      }
    }]
  });
  const {output}=await bundle.generate({format:'iife', minify:true});
  await bundle.close();
  const js=output[0].code.replace(/<\/script/gi,'<\\/script');
  const assets={enamel:'data:image/png;base64,'+require('./packaging/enamel.cjs')().toString('base64')};
  for(const name of ['naiwa.glb','corridor.webp','booth.webp','dawn.webp']){
    const data=fs.readFileSync(path.join(__dirname,'assets',name)).toString('base64');
    assets[name.split('.')[0]]=name.endsWith('.glb')?data:'data:image/webp;base64,'+data;
  }
  const pack=read('src/screen.html')
   .replace('/*STYLES*/',()=>read('src/style.css')+'\n'+read('src/closing.css'))
   .replace('<!--LICENSE-->',()=>'<!-- Three.js\n'+read('THREE-LICENSE.txt')+'-->')
   .replace('/*BUNDLE*/',()=>js)
   .replace('/*ASSETS*/',()=>JSON.stringify(assets));
  fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
  fs.writeFileSync(path.join(__dirname,'dist','Hall04.html'),pack);
  if (process.argv.includes('--pages')) {
    const docs = path.join(__dirname,'docs');
    fs.mkdirSync(docs,{recursive:true});
    fs.writeFileSync(path.join(docs,'index.html'),pack);
    fs.writeFileSync(path.join(docs,'.nojekyll'),'');
    for (const file of ['LICENSE','NOTICE.txt','THREE-LICENSE.txt']) {
      fs.copyFileSync(path.join(__dirname,file),path.join(docs,file));
    }
  }
  console.log('Built dist/Hall04.html, '+(Buffer.byteLength(pack)/1048576).toFixed(2)+' MiB');
})().catch(err=>{console.error(err);process.exitCode=1;});
