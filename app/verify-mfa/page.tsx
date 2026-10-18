"use client";

import { supabase } from "@/lib/supabaseClient";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { createRecoveryCodes, hashCode } from "@/lib/mfa-utils";

export default function MfaVerificationPage() {
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [factorId, setFactorId] = useState("");
  const [isSetup, setIsSetup] = useState(false); // Determina si es primera vez o login

  // 1. Estados para la Bóveda de Rescate
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [showCodes, setShowCodes] = useState(false);
  // 🕵️ AQUÍ VA EL NUEVO INTERRUPTOR:
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  // 🕵️ SENSORES DE PROTOCOLO DE CUARENTENA (48H)
  const [requestPending, setRequestPending] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [userId, setUserId] = useState<string | null>(null);

  // 2. Variable para el idioma (puedes usar el mismo sistema que en el Login)
  const [lang, setLang] = useState<"es" | "en">("es");

  // 3. (Opcional) Efecto para cargar el idioma guardado
  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);
  }, []);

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
  }, []);

  // --- 🛰️ FUNCIÓN: VERIFICADOR DE ESTADO MFA ---
  const checkMfaStatus = async () => {
    // Revisamos los factores del usuario actual
    const { data: factors, error } = await supabase.auth.mfa.listFactors();

    if (error) {
      console.error("Error al obtener factores:", error);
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
  };

  const setupNewMfa = async () => {
    // Genera el secreto y el QR para Google Authenticator
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      issuer: "Umbral Security",
    });

    if (error) {
      alert("Error al inicializar la bóveda MFA.");
      return;
    }

    setFactorId(data.id);
    setQrCode(data.totp.qr_code);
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
        "Error en la bóveda de rescate. Por favor, captura pantalla de tus códigos.",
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
            "Error crítico: No se pudo asegurar la bóveda de rescate en la nube. Reintenta.",
          );
          setLoading(false);
          return;
        }
      } else {
        // Acceso normal para usuarios ya enrolados
        router.push("/explore");
        router.refresh();
      }
      // --- 🛡️ FIN PROTOCOLO ---
    } catch (error: any) {
      alert(
        lang === "es" ? "Secuencia de acceso abortada." : "Access aborted.",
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
          lang === "es" ? "Sesión no encontrada" : "Session not found",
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
          lang === "es"
            ? "Llave de rescate inválida o ya utilizada por el sistema."
            : "Recovery key invalid or already consumed by the system.",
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
      if (!user) throw new Error("Sesión no encontrada");

      const { error } = await supabase
        .from("mfa_recovery_requests")
        .insert([{ user_id: user.id }]);

      if (error)
        throw new Error(
          lang === "es"
            ? "Ya existe una solicitud activa de 48h."
            : "An active 48h request already exists.",
        );

      setRequestPending(true);
      alert(
        lang === "es"
          ? "PROTOCOL DE 48H ACTIVADO. El búnker entrará en cuarentena."
          : "48H PROTOCOL ACTIVATED. Vault entering quarantine.",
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
        lang === "es"
          ? "PROTOCOLO ABORTADO. Acceso normal restaurado."
          : "PROTOCOL ABORTED. Normal access restored.",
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
        lang === "es"
          ? "Archivo cargado. Procesando biometría..."
          : "File uploaded. Processing biometrics...",
      );
    } catch (error: any) {
      alert("Error de carga: " + error.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <main className="min-h-screen flex items-center justify-center bg-transparent px-6 font-sans overflow-hidden relative">
      <div className="absolute top-1/2 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-600/10 blur-[120px] animate-pulse" />

      <div className="w-full max-w-md bg-[#0a0a0a] border border-white/5 p-12 rounded-[50px] shadow-2xl">
        <div className="text-center mb-10">
          <div className="inline-flex h-16 w-16 rounded-[22px] bg-red-600/20 border border-red-500/50 items-center justify-center mb-6 shadow-[0_0_30px_rgba(220,38,38,0.3)]">
            <span className="text-red-500 font-black text-2xl">🛡️</span>
          </div>
          <h1 className="text-2xl font-black uppercase tracking-widest text-white">
            {isSetup ? "INICIALIZAR BÓVEDA" : "AUTORIZACIÓN REQUERIDA"}
          </h1>
          <p className="text-gray-500 mt-3 text-[10px] uppercase tracking-[0.3em]">
            Nivel de Seguridad AAL2
          </p>
        </div>

        {isSetup && qrCode && (
          <div className="mb-8 flex flex-col items-center animate-in fade-in duration-700">
            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest text-center mb-4">
              Escanea con Google Authenticator
            </p>
            <div className="p-2 bg-white rounded-xl shadow-[0_0_40px_rgba(255,255,255,0.1)]">
              <img src={qrCode} alt="QR Code MFA" className="w-48 h-48" />
            </div>
          </div>
        )}

        {/* --- 🛡️ MONITOR DE CUARENTENA O FORMULARIO --- */}
        {requestPending ? (
          <div className="bg-red-500/5 border border-red-500/20 p-8 rounded-[32px] text-center animate-in fade-in zoom-in duration-500">
            <div className="h-12 w-12 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/50">
              <span className="animate-pulse">⏳</span>
            </div>
            <p className="text-[10px] text-red-500 font-black uppercase tracking-[0.3em] mb-3">
              ⚠️ BÓVEDA EN CUARENTENA
            </p>
            <p className="text-gray-400 text-[10px] uppercase leading-relaxed font-medium mb-6 text-center">
              {lang === "es"
                ? "Solicitud en proceso. Tiempo restante:"
                : "Request in progress. Time left:"}
              <br />
              <span className="text-white font-mono text-2xl block mt-2 tracking-widest">
                {timeLeft}
              </span>
            </p>
            {/* --- 📂 CARGADOR DE IDENTIDAD BIOMÉTRICA --- */}
            <div className="mt-6 mb-8 p-4 border border-dashed border-white/10 rounded-2xl bg-black/40">
              <p className="text-[9px] text-gray-500 uppercase tracking-widest mb-4">
                Filtro de Seguridad Nivel 2: Sube tu ID o Pasaporte
              </p>

              <div className="flex flex-col gap-3">
                <label className="cursor-pointer bg-white/5 hover:bg-white/10 border border-white/5 p-4 rounded-xl text-center transition-all">
                  <span className="text-[10px] text-white font-bold uppercase tracking-tighter">
                    📷 Capturar Documento (Frontal)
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
                    👤 Capturar Selfie en Vivo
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
              [ ABORTAR Y CANCELAR PROTOCOLO ]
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
              {loading ? "..." : isRecoveryMode ? "USAR LLAVE" : "VALIDAR TOTP"}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsRecoveryMode(!isRecoveryMode);
                setVerifyCode("");
              }}
              className="w-full text-[9px] text-gray-500 uppercase font-black tracking-[0.3em] hover:text-red-500 transition-colors pt-2"
            >
              {isRecoveryMode ? "← Volver" : "¿Perdiste tu celular?"}
            </button>
          </form>
        )}

        {/* --- ☢️ BOTÓN DE ÚLTIMA INSTANCIA --- */}
        {!requestPending && !isSetup && (
          <button
            onClick={requestEmergencyReset}
            type="button"
            className="w-full mt-8 text-[8px] text-gray-700 hover:text-red-500 transition-colors uppercase tracking-[0.4em] font-bold"
          >
            ¿No tienes llaves? Iniciar recuperación de 48h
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
                ⚠️ {lang === "es" ? "LLAVES DE EMERGENCIA" : "EMERGENCY KEYS"}
              </h2>
              <p className="text-[9px] text-gray-500 uppercase tracking-[0.3em] leading-relaxed font-bold">
                {lang === "es"
                  ? "Guarda estos códigos ahora. Si pierdes tu celular, es la ÚNICA forma de recuperar el acceso a Umbral."
                  : "Save these codes now. If you lose your phone, this is the ONLY way to regain access to Umbral."}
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
                router.push("/explore");
                router.refresh();
              }}
              className="w-full bg-white text-black font-black py-5 rounded-2xl hover:bg-red-600 hover:text-white transition-all uppercase text-[10px] tracking-[0.4em] shadow-xl"
            >
              {lang === "es" ? "HE GUARDADO LAS LLAVES" : "KEYS SECURED"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
