import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {api,dispatch,validEndpoint,nextCheck,deliver} from './worker.mjs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('schema.sql','utf8'))
const env={LIMIT:{limit:()=>({success:true})},DB:{prepare(sql){
 const stmt=db.prepare(sql)
 return {bind:(...args)=>({run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})}),all:()=>({results:stmt.all()})}
}}}
const ward='13',lang='ml',topics=['housing']
const key=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])
const p256dh=Buffer.from(await crypto.subtle.exportKey('raw',key.publicKey)).toString('base64url')
const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/sample-token',keys:{auth:Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url'),p256dh}}
const params={ward,lang,topics,subscription}
const now=Date.now(),stamp=new Date(now).toISOString()
const d={wards:JSON.parse(readFileSync('../docs/data/wards.json')),status:{checks:{},watch:{x:{checked:stamp,items:[]}}}}
const add=(id,name,topic='housing')=>d.status.watch.x.items.push({first_seen:stamp,name,topic,id})
add('a','Old housing notice')
let status=201
const calls=[]
const sender=async(e,sub,l,n)=>{calls.push([l,n]);return status}
const call=async(path,body=params,origin='https://anasvakyathodi.github.io')=>(await api(new Request('https://local.test/'+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}),env,async()=>d,sender)).status
for(const url of ['http://fcm.googleapis.com/fcm/send/a','https://fcm.googleapis.com.invalid/fcm/send/x','https://web.push.apple.com@invalid.com/abcdefg','https://example.com','https://fcm.googleapis.com/'])assert.equal(validEndpoint(url),false)
assert.equal(await call('save',params,'https://invalid.example'),403)
assert.equal(await call('save',{...params,ward:'24'}),400)
assert.equal(await call('save',{...params,topics:['bogus']}),400)
assert.equal(await call('save'),204)
assert.equal(await call('save'),204)
const count=()=>db.prepare('select count(*) n from alerts').get().n
assert.equal(count(),1)
assert.equal(await call('test'),204)
const tick=()=>{db.exec('UPDATE alerts SET due=0');return dispatch(env,now,async()=>d,sender)}
await tick()
add('b','Ward 7 housing notice');add('c','Ward 13 scholarship','study')
await tick()
assert.deepEqual(calls,[['ml',0]])
add('d','Ward 13 house');add('e','All residents')
await tick();await tick()
assert.deepEqual(calls,[['ml',0],['ml',2]])
assert.equal(await call('save',{...params,ward:'7',lang:'en'}),204)
status=503
await tick()
assert.equal(db.prepare('SELECT failures FROM alerts').get().failures,1)
status=201
await tick()
assert.deepEqual(calls.at(-1),['en',1])
assert.equal(await call('remove'),204)
assert.equal(count(),0)
assert.equal(await call('test'),404)
await call('save')
add('f','Valiyad')
status=410
await tick()
assert.equal(count(),0)
assert.ok(nextCheck(now)>now)
const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
const vapid=await crypto.subtle.exportKey('jwk',pair.privateKey)
const appKey=Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url')
assert.equal(await deliver({VAPID_PRIVATE_KEY:vapid.d},subscription,'ml',2,async(url,init)=>{
 assert.equal(init.headers['content-encoding'],'aes128gcm')
 assert.ok(init.headers.authorization.startsWith('vapid '))
 assert.equal(init.redirect,'manual')
 assert.ok(init.body.length>100)
 return {status:201}
},appKey),201)
console.log('Real SQLite, filter matching, preferences, deduplication, retry, expiry, consent boundaries, unsubscribe and encrypted payload passed')
