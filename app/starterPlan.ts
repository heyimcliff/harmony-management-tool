import {detailTeam} from './briefs'
import {type Project,projectSchema} from './model'

// This mapping is only for the original shared board. Private and imported boards stay untouched.
export function prepareTeam(source:Project){
 const p=detailTeam(source)
 if(p.plan)return projectSchema.parse(p)
 const milestones=[
  ['foundation','Fondasi proyek','Aplikasi web dan API dapat dijalankan, diuji, dan ditinjau melalui pull request.'],
  ['alignment','Kesepakatan data dan metode','Tim dan peneliti menyepakati kebutuhan, indikator, dan kontrak hasil analisis.'],
  ['pilot','Uji alur data 2025','Tim dapat menguji unggahan hingga pemeriksaan hasil pada prototipe.']
 ].map(([id,name,description])=>({id,name,description,due:''}))
 const sections:[string,string,string,string,number[]][]=[
 ['setup','Fondasi engineering','foundation','Monorepo, API, frontend, dan pemeriksaan otomatis untuk pengembangan tim.',[1,2,3,4]],
 ['scope','Kebutuhan dan model domain','alignment','Selaraskan aturan versi, keputusan klien, dan ruang lingkup pekerjaan.',[5,7,8,9]],
 ['data','Indikator dan integrasi R','alignment','Dokumentasikan definisi indikator serta format masukan dan keluaran R.',[6,12,13]],
 ['upload','Unggah dan validasi','pilot','Bantu admin mengunggah dan memeriksa data tahunan.',[11,15]],
 ['results','Profil dan verifikasi hasil','pilot','Tampilkan hasil provinsi dan bandingkan angka dengan acuan penelitian.',[10,14]]
 ]
 const epics=sections.map(([id,name,milestoneId,description])=>({id,name,milestoneId,description,due:''}))
 const tasks=p.tasks.map(t=>({...t,epicId:sections.find(x=>x[4].includes(t.id))?.[0]}))
 return projectSchema.parse({...p,plan:{milestones,epics},tasks})
}
