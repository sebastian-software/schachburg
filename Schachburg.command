#!/bin/zsh
cd "$(dirname "$0")/dist" || exit 1
export PATH="/opt/homebrew/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
node --input-type=module <<'JS'
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {execFile} from 'node:child_process'
const mime={'.bin':'application/octet-stream','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ogg':'audio/ogg','.webmanifest':'application/manifest+json','.gz':'application/gzip','.nnue':'application/octet-stream','.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.txt':'text/plain'}
const server=createServer(async(req,res)=>{
const path=req.url.split('?')[0].replace(/^\/$/,'/index.html')
const type=mime[extname(path)]
if(type&&/^\/(assets\/)?[a-zA-Z0-9._-]+$/.test(path)){
try{const data=await readFile('.'+path);res.setHeader('content-type',type);res.setHeader('accept-ranges','bytes')
// Safari asks for byte ranges before it plays audio.
const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range??'')
if(range&&(range[1]||range[2])){const size=data.length,start=range[1]?+range[1]:Math.max(0,size-range[2]),end=range[1]&&range[2]?Math.min(size-1,+range[2]):size-1
if(start>end){res.writeHead(416,{'content-range':'bytes */'+size}).end();return}
res.writeHead(206,{'content-range':`bytes ${start}-${end}/${size}`});res.end(data.subarray(start,end+1));return}
res.end(data);return}catch{}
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
