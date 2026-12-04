import {NextResponse} from 'next/server';
import {viewer} from '@/lib/backend';
import {addressQuery,createAddressSearch} from '@/lib/address-search.mjs';
export const maxDuration=60;
const search=createAddressSearch();
const headers={'Cache-Control':'private, no-store'};
export async function GET(request:Request){
 if(!await viewer())return NextResponse.json({error:'Sign in to search for an address.'},{status:401,headers});
 const query=addressQuery(new URL(request.url).searchParams.get('q'));
 if(!query)return NextResponse.json({error:'Enter an address query between 3 and 300 characters.'},{status:400,headers});
 try{return NextResponse.json({results:await search(query)},{headers});}
 catch(e){if((e as {status?:number})?.status===400)return NextResponse.json({error:(e as Error).message},{status:400,headers});const limited=(e as {status?:number})?.status===429;return NextResponse.json({error:limited?'Address search is busy. Wait a moment and try again.':'Address search is unavailable. Try again or select a point on the map.'},{status:limited?429:502,headers:{...headers,...(limited?{'Retry-After':'1'}:{})}});}
}
