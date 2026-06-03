import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";

type RazorpayWebhookEvent = {
  event?: string;
  payload?: {
    payment?: { entity?: RazorpayPaymentEntity };
    payment_link?: { entity?: RazorpayPaymentLinkEntity };
    subscription?: { entity?: RazorpaySubscriptionEntity };
  };
};

type RazorpayPaymentEntity = {
  id?: string;
  notes?: Record<string, unknown> | null;
};

type RazorpayPaymentLinkEntity = {
  id?: string;
  notes?: Record<string, unknown> | null;
};

type RazorpaySubscriptionEntity = {
  id?: string;
  notes?: Record<string, unknown> | null;
};

export async function POST(request: Request) {
  const body = await request.text();
  const signature = (await headers()).get("x-razorpay-signature");
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Razorpay webhook is not configured." }, { status: 400 });
  }

  if (!verifyRazorpayWebhookSignature(body, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid Razorpay webhook signature." }, { status: 400 });
  }

  const event = JSON.parse(body) as RazorpayWebhookEvent;

  if (event.event === "subscription.activated" || event.event === "subscription.charged") {
    const subscription = event.payload?.subscription?.entity;
    const userId = getNote(subscription?.notes, "user_id");

    if (userId) {
      await createServiceClient().from("profiles").upsert({
        id: userId,
        plan: "pro",
        razorpay_payment_id: subscription?.id ?? null,
        updated_at: new Date().toISOString()
      });
    }
  }

  if (event.event === "payment_link.paid") {
    const paymentLink = event.payload?.payment_link?.entity;
    const payment = event.payload?.payment?.entity;
    const userId = getNote(paymentLink?.notes ?? payment?.notes, "user_id");
    const purchaseType = getNote(paymentLink?.notes ?? payment?.notes, "purchase_type");
    const creditAmount = Number(getNote(paymentLink?.notes ?? payment?.notes, "credit_amount") ?? 0);

    if (userId && purchaseType === "credit" && creditAmount > 0) {
      const supabase = createServiceClient();
      const { data: profile } = await supabase.from("profiles").select("credit_balance").eq("id", userId).single();
      const currentBalance = Number(profile?.credit_balance ?? 0);

      await supabase.from("profiles").update({
        credit_balance: currentBalance + creditAmount,
        razorpay_payment_id: payment?.id ?? paymentLink?.id ?? null,
        updated_at: new Date().toISOString()
      }).eq("id", userId);
    }
  }

  return NextResponse.json({ received: true });
}

function getNote(notes: Record<string, unknown> | null | undefined, key: string) {
  const value = notes?.[key];
  return typeof value === "string" ? value : undefined;
}
