import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function parseId(value: string): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, "ID inválido");
  return n;
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "JSON inválido");
  }
}

// Formato esperado pelo ra-data-simple-rest para listas.
export function listResponse(resource: string, rows: unknown[]) {
  const total = rows.length;
  return new NextResponse(JSON.stringify(rows), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Range": `${resource} 0-${total}/${total}`,
      "Access-Control-Expose-Headers": "Content-Range",
    },
  });
}

// Defesa contra CSRF nas rotas que alteram dados: exige Origin igual ao Host.
function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost: string | null = null;
  try {
    originHost = origin ? new URL(origin).host : null;
  } catch {
    originHost = null;
  }
  if (!originHost || !host || originHost !== host) {
    throw new HttpError(403, "Origem inválida");
  }
}

type Ctx<P> = { params: Promise<P> };

export function handle<P = Record<string, never>>(
  fn: (req: Request, ctx: Ctx<P>) => Promise<Response>
) {
  return async (req: Request, ctx: Ctx<P>): Promise<Response> => {
    try {
      if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
        assertSameOrigin(req);
      }
      return await fn(req, ctx);
    } catch (err) {
      if (err instanceof HttpError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      if (err instanceof ZodError) {
        return NextResponse.json(
          {
            error: "Dados inválidos",
            issues: err.issues.map((i) => ({
              path: i.path.join("."),
              message: i.message,
            })),
          },
          { status: 400 }
        );
      }
      console.error(err);
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  };
}
