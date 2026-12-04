import { NextResponse } from "next/server";
import { viewer } from "./backend";
export async function authorize(request: Request, operator = false) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin)
    throw new Error("Invalid request origin.");
  const user = await viewer();
  if (!user) throw new Error("Please sign in first.");
  if (operator && user.role !== "operator")
    throw new Error("Operator access required.");
  return user;
}
export function failure(error: unknown) {
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "The request failed." },
    { status: 400 },
  );
}
