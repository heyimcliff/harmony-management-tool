import {z} from 'zod'
import {initial} from './seed'
import {type Project, taskSchema,projectSchema,doneChecks} from './model'

// Sites enforces the invitation list. Only use on an invitation-only Site.
// Never select or copy a visitor's private workspace into the shared project.
const send=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
const change=z.object({base:taskSchema.nullable(),task:taskSchema}).strict()
const read=(db:D1Database)=>db.prepare("SELECT revision,payload FROM team_board WHERE project_key='IKTB'").first<{revision:number,payload:string}>()
const snapshot=(row:{revision:number,payload:string})=>({rev:row.revision,project:JSON.parse(row.payload) as Project})

export async function readTeam(db:D1Database,r:Request){
 if(!r.headers.get('oai-authenticated-user-id'))return send({},401)
 let row=await read(db)
 if(!row){
  await db.prepare("INSERT OR IGNORE INTO team_board(project_key,revision,payload) VALUES ('IKTB',1,?)").bind(JSON.stringify(projectSchema.parse(initial))).run()
  row=await read(db)
 }
 if(!row)return send({},503)
 if(String(row.revision)===new URL(r.url).searchParams.get('rev'))return send({rev:row.revision})
 return send(snapshot(row))
}

export async function writeTeam(db:D1Database,r:Request){
 if(!r.headers.get('oai-authenticated-user-id'))return send({},401)
 if(r.headers.get('X-Ruang')!=='1'||(r.headers.has('origin')&&r.headers.get('origin')!==new URL(r.url).origin))return send({},403)
 const input=change.safeParse(await r.json().catch(()=>null))
 if(!input.success)return send({},422)
 const {base,task}=input.data
 if(task.status==='Selesai'&&(task.blocked.trim()||doneChecks(task)!==task.ac.length+task.dod.length))return send({},422)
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
  if(!projectSchema.safeParse(project).success||new TextEncoder().encode(payload).length>1500000)return send({},413)
  const result=await db.prepare("UPDATE team_board SET revision=revision+1,payload=? WHERE project_key='IKTB' AND revision=?").bind(payload,rev).run()
  if(result.meta.changes===1)return send({rev:rev+1,project})
 }
 return send({},409)
}
