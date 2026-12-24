import { getSentinelXBreaker } from "@/lib/sentinelx.mjs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return getSentinelXBreaker().guard(() => Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }));
}
