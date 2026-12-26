import {newTask,type Project,type Task,workspace} from './model'

const storageKey='ruang-guest-v1'
const samples:[string,Task['area'],Task['status'],string][]=[
 ['Validate uploads',['BE','Data'],'To do','Check the format and completeness of each file before saving. Identify every invalid row.'],
 ['Design the province profile',['UI/UX','FE'],'To do','Create mobile and desktop examples and verify readability at both sizes.'],
 ['List the requirements',['Product','Docs'],'In progress','Map outcomes to features and define how each outcome will be verified.'],
 ['Review the dashboard',['FE','QA'],'In Review','Check navigation and error messages using sample data. Record the review results.'],
 ['Set up the project',['Infra'],'Complete','Prepare a development environment and document the setup steps.'],
 ['Add a health check',['BE'],'Complete','Verify that the running service responds to a test request.']
]
export function guestStart():Project[]{
 return [{key:'IKTB',name:'IK-TB Dashboard',next:samples.length+1,tasks:samples.map(([title,area,status,description],i)=>({
  ...newTask(samples.length-i,status),title,area,description,priority:i%2?'Medium':'High'
 }))}]
}
export function loadGuest(){
 let raw
 try{raw=localStorage.getItem(storageKey)}catch{return {projects:guestStart(),rev:0,memory:true}}
 if(!raw)return {projects:guestStart(),rev:0,memory:false}
 const data=JSON.parse(raw)
 if(!Number.isSafeInteger(data.rev))throw Error()
 return {projects:workspace.parse(data.projects),rev:data.rev as number,memory:false}
}
export function saveGuest(projects:Project[],rev:number){
 try{
 const saved=localStorage.getItem(storageKey)
 if((saved?JSON.parse(saved).rev:0)!==rev)return false
 localStorage.setItem(storageKey,JSON.stringify({projects,rev:rev+1}))
 return true
 }catch{throw Error('Penyimpanan browser tidak tersedia atau penuh. Ekspor proyek sebelum membersihkan data.')}
}
