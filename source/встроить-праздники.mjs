import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),file=path.resolve(dir,"Ночная-смена.html");
let html=fs.readFileSync(file,'utf8');
const core=fs.readFileSync(path.join(dir,'праздники/сезонные-праздники.js'),'utf8'),rooms=fs.readFileSync(path.join(dir,'праздники/праздники-всех-игр.js'),'utf8');
html=html.replace(/(<script data-mark-holidays-core[^>]*>)[\s\S]*?<\/script>/,(_,tag)=>tag+'\n'+core+'\n</script>');
html=html.replace(/(<script data-mark-all-holidays[^>]*>)[\s\S]*?<\/script>/,(_,tag)=>tag+'\n'+rooms+'\n</script>');
fs.writeFileSync(file,html);console.log('Праздничные модули встроены:',file);
