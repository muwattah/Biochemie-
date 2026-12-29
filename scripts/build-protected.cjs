/*
 * Build a password-encrypted static course package.
 * Usage: ATLAS_BUILD_CODE=<shared code> node scripts/build-protected.cjs /private/course/source /path/to/protected-course.json
 * Never commit the clear source directory or the build code.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {randomBytes,pbkdf2Sync,createCipheriv}=require('node:crypto');
const sourceDir=process.argv[2],output=process.argv[3];
const code=process.env.ATLAS_BUILD_CODE;
if(!sourceDir||!output||!code||code.length>128)throw new Error('Provide source directory, destination and ATLAS_BUILD_CODE securely in the environment.');
const names=['course.js','anchors.js','app.js'];
const clear=Buffer.from(JSON.stringify({version:2,scripts:names.map(name=>({name,source:fs.readFileSync(path.join(sourceDir,name),'utf8')}))}),'utf8');
const salt=randomBytes(32),iv=randomBytes(12),iterations=1200000;
const key=pbkdf2Sync(code,salt,iterations,32,'sha256');
const aad='BiochemieAtlas:2026-2027:protected:v2';
const cipher=createCipheriv('aes-256-gcm',key,iv,{authTagLength:16});
cipher.setAAD(Buffer.from(aad));
const ciphertext=Buffer.concat([cipher.update(clear),cipher.final(),cipher.getAuthTag()]);
const manifest={version:2,algorithm:'AES-256-GCM',kdf:'PBKDF2-SHA-256',iterations,salt:salt.toString('base64'),iv:iv.toString('base64'),ciphertext:ciphertext.toString('base64')};
fs.writeFileSync(output,JSON.stringify(manifest)+'\n');
key.fill(0);clear.fill(0);
console.log('Encrypted '+names.length+' files; payload '+ciphertext.length+' bytes.');
