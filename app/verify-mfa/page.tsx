"use client";
import { tL } from "@/lib/languages";

import { supabase } from "@/lib/supabaseClient";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { createRecoveryCodes, hashCode } from "@/lib/mfa-utils";
import { useLang } from "@/context/LanguageContext";
import TwoFactorGuide, { TotpManualEntry } from "@/components/TwoFactorGuide";
import { PasskeyOffer } from "@/components/PasskeyManager";
import { shouldOfferPasskey } from "@/lib/passkeys";
import { Fingerprint } from "lucide-react";

export default function MfaVerificationPage() {
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [factorId, setFactorId] = useState("");
  const [isSetup, setIsSetup] = useState(false); // Determina si es primera vez o login
  const [statusKnown, setStatusKnown] = useState(false); // ya sabemos si es configuración o ingreso
  const [totpSecret, setTotpSecret] = useState<string | null>(null); // clave para escribir a mano
  const [totpUri, setTotpUri] = useState<string | null>(null); // abre la app desde el celular
  const [offerPasskey, setOfferPasskey] = useState(false); // "¿Sin código la próxima vez?" (huella / Face ID)
  const [passkeyHint, setPasskeyHint] = useState(false); // aviso arriba del código

  // 1. Estados para la Bóveda de Rescate
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [showCodes, setShowCodes] = useState(false);
  // 🕵️ AQUÍ VA EL NUEVO INTERRUPTOR:
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  // 🕵️ SENSORES DE PROTOCOLO DE CUARENTENA (48H)
  const [requestPending, setRequestPending] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [userId, setUserId] = useState<string | null>(null);

  // Idioma global (6 idiomas), sincronizado con el Header
  const { lang } = useLang();

  const router = useRouter();

  useEffect(() => {
    checkMfaStatus();

    // 🕵️ Sincronizador de Cuarentena
    const checkPendingRequest = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("mfa_recovery_requests")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "pending")
        .maybeSingle();

      if (data) {
        setRequestPending(true);
        const expires = new Date(data.expires_at).getTime();
        const diff = expires - new Date().getTime();
        const hours = Math.max(0, Math.floor(diff / (1000 * 60 * 60)));
        const mins = Math.max(0, Math.floor((diff / (1000 * 60)) % 60));
        setTimeLeft(`${hours}h ${mins}m`);
      }
    };
    checkPendingRequest();

    // Aviso de huella / Face ID: solo si está disponible y aún no tiene ninguna activada.
    let alive = true;
    shouldOfferPasskey().then((ok) => {
      if (alive && ok) setPasskeyHint(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // --- 🛰️ FUNCIÓN: VERIFICADOR DE ESTADO MFA ---
  const checkMfaStatus = async () => {
    // Revisamos los factores del usuario actual
    const { data: factors, error } = await supabase.auth.mfa.listFactors();

    if (error) {
      console.error("Error al obtener factores:", error);
      setStatusKnown(true);
      return;
    }

    const totpFactor = factors?.totp[0];

    if (!totpFactor || totpFactor.status !== "verified") {
      // ⚡ FASE DE CONFIGURACIÓN (Primera vez)
      setIsSetup(true);
      setupNewMfa();
    } else {
      // ⚡ FASE DE LOGIN (Ya tiene configurado el 2FA)
      setIsSetup(false);
      setFactorId(totpFactor.id);
    }
    setStatusKnown(true);
  };

  // Tras validar: si se puede, ofrecemos huella / Face ID una vez; si no, al panel como siempre.
  const goToPanel = async () => {
    if (await shouldOfferPasskey()) {
      setShowCodes(false);
      setOfferPasskey(true);
      setLoading(false);
      return;
    }
    router.push("/explore");
    router.refresh();
  };

  const setupNewMfa = async () => {
    // Genera el secreto y el QR para Google Authenticator
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      issuer: "Umbral Security",
    });

    if (error) {
      alert(
        tL(
          lang,
          "No pudimos preparar la verificación en dos pasos. Recarga la página e inténtalo otra vez.",
          "We couldn't set up two-step verification. Reload the page and try again.",
        ),
      );
      return;
    }

    setFactorId(data.id);
    setQrCode(data.totp.qr_code);
    setTotpSecret(data.totp.secret || null);
    setTotpUri(data.totp.uri || null);
  };

  const saveRecoveryCodes = async (codes: string[]) => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    // Convertimos cada código en un hash antes de guardarlo
    const hashedEntries = await Promise.all(
      codes.map(async (code) => ({
        user_id: userData.user?.id,
        code_hash: await hashCode(code),
      })),
    );

    const { error } = await supabase
      .from("user_mfa_recovery_codes")
      .insert(hashedEntries);

    if (error) {
      console.error("Error crítico guardando llaves de rescate:", error);
      alert(
        tL(
          lang,
          "Error en la bóveda de rescate. Por favor, captura pantalla de tus códigos.",
          "Recovery vault error. Please take a screenshot of your codes.",
        ),
      );
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 1. Desafío criptográfico con Supabase
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error) throw challenge.error;

      // 2. Validación del código TOTP
      const verify = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code: verifyCode,
      });

      if (verify.error) throw verify.error;

      // --- 🛡️ PROTOCOLO DE RESCATE UMBRAL (AQUÍ VA EL CAMBIO) ---
      if (isSetup) {
        const newCodes = createRecoveryCodes();

        // ⚡ BLOQUEO DE SEGURIDAD: Primero aseguramos que la DB los guardó
        try {
          await saveRecoveryCodes(newCodes); // 🛰️ Esperamos confirmación de Supabase
          setRecoveryCodes(newCodes);
          setShowCodes(true); // 🔓 Solo si se guardaron, mostramos el overlay al usuario
          setLoading(false);
        } catch (dbError) {
          // Si Supabase falla, NO mostramos los códigos (evitamos un falso positivo)
          alert(
            tL(
              lang,
              "Error crítico: No se pudo asegurar la bóveda de rescate en la nube. Reintenta.",
              "Critical error: the recovery vault couldn't be secured in the cloud. Try again.",
            ),
          );
          setLoading(false);
          return;
        }
      } else {
        // Acceso normal para usuarios ya enrolados
        await goToPanel();
      }
      // --- 🛡️ FIN PROTOCOLO ---
    } catch (error: any) {
      alert(
        tL(lang, "Secuencia de acceso abortada.", "Access aborted."),
      );
      setLoading(false);
    }
  };

  const handleRecoveryVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 1. Identificamos quién está intentando el rescate
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user)
        throw new Error(
          tL(lang, "Sesión no encontrada", "Session not found"),
        );

      // 2. Criptografía: Convertimos la llave UMB- en su huella digital SHA-256
      const inputHash = await hashCode(verifyCode);

      // 3. El Momento de la Verdad: Llamamos al Juez en la DB (RPC)
      // Este procedimiento verifica el hash y "quema" el código para que no se use más
      const { data: isValid, error } = await supabase.rpc(
        "verify_and_consume_recovery_code",
        {
          u_id: user.id,
          provided_hash: inputHash,
        },
      );

      if (error || !isValid) {
        throw new Error(
          tL(lang, "Llave de rescate inválida o ya utilizada por el sistema.", "Recovery key invalid or already consumed by the system."),
        );
      }

      // 4. ÉXITO TOTAL: El búnker reconoce la llave de emergencia
      // IMPORTANTE: Como el MFA es obligatorio, redirigimos a /explore
      router.push("/explore");
      router.refresh();
    } catch (error: any) {
      alert(error.message);
      setLoading(false);
    }
  };

  const requestEmergencyReset = async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error(tL(lang, "Sesión no encontrada", "Session not found"));

      const { error } = await supabase
        .from("mfa_recovery_requests")
        .insert([{ user_id: user.id }]);

      if (error)
        throw new Error(
          tL(lang, "Ya existe una solicitud activa de 48h.", "An active 48h request already exists."),
        );

      setRequestPending(true);
      alert(
        tL(lang, "PROTOCOL DE 48H ACTIVADO. El búnker entrará en cuarentena.", "48H PROTOCOL ACTIVATED. Vault entering quarantine."),
      );
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const cancelEmergencyReset = async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Eliminamos la solicitud pendiente para liberar el búnker
      const { error } = await supabase
        .from("mfa_recovery_requests")
        .delete()
        .eq("user_id", user.id)
        .eq("status", "pending");

      if (error) throw error;

      setRequestPending(false);
      alert(
        tL(lang, "PROTOCOLO ABORTADO. Acceso normal restaurado.", "PROTOCOL ABORTED. Normal access restored."),
      );
    } catch (error: any) {
      alert("Error: " + error.message);
    } finally {
      setLoading(false);
    }
  };
  const handleUploadID = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "document" | "selfie",
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const fileName = `${user.id}/${type}-${Date.now()}.jpg`;

      // 1. Subir al Bucket Privado
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("identity-vault")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // 2. Registrar en la tabla de identity_verifications
      const updateField =
        type === "document"
          ? { document_url: fileName }
          : { selfie_url: fileName };

      await supabase
        .from("identity_verifications")
        .upsert({ user_id: user.id, ...updateField });

      alert(
        tL(lang, "Archivo cargado. Procesando biometría...", "File uploaded. Processing biometrics..."),
      );
    } catch (error: any) {
      alert(tL(lang, "Error de carga:", "Upload error:") + " " + error.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <main className="min-h-screen flex items-center justify-center bg-transparent px-6 pt-16 pb-32 font-sans overflow-hidden relative">
      <div className="absolute top-1/2 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-600/10 blur-[120px] animate-pulse" />

      <div className="w-full max-w-md bg-[#0a0a0a] border border-white/5 p-8 sm:p-12 rounded-[50px] shadow-2xl">
        <div className="text-center mb-10">
          <div className="inline-flex h-16 w-16 rounded-[22px] bg-red-600/20 border border-red-500/50 items-center justify-center mb-6 shadow-[0_0_30px_rgba(220,38,38,0.3)]">
            <span className="text-red-500 font-black text-2xl">🛡️</span>
          </div>
          <h1 className="text-2xl font-black uppercase tracking-widest text-white">
            {isSetup
              ? tL(lang, "INICIALIZAR BÓVEDA", "INITIALIZE VAULT")
              : tL(lang, "AUTORIZACIÓN REQUERIDA", "AUTHORIZATION REQUIRED")}
          </h1>
          {statusKnown && (
            <p className="text-gray-400 mt-4 text-[13px] leading-relaxed">
              {requestPending
                ? tL(
                    lang,
                    "Tu recuperación de acceso está en curso.",
                    "Your access recovery is in progress.",
                  )
                : isSetup
                  ? tL(
                      lang,
                      "Activa la verificación en dos pasos: además de tu contraseña, te pediremos un código de tu celular. Así nadie entra aunque sepa tu contraseña.",
                      "Turn on two-step verification: besides your password, we'll ask for a code from your phone. That way no one gets in even if they know your password.",
                    )
                  : isRecoveryMode
                    ? tL(
                        lang,
                        "Escribe una de tus llaves de emergencia para entrar.",
                        "Enter one of your emergency keys to sign in.",
                      )
                    : tL(
                        lang,
                        "Escribe el código de 6 dígitos que muestra tu app de autenticación.",
                        "Enter the 6-digit code shown in your authenticator app.",
                      )}
            </p>
          )}
          {/* 👆 Aviso: con huella / Face ID / patrón ya no hace falta el código */}
          {passkeyHint && statusKnown && !isSetup && !requestPending && !isRecoveryMode && (
            <div className="mt-6 flex items-start gap-3 text-left rounded-2xl border border-blue-500/25 bg-blue-600/[0.07] p-4">
              <Fingerprint className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" aria-hidden />
              <p className="text-[13px] leading-relaxed text-gray-300">
                <span className="font-bold text-white">
                  {tL(lang, "¿No quieres escribir el código cada vez?", "Tired of typing the code every time?")}
                </span>{" "}
                {tL(
                  lang,
                  "Valida este código y activa tu huella, Face ID, patrón o PIN: la próxima vez entrarás sin código.",
                  "Verify this code and turn on fingerprint, Face ID, pattern or PIN: next time you'll get in without a code.",
                )}
              </p>
            </div>
          )}
        </div>

        {statusKnown && !requestPending && isSetup && (
          <TwoFactorGuide lang={lang} mode="setup" defaultOpen className="mb-8" />
        )}

        {isSetup && qrCode && (
          <div className="mb-8 flex flex-col items-center animate-in fade-in duration-700">
            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest text-center mb-4">
              {tL(
                lang,
                "Escanea este código con tu app de autenticación",
                "Scan this code with your authenticator app",
              )}
            </p>
            <div className="p-2 bg-white rounded-xl shadow-[0_0_40px_rgba(255,255,255,0.1)]">
              <img
                src={qrCode}
                alt={tL(
                  lang,
                  "Código QR para tu app de autenticación",
                  "QR code for your authenticator app",
                )}
                className="w-48 h-48"
              />
            </div>
            {totpSecret && <TotpManualEntry lang={lang} secret={totpSecret} uri={totpUri} />}
          </div>
        )}

        {/* --- 🛡️ MONITOR DE CUARENTENA O FORMULARIO --- */}
        {requestPending ? (
          <div className="bg-red-500/5 border border-red-500/20 p-8 rounded-[32px] text-center animate-in fade-in zoom-in duration-500">
            <div className="h-12 w-12 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/50">
              <span className="animate-pulse">⏳</span>
            </div>
            <p className="text-[10px] text-red-500 font-black uppercase tracking-[0.3em] mb-3">
              ⚠️ {tL(lang, "BÓVEDA EN CUARENTENA", "VAULT IN QUARANTINE")}
            </p>
            <p className="text-gray-400 text-[10px] uppercase leading-relaxed font-medium mb-6 text-center">
              {tL(lang, "Solicitud en proceso. Tiempo restante:", "Request in progress. Time left:")}
              <br />
              <span className="text-white font-mono text-2xl block mt-2 tracking-widest">
                {timeLeft}
              </span>
            </p>
            {/* --- 📂 CARGADOR DE IDENTIDAD BIOMÉTRICA --- */}
            <div className="mt-6 mb-8 p-4 border border-dashed border-white/10 rounded-2xl bg-black/40">
              <p className="text-[9px] text-gray-500 uppercase tracking-widest mb-4">
                {tL(
                  lang,
                  "Filtro de Seguridad Nivel 2: Sube tu ID o Pasaporte",
                  "Security Filter Level 2: Upload your ID or Passport",
                )}
              </p>

              <div className="flex flex-col gap-3">
                <label className="cursor-pointer bg-white/5 hover:bg-white/10 border border-white/5 p-4 rounded-xl text-center transition-all">
                  <span className="text-[10px] text-white font-bold uppercase tracking-tighter">
                    📷 {tL(lang, "Capturar Documento (Frontal)", "Capture Document (Front)")}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={(e) => handleUploadID(e, "document")}
                  />
                </label>

                <label className="cursor-pointer bg-white/5 hover:bg-white/10 border border-white/5 p-4 rounded-xl text-center transition-all">
                  <span className="text-[10px] text-white font-bold uppercase tracking-tighter">
                    👤 {tL(lang, "Capturar Selfie en Vivo", "Capture Live Selfie")}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    capture="user"
                    onChange={(e) => handleUploadID(e, "selfie")}
                  />
                </label>
              </div>
            </div>

            <button
              onClick={cancelEmergencyReset}
              className="text-[9px] text-gray-600 hover:text-red-400 uppercase font-black tracking-[0.2em] transition-colors"
            >
              [ {tL(lang, "ABORTAR Y CANCELAR PROTOCOLO", "ABORT AND CANCEL PROTOCOL")} ]
            </button>
          </div>
        ) : (
          <form
            onSubmit={isRecoveryMode ? handleRecoveryVerify : handleVerify}
            className="space-y-6"
          >
            <div className="space-y-3">
              <input
                type="text"
                required
                maxLength={isRecoveryMode ? 13 : 6}
                inputMode={isRecoveryMode ? "text" : "numeric"}
                autoComplete={isRecoveryMode ? "off" : "one-time-code"}
                aria-label={
                  isRecoveryMode
                    ? tL(lang, "Llave de emergencia", "Emergency key")
                    : tL(lang, "Código de 6 dígitos", "6-digit code")
                }
                className="w-full bg-black border border-white/10 p-5 rounded-2xl outline-none focus:border-red-500/50 transition-all text-white text-center text-3xl tracking-[0.2em] font-mono placeholder:text-gray-800"
                placeholder={isRecoveryMode ? "UMB-XXXX-XXXX" : "000000"}
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.toUpperCase())}
              />
            </div>

            <button
              disabled={
                loading ||
                (isRecoveryMode
                  ? verifyCode.length < 13
                  : verifyCode.length !== 6)
              }
              className="w-full bg-red-600/80 text-white font-black py-5 rounded-2xl hover:bg-red-500 transition-all disabled:opacity-50 uppercase text-[11px] tracking-[0.4em] shadow-[0_0_20px_rgba(220,38,38,0.2)]"
            >
              {loading
                ? "..."
                : isRecoveryMode
                  ? tL(lang, "USAR LLAVE", "USE KEY")
                  : tL(lang, "VALIDAR CÓDIGO", "VERIFY CODE")}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsRecoveryMode(!isRecoveryMode);
                setVerifyCode("");
              }}
              className="w-full text-[9px] text-gray-500 uppercase font-black tracking-[0.3em] hover:text-red-500 transition-colors pt-2"
            >
              {isRecoveryMode
                ? tL(lang, "← Volver", "← Back")
                : tL(lang, "¿Perdiste tu celular?", "Lost your phone?")}
            </button>

            {statusKnown && !isSetup && (
              <TwoFactorGuide
                key={isRecoveryMode ? "recovery" : "verify"}
                lang={lang}
                mode={isRecoveryMode ? "recovery" : "verify"}
                className="mt-2"
              />
            )}
          </form>
        )}

        {/* --- ☢️ BOTÓN DE ÚLTIMA INSTANCIA --- */}
        {!requestPending && !isSetup && (
          <button
            onClick={requestEmergencyReset}
            type="button"
            className="w-full mt-8 text-[8px] text-gray-700 hover:text-red-500 transition-colors uppercase tracking-[0.4em] font-bold"
          >
            {tL(
              lang,
              "¿No tienes llaves? Iniciar recuperación de 48h",
              "No keys? Start 48h recovery",
            )}
          </button>
        )}
      </div>
      {/* --- 🛡️ OVERLAY DE LLAVES DE EMERGENCIA --- */}
      {showCodes && (
        <div className="absolute inset-0 z-50 bg-[#050505] flex flex-col items-center justify-center p-8 animate-in fade-in zoom-in duration-500">
          <div className="max-w-sm w-full bg-[#0a0a0a] border border-red-500/30 p-10 rounded-[50px] shadow-[0_0_100px_rgba(220,38,38,0.1)] relative overflow-hidden">
            {/* Decoración de fondo */}
            <div className="absolute -top-24 -right-24 h-48 w-48 bg-red-600/10 blur-[80px]" />

            <div className="text-center mb-8">
              <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-2">
                ⚠️ {tL(lang, "LLAVES DE EMERGENCIA", "EMERGENCY KEYS")}
              </h2>
              <p className="text-[9px] text-gray-500 uppercase tracking-[0.3em] leading-relaxed font-bold">
                {tL(lang, "Guarda estos códigos ahora. Si pierdes tu celular, es la ÚNICA forma de recuperar el acceso a Umbral.", "Save these codes now. If you lose your phone, this is the ONLY way to regain access to Umbral.")}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 mb-10 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {recoveryCodes.map((code, i) => (
                <div
                  key={i}
                  className="bg-black border border-white/5 p-4 rounded-2xl text-center font-mono text-red-500 text-sm font-black tracking-widest shadow-inner"
                >
                  {code}
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                goToPanel();
              }}
              className="w-full bg-white text-black font-black py-5 rounded-2xl hover:bg-red-600 hover:text-white transition-all uppercase text-[10px] tracking-[0.4em] shadow-xl"
            >
              {tL(lang, "HE GUARDADO LAS LLAVES", "KEYS SECURED")}
            </button>
          </div>
        </div>
      )}

      {/* --- 👆 OFERTA: ENTRAR CON HUELLA / FACE ID (solo si está disponible) --- */}
      {offerPasskey && (
        <PasskeyOffer
          lang={lang}
          onDone={() => {
            router.push("/explore");
            router.refresh();
          }}
        />
      )}
    </main>
  );
}
