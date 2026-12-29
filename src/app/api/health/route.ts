export async function GET() {
  return Response.json({
    ok: true,
    service: "pagar",
    tagline: "India-only salary truth agent",
    jurisdiction: "IN",
    currency: "INR",
    stage: "build",
  });
}
