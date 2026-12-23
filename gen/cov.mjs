import fs from 'fs';
const d='/downloads/app/www/js/';
const src=fs.readdirSync(d).filter(f=>/^lessons_/.test(f)).map(f=>fs.readFileSync(d+f,'utf8')).join('\n');
const dk=fs.readFileSync(d+'dockersim.js','utf8');
const {TEMPLATES}=await import(d+'templates.js');
for(const t of TEMPLATES){let tot=0,cov=0,miss=[];
 for(const m of t.modules)for(const s of m.steps){tot++;const has=src.includes(`"${s.id}"`)||src.includes(`'${s.id}'`)||src.includes(s.id+'#');if(has)cov++;else miss.push(s.title);}
 console.log(`\n## ${t.name}: ${cov}/${tot} steps have a lesson\n  MISSING: ${miss.join(' | ')}`);}
