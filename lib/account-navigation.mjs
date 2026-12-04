export const accountLinks = [
 {href:'/dashboard',label:'Overview',headerLabel:'Dashboard'},
 {href:'/dashboard/reports',label:'My reports'},
 {href:'/reports/new',label:'Submit a report'},
 {href:'/profile',label:'My profile'},
];
export function headerLinks(_signedIn, _operator = false) {
 return [
  {href:'/dashboard',label:'Dashboard'},
  {href:'/profile/reports',label:'Explore reports'},
  {href:'/profile/vouchers',label:'Voucher'},
 ];
}
