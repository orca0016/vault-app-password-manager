// Static so it also survives `output: "export"`. The app itself never touches a network or database.
export const dynamic = "force-static";

export function GET() {
  return Response.json({ ok: true, app: "vaultapp" });
}
