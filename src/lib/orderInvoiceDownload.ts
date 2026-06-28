import axios from "axios";
import { env } from "@/config/env";
import { toast } from "sonner";
import { buildInvoiceClientPdf } from "@/lib/buildInvoiceClientPdf";
import type { OrderInvoicePayload } from "@/lib/invoicePdfTypes";

function authorizationHeader(): Record<string, string> | undefined {
  if (typeof document === "undefined") return undefined;
  const tokenFromEnv = env.userToken?.trim() ? env.userToken.trim() : undefined;
  const tokenFromCookie = document.cookie
    .split("; ")
    .find((row) => row.startsWith("access_token_user=") || row.startsWith("auth_token="))
    ?.split("=")[1];
  const tokenRaw = tokenFromCookie ?? tokenFromEnv;
  if (!tokenRaw) return undefined;
  try {
    return { authorization: decodeURIComponent(tokenRaw) };
  } catch {
    return { authorization: tokenRaw };
  }
}

async function blobStartsWithPdf(blob: Blob): Promise<boolean> {
  if (blob.size < 4) return false;
  const head = await blob.slice(0, 5).text();
  return head.startsWith("%PDF");
}

export async function downloadOrderInvoice(orderNumber: string): Promise<boolean> {
  const id = encodeURIComponent(orderNumber);
  const url = `${env.apiUrl}/orders/myInvoiceData/${id}`;

  if (!env.apiUrl?.trim()) {
    toast.error("API is not configured.");
    return false;
  }

  try {
    const res = await axios.post<{ invoice?: OrderInvoicePayload; message?: string }>(
      url,
      {},
      {
        validateStatus: () => true,
        withCredentials: true,
        headers: {
          ...authorizationHeader(),
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          Pragma: "no-cache",
          "If-None-Match": "",
        },
      },
    );

    if (res.status !== 200) {
      const fromBody =
        res.data && typeof res.data === "object" && typeof res.data.message === "string"
          ? res.data.message.trim()
          : "";
      const message =
        fromBody ||
        (res.status === 403
          ? "You are not allowed to download this invoice."
          : res.status === 404
            ? "Invoice could not be loaded for this order."
            : "Could not download the invoice. Please try again later.");
      toast.error(message);
      return false;
    }

    const payload = res.data?.invoice;
    if (!payload || typeof payload !== "object") {
      toast.error("Invalid invoice response from server.");
      return false;
    }

    const pdfBlob = buildInvoiceClientPdf(payload);
    if (!(await blobStartsWithPdf(pdfBlob))) {
      toast.error("Could not build the invoice PDF.");
      return false;
    }

    const href = URL.createObjectURL(pdfBlob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `invoice-${orderNumber}.pdf`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(href);

    return true;
  } catch {
    toast.error("Invoice not available yet, or could not be downloaded.");
    return false;
  }
}
