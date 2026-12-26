import {env} from 'cloudflare:workers'
import {exportTeam} from '../../../team'

export const dynamic='force-dynamic'
export const GET=(request:Request)=>exportTeam(env,request)
