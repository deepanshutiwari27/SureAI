import { NextResponse } from "next/server";
import { getAppUser } from "@/lib/app-data";
import { createRazorpaySubscriptionLink } from "@/lib/razorpay";

export async function POST(request: Request) {
  const user = await getAppUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
  }

  if (user.id === "local-preview" || user.id === "demo-preview") {
    return NextResponse.json({ error: "Billing requires a real account." }, { status: 400 });
  }

  const planId = process.env.RAZORPAY_PRO_PLAN_ID;

  if (!planId) {
    return NextResponse.json({ error: "Razorpay Pro plan ID is not configured." }, { status: 500 });
  }

  const checkoutUrl = await createRazorpaySubscriptionLink({
    planId,
    userId: user.id,
    userEmail: user.email
  });

  if (!checkoutUrl) {
    return NextResponse.json({ error: "Razorpay did not return a checkout URL." }, { status: 500 });
  }

  return NextResponse.redirect(checkoutUrl, { status: 303 });
}
