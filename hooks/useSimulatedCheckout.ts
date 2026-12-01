import { useState } from "react";
import { useStorefront } from "@/app/shop/StorefrontContext";

type CheckoutMode = "demo" | "purchase";
type PaymentMethod = "webpay_simulado" | "transferencia_simulada";

type CheckoutResponse = {
  error?: string;
  mode?: CheckoutMode;
  orderId?: string | null;
  totalClp?: number;
  productStocks?: Array<{ id: string; stock: number }>;
};

export function useSimulatedCheckout() {
  const { completeCheckout } = useStorefront();
  const [mode, setMode] = useState<CheckoutMode>("demo");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("webpay_simulado");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    mode: CheckoutMode;
    orderId: string | null;
    totalClp: number;
  } | null>(null);

  function selectMode(nextMode: CheckoutMode) {
    setMode(nextMode);
    setError("");
  }

  function selectPaymentMethod(nextMethod: PaymentMethod) {
    setPaymentMethod(nextMethod);
    setError("");
  }

  function reset() {
    setError("");
    setResult(null);
  }

  async function confirm() {
    setError("");
    setResult(null);
    setIsProcessing(true);

    try {
      const response = await fetch("/api/checkout/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, paymentMethod }),
      });
      const body = (await response.json()) as CheckoutResponse;
      if (!response.ok || !body.mode || typeof body.totalClp !== "number") {
        throw new Error(body.error ?? "No se pudo confirmar la simulación.");
      }

      completeCheckout(body.productStocks ?? []);
      setResult({
        mode: body.mode,
        orderId: body.orderId ?? null,
        totalClp: body.totalClp,
      });
    } catch (requestError) {
      console.error("Error al confirmar el pago simulado:", requestError);
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo conectar para confirmar la simulación.",
      );
    } finally {
      setIsProcessing(false);
    }
  }

  return {
    mode,
    paymentMethod,
    isProcessing,
    error,
    result,
    selectMode,
    selectPaymentMethod,
    reset,
    confirm,
  };
}
