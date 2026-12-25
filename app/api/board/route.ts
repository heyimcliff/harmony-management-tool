import {env} from 'cloudflare:workers'
import {workspace} from '../../model'
import {initial} from '../../seed'
export const dynamic='force-dynamic'
const send=(x:unknown,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private, no-store'}})
function identity(r:Request){
 return r.headers.get("oai-authenticated-user-id") || (process.env.NODE_ENV==='development'&&['127.0.0.1','localhost'].includes(new URL(r.url).hostname)?'preview':null)
}
export async function GET(r:Request){
 const user=identity(r)
 if(!user)return send({},401)
 const load=()=>env.DB.prepare('SELECT revision,payload FROM workspace WHERE owner_id=?').bind(user).first<{revision:number,payload:string}>()
 let data=await load()
 if(!data){
 await env.DB.prepare('INSERT OR IGNORE INTO workspace(owner_id,revision,payload) VALUES (?,1,?)').bind(user,JSON.stringify([initial])).run()
 data=await load()
 }
 if(!data)return send({},503)
 return send({rev:data.revision,projects:JSON.parse(data.payload)})
}
export async function PUT(r:Request){
 const user=identity(r)
 if(!user)return send({},401)
 if(r.headers.get('X-Ruang')!=='1'||(r.headers.has('origin')&&new URL(r.headers.get('origin')!).host!==new URL(r.url).host)) return send({},403)
 const v=await r.json() as {rev:number,projects:unknown}
 const p=workspace.safeParse(v.projects)
 if(!p.success||!Number.isSafeInteger(v.rev))return send({},422)
 const body=JSON.stringify(p.data)
 if(new TextEncoder().encode(body).length>1500000)return send({},413)
 const result=await env.DB.prepare("UPDATE workspace SET revision=revision+1,payload=? WHERE owner_id=? AND revision=?").bind(body,user,v.rev).run()
 return result.meta.changes===1?send({rev:v.rev+1}):send({},409)
}
