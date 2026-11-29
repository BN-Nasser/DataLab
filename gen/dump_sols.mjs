import fs from 'fs';
const m=await import('/downloads/app/www/js/lessons_gai.js');
const new_=new Set(JSON.parse(fs.readFileSync('/tmp/newsteps.json','utf8')));
const out={};
for(const l of m.LESSONS_GAI){ if(new_.has(l.step)) out[l.step]=l.ex.map(e=>e.sol||e.solution); }
fs.writeFileSync('/tmp/gap_sols.json',JSON.stringify(out));console.log(Object.keys(out).length);
