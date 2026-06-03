import { NextResponse } from "next/server";
import { DEMO_SESSION_COOKIE, demoLogin, isValidDemoCredentials } from "@/lib/demo";
import { isDemoLoginEnabled } from "@/lib/config";

export async function POST(request: Request) {
  if (!isDemoLoginEnabled()) {
    return NextResponse.json({ error: "Demo login is disabled." }, { status: 403 });
  }

  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!isValidDemoCredentials(email, password)) {
    return NextResponse.json({ error: "Invalid demo credentials." }, { status: 401 });
  }

  const response = NextResponse.json({
    ok: true,
    email: demoLogin.email
  });

  response.cookies.set(DEMO_SESSION_COOKIE, "1", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });

  return response;
}
