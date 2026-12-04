const voucherLabels = new Map([
  ['Edukasi', 'Education'],
  ['Rekreasi', 'Recreation'],
  ['Olahraga', 'Sports'],
  ['Jelajah museum', 'Museum visit'],
  ['Akhir pekan di taman', 'Weekend at the park'],
  ['Bergerak bersama', 'Get active together'],
  ['Voucher simulasi kunjungan museum. Belum terhubung dengan mitra.', 'Demo voucher for a museum visit. No partner is associated with this offer.'],
  ['Voucher simulasi rekreasi Jakarta. Belum terhubung dengan mitra.', 'Demo voucher for recreation in Jakarta. No partner is associated with this offer.'],
  ['Voucher simulasi fasilitas olahraga. Belum terhubung dengan mitra.', 'Demo voucher for sports facilities. No partner is associated with this offer.'],
]);

export function voucherLabel(value: string) {
  return voucherLabels.get(value) ?? value;
}
