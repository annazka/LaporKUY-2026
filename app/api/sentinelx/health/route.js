export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    if (!process.env.GEMINI_API_KEY) throw new Error("Missing dependency credentials");
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", {
      headers: { "x-goog-api-key": process.env.GEMINI_API_KEY },
      signal: AbortSignal.timeout(5000),
      redirect: "error",
      cache: "no-store",
    });
    if (response.ok) return Response.json({ ok: true }, { headers });
  } catch {
    // Report only dependency availability.
  }
  return Response.json({ ok: false }, { status: 503, headers });
}
