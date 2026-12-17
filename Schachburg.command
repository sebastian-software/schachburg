#!/bin/zsh
cd "$(dirname "$0")/dist" || exit 1
export PATH="/opt/homebrew/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
node --input-type=module <<'JS'
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {execFile} from 'node:child_process'
const mime={'.bin':'application/octet-stream','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json','.gz':'application/gzip','.nnue':'application/octet-stream','.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.txt':'text/plain'}
const server=createServer(async(req,res)=>{
const path=req.url.split('?')[0].replace(/^\/$/,'/index.html')
const type=mime[extname(path)]
if(type&&/^\/(assets\/)?[a-zA-Z0-9._-]+$/.test(path)){
try{const data=await readFile('.'+path);res.setHeader('content-type',type);res.end(data);return}catch{}
}
res.writeHead(404).end()
})
server.listen(4184,'0.0.0.0',()=>{
const port=server.address().port
for(const i of Object.values(networkInterfaces()).flat())if(i.family==='IPv4')console.log(i.internal?'Mac':'iPhone', 'http://'+i.address+':'+port)
console.log('Zum Beenden Ctrl+C drücken.')
execFile('open',['http://127.0.0.1:'+port])
})
JS
