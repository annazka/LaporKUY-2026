import Link from 'next/link';
import {ArrowUpRight,ArrowRight,ChevronDown} from 'lucide-react';
import {Empty} from '@/components/ui';
import {AuthLink,AuthEntry} from '@/components/auth-modal';
import {safeNext} from '@/lib/rules.mjs';
import {configured} from '@/lib/backend';
import {ReportJourney} from '@/components/report-journey';
import {reports,backend,viewer,accessToken} from '@/lib/backend';
import type {Voucher} from '@/lib/types';
import {LandingMap} from '@/components/landing-map';
import {LandingVouchers} from '@/components/landing-vouchers';
import {LandingReports} from '@/components/landing-reports';
import {HeroTypewriter} from '@/components/hero-typewriter';
import {LandingVideo} from '@/components/landing-video';

export const dynamic='force-dynamic';
const faqs=[
 ['Who can submit a report?','Residents with a LaporKUY! account can submit a photo, description, and damage location. The initial coverage focuses on potholes in mainland Jakarta.'],
 ['What if someone already reported the damage?','A report becomes an upvote if the category matches, the locations are within 25 meters, and AI finds the same physical damage in both photos. Each account counts once per case.'],
 ['Does AI decide when repairs will be complete?','AI assesses photos and recommends a priority. Operators verify reports and set the start and target dates.'],
 ['What happens if a repair misses its target date?','The report is marked overdue. The operator must explain the delay and set a new target. Previous dates remain in the progress history.'],
];
export default async function Home({searchParams}:{searchParams:Promise<{auth?:string;next?:string}>}){
 const query=await searchParams;
 let list:Awaited<ReturnType<typeof reports>>=[];let loadFailed=!configured();
 try{list=await reports();}catch{loadFailed=true;}
 const user=await viewer(),token=user?await accessToken():undefined;
 const [offers,account]=await Promise.allSettled([backend('/rest/v1/vouchers?select=*&order=cost.asc'),user?Promise.all([backend(`/rest/v1/point_ledger?select=amount&user_id=eq.${user.id}`,{},token),backend(`/rest/v1/redemptions?select=id,code,voucher_id,created_at&user_id=eq.${user.id}&order=created_at.desc`,{},token)]):Promise.resolve([[],[]])]);
 const vouchers:Voucher[]=offers.status==='fulfilled'?offers.value:[];
 const [ledger,redemptions]=account.status==='fulfilled'?account.value:[[],[]];
 const balance=ledger.reduce((sum:number,row:{amount:number})=>sum+row.amount,0);
 const completed=list.filter(r=>r.status==='completed').length;
 return <div className="landing plain-landing"><LandingVideo/>{!user&&(query.auth==="login"||query.auth==="register")&&<AuthEntry mode={query.auth} next={safeNext(query.next)}/>}
 <section className="night-hero"><div className="container hero-intro">
 <h1>A better city<br/>starts with <span>your voice.</span></h1>
 <HeroTypewriter/>
 <div className="hero-actions"><AuthLink className="button" next="/reports/new">Submit a report <ArrowUpRight size={18}/></AuthLink>{!user&&<AuthLink className="button secondary">Sign in <ArrowRight size={17}/></AuthLink>}</div>
 </div></section>
 <section id="tentang-kita" className="container section feature-section" aria-labelledby="about-title"><div className="section-heading"><div><h2 id="about-title">About LaporKUY!</h2></div></div>
 <div className="landing-feature-list"><article><h3>Resident reports</h3><p>LaporKUY! helps residents report infrastructure damage with a photo and location and track repairs to completion. Our initial focus is potholes in Jakarta.</p></article>
 <article><h3>AI analysis</h3><p>AI analyzes each photo to identify the type and severity of the damage and recommend a repair priority. An operator verifies the findings before acting on the report.</p></article>
 <article><h3>Status and progress</h3><div><p>Follow the report status, repair schedule, and updates through completion. If the target changes, you can see why in the progress history.</p><Link className="text-button" href="#laporan">View reports <ArrowUpRight size={16}/></Link></div></article>
 <article><h3>Points and vouchers</h3><div><p>After a repair is confirmed, reporters earn points they can redeem for demo vouchers. These points and vouchers have no real-world value.</p><Link className="text-button" href="#voucher">View vouchers <ArrowUpRight size={16}/></Link></div></article></div></section>
 <section id="cara-kerja" className="container section journey-section"><ReportJourney heading={<div className="section-heading"><div><h2>From report<br/><span>to repair.</span></h2></div></div>}/></section>
 <section id="laporan" className="container section latest" aria-labelledby="landing-reports-title"><div className="section-heading"><div><h2 id="landing-reports-title">Road damage reports<br/><span>in Jakarta.</span></h2></div><AuthLink className="button secondary" next="/reports/new">Submit a report <ArrowUpRight size={17}/></AuthLink></div>{loadFailed?<Empty title="Reports could not load." text="Reload the page to try again." action={false}/>:<LandingReports reports={list}/>}</section>
 <LandingMap reports={list} failed={loadFailed}/>
 <section id="dampak" className="community-section"><div className="container"><div className="section-heading"><div><h2>Reports received.<br/><span>Repairs completed.</span></h2></div></div>{loadFailed?<p>Data is currently unavailable. Reload the page to try again.</p>:<div className="community-stats"><div><strong>{list.length.toLocaleString("en-US")}</strong><p>Reports received</p></div><div><strong>{completed.toLocaleString("en-US")}</strong><p>Confirmed repairs</p></div><div><strong>{list.reduce((a,r)=>a+r.support_count+1,0).toLocaleString("en-US")}</strong><p>Reporter contributions</p></div></div>}<small>Figures reflect the reports loaded within the initial Jakarta coverage area.</small></div></section>
 <LandingVouchers vouchers={vouchers} balance={balance} signedIn={Boolean(user)} failed={offers.status==='rejected'} accountFailed={account.status==='rejected'} redemptions={redemptions}/>
 <section id="faq" className="container section faq-section"><div><h2>Frequently asked questions</h2></div><div className="faq-list">{faqs.map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={17}/></summary><p>{a}</p></details>)}</div></section>
 <section className="container join-banner"><div><h2>Is there road damage<br/>near you?</h2><p>Have a photo and the location ready to submit a report.</p></div><AuthLink className="button" next="/reports/new">Submit a report <ArrowUpRight size={19}/></AuthLink></section>
 </div>;
}
