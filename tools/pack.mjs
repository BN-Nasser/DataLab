// Usage: node tools/pack.mjs sign pack.json out.datalabpack   (signs with keys/pack-signing-private.jwk)
import fs from 'node:fs';
import { signPack, validatePack } from '../www/js/packs.js';
const [cmd, inp, out] = process.argv.slice(2);
if (cmd !== 'sign') { console.log('usage: node tools/pack.mjs sign <pack.json> <out.datalabpack>'); process.exit(1); }
const text = fs.readFileSync(inp, 'utf8'); validatePack(JSON.parse(text), '99.0.0');
const priv = JSON.parse(fs.readFileSync(process.env.PACK_KEY || '/downloads/app/keys/pack-signing-private.jwk', 'utf8'));
const sig = await signPack(text, priv);
fs.writeFileSync(out, JSON.stringify({ format: 'datalab-pack-file', pack: text, sig }));
console.log('signed', out);
