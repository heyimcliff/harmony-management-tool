import {env} from 'cloudflare:workers'
import {readTeam,writeTeam} from '../../team'

export const dynamic='force-dynamic'
export const GET=(request:Request)=>readTeam(env,request)
export const PUT=(request:Request)=>writeTeam(env,request)
