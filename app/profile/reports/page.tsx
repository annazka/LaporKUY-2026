import {PublicReportExplorer} from '@/components/public-report-explorer';
import {DataUnavailable} from '@/components/data-unavailable';
import {backend,configured} from '@/lib/backend';
import {loadPublicReports} from '@/lib/public-report-data.mjs';
import type {Report} from '@/lib/types';
export const dynamic='force-dynamic';
export const metadata={title:'Explore reports',description:'Map Jakarta infrastructure reports and see trends and damage categories based on resident submissions.'};
export default async function ProfileReports(){
 const asOf=new Date().toISOString();let list:Report[];
 try{if(!configured())throw Error('unavailable');list=await loadPublicReports(backend,asOf);}
 catch{return <div className="container page public-explorer"><h1>Explore reports</h1><DataUnavailable message="Report data could not load. The summary and map are unavailable."/></div>;}
 return <PublicReportExplorer reports={list} asOf={asOf}/>;
}
