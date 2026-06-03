import { createHmac, timingSafeEqual } from "crypto";

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

type RazorpayPaymentLink = {
  short_url?: string;
};

type RazorpaySubscription = {
  short_url?: string;
};

export type RazorpayNotes = {
  user_id: string;
  purchase_type: "subscription" | "credit";
  credit_amount?: string;
};

function getCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured.");
  }

  return { keyId, keySecret };
}

async function razorpayRequest<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const { keyId, keySecret } = getCredentials();
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  const response = await fetch(`${RAZORPAY_API_BASE}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Razorpay request failed (${response.status}): ${errorBody}`);
  }

  return response.json() as Promise<T>;
}

export async function createRazorpaySubscriptionLink(params: {
  planId: string;
  userId: string;
  userEmail?: string | null;
}) {
  const subscription = await razorpayRequest<RazorpaySubscription>("/subscriptions", {
    plan_id: params.planId,
    total_count: Number(process.env.RAZORPAY_PRO_TOTAL_COUNT || 12),
    quantity: 1,
    customer_notify: true,
    notes: {
      user_id: params.userId,
      purchase_type: "subscription"
    } satisfies RazorpayNotes,
    notify_info: params.userEmail ? { notify_email: params.userEmail } : undefined
  });

  return subscription.short_url;
}

export async function createRazorpayCreditPaymentLink(params: {
  amountInPaise: number;
  appUrl: string;
  creditAmount: number;
  userId: string;
  userEmail?: string | null;
}) {
  const paymentLink = await razorpayRequest<RazorpayPaymentLink>("/payment_links", {
    amount: params.amountInPaise,
    currency: "INR",
    accept_partial: false,
    description: `${params.creditAmount.toLocaleString()} SureAI credits`,
    customer: params.userEmail ? { email: params.userEmail } : undefined,
    callback_url: `${params.appUrl}/dashboard/billing?checkout=success`,
    callback_method: "get",
    notes: {
      user_id: params.userId,
      purchase_type: "credit",
      credit_amount: String(params.creditAmount)
    } satisfies RazorpayNotes
  });

  return paymentLink.short_url;
}

export function verifyRazorpayWebhookSignature(body: string, signature: string, secret: string) {
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return receivedBuffer.length === expectedBuffer.length && timingSafeEqual(receivedBuffer, expectedBuffer);
}
