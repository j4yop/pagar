import { connection } from "next/server";
import { isSarvamConfigured } from "@/lib/sarvam/client";

export async function GET() {
  await connection();
  return Response.json(
    {
      ok: true,
      service: "pagar",
      tagline: "India-only salary truth agent",
      jurisdiction: "IN",
      currency: "INR",
      stage: "build",
      documentAi: isSarvamConfigured() ? "configured" : "manual-fallback",
      voice: isSarvamConfigured() ? "configured" : "text-fallback",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
