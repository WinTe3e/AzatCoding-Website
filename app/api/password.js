import {randomBytes,scryptSync} from 'node:crypto'

export function passwordHash(password,salt=randomBytes(32).toString('hex')){
 return salt+':'+scryptSync(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024}).toString('hex')
}
