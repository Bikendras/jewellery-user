export type RazorpayCheckoutOutcome = "paid" | "failed" | "dismissed";

export type UpdatePaymentResponseFn = (args: {
  orderId: string;
  type: "success" | "failed";
  result: unknown;
}) => Promise<{ success?: boolean; result?: { orderNumber?: string | number } }>;

type RazorpayConstructor = new (options: Record<string, unknown>) => {
  open: () => void;
  on?: (event: string, handler: (resp: unknown) => void) => void;
};

export async function openRazorpayCheckout(params: {
  orderId: string;
  razorpayOrderId: string;
  amount?: number;
  updatePaymentResponse: UpdatePaymentResponseFn;
}): Promise<{ outcome: RazorpayCheckoutOutcome; orderNumber?: string }> {
  const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!key) throw new Error("Missing NEXT_PUBLIC_RAZORPAY_KEY_ID in frontend env");
  const Razorpay = (window as Window & { Razorpay?: RazorpayConstructor }).Razorpay;
  if (!Razorpay) throw new Error("Razorpay SDK not loaded");

  return await new Promise<{ outcome: RazorpayCheckoutOutcome; orderNumber?: string }>(
    (resolve) => {
      let settled = false;
      const settle = (outcome: RazorpayCheckoutOutcome, orderNumber?: string) => {
        if (settled) return;
        settled = true;
        resolve({ outcome, orderNumber });
      };

      const options = {
        key,
        order_id: params.razorpayOrderId,
        amount: params.amount ? Math.round(Number(params.amount) * 100) : undefined,
        name: "MIVORAA",
        description: `Order ${params.orderId}`,
        handler: async (response: {
          razorpay_order_id?: string;
          razorpay_payment_id?: string;
          razorpay_signature?: string;
        }) => {
          try {
            const res = await params.updatePaymentResponse({
              orderId: params.orderId,
              type: "success",
              result: {
                razorpay_order_id: response?.razorpay_order_id,
                razorpay_payment_id: response?.razorpay_payment_id,
                razorpay_signature: response?.razorpay_signature,
              },
            });
            const orderNumber =
              res?.result?.orderNumber != null ? String(res.result.orderNumber) : undefined;
            settle(res?.success === false ? "failed" : "paid", orderNumber);
          } catch {
            settle("failed");
          }
        },
        modal: {
          ondismiss: () => settle("dismissed"),
        },
      };

      const rz = new Razorpay(options);
      try {
        rz.on?.("payment.failed", async (resp: unknown) => {
          try {
            const err =
              resp && typeof resp === "object" && "error" in resp
                ? (resp as { error?: unknown }).error
                : resp;
            await params.updatePaymentResponse({
              orderId: params.orderId,
              type: "failed",
              result: err || resp || {},
            });
          } catch {
            // ignore — outcome is already failed
          }
          settle("failed");
        });
      } catch {
        // older Razorpay SDKs may not expose .on; ignore safely
      }
      rz.open();
    },
  );
}
