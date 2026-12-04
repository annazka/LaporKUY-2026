import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {backend} from '@/lib/backend';
import {PASSWORD_RESET_URL} from '@/lib/password-recovery.mjs';
const cookie='lk_password_reset';
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer'};
const fail=(message:string,status=400)=>NextResponse.json({error:message},{status,headers});
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return fail('Invalid request.',403);
 try{
  const body=await request.json(),jar=await cookies();
  if(body.action==='request'){
   if(typeof body.email!=='string'||body.email.length>254||!/^\S+@\S+\.\S+$/.test(body.email.trim()))return fail('Enter a valid email address.');
   try{await backend(`/auth/v1/recover?redirect_to=${encodeURIComponent(PASSWORD_RESET_URL)}`,{method:'POST',body:JSON.stringify({email:body.email.trim()})});}
   catch{return fail('The password reset email could not be sent. Wait a moment and try again.',503);}
   return NextResponse.json({ok:true},{headers});
  }
  if(body.action==='resume'){
   const reset=JSON.parse(jar.get(cookie)?.value||'null'),token=reset?.token;
   if(!token)return fail('The reset session expired. Request a new link.',401);
   const user=await backend('/auth/v1/user',{},token);
   if(!user?.id)return fail('The reset session is invalid. Request a new link.',401);
   return NextResponse.json({ok:true,flow:reset.flow},{headers});
  }
  if(body.action==='exchange'){
   let token:string;
   if(typeof body.token_hash==='string'&&/^[a-zA-Z0-9_-]{16,512}$/.test(body.token_hash)&&!body.access_token){
    const result=await backend('/auth/v1/verify',{method:'POST',body:JSON.stringify({type:'recovery',token_hash:body.token_hash})});
    if(!result?.user?.id||typeof result.access_token!=='string')return fail('The reset link is invalid. Request a new link.');
    token=result.access_token;
   }else if(typeof body.access_token==='string'&&body.access_token.length>20&&body.access_token.length<=8192&&!/\s/.test(body.access_token)&&!body.token_hash){
    const user=await backend('/auth/v1/user',{},body.access_token);
    if(!user?.id)return fail('The reset link is invalid. Request a new link.');
    token=body.access_token;
   }else return fail('Invalid reset link.');
   const flow=crypto.randomUUID();
   jar.set(cookie,JSON.stringify({token,flow}),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/auth/password',maxAge:600});
   return NextResponse.json({ok:true,flow},{headers});
  }
  if(body.action==='update'){
   const reset=JSON.parse(jar.get(cookie)?.value||'null'),token=reset?.token;
   if(!token)return fail('The reset session expired. Request a new link.',401);
   if(typeof body.password!=='string'||body.password.length<8||body.password.length>128)return fail('Use a password between 8 and 128 characters.');
   if(typeof body.flow!=='string'||body.flow!==reset.flow)return fail('Another reset link was opened. Reload this page before saving.',409);
   try{await backend('/auth/v1/user',{method:'PUT',body:JSON.stringify({password:body.password})},token);}
   catch{return fail('The password could not be saved. Choose a different password or request a new reset link.');}
   jar.set(cookie,'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/auth/password',maxAge:0});
   return NextResponse.json({ok:true},{headers});
  }
  return fail('Invalid action.');
 }catch{return fail('The link is invalid or the connection was interrupted. Try again or request a new link.');}
}
