import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'

// The application uses Vite-style extensionless imports. Resolve only app modules in this test.
registerHooks({resolve(id,context,next){
 if(context.parentURL?.includes('/app/')&&id.startsWith('./')&&!id.endsWith('.ts'))return next(id+'.ts',context)
 return next(id,context)
}})
const {readTeam,writeTeam,exportTeam}=await import('../app/team.ts')
const {newTask,projectSchema,taskSchema}=await import('../app/model.ts')
const {applySprint}=await import('../app/sprints.ts')
const sprint={id:'one',name:'Sprint 1',goal:'Deliver',shared:true}
const create={sprint,action:'create',taskIds:[1]}
const hidden={...newTask(2),title:'Private backlog'}
const item={...newTask(1,'Blocked'),title:'Visible',epicId:'x',blockedBy:{taskId:2,reason:'Secret dependency'}}
function fixture(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 for(const sql of ['0001_team','0002_workspace_owner'])db.exec(readFileSync(new URL('../drizzle/'+sql+'.sql',import.meta.url),'utf8'))
 db.exec("INSERT INTO workspace_owner VALUES (1,'owner')")
 db.prepare("INSERT INTO team_board VALUES ('IKTB',5,?)").run(JSON.stringify({
  key:'IKTB',name:'Test',next:215,tasks:[item,hidden],blockerVersion:1,
  plan:{epics:[{id:'x',name:'Private plan',description:'',due:''}],milestones:[]}
 }))
 const env={DB:{prepare(sql){const st=db.prepare(sql);return {first:()=>st.get(),bind:(...args)=>({run:()=>({meta:st.run(...args)})})}}}}
 return async (user,data,status=200,exporting=false)=>{
  const headers={'X-Ruang':'1'}
  if(user)headers['oai-authenticated-user-id']=user
  const r=new Request('https://example.test/api/team',{method:data?'PUT':'GET',headers,body:data?JSON.stringify(data):undefined})
  const res=await (exporting?exportTeam:data?writeTeam:readTeam)(env,r)
  assert.equal(res.status,status)
  return res.json()
 }
}

test('disabled project export returns no project for any role',async t=>{
 const api=fixture(t)
 for(const user of [null,'member','owner'])assert.deepEqual(await api(user,null,404,true),{})
})

test('no shared sprint means no tasks or planning data',async t=>{
 const api=fixture(t)
 await api(null,null,401)
 const guest=await api('member')
 assert.deepEqual(guest.project.tasks,[])
 assert.equal(guest.project.plan,undefined)
 assert.equal(guest.project.next,1)
 await api('member',{sprint:create,rev:5},403)
 await api('owner',{sprint:{...create,sprint:{...sprint,shared:false}},rev:5})
 assert.deepEqual((await api('member')).project.sprints,[])
 await api('member',{base:null,task:{...item,epicId:undefined,sprintId:'one',blockedBy:{reason:'x'}}},403)
})
test('server filters reads and writes and preserves private fields',async t=>{
 const api=fixture(t)
 await api('owner',{sprint:create,rev:5})
 const guest=await api('member')
 assert.doesNotMatch(JSON.stringify(guest),/Private|Secret/)
 const base=projectSchema.parse(guest.project).tasks[0]
 assert.equal(base.blockedBy.taskId,undefined)
 const task={...base,title:'Updated',effort:0.5}
 const saved=await api('member',{base,task})
 assert.doesNotMatch(JSON.stringify(saved),/Private|Secret/)
 const actual=(await api('owner')).project.tasks[0]
 assert.equal(actual.effort,0.5)
 assert.equal(actual.epicId,'x')
 assert.deepEqual(actual.blockedBy,item.blockedBy)
 await api('member',{base,task},409)
 await api('member',{base:hidden,task:{...hidden,sprintId:'one'},remove:true},403)
 await api('member',{base,task:{...task,sprintId:undefined}},403)
 await api('member',{base,task:{...task,blockedBy:{taskId:2}}},403)
 await api('member',{base,task:{...task,effort:4}},422)
})
test('sprint creation, member CRUD, backlog identity and revoked access',async t=>{
 const api=fixture(t)
 await api('owner',{sprint:create,rev:5})
 const fresh={...newTask(2),sprintId:'one',title:'Member task',effort:8}
 const created=await api('member',{base:null,task:fresh})
 const base=created.project.tasks[0]
 assert.equal(base.id,215)
 assert.deepEqual((await api('owner')).project.tasks.filter(x=>x.title===fresh.title),[base])
 await api('member',{base,task:base,remove:true})
 const owner=await api('owner')
 assert.equal(owner.project.tasks.length,2)
 await api('owner',{sprint:{...create,action:'edit',sprint:{...sprint,shared:false}},rev:owner.rev})
 const prior=created.project.tasks[1]
 await api('member',{base:prior,task:prior,remove:true},403)
 assert.deepEqual((await api('member')).project.tasks,[])
 const after=await api('owner',{sprint:{...create,action:'remove'},rev:owner.rev+1})
 assert.equal(after.project.tasks.length,2)
 assert.equal(after.project.tasks[0].sprintId,undefined)
 assert.throws(()=>applySprint(after.project,{...create,taskIds:[999]}))
})
test('only six optional point values are accepted',()=>{
 for(const effort of [undefined,0.5,1,2,3,5,8])assert.ok(taskSchema.safeParse({...hidden,effort}).success)
 for(const effort of [0,4,6,7,9,'1',null])assert.ok(!taskSchema.safeParse({...hidden,effort}).success)
})
