import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const file=fileURLToPath(new URL('../Ночная-смена.html',import.meta.url));
let html=readFileSync(file,'utf8');
const code='/* NIGHT_FILM_BEGIN */\nconst NIGHT_FILM_STORY = '+readFileSync(new URL('./голоса.json',import.meta.url),'utf8')+';\n'+readFileSync(new URL('./мультик.js',import.meta.url),'utf8')+'\n/* NIGHT_FILM_END */';
if(html.includes('/* NIGHT_FILM_BEGIN */'))html=html.replace(/\/\* NIGHT_FILM_BEGIN \*\/[\s\S]*?\/\* NIGHT_FILM_END \*\//,()=>code);
else html=html.replace('window.__dbg = {',()=>code+'\n\nwindow.__dbg = {');
html=html.replace('  рисоватьКадр();\n}', '  if (window.NightFilm?.active) window.NightFilm.render(elapsed);\n  else рисоватьКадр();\n}');
writeFileSync(file,html);console.log('Мультик встроен');
