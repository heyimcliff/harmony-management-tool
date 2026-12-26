import {z} from 'zod'
import {applySprint,sprintOperation,withoutTask} from './sprints'
import {applyPlan,planningSchema} from './planning'
import {prepareTeam} from './starterPlan'
import {initial} from './seed'
import {projectImportExportEnabled} from './features'
import {workspaceAccess} from './access'
import {type Project, taskSchema,projectSchema} from './model'

// Sites enforces the invitation list. Only use on an invitation-only Site.
// Never select or copy a visitor's private workspace into the shared project.
const send=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
const change=z.union([
 z.object({base:taskSchema.nullable(),task:taskSchema,remove:z.boolean().optional(),requestId:z.string().uuid().optional()}).strict(),
 z.object({sprint:sprintOperation,rev:z.number().positive().int()}).strict(),
 z.object({planning:planningSchema,rev:z.number().positive().int()}).strict()
])
const read=(db:D1Database)=>db.prepare("SELECT revision,payload FROM team_board WHERE project_key='IKTB'").first<{revision:number,payload:string}>()
const snapshot=(row:{revision:number,payload:string})=>({rev:row.revision,project:prepareTeam(JSON.parse(row.payload) as Project)})

export async function exportTeam(env:Cloudflare.Env, request:Request){
 if(!projectImportExportEnabled)return send({},404)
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

// Membership is decided from persisted sprint records, never from client claims.
const externalBlocker='Dependency outside shared sprints'
function viewFor(project:Project,owner:boolean):Project{
 if(owner)return project
 const sprints=project.sprints?.filter(s=>s.shared)??[]
 const shared=new Set(sprints.map(s=>s.id))
 const visible=project.tasks.filter(t=>t.sprintId&&shared.has(t.sprintId))
 const ids=new Set(visible.map(t=>t.id))
 const tasks=visible.map(({epicId,milestoneId,...t})=>{
  if(t.blockedBy?.taskId&&!ids.has(t.blockedBy.taskId))return {...t,blockedBy:{reason:externalBlocker}}
  return t
 })
 return {name:project.name,key:project.key,next:Math.max(0,...ids)+1,tasks,sprints}
}
const reply=(row:{revision:number,payload:string},owner:boolean)=>{
 const {rev,project}=snapshot(row)
 return send({rev,project:viewFor(project,owner)})
}

export async function readTeam(env:Cloudflare.Env,r:Request){
 const access=await workspaceAccess(env,r)
 if(!access)return send({},401)
 const db=env.DB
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
  if(saved.meta.changes===1)return reply({revision:row.revision+1,payload:JSON.stringify(next.project)},access.canManageProjects)
  row=await read(db)
  if(!row)return send({},503)
 }
 if(String(row.revision)===new URL(r.url).searchParams.get('rev'))return send({rev:row.revision})
 return reply(row,access.canManageProjects)
}

async function draftHash(task:Project['tasks'][number]){
 const bytes=new TextEncoder().encode(JSON.stringify(task))
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')
}

export async function writeTeam(env:Cloudflare.Env,r:Request){
 const access=await workspaceAccess(env,r)
 if(!access)return send({},401)
 const owner=access.canManageProjects,db=env.DB
 if(r.headers.get('X-Ruang')!=='1'||(r.headers.has('origin')&&r.headers.get('origin')!==new URL(r.url).origin))return send({},403)
 const input=change.safeParse(await r.json().catch(()=>null))
 if(!input.success)return send({},422)
 if('planning' in input.data||'sprint' in input.data){
  if(!owner)return send({},403)
  const row=await read(db)
  if(!row||row.revision!==input.data.rev)return send({conflict:true},409)
  const {rev,project}=snapshot(row)
  let next:Project
  try{next='planning' in input.data?applyPlan(project,input.data.planning):applySprint(project,input.data.sprint)}catch{return send({},422)}
  const payload=JSON.stringify(next)
  if(new TextEncoder().encode(payload).length>1500000)return send({},413)
  const result=await db.prepare("UPDATE team_board SET revision=revision+1,payload=? WHERE project_key='IKTB' AND revision=?").bind(payload,rev).run()
  return result.meta.changes===1?send({rev:rev+1,project:next}):send({conflict:true},409)
 }
 const {base,task,remove,requestId}=input.data
 if(requestId&&(base||remove))return send({},422)
 if(remove&&!base)return send({},422)
 if(base&&base.id!==task.id)return send({},422)
 // Bind a retry to the original normalized draft, even if the saved task changes later.
 const hash=requestId?await draftHash(task):undefined
 for(let attempt=0;attempt<4;attempt++){
  if(requestId){
   const receipt=await db.prepare('SELECT request_hash FROM team_task_creates WHERE user_id=? AND request_id=?')
    .bind(access.user,requestId).first<{request_hash:string}>()
   if(receipt){
    if(receipt.request_hash!==hash)return send({alreadyCreated:true},409)
    const current=await read(db)
    return current?reply(current,owner):send({},409)
   }
  }
  const row=await read(db)
  if(!row)return send({},409)
  const {rev,project}=snapshot(row)
  const view=viewFor(project,owner)
  const visible=base&&view.tasks.find(t=>t.id===base.id)
  if(!owner){
   if(!task.sprintId||!view.sprints?.some(s=>s.id===task.sprintId)||task.epicId||task.milestoneId||
      (base&&(!visible||task.sprintId!==visible.sprintId))||
      (task.blockedBy?.taskId&&!view.tasks.some(t=>t.id===task.blockedBy?.taskId)))return send({},403)
  }
  if(base){
   if(!visible||JSON.stringify(visible)!==JSON.stringify(base))return send({conflict:true},409)
   const index=project.tasks.findIndex(t=>t.id===base.id)
   const previous=project.tasks[index]
   if(remove)project.tasks=withoutTask(project.tasks,base.id)
   else if(owner)project.tasks[index]=task
   else {
    const preserveHiddenLink=previous.blockedBy?.taskId&&!visible.blockedBy?.taskId&&task.blockedBy?.reason===externalBlocker&&!task.blockedBy.taskId
    project.tasks[index]={...task,epicId:previous.epicId,milestoneId:previous.milestoneId,blockedBy:preserveHiddenLink?previous.blockedBy:task.blockedBy}
   }
  }else{
   project.tasks.unshift({...task,id:project.next++})
  }
  const payload=JSON.stringify(project)
  if(new TextEncoder().encode(payload).length>1500000)return send({},413)
  if(!projectSchema.safeParse(project).success)return send({},409)
  if(requestId){
   // Both writes commit together. Only the request that reserved this revision can advance it.
   const [,updated]=await db.batch([
    db.prepare(`INSERT INTO team_task_creates (user_id,request_id,request_hash,created_revision)
     SELECT ?,?,?,revision+1 FROM team_board WHERE project_key='IKTB' AND revision=?
     ON CONFLICT(user_id,request_id) DO NOTHING`).bind(access.user,requestId,hash,rev),
    db.prepare(`UPDATE team_board SET revision=revision+1,payload=? WHERE project_key='IKTB' AND revision=?
     AND EXISTS (SELECT 1 FROM team_task_creates WHERE user_id=? AND request_id=? AND created_revision=team_board.revision+1)`)
     .bind(payload,rev,access.user,requestId)
   ])
   if(updated.meta.changes===1)return reply({revision:rev+1,payload},owner)
   continue
  }
  const result=await db.prepare("UPDATE team_board SET revision=revision+1,payload=? WHERE project_key='IKTB' AND revision=?").bind(payload,rev).run()
  if(result.meta.changes===1)return reply({revision:rev+1,payload},owner)
 }
 return send({},409)
}
