import { NextResponse } from "next/server";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { buildTransparencyReport } from "@/lib/transparency";

// API PÚBLICA (sem login). Devolve apenas agregados anonimizados; ver lib/transparency-stats.ts.
export const dynamic = "force-dynamic";

const allowed = () =>
  (process.env.PUBLIC_STATS_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const h: Record<string, string> = { Vary: "Origin" };
  if (origin && allowed().includes(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "GET, OPTIONS";
  }
  return h;
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, { status: 204, headers: cors(req) });
}

export async function GET(req: Request) {
  const headers = cors(req);
  try {
    if (!(await rateLimit(`public-stats:${await getClientIp()}`, 60, 60))) {
      return NextResponse.json({ error: "Muitas requisições" }, { status: 429, headers });
    }
    const series = new URL(req.url).searchParams.get("series") ?? undefined;
    if (series !== undefined && !/^[a-z0-9-]{1,60}$/.test(series)) {
      return NextResponse.json({ error: "Parâmetro series inválido" }, { status: 400, headers });
    }
    const report = await buildTransparencyReport({ series });
    return NextResponse.json(report, {
      headers: {
        ...headers,
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500, headers });
  }
}
