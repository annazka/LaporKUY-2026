'use client';
import {useState,useRef,useEffect,type FormEvent} from 'react';import {useRouter} from 'next/navigation';import {ArrowUpRight,CheckCircle2} from 'lucide-react';import type {Report} from '@/lib/types';import {safeNext} from '@/lib/rules.mjs';
import {operatorDateError,operatorTargetMin} from '@/lib/operator-dates.mjs';
import {PasswordField} from './password-field';
async function post(url:string,body:unknown){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error||'The request failed.');return d;}
async function upload(file:File){const f=new FormData();f.set('file',file);const r=await fetch('/api/upload',{method:'POST',body:f});const d=await r.json();if(!r.ok)throw Error(d.error);return d.path as string;}
export function AuthForm({register=false,next="/dashboard",onModeChange,onSuccess,allowRegister=true,operatorLogin=false}:{register?:boolean;next?:string;onModeChange:(mode:"login"|"register")=>void;onSuccess?:()=>void;allowRegister?:boolean;operatorLogin?:boolean}){const router=useRouter();const pending=useRef(false);const [busy,setBusy]=useState(false),[error,setError]=useState(''),[sent,setSent]=useState(false);async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(pending.current)return;pending.current=true;setBusy(true);setError('');const f=new FormData(e.currentTarget);try{const d=await post('/api/auth',{action:register?'register':operatorLogin?'operator-login':'login',...(operatorLogin?{username:f.get('username')}:{email:f.get('email')}),password:f.get('password'),name:f.get('name')});if(d.confirmEmail){setSent(true);}else{onSuccess?.();router.replace(safeNext(next));router.refresh();}}catch(e){setError((e as Error).message);}finally{pending.current=false;setBusy(false);}}return sent?<div className="empty compact"><CheckCircle2 size={40}/><h2>Check your email.</h2><p>Open the confirmation link in your email. You’ll return to the LaporKUY! confirmation page before signing in.</p><button type="button" className="button" onClick={()=>onModeChange("login")}>Go to sign in</button></div>:<form onSubmit={submit} className="form-stack">{register&&<label>Full name<input name="name" autoComplete="name" required maxLength={80} placeholder="Your name"/></label>}{operatorLogin?<label>Username or email<input name="username" type="text" autoComplete="username" required placeholder="admin" maxLength={254}/></label>:<label>Email<input name="email" type="email" autoComplete="email" required placeholder="nama@email.com"/></label>}<PasswordField autoComplete={register?'new-password':'current-password'}/><a className="auth-forgot-link" href="/auth/forgot">Forgot your password?</a>{error&&<div className="form-error" role="alert">{error}</div>}<button className="button full" disabled={busy}>{busy?'Please wait…':register?'Create account':'Sign in'}<ArrowUpRight size={18}/></button>{allowRegister&&<p className="auth-alternative">{register?'Already have an account?':'Need an account?'} <button type="button" className="auth-text-button" onClick={()=>onModeChange(register?"login":"register")}>{register?"Sign in":"Sign up now"}</button></p>}</form>;}
export {ReportForm} from './report-form';
export function OperatorForm({report:r,onSaved}:{report:Report;onSaved?:()=>void}) {
 const router=useRouter(), pending=useRef(false);
 const [action,setAction]=useState(r.status==='submitted'?'verify':'progress');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const [file,setFile]=useState<File|null>(null),[startDate,setStartDate]=useState('');
 const [clock,setClock]=useState(()=>new Date());
 useEffect(()=>{const tick=()=>setClock(new Date());const timer=setInterval(tick,60000);window.addEventListener('focus',tick);return()=>{clearInterval(timer);window.removeEventListener('focus',tick);};},[]);
 const targetMin=operatorTargetMin(action,startDate,r.start_date,clock);
 if(['completed','rejected'].includes(r.status))return <p className="notice">This report is closed.</p>;
 if(r.status==='awaiting_confirmation')return <p className="notice">Waiting for the original reporter to confirm the repair.</p>;
 async function submit(e:FormEvent<HTMLFormElement>) {
  e.preventDefault();if(pending.current)return;
  setMessage('');setError('');
  const form=e.currentTarget;
  const b=Object.fromEntries(new FormData(form).entries());
  const now=new Date();setClock(now);
  const dateError=operatorDateError(action,b.start_date,b.target_date,r.start_date,now);
  if(dateError){setError(dateError);return;}
  if(!form.reportValidity())return;
  pending.current=true;setBusy(true);
  try {
   const photo=file?await upload(file):null;
   await post('/api/operator',{...b,id:r.id,action,photo_path:photo});
   setMessage('Update saved.');onSaved?.();router.refresh();
  }catch(e){setError(e instanceof Error?e.message:'The update could not be saved. Try again.');}
  finally{pending.current=false;setBusy(false);}
 }
 return <form onSubmit={submit} noValidate className="form-stack">
  <fieldset disabled={busy} className="form-stack" style={{border:0,padding:0,margin:0,minWidth:0}}>
   <label>Action<select name="action" value={action} onChange={e=>{setAction(e.target.value);setError('');setMessage('');}}>{r.status==='submitted'?<><option value="verify">Verify and schedule</option><option value="reject">Reject report</option></>:<><option value="progress">Daily update</option><option value="reschedule">Change target date</option><option value="finish">Repair completed</option></>}</select></label>
   <label>Priority<select name="priority" defaultValue={r.priority}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
   {action==='verify'&&<label>Start date<input type="date" name="start_date" value={startDate} onChange={e=>setStartDate(e.target.value)} required/></label>}
   {['verify','reschedule'].includes(action)&&<label>Target completion<input name="target_date" type="date" min={targetMin} required/></label>}
   {action==='progress'&&<label>Progress percentage<input type="number" name="progress" min={r.progress} max={99} defaultValue={r.progress} required/></label>}
   <label>{action==='reschedule'?'Reason for rescheduling':'Today’s work, conditions, and blockers'}<textarea name="message" rows={4} minLength={10} maxLength={3000} required placeholder="Describe what changed. If no work took place, say so."/></label>
   <label>Photo {action==='finish'?'completed repair, required':'evidence, optional'}<input type="file" accept="image/jpeg,image/png,image/webp" required={action==='finish'} onChange={e=>setFile(e.target.files?.[0]||null)}/></label>
   <p className="help-text">Previous updates and target dates are kept. A photo is required to mark work complete.</p>
   <button className="button full" disabled={busy}>{busy?'Saving…':'Save update'}</button>
  </fieldset>
  {error&&<p role="alert" className="form-error">{error}</p>}
  {message&&<p role="status" className="form-message">{message}</p>}
 </form>;
}
export function ConfirmRepair({id}:{id:string}){const router=useRouter();const pending=useRef(false);const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[reason,setReason]=useState('');async function confirmReport(accept:boolean){if(pending.current)return;pending.current=true;setBusy(true);try{await post('/api/reports',{action:accept?'confirm':'reopen',id,message:reason});router.refresh();}catch(e){setMessage((e as Error).message);}finally{pending.current=false;setBusy(false);}}return <div className="form-stack"><h3>Is the repair complete?</h3><p>Check the repair photo and the site conditions before confirming.</p><button className="button" disabled={busy} onClick={()=>confirmReport(true)}>Yes, the repair is complete</button><label>If the issue remains<textarea value={reason} onChange={e=>setReason(e.target.value)} minLength={10} rows={3} placeholder="Describe what still needs repair."/></label><button className="button secondary" disabled={busy||reason.trim().length<10} onClick={()=>confirmReport(false)}>Request another inspection</button>{message&&<p role="alert">{message}</p>}</div>;}
