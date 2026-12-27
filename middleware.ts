import { NextResponse, type NextRequest } from "next/server";

// Filtro rápido (Edge): só verifica a PRESENÇA do cookie. A validação real da
// sessão acontece nas páginas, Server Actions e handlers (lib/session.ts).
const COOKIE = "edukhan_session";

export function middleware(req: NextRequest) {
  if (req.cookies.has(COOKIE)) return NextResponse.next();

  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }
  const target = pathname.startsWith("/admin") ? "/entrar/professor" : "/entrar";
  return NextResponse.redirect(new URL(target, req.url));
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/exam/:path*",
    "/progress/:path*",
    "/announcements/:path*",
    "/pointBank/:path*",
    "/admin/:path*",
    // UploadThing faz a própria autenticação (getSessionUser no middleware dele)
    "/api/((?!uploadthing|auth|public).*)",
  ],
};
