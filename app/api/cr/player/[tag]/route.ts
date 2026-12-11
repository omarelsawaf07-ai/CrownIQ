import { NextResponse } from "next/server";
import { crFetch, encodeTag, CRPlayer, CRBattle } from "@/lib/clash";

export async function GET(
  _req: Request,
  context: { params: Promise<{ tag: string }> }
) {
  try {
    const { tag } = await context.params;
    const encoded = encodeTag(tag);

    const [player, battles] = await Promise.all([
      crFetch<CRPlayer>(`/players/${encoded}`, 60),
      crFetch<CRBattle[]>(`/players/${encoded}/battlelog`, 60)
    ]);

    return NextResponse.json({
      player,
      battles: Array.isArray(battles) ? battles : []
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load player";
    const status = message.includes("not found") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
