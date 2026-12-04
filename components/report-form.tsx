'use client';

import {useCallback,useRef,useState,useEffect,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowUpRight,Camera,MapPin,ShieldCheck,Search} from 'lucide-react';
import {PhotoAnalysis,type Analysis} from './photo-analysis';
import {ReportLocationPicker,type ReportLocation} from './report-location-picker';
import {validatePhoto} from '@/lib/photo-analysis-client.mjs';
import {validCoordinates} from '@/lib/rules.mjs';

import {coordinateInput} from '@/lib/location-query.mjs';
import {REPORT_CATEGORIES, reportCategoryLabel} from '@/lib/report-categories.mjs';
type AddressResult={id:string;label:string;latitude:number;longitude:number;approximate?:boolean;preserveInput?:boolean};
type Draft={category:string;description:string;reportToken:string};
export function ReportForm(){
 const router=useRouter(),pending=useRef(false),activePhoto=useRef<File|null>(null),locationRequest=useRef(0),uploaded=useRef<{photo:File;token:string;path:string;receipt:string}|null>(null);
 const [analysisVersion,setAnalysisVersion]=useState(0),[busy,setBusy]=useState(false),[analysisBusy,setAnalysisBusy]=useState(false),[error,setError]=useState(''),[file,setFile]=useState<File|null>(null),[location,setLocation]=useState<ReportLocation|null>(null),[locationMessage,setLocationMessage]=useState(''),[stage,setStage]=useState('');
 const [address,setAddress]=useState(''),[addressResults,setAddressResults]=useState<AddressResult[]>([]),[searching,setSearching]=useState(false),[addressError,setAddressError]=useState('');
 const searchAbort=useRef<AbortController|null>(null);
 useEffect(()=>()=>{locationRequest.current++;searchAbort.current?.abort();},[]);
 const cancelSearch=useCallback(()=>{searchAbort.current?.abort();setSearching(false);setAddressResults([]);setAddressError('');},[]);
 const [draft,setDraft]=useState<Draft>({category:'',description:'',reportToken:''});
 function pick(next:File|null){
  const invalid=next?validatePhoto(next):null;if(invalid)next=null;
  activePhoto.current=next;setFile(next);setError(invalid||'');setStage('');setAnalysisBusy(Boolean(next));
  setDraft({category:'',description:'',reportToken:''});
 }
 const analyzed=useCallback((result:Analysis,photo:File)=>{
  if(activePhoto.current!==photo)return;
  if(!result.relevant||!REPORT_CATEGORIES.includes(result.category)||!result.report_token){setDraft({category:'',description:'',reportToken:''});return;}
  setDraft({category:result.category,description:result.summary.trim(),reportToken:result.report_token});
 },[]);
 const selectLocation=useCallback((point:ReportLocation)=>{locationRequest.current++;cancelSearch();setLocation(point);setLocationMessage('Location selected. Check the address and pin placement.');},[cancelSearch]);
 function locate(){
  if(!navigator.geolocation){setLocationMessage('Your device does not support geolocation. Drag the pin or select a spot on the map.');return;}
  const request=++locationRequest.current;cancelSearch();setLocationMessage('Finding your location…');
  navigator.geolocation.getCurrentPosition(pos=>{
   if(request!==locationRequest.current)return;
   const point={latitude:pos.coords.latitude,longitude:pos.coords.longitude};
   if(!validCoordinates(point.latitude,point.longitude)){setLocationMessage('Your device is outside the Jakarta map area. Choose a location on the map.');return;}
   setLocation(point);setLocationMessage('Your location is marked. Move the pin if the damage is elsewhere.');
  },()=>{if(request===locationRequest.current)setLocationMessage('Your location is unavailable. Drag the pin or select a spot on the map.');},{timeout:15000,enableHighAccuracy:true});
 }
 function chooseAddress(result:AddressResult){
  locationRequest.current++;cancelSearch();if(!result.preserveInput)setAddress(result.label);setLocation({latitude:result.latitude,longitude:result.longitude});setLocationMessage(result.approximate?'Approximate location. Check and move the pin to the correct lane or house number.':'Location found. Check the pin and move it if the damage is elsewhere.');
 }
 async function searchAddress(){
  const query=address.trim();if(query.length<3||query.length>300){setAddressError('Enter an address query between 3 and 300 characters.');return;}
  try{const point=coordinateInput(query);if(point){chooseAddress({id:'coordinates',label:`Coordinates ${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`,...point});return;}}catch(e){setAddressError((e as Error).message);return;}
  const request=++locationRequest.current;cancelSearch();const controller=new AbortController();searchAbort.current=controller;setSearching(true);
  try{
   const response=await fetch('/api/geocode?q='+encodeURIComponent(query),{signal:controller.signal});const data=await response.json();
   if(controller.signal.aborted||request!==locationRequest.current)return;
   if(!response.ok)throw Error(data.error||'Address search is unavailable. Try again.');
   const results:AddressResult[]=Array.isArray(data.results)?data.results.filter((r:AddressResult)=>typeof r.label==='string'&&validCoordinates(r.latitude,r.longitude)):[];
   if(results.length===1&&!results[0].approximate){chooseAddress(results[0]);return;}
   setAddressResults(results);
   if(!results.length)setAddressError('No address found in the Jakarta map area. Try a fuller street or place name, or select a location on the map.');
  }catch(e){if(!controller.signal.aborted&&request===locationRequest.current)setAddressError(e instanceof Error?e.message:'Search failed. Try again or select a location on the map.');}
  finally{if(request===locationRequest.current)setSearching(false);}
 }
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(pending.current||analysisBusy||searching)return;
  if(!file){setError('Add an evidence photo first.');return;}
  if(!draft.reportToken){setError('Wait for AI analysis before submitting. If it fails, select Try again.');return;}
  if(!location||!validCoordinates(location.latitude,location.longitude)){setError('Choose a report location on the map first.');return;}
  const data=Object.fromEntries(new FormData(event.currentTarget).entries());pending.current=true;setBusy(true);setError('');
  try{
   let photo=uploaded.current;
   if(!photo||photo.photo!==file||photo.token!==draft.reportToken){
    setStage('Uploading photo…');const form=new FormData();form.set('file',file);form.set('report_token',draft.reportToken);
    const upload=await fetch('/api/upload',{method:'POST',body:form});const result=await upload.json();if(!upload.ok)throw Error(result.error||'The photo could not be uploaded.');
    photo={photo:file,token:draft.reportToken,path:result.path,receipt:result.report_receipt};uploaded.current=photo;
   }
   setStage('Comparing the photo with nearby reports…');const response=await fetch('/api/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,photo_path:photo.path,report_receipt:photo.receipt})});
   const result=await response.json();if(!response.ok)throw Error(result.error||'The report could not be saved.');
   router.push(`/reports/${result.id}?submitted=${result.duplicate?'duplicate':'new'}`);router.refresh();
  }catch(cause){setError((cause as Error).message);setStage('');}finally{pending.current=false;setBusy(false);}
 }
 return <form onSubmit={submit} className="report-form">
  <div className="panel form-stack"><div className="form-section-title"><span>01</span><div><h2>Describe the damage</h2><p>Upload a photo so AI can suggest a category and description.</p></div></div>
   <label className="upload-zone"><Camera size={30}/><strong>{file?file.name:'Add a photo of the damage'}</strong><span>JPG, PNG, or WebP. Up to 4 MB.</span><input aria-label="Damage photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required disabled={busy} onChange={event=>{const selected=event.target.files?.[0]||null;pick(selected);if(selected&&validatePhoto(selected))event.target.value='';}}/></label>
   <PhotoAnalysis key={analysisVersion} file={file} onResult={analyzed} onBusyChange={setAnalysisBusy}/>
   <label>Report title<input name="title" minLength={8} maxLength={140} required disabled={busy} placeholder="Example: pothole in front of the bus stop"/></label>
   <label>Category<input name="category" value={reportCategoryLabel(draft.category)} readOnly aria-readonly="true" placeholder="Generated by AI from the photo"/></label>
   <label>Damage description<textarea name="description" value={draft.description} readOnly aria-readonly="true" rows={4} placeholder="A description will appear after photo analysis."/></label>
   <p className="help-text">AI supplies the category and description. Choose a different photo if the results are inaccurate. An operator will verify the report.</p>
  </div>
  <div className="panel form-stack"><div className="form-section-title"><span>02</span><div><h2>Mark the location</h2><p>Drag the pin or select the damage location on the Jakarta map.</p></div></div>
   <div className="report-address-search">
    <label htmlFor="report-address">Search for an address or coordinates</label>
    <div className="report-address-input"><input id="report-address" name="address" value={address} minLength={8} maxLength={300} required disabled={busy} placeholder="Full address or -6.200000, 106.830000" aria-describedby="address-help" aria-controls="address-results" onChange={e=>{locationRequest.current++;cancelSearch();setAddress(e.target.value);setLocation(null);setLocationMessage('');}} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();if(!busy&&!searching)void searchAddress();}}}/><button type="button" className="button secondary" disabled={busy||searching} onClick={searchAddress}><Search size={17}/>{searching?'Searching…':'Search'}</button></div>
    <p id="address-help" className="help-text">Enter a full address or decimal coordinates (latitude, longitude), then select Search or press Enter. Search uses <a href="https://photon.komoot.io" target="_blank" rel="noreferrer">Photon / OpenStreetMap</a>.</p>
    {searching&&<p role="status" className="help-text">Searching for addresses within the Jakarta map area…</p>}
    <div id="address-results">{addressResults.length>0&&<><p role="status" className="help-text">{addressResults.length} results found. Choose the matching address.</p><ul className="report-address-results" aria-label="Address search results">{addressResults.map(result=><li key={result.id}><button type="button" disabled={busy} onClick={()=>chooseAddress(result)}><MapPin size={17}/><span>{result.label}{result.approximate&&<small className="address-approximate">Approximate location. Check and move the pin after selecting.</small>}</span></button></li>)}</ul></>}</div>
    {addressError&&<p role="alert" className="form-error">{addressError}</p>}
   </div>
   <button type="button" className="button secondary" disabled={busy} onClick={locate}><MapPin size={18}/>Use my location</button>
   <ReportLocationPicker value={location} onChange={selectLocation} disabled={busy}/>
   <input type="hidden" name="latitude" value={location?.latitude.toFixed(6)||''}/><input type="hidden" name="longitude" value={location?.longitude.toFixed(6)||''}/>
   {locationMessage&&<p role="status" className="help-text">{locationMessage}</p>}
   <div className="notice"><ShieldCheck size={20}/><p>Your identity is hidden from the public. Avoid photos showing faces or personal information.</p></div>
   {error&&<div className="form-error" role="alert"><p>{error}</p>{file&&draft.reportToken&&<button type="button" className="button secondary" disabled={busy} onClick={()=>{setDraft({category:'',description:'',reportToken:''});setError('');setAnalysisBusy(true);setAnalysisVersion(value=>value+1);}}>Retry analysis</button>}</div>}{stage&&<p role="status">{stage}</p>}
   <button className="button full" disabled={busy||analysisBusy||searching||!draft.reportToken}>{busy?'Submitting…':analysisBusy?'Waiting for photo analysis…':'Submit report'}<ArrowUpRight size={18}/></button>
  </div>
 </form>;
}
