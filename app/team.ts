import {z} from 'zod'
import {applyPlan,planningSchema} from './planning'
import {prepareTeam} from './starterPlan'
import {initial} from './seed'
import {workspaceAccess} from './access'
import {type Project, taskSchema,projectSchema} from './model'

// Sites enforces the invitation list. Only use on an invitation-only Site.
// Never select or copy a visitor's private workspace into the shared project.
const send=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
const change=z.union([
 z.object({base:taskSchema.nullable(),task:taskSchema}).strict(),
 z.object({planning:planningSchema,rev:z.number().positive().int()}).strict()
])
const read=(db:D1Database)=>db.prepare("SELECT revision,payload FROM team_board WHERE project_key='IKTB'").first<{revision:number,payload:string}>()
const snapshot=(row:{revision:number,payload:string})=>({rev:row.revision,project:prepareTeam(JSON.parse(row.payload) as Project)})

export async function exportTeam(env:Cloudflare.Env, request:Request){
 const access=await workspaceAccess(env,request)
 if(!access)return send({},401)
 if(!access.canManageProjects)return send({},403)
 const row=await read(env.DB)
 if(!row)return send({},404)
 const {project}=snapshot(row)
 const file=send({format:'ruang-1',project})
 file.headers.set('Content-Disposition',`attachment; filename="IKTB-${new Date().toISOString().slice(0,10)}.json"`)
 return file
}

export async function readTeam(db:D1Database,r:Request){
 if(!r.headers.get('oai-authenticated-user-id'))return send({},401)
 let row=await read(db)
 if(!row){
  await db.prepare("INSERT OR IGNORE INTO team_board(project_key,revision,payload) VALUES ('IKTB',1,?)").bind(JSON.stringify(prepareTeam(initial))).run()
  row=await read(db)
 }
 if(!row)return send({},503)
 // Persist the upgrade with a revision guard so an open tab never overwrites edits.
 if(!JSON.parse(row.payload).blockerVersion){
  const next=snapshot(row)
  const saved=await db.prepare("UPDATE team_board SET revision=revision+1,payload=? WHERE project_key='IKTB' AND revision=?").bind(JSON.stringify(next.project),row.revision).run()
  if(saved.meta.changes===1)return send({...next,rev:row.revision+1})
  row=await read(db)
  if(!row)return send({},503)
 }
 if(String(row.revision)===new URL(r.url).searchParams.get('rev'))return send({rev:row.revision})
 return send(snapshot(row))
}

export async function writeTeam(db:D1Database,r:Request){
 if(!r.headers.get('oai-authenticated-user-id'))return send({},401)
 if(r.headers.get('X-Ruang')!=='1'||(r.headers.has('origin')&&r.headers.get('origin')!==new URL(r.url).origin))return send({},403)
 const input=change.safeParse(await r.json().catch(()=>null))
 if(!input.success)return send({},422)
 if('planning' in input.data){
  const row=await read(db)
  if(!row||row.revision!==input.data.rev)return send({conflict:true},409)
  const {rev,project}=snapshot(row)
  let next:Project
  try{next=applyPlan(project,input.data.planning)}catch{return send({},422)}
  const payload=JSON.stringify(next)
  if(new TextEncoder().encode(payload).length>1500000)return send({},413)
  const result=await db.prepare("UPDATE team_board SET revision=revision+1,payload=? WHERE project_key='IKTB' AND revision=?").bind(payload,rev).run()
  return result.meta.changes===1?send({rev:rev+1,project:next}):send({conflict:true},409)
 }
 const {base,task}=input.data
 if(base&&base.id!==task.id)return send({},422)
 for(let attempt=0;attempt<4;attempt++){
  const row=await read(db)
  if(!row)return send({},409)
  const {rev,project}=snapshot(row)
  if(base){
   const index=project.tasks.findIndex(t=>t.id===base.id)
   if(index<0||JSON.stringify(project.tasks[index])!==JSON.stringify(base))return send({conflict:true},409)
   project.tasks[index]=task
  }else{
   project.tasks.unshift({...task,id:project.next++})
  }
  const payload=JSON.stringify(project)
  if(new TextEncoder().encode(payload).length>1500000)return send({},413)
  if(!projectSchema.safeParse(project).success)return send({},409)
  const result=await db.prepare("UPDATE team_board SET revision=revision+1,payload=? WHERE project_key='IKTB' AND revision=?").bind(payload,rev).run()
  if(result.meta.changes===1)return send({rev:rev+1,project})
 }
 return send({},409)
}
