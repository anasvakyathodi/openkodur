// Run once, piped directly into wrangler secret put. Rotating requires resubscription.
import {writeFileSync} from 'node:fs'
if(process.stdout.isTTY)throw Error('Pipe directly to a secret manager')
const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
const key=Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url')
writeFileSync('../docs/push-key.mjs',"export const publicKey='"+key+"'\n",{flag:'wx'})
process.stdout.write((await crypto.subtle.exportKey('jwk',pair.privateKey)).d)
