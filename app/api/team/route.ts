import {env} from 'cloudflare:workers'
import {readTeam,writeTeam} from '../../team'

export const dynamic='force-dynamic'
export const GET=(request:Request)=>readTeam(env.DB,request)
export const PUT=(request:Request)=>writeTeam(env.DB,request)
