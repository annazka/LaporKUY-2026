import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { safeNext } from "./rules.mjs";
import type { Report, Viewer } from "./types";
const databaseErrors = new Map([
  ["Akses khusus operator.", "Operator access required."],
  ["Aksi tidak valid.", "Invalid action."],
  ["Data voucher tidak valid.", "Invalid voucher details."],
  ["Foto bukti tidak valid.", "Invalid evidence photo."],
  ["Foto tidak valid.", "Invalid photo."],
  ["Hanya laporan yang belum diverifikasi dapat ditolak.", "Only reports awaiting verification can be rejected."],
  ["Isi keterangan minimal 10 karakter.", "Enter at least 10 characters in the details."],
  ["Jelaskan kendala minimal 10 karakter.", "Describe the issue in at least 10 characters."],
  ["Judul, deskripsi, atau alamat belum lengkap.", "Complete the title, description, and address."],
  ["Konfirmasi hanya untuk pelapor utama.", "Only the original reporter can confirm the repair."],
  ["Laporan belum menunggu konfirmasi.", "The report is not awaiting confirmation."],
  ["Laporan belum siap diperbarui.", "The report is not ready for an update."],
  ["Laporan pembanding sudah berubah atau lokasinya tidak sesuai. Coba kirim laporan lagi.", "The matching report has changed or its location no longer matches. Try submitting again."],
  ["Laporan sedang menunggu konfirmasi pelapor.", "The report is awaiting confirmation from the reporter."],
  ["Laporan sudah ditutup.", "This report is closed."],
  ["Laporan sudah diverifikasi.", "This report has already been verified."],
  ["Laporan tidak ditemukan.", "Report not found."],
  ["Lokasi harus berada di Jakarta.", "The location must be in Jakarta."],
  ["Maksimal 10 laporan aktif. Tunggu salah satu laporan selesai.", "You can have up to 10 active reports. Wait until one is resolved before submitting another."],
  ["Perubahan stok tidak valid.", "Invalid stock adjustment."],
  ["Poin kamu belum cukup.", "You do not have enough points."],
  ["Prioritas tidak valid.", "Invalid priority."],
  ["Progres harus meningkat atau tetap, maksimal 99 persen.", "Progress cannot decrease or exceed 99%."],
  ["Silakan masuk terlebih dahulu.", "Please sign in first."],
  ["Stok tidak mencukupi atau melewati batas.", "Stock is insufficient or would exceed the limit."],
  ["Tanggal mulai dan target selesai wajib valid.", "Enter a valid start date and target date."],
  ["Tanggal mulai perbaikan belum tiba.", "The repair start date has not arrived."],
  ["Target baru tidak valid.", "Invalid new target date."],
  ["Tindakan tidak valid.", "Invalid action."],
  ["Unggah foto hasil perbaikan sebelum menyelesaikan pekerjaan.", "Upload a photo of the completed repair before marking the work complete."],
  ["Voucher tidak ditemukan.", "Voucher not found."],
  ["Voucher tidak tersedia.", "Voucher unavailable."],
]);

export const configured = () =>
  Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY);
export async function backend(
  path: string,
  init: RequestInit = {},
  token?: string,
) {
  if (!configured()) throw new Error("The database connection is not configured.");
  const response = await fetch(`${process.env.SUPABASE_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: process.env.SUPABASE_PUBLISHABLE_KEY!,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "Content-Type": "application/json",
      ...init.headers,
    },
    signal: AbortSignal.any([...(init.signal?[init.signal]:[]),AbortSignal.timeout(20000)]),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.msg || payload?.message || payload?.error_description;
    const fallback = "The request failed. Please try again.";
    throw new Error(typeof message === "string" ? databaseErrors.get(message) ?? message : fallback);
  }
  return payload;
}
export async function accessToken() {
  return (await cookies()).get("lk_access")?.value;
}
export const viewer = cache(async (): Promise<Viewer | null> => {
  const token = await accessToken();
  if (!token || !configured()) return null;
  try {
    const u = await backend("/auth/v1/user", {}, token);
    return {
      id: u.id,
      email: u.email,
      role: u.app_metadata?.role === "operator" ? "operator" : "user",
      name: u.user_metadata?.full_name || u.email.split("@")[0],
      emailConfirmed: Boolean(u.email_confirmed_at),
    };
  } catch {
    return null;
  }
});
export async function requireViewer(operator = false, next = "/dashboard") {
  const user = await viewer();
  if (!user)
    redirect(`/?auth=login&next=${encodeURIComponent(safeNext(next))}`);
  if (operator && user.role !== "operator") redirect("/dashboard");
  return user;
}
export async function rpc(name: string, args: Record<string, unknown>, signal?: AbortSignal) {
  const token = await accessToken();
  if (!token) throw new Error("Please sign in first.");
  return backend(
    `/rest/v1/rpc/${name}`,
    { method: "POST", body: JSON.stringify(args), signal },
    token,
  );
}
export async function reports(): Promise<Report[]> {
  if (!configured()) return [];
  return backend(
    "/rest/v1/reports?select=*&order=created_at.desc&limit=200",
    {},
    await accessToken(),
  );
}
export function photoUrl(path: string | null) {
  return path ? `/api/photo?path=${encodeURIComponent(path)}` : null;
}

// Request-scoped cache: never share a citizen's balance across requests.
export const pointBalance = cache(async (): Promise<number | null> => {
  const user = await viewer();
  if (!user) return null;
  try {
    const rows: { amount: number }[] = await backend(
      `/rest/v1/point_ledger?select=amount&user_id=eq.${user.id}`,
      {}, await accessToken(),
    );
    return rows.reduce((sum, row) => sum + row.amount, 0);
  } catch {
    return null;
  }
});
