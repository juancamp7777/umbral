import { Suspense } from "react";
import PaymentSuccessContent from "./PaymentSuccessContent";

export default function PaymentSuccessPage() {
  return (
    <main className="min-h-screen bg-transparent text-white flex items-center justify-center">
      <Suspense
        fallback={
          <div className="text-[10px] font-black tracking-[1em] uppercase animate-pulse text-blue-500">
            Validando Transmisión...
          </div>
        }
      >
        <PaymentSuccessContent />
      </Suspense>
    </main>
  );
}
