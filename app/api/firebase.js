import {env} from 'cloudflare:workers'

async function account(method,fields){
 const url='https://identitytoolkit.googleapis.com/v1/accounts:'+method+'?key='+encodeURIComponent(env.FIREBASE_API_KEY)
 try{
  const res=await fetch(url,{method:'POST',redirect:'manual',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields),signal:AbortSignal.timeout(12000)})
  const body=await res.json()
  if(res.ok)return body
  const code=body.error?.message?.split(' ')[0]
  if(code==='TOO_MANY_ATTEMPTS_TRY_LATER')return {status:429}
  if(['INVALID_LOGIN_CREDENTIALS','EMAIL_NOT_FOUND','INVALID_PASSWORD','USER_DISABLED','INVALID_EMAIL'].includes(code))return {status:401}
  if(code==='EMAIL_EXISTS')return {status:409}
  if(['WEAK_PASSWORD','PASSWORD_DOES_NOT_MEET_REQUIREMENTS'].includes(code))return {status:400}
 }catch{}
 return {status:503}
}

export async function authenticate(email,password,create=false){
 const fields={email,password,returnSecureToken:true}
 let result=await account(create?'signUp':'signInWithPassword',fields)
 if(create&&result.status===409)result=await account('signInWithPassword',fields)
 if(result.status)return result
 if(!result.idToken||!result.localId||result.email?.toLowerCase()!==email)return {status:401}
 return result
}

export async function updatePassword(email,uid,old,password){
 const auth=await authenticate(email,old)
 if(auth.status)return auth.status
 if(auth.localId!==uid)return 401
 const result=await account('update',{idToken:auth.idToken,password,returnSecureToken:true})
 return result.status||200
}

export async function resetPassword(email){
 const result=await account('sendOobCode',{requestType:'PASSWORD_RESET',email})
 return result.status===401?200:result.status||200
}
