export const REPORT_CATEGORIES=Object.freeze([
 'Jalan berlubang','Trotoar','Drainase','Lampu jalan',
 'Jembatan','Rambu lalu lintas','Fasilitas umum','Lainnya',
]);

const reportCategoryLabels = new Map([
  ['Jalan berlubang', 'Potholes'],
  ['Trotoar', 'Sidewalks'],
  ['Drainase', 'Drainage'],
  ['Lampu jalan', 'Streetlights'],
  ['Jembatan', 'Bridges'],
  ['Rambu lalu lintas', 'Traffic signs and signals'],
  ['Fasilitas umum', 'Public facilities'],
  ['Lainnya', 'Other'],
  ['Tidak relevan', 'Not relevant'],
]);

export function reportCategoryLabel(category) {
  return reportCategoryLabels.get(category) ?? category;
}
