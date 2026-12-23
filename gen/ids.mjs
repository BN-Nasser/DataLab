const {TEMPLATES}=await import('/downloads/app/www/js/templates.js');
const want=process.argv.slice(2);
for(const t of TEMPLATES) if(want.includes(t.id)) for(const m of t.modules) for(const s of m.steps) console.log(s.id,'|',s.title);
