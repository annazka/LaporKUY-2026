const automaticMessages = new Map([
  ['Laporan diterima. Menunggu verifikasi operator.', 'Report received. Awaiting operator verification.'],
  ['Pelapor utama mengonfirmasi hasil perbaikan. Poin simulasi diberikan.', 'The original reporter confirmed the repair. Demo points were awarded.'],
]);

export function reportUpdateMessage(message) {
  return automaticMessages.get(message) ?? message;
}
