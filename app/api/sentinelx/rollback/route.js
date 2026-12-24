import { getSentinelXBreaker } from "@/lib/sentinelx.mjs";
export const runtime = "nodejs";
export async function POST(request) {
  return getSentinelXBreaker().rollback(request);
}
