// Loopback only. Serves the public documents and the same handler as the Worker.
import {Readable} from 'node:stream'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import worker from './worker.mjs'
import {names} from './docs/engine.mjs'
const port=Number(process.env.OPENKODUR_PORT||8345)
const host='127.0.0.1:'+port,base='http://'+host
const types={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.geojson':'application/geo+json','.txt':'text/plain','.csv':'text/csv'}
const read=path=>readFile(new URL('./docs/'+path,import.meta.url))
let times=[]
const env={GROQ_API_KEY:process.env.GROQ_API_KEY,NVIDIA_API_KEY:process.env.NVIDIA_API_KEY,AI_LIMIT:{limit(){times=times.filter(x=>Date.now()-x<60000);return {success:times.push(Date.now())<=8}}},
 async localLoad(){return Object.fromEntries(await Promise.all(names.map(async n=>[n,JSON.parse(await read('data/'+n+'.json'))])))}}
createServer(async(req,res)=>{
 try{
  if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==base)throw Error()
  const path=new URL(req.url,base).pathname
  if(['/ask','/mcp'].includes(path)){
   if(req.method!=='POST'||+req.headers['content-length']>32768)throw Error()
   const ctrl=new AbortController()
   res.once('close',()=>ctrl.abort())
   const request=new Request(base+path,{signal:ctrl.signal,method:'POST',headers:req.headers,body:req,duplex:'half'})
   const response=await worker.fetch(request,env)
   res.writeHead(response.status,Object.fromEntries(response.headers))
   if(!response.body)return res.end()
   const stream=Readable.fromWeb(response.body)
   res.once('close',()=>stream.destroy())
   stream.on('error',()=>res.destroy()).pipe(res)
   return
  }
  const file=path==='/'?'index.html':path.substring(1)
  if(!/^[a-zA-Z0-9_.\/-]+$/.test(file)||file.includes('..'))throw Error()
  let body=await read(file)
  if(file==='index.html')body=body.toString().replace('https://openkodur-mcp.openkodur.workers.dev/ask','/ask')
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'})
  res.end(body)
 }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1')
