import {check,newTask,type Project,type Task,workspace} from './model'

const storageKey='ruang-guest-v1'
const samples: [string,Task['area'],Task['status'],string,string][]=[
 ['Validasi unggahan data',['BE','Data'],'Backlog','Periksa format dan kelengkapan berkas sebelum data disimpan.','Baris yang bermasalah ditandai'],
 ['Rancang tampilan profil',['UI/UX','FE'],'Backlog','Siapkan contoh profil untuk ponsel dan desktop.','Kedua ukuran layar dapat dibaca'],
 ['Susun daftar kebutuhan',['Produk','Docs'],'Dikerjakan','Petakan tujuan tiap fitur dan hasil yang diharapkan.','Setiap fitur memiliki kriteria penerimaan'],
 ['Tinjau rancangan dashboard',['FE','QA'],'Ditinjau','Uji navigasi dan pesan kesalahan menggunakan data contoh.','Catatan peninjauan tersedia'],
 ['Siapkan struktur proyek',['Infra'],'Selesai','Siapkan kerangka aplikasi dan dokumentasi lokal.','Panduan awal tersedia'],
 ['Buat pemeriksaan layanan',['BE'],'Selesai','Pastikan layanan memberi respons saat berjalan.','Uji koneksi berhasil']
]
export function guestStart():Project[]{
 return [{key:'IKTB',name:'Dashboard IK-TB',next:samples.length+1,tasks:samples.map(([title,area,status,description,item],i)=>{
 const done=status==='Selesai'
 const t=newTask(samples.length-i,status)
 return {...t,title,area,description,priority:i%2?'Sedang':'Tinggi',ac:[check(item,done||status==='Ditinjau')],dod:t.dod.map(x=>({...x,done}))}
 })}]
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
