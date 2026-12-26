import {env} from 'cloudflare:workers'
import {workspace} from '../../model'

import {privateResponse as send, workspaceAccess} from '../../access'

export const dynamic='force-dynamic'
export async function GET(r:Request){
 const access=await workspaceAccess(env,r)
 if(!access)return send({},401)
 if(!access.canManageProjects)return send({},403)
 const {user}=access
 const load=()=>env.DB.prepare('SELECT revision,payload FROM workspace WHERE owner_id=?').bind(user).first<{revision:number,payload:string}>()
 let data=await load()
 if(!data){
 await env.DB.prepare('INSERT OR IGNORE INTO workspace(owner_id,revision,payload) VALUES (?,1,?)').bind(user,JSON.stringify([])).run()
 data=await load()
 }
 if(!data)return send({},503)
 return send({rev:data.revision,projects:JSON.parse(data.payload)})
}
export async function PUT(r:Request){
 const access=await workspaceAccess(env,r)
 if(!access)return send({},401)
 if(!access.canManageProjects)return send({},403)
 const {user}=access
 if(r.headers.get('X-Ruang')!=='1'||(r.headers.has('origin')&&new URL(r.headers.get('origin')!).host!==new URL(r.url).host)) return send({},403)
 const v=await r.json() as {rev:number,projects:unknown}
 const p=workspace.safeParse(v.projects)
 if(!p.success||!Number.isSafeInteger(v.rev))return send({},422)
 const body=JSON.stringify(p.data)
 if(new TextEncoder().encode(body).length>1500000)return send({},413)
 const result=await env.DB.prepare("UPDATE workspace SET revision=revision+1,payload=? WHERE owner_id=? AND revision=?").bind(body,user,v.rev).run()
 return result.meta.changes===1?send({rev:v.rev+1}):send({},409)
}
