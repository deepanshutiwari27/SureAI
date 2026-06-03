import { NextResponse } from "next/server";
import { getAppUser } from "@/lib/app-data";
import { creditTopupCredits } from "@/lib/config";
import { createRazorpayCreditPaymentLink } from "@/lib/razorpay";

export async function POST(request: Request) {
  const user = await getAppUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
  }

  if (user.id === "local-preview" || user.id === "demo-preview") {
    return NextResponse.json({ error: "Billing requires a real account." }, { status: 400 });
  }

  const amountInPaise = Number(process.env.RAZORPAY_CREDIT_AMOUNT_PAISE);
  if (!Number.isInteger(amountInPaise) || amountInPaise <= 0) {
    return NextResponse.json({ error: "Razorpay credit amount is not configured." }, { status: 500 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const checkoutUrl = await createRazorpayCreditPaymentLink({
    amountInPaise,
    appUrl,
    creditAmount: creditTopupCredits,
    userId: user.id,
    userEmail: user.email
  });

  if (!checkoutUrl) {
    return NextResponse.json({ error: "Razorpay did not return a checkout URL." }, { status: 500 });
  }

  return NextResponse.redirect(checkoutUrl, { status: 303 });
}
