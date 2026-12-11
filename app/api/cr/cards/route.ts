import { NextResponse } from "next/server";
import { crFetch, CRCard } from "@/lib/clash";

export async function GET() {
  try {
    const data = await crFetch<{ items: CRCard[]; supportItems?: CRCard[] }>("/cards", 86400);
    return NextResponse.json({
      items: data.items || [],
      supportItems: data.supportItems || [],
      count: data.items?.length || 0
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load cards";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
