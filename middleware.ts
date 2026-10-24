import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isAdminId } from "@/lib/admin-ids";

const isProtectedRoute = createRouteMatcher([
  "/marketing(.*)",
  "/api/webhooks/stripe(.*)",
  "/forum(.*)",
  "/admin(.*)",
]);

// APIs usadas só pelo painel admin
const isAdminApi = createRouteMatcher([
  "/api/students(.*)",
  "/api/exams(.*)",
  "/api/questions(.*)",
  "/api/question_options(.*)",
  "/api/exam_results(.*)",
  "/api/announcements(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) await auth.protect();

  const { userId } = await auth();

  if (isAdminApi(req)) {
    if (!userId) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }
    if (!isAdminId(userId)) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }
  }

  if (req.nextUrl.pathname.startsWith("/admin") && !isAdminId(userId)) {
    return NextResponse.redirect(new URL("/", req.url));
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
