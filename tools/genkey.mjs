import fs from 'node:fs';
const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const priv = await crypto.subtle.exportKey('jwk', kp.privateKey), pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
fs.writeFileSync('/downloads/app/keys/pack-signing-private.jwk', JSON.stringify(priv));
fs.writeFileSync('/downloads/app/www/js/packkey.js', 'export const PACK_PUBLIC_KEY = ' + JSON.stringify({ kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y, ext: true, key_ops: ['verify'] }) + ';\n');
console.log('ok');
