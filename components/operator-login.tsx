'use client';
import Link from 'next/link';
import Image from 'next/image';
import {AuthForm} from './forms';
import {Logout} from './widgets';
export function OperatorLogin({signedIn}:{signedIn:boolean}){return <div className="admin-app"><div className="admin-login"><Link className="brand" href="/"><Image className="brand-mark" src="/media/brand/obelisk.png" alt="" width={36} height={38}/>LaporKUY!</Link><h1>Operator sign-in</h1><p>Sign in with your admin username or operator email.</p>{signedIn&&<div className="admin-notice">The current account does not have operator access. <Logout/></div>}<AuthForm operatorLogin next="/operator" allowRegister={false} onModeChange={()=>{}}/><Link href="https://laporkuy.online/">Back to LaporKUY!</Link></div></div>;}
