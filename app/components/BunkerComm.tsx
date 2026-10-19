"use client";
import { tL } from "@/lib/languages";
import { supabase } from "@/lib/supabaseClient";
import React, { useState, useEffect, useRef, useMemo } from "react";
import "@livekit/components-styles";
import { toast } from "sonner";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  StartAudio,
  formatChatMessageLinks,
  VideoConference,
  useParticipants,
  useLocalParticipant,
  DisconnectButton,
  useChat,
} from "@livekit/components-react";
import { RoomOptions, VideoPresets } from "livekit-client";
import {
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  Radio,
  Circle,
  Zap,
  Flame,
  Rocket,
  Skull,
  Focus,
  Eye,
  BookOpen,
  CloudUpload,
  HardDrive,
  Share2, // 👈 ¡AÑADE ESTE ÍCONO AQUÍ!
} from "lucide-react";

// 🚀 REGISTRO DE PODERES Y EMOJIS (NIVEL BRUTALISTA)
const POWER_EMOJIS: Record<string, string> = {
  POWER_FLAME: "🔥",
  POWER_ROCKET: "🚀",
  POWER_SKULL: "💀",
  POWER_BOOK: "📖",
};

const ROOM_OPTIONS: RoomOptions = {
  adaptiveStream: true,
  dynacast: true,
  publishDefaults: { dtx: true, simulcast: true, red: true },
  videoCaptureDefaults: { resolution: VideoPresets.h720.resolution },
};

function BunkerInterface({
  messages,
  userIdentity,
  roomName,
  showChat,
  setShowChat,
  userRole,
  user,
  lang, // 👈 CABLE CONECTADO
}: any) {
  // ... resto del código
  const { send } = useChat();
  const {
    isMicrophoneEnabled,
    isCameraEnabled,
    isScreenShareEnabled,
    localParticipant,
  } = useLocalParticipant();

  // 🛰️ AQUÍ VA EL NUEVO RADAR DE NODOS
  const participants = useParticipants();
  const activeNodesCount = participants.length + 1;

  const [isRecording, setIsRecording] = useState(false);

  const [inputLang, setInputLang] = useState("es-ES"); // El idioma en el que TÚ vas a hablar

  const [recordingStartTime, setRecordingStartTime] = useState<number | null>(
    null,
  );
  // 🚀 AQUÍ LO PEGAS (Debajo de los estados y arriba de los otros useEffect)
  useEffect(() => {
    if (isRecording && (window as any).BUNKER_RECOGNITION) {
      console.log("📡 CAMBIANDO FRECUENCIA DE IDIOMA...");
      (window as any).BUNKER_RECOGNITION.stop();
      // El evento 'onend' que ya tienes configurado detectará que
      // sigues grabando y lo reiniciará con el nuevo 'inputLang'
    }
  }, [inputLang]);
  // 👈 LA NUEVA LÍNEA
  const [activeEmojis, setActiveEmojis] = useState<
    { id: number; char: string }[]
  >([]);
  const [cctvMode, setCctvMode] = useState<"none" | "night" | "thermal">(
    "none",
  );
  const [interrogationMode, setInterrogationMode] = useState(false);
  const [godMode, setGodMode] = useState(false);
  // 🛰️ PROTOCOLO BABEL: Subtítulos en Tiempo Real
  const [subtitles, setSubtitles] = useState("");
  const [isTranslating, setIsTranslating] = useState(false);
  const [targetLang, setTargetLang] = useState("en"); // Por defecto inglés
  // ⏱️ CRONÓMETRO DE SESIÓN
  const [sessionTime, setSessionTime] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSessionTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // 📈 CONTADORES INDEPENDIENTES (Calculados en tiempo real)
  const stats = useMemo(() => {
    return {
      rays: messages.filter((m: any) => m.content === "EFECTO_RAYO_BUNKER")
        .length,
      flames: messages.filter((m: any) => m.content === "POWER_FLAME").length,
      rockets: messages.filter((m: any) => m.content === "POWER_ROCKET").length,
      books: messages.filter((m: any) => m.content === "POWER_BOOK").length,
    };
  }, [messages]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  // 🛰️ AÑADE ESTA REFERENCIA (Es el reloj maestro)
  const startTimeRef = useRef<number | null>(null);

  // 🎙️ TRADUCTOR POR VOZ NEURONAL (BABEL AUDIO)
  const speakTranslation = (text: string, targetLang: string) => {
    if (!window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLang;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const premiumVoice = voices.find(
      (v) => v.lang.startsWith(targetLang) && v.name.includes("Google"),
    );
    if (premiumVoice) utterance.voice = premiumVoice;

    window.speechSynthesis.speak(utterance);
  };
  // 🚀 DISPARADOR VISUAL DE EMOJIS (CAPA FRONTAL)
  const spawnEmoji = (char: string) => {
    const id = Date.now();
    setActiveEmojis((prev) => [...prev, { id, char }]);
    setTimeout(
      () => setActiveEmojis((prev) => prev.filter((e) => e.id !== id)),
      3000,
    );
  };

  useEffect(() => {
    if (messages?.length > 0) {
      const lastMsg = messages[messages.length - 1];

      if (lastMsg.content === "EFECTO_RAYO_BUNKER") {
        document.body.classList.add("animate-shake");
        setTimeout(() => document.body.classList.remove("animate-shake"), 500);
      }

      if (lastMsg.content === "MODO_INTERROGATORIO_ON")
        setInterrogationMode(true);
      if (lastMsg.content === "MODO_INTERROGATORIO_OFF")
        setInterrogationMode(false);

      if (lastMsg.content === "POWER_BOOK") {
        setGodMode(true);
        spawnEmoji("📖");
        setTimeout(() => setGodMode(false), 5000);
      }

      if (POWER_EMOJIS[lastMsg.content]) {
        spawnEmoji(POWER_EMOJIS[lastMsg.content]);
      }
    }
  }, [messages]);

  const triggerAction = async (action: string) => {
    const encoder = new TextEncoder();
    const payload = encoder.encode(action);
    localParticipant.publishData(payload, { reliable: true });

    if (POWER_EMOJIS[action]) spawnEmoji(POWER_EMOJIS[action]);
    if (action === "EFECTO_RAYO_BUNKER") {
      document.body.classList.add("animate-shake");
      setTimeout(() => document.body.classList.remove("animate-shake"), 500);
    }

    try {
      await send(action);

      // ⏱️ CALCULAR MOMENTO EXACTO DEL VIDEO
      // Dentro de triggerAction:
      const videoTimestamp =
        isRecording && startTimeRef.current
          ? (Date.now() - startTimeRef.current) / 1000
          : 0;

      await supabase.from("bunker_messages").insert([
        {
          content: action,
          sender_name: userIdentity,
          room_id: roomName,
          video_timestamp: videoTimestamp,
        },
      ]);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSend = async (text: string) => {
    if (!text.trim()) return;
    try {
      await send(text);

      const masterClock = (window as any).UMBRAL_MASTER_CLOCK;
      const currentTime = Date.now();

      const calculatedTimestamp = masterClock
        ? (currentTime - masterClock) / 1000
        : 0;

      // 🚀 PEGA LA LÍNEA AQUÍ PARA LIMPIAR EL NÚMERO:
      const finalTs = Number(calculatedTimestamp.toFixed(3));

      console.log("🛰️ TELEMETRÍA GLOBAL DISPARADA:", finalTs);

      await supabase.from("bunker_messages").insert([
        {
          content: text,
          sender_name: userIdentity,
          room_id: roomName,
          video_timestamp: finalTs, // 👈 USA LA VARIABLE LIMPIA AQUÍ
        },
      ]);
    } catch (err) {
      console.error("Fallo en la transmisión:", err);
    }
  };
  // 🧠 2. RECEPTOR Y TRADUCTOR (Versión Blindada)
  useEffect(() => {
    if (!localParticipant) return; // 🛡️ Evita el error de 'null'

    const handleData = async (payload: Uint8Array) => {
      const data = new TextDecoder().decode(payload);
      if (data.startsWith("BABEL|")) {
        const rawText = data.split("|")[1];

        const currentVideoTimestamp =
          isRecording && startTimeRef.current
            ? (Date.now() - startTimeRef.current) / 1000
            : 0;

        try {
          setIsTranslating(true);
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              prompt: `Translate this for dubbing: "${rawText}". Analyze emotional intensity. Return ONLY a JSON: {"text": "translation", "pitch": 1.2, "rate": 1.1} (Pitch/Rate 0.5 to 2.0).`,
              context: "SISTEMA_BABEL_EMOCIONAL_v1",
              lang: lang,
              // 👈 LE ENVIAMOS EL TIEMPO A GEMINI (Para logs futuros)
              video_timestamp: currentVideoTimestamp,
            }),
          });

          // 🚀 EXTRACCIÓN Y PROYECCIÓN (NIVEL ALPHA)
          const d = await res.json();
          const cleanText = d.text.replace(/```json|```/gi, "").trim(); // 🛡️ LIMPIEZA ALPHA
          const parsed = JSON.parse(cleanText);

          setSubtitles(parsed.text);

          // 🔊 VOZ CON EMOCIÓN DINÁMICA (CALIBRACIÓN DE SEGURIDAD)
          if (window.speechSynthesis) {
            // Cancelamos cualquier voz previa para evitar solapamientos
            window.speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(parsed.text);

            // 🛡️ LIMITADORES DE SEGURIDAD (ANTI-ARDILLA)
            utterance.pitch = Math.min(Math.max(parsed.pitch || 1.0, 0.8), 1.2);
            utterance.rate = Math.min(Math.max(parsed.rate || 1.0, 0.9), 1.1);
            utterance.lang = tL(lang, "es-ES", "en-US");

            // 🛰️ SELECCIÓN DE VOZ DE ALTA GAMA
            const voices = window.speechSynthesis.getVoices();
            const targetPrefix = tL(lang, "es", "en");
            const bestVoice =
              voices.find(
                (v) =>
                  v.lang.startsWith(targetPrefix) && v.name.includes("Google"),
              ) || voices[0];

            if (bestVoice) utterance.voice = bestVoice;

            window.speechSynthesis.speak(utterance);
          }

          setTimeout(() => setSubtitles(""), 5000);
        } catch (e) {
          console.error("Fallo táctico en traducción neuronal:", e);
        } finally {
          setIsTranslating(false);
        }
      }
    };

    localParticipant.on("dataReceived", handleData);
    // 🛡️ Retorno limpio para TypeScript:
    return () => {
      localParticipant.off("dataReceived", handleData);
    };
  }, [localParticipant, lang]); // Añadimos dependencias
  // 🔴 GRABACIÓN MAESTRA (CÁMARA DIRECTA - SIN PANTALLA DUPLICADA)
  const toggleRecording = async () => {
    if (!isRecording) {
      try {
        // 🛡️ PROTOCOLO ALPHA: Captura de Cámara y Micrófono Directo
        // Esto elimina el "túnel infinito" y graba video limpio de alta gama.
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: "user",
          },
          audio: true,
        });

        // Iniciamos el grabador con Codec VP9 (Calidad de exportación)
        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: "video/webm;codecs=vp9",
        });

        mediaRecorderRef.current = mediaRecorder;
        chunksRef.current = [];

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          const blob = new Blob(chunksRef.current, { type: "video/webm" });

          // 🚀 Admin Supremo: Forzamos la subida sin preguntas
          const fileName = `CONVERGENCIA_${roomName}_${Date.now()}.webm`;
          const toastId = toast.loading("📡 ADMIN: SINCRONIZANDO ACTIVO...");

          try {
            // 1. Subida al Storage
            const { data: storageData, error: sErr } = await supabase.storage
              .from("convergencias_videos")
              .upload(fileName, blob);

            if (sErr) throw sErr;

            if (storageData) {
              const publicUrl = supabase.storage
                .from("convergencias_videos")
                .getPublicUrl(fileName).data.publicUrl;

              // 2. Registro en la tabla (Asegurando nombres exactos de tus capturas)
              const { error: eventError } = await supabase
                .from("community_events")
                .insert([
                  {
                    id: crypto.randomUUID(),
                    community_id: roomName,
                    title: `CONVERGENCIA ALPHA: ${userIdentity} - ${new Date().toLocaleDateString()}`,
                    description:
                      "Transmisión grabada por el Arquitecto Supremo.",
                    meeting_link: publicUrl, // Aquí va el video
                    energy_required: 0, // Gratis por ser del Admin
                    status: "live", // Para que aparezca ya mismo
                    // 🛰️ ESTA ES LA LÍNEA QUE TE FALTA:
                    event_date: new Date().toISOString(),
                  },
                ]);

              if (eventError) throw eventError;

              toast.success("✅ ACTIVO INTEGRADO", { id: toastId });
            }
          } catch (err: any) {
            console.error("💥 ERROR CRÍTICO:", err);
            // Este alert te dirá qué columna falta o qué falló exactamente
            alert("FALLO TÁCTICO: " + (err.message || "Error desconocido"));
          }

          // Respaldo local (lo que ya te funciona)
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `BACKUP_ADMIN.webm`;
          a.click();
          stream.getTracks().forEach((t) => t.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);

        const now = Date.now(); // ⏱️ Capturamos el momento exacto una sola vez
        setRecordingStartTime(now); // Actualizamos el estado visual
        startTimeRef.current = now; // 🏁 Sincronizamos la referencia para el cálculo de mensajes
        (window as any).UMBRAL_MASTER_CLOCK = now; // 🚀 RELOJ GLOBAL INYECTADO
        console.log("⏰ RELOJ MAESTRO INICIADO EN WINDOW:", now);

        // 🎙️ INICIAR OÍDO NEURONAL (Speech Recognition)
        const SpeechRecognition =
          (window as any).SpeechRecognition ||
          (window as any).webkitSpeechRecognition;
        // MODIFICA ESTE BLOQUE DENTRO DE toggleRecording:
        if (SpeechRecognition) {
          const recognition = new SpeechRecognition();
          recognition.lang = inputLang;
          recognition.continuous = true;
          recognition.interimResults = false;

          recognition.onresult = (event: any) => {
            const transcript =
              event.results[event.results.length - 1][0].transcript;
            handleSend(transcript);
          };

          // 🚀 RECONEXIÓN DINÁMICA: Si se apaga, revisa si seguimos grabando y reinicia
          recognition.onend = () => {
            const isStillRecording =
              (window as any).UMBRAL_MASTER_CLOCK !== null;
            if (isStillRecording) {
              console.log("📡 RECONECTANDO MICRÓFONO...");
              recognition.start();
            }
          };

          recognition.start();
          (window as any).BUNKER_RECOGNITION = recognition;
        }
        // 🚀 GATILLO DE SISTEMA (Pégalo aquí mismo)
        await supabase.from("bunker_messages").insert([
          {
            content: "SISTEMA: GRABACIÓN INICIADA",
            sender_name: "BUNKER_OS",
            room_id: roomName,
            video_timestamp: 0.1,
            is_system_msg: true,
          },
        ]);

        toast.info("🔴 GRABANDO ACTIVO INTELECTUAL");
      } catch (err) {
        console.error(err);
      }
    } else {
      // 🛑 DETENER HARDWARE
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      setRecordingStartTime(null);

      // 🚀 CIERRE DEL OÍDO NEURONAL
      if ((window as any).BUNKER_RECOGNITION) {
        (window as any).BUNKER_RECOGNITION.onend = null; // ⚡ Matamos el auto-reinicio primero
        (window as any).BUNKER_RECOGNITION.stop();
        console.log("🎙️ OÍDO NEURONAL DESACTIVADO LIMPIAMENTE");
      }

      setTimeout(() => {
        (window as any).UMBRAL_MASTER_CLOCK = null;
        startTimeRef.current = null;
      }, 3000);
    }
  };

  // 🔗 PROTOCOLO DE EXPANSIÓN: Copiar enlace de la sala
  const copyInviteLink = () => {
    // Extrae la URL exacta de la barra del navegador
    const currentUrl = window.location.href; 
    navigator.clipboard.writeText(currentUrl);
    
    // Alerta visual brutalista
    toast.success("🔗 ENLACE DE CONVERGENCIA COPIADO", {
      description: "Envía este link para reclutar nuevos nodos a la sala.",
      duration: 4000,
    });
  };
  return (
    <div
      className={`flex w-full h-full relative transition-all duration-1000 ${interrogationMode ? "bg-white/5" : "bg-black"} ${godMode ? "god-glow" : ""}`}
    >
      {/* 📈 EL TICKER BRUTALISTA (Marquesina) */}
      <div className="absolute top-0 left-0 w-full z-[100] bg-black/95 border-b border-white/10 py-1.5 overflow-hidden font-mono text-[9px]">
        <div className="flex whitespace-nowrap animate-marquee font-black uppercase">
          <span className="mx-12 text-cyan-400">📡 STATUS: ALPHA ONLINE</span>
          <span className="mx-12 text-emerald-400 animate-pulse">
            👥 NODOS ACTIVOS: {activeNodesCount}
          </span>
          <span className="mx-12 text-white">
            ⏱️ TIEMPO CONECTADO: {formatTime(sessionTime)}
          </span>
          <span className="mx-12 text-yellow-400">
            ⚡ VOLTAJE BÚNKER: {stats.rays * 220}V
          </span>
          <span className="mx-12 text-orange-500">
            🔥 FUEGO: {stats.flames}
          </span>
          <span className="mx-12 text-blue-400">
            🚀 COHETES: {stats.rockets}
          </span>
          <span className="mx-12 text-emerald-400">
            📖 IDEAS: {stats.books}
          </span>
          <span className="mx-12 text-violet-500">
            👤 OPERADOR: {userIdentity}
          </span>
          <span className="mx-12 text-gray-500">☢️ RADIACIÓN: ESTABLE</span>
        </div>
      </div>

      <div className="flex-1 relative flex flex-col min-w-0 overflow-hidden">
        <div
          className={`flex-1 relative z-10 overflow-hidden rounded-[40px] h-full transition-all duration-500 
          ${cctvMode === "night" ? "cctv-night" : ""} ${cctvMode === "thermal" ? "cctv-thermal" : ""}
          ${interrogationMode ? "interrogation-active" : ""}`}
        >
          <VideoConference chatMessageFormatter={formatChatMessageLinks} />

          {/* 🚀 CAPA DE EMOJIS GIGANTES (REFORZADA) */}
          <div className="absolute inset-0 pointer-events-none z-[999] overflow-hidden flex items-end justify-center">
            {activeEmojis.map((emoji) => (
              <span
                key={emoji.id}
                className="absolute bottom-[-150px] text-[220px] animate-power-rise select-none opacity-50 backdrop-blur-sm"
                style={{ filter: "drop-shadow(0 0 30px rgba(0,0,0,0.8))" }}
              >
                {emoji.char}
              </span>
            ))}
          </div>
        </div>

        {/* 🚨 BOTONES Y CONTADORES INDEPENDIENTES */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-[95%] max-w-[800px] z-[1000]">
          <div className="flex gap-2 mb-4 justify-center font-mono flex-wrap">
            <div className="bg-yellow-500 text-black px-3 py-1 text-[9px] font-black rounded-md border-b-4 border-black flex items-center gap-1">
              <Zap size={10} /> {stats.rays}
            </div>
            <div className="bg-orange-600 text-white px-3 py-1 text-[9px] font-black rounded-md border-b-4 border-black flex items-center gap-1">
              <Flame size={10} /> {stats.flames}
            </div>
            <div className="bg-blue-600 text-white px-3 py-1 text-[9px] font-black rounded-md border-b-4 border-black flex items-center gap-1">
              <Rocket size={10} /> {stats.rockets}
            </div>
            <div className="bg-emerald-600 text-white px-3 py-1 text-[9px] font-black rounded-md border-b-4 border-black flex items-center gap-1">
              <BookOpen size={10} /> {stats.books}
            </div>
          </div>

          <div className="flex items-center gap-3 bg-black/95 p-4 rounded-3xl border border-white/20 backdrop-blur-3xl shadow-2xl overflow-x-auto no-scrollbar">
            <button
              className={`alpha-btn ${interrogationMode ? "active-gold" : ""}`}
              onClick={() =>
                triggerAction(
                  interrogationMode
                    ? "MODO_INTERROGATORIO_OFF"
                    : "MODO_INTERROGATORIO_ON",
                )
              }
            >
              <Focus size={20} />
            </button>
            <button
              className={`alpha-btn ${godMode ? "active-gold" : ""}`}
              onClick={() => triggerAction("POWER_BOOK")}
            >
              <BookOpen size={20} />
            </button>
            <button
              className={`alpha-btn ${cctvMode !== "none" ? "active-green" : ""}`}
              onClick={() =>
                setCctvMode(
                  cctvMode === "none"
                    ? "night"
                    : cctvMode === "night"
                      ? "thermal"
                      : "none",
                )
              }
            >
              <Eye size={20} />
            </button>

            <div className="min-w-[1px] h-8 bg-white/10" />
            <button
              className="alpha-btn text-yellow-400"
              onClick={() => triggerAction("EFECTO_RAYO_BUNKER")}
            >
              <Zap size={20} />
            </button>
            <button
              className="alpha-btn text-orange-500"
              onClick={() => triggerAction("POWER_FLAME")}
            >
              <Flame size={20} />
            </button>
            <button
              className="alpha-btn text-blue-400"
              onClick={() => triggerAction("POWER_ROCKET")}
            >
              <Rocket size={20} />
            </button>

            <div className="min-w-[1px] h-8 bg-white/10" />
            <button
              className={`alpha-btn ${isMicrophoneEnabled ? "active" : ""}`}
              onClick={() =>
                localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)
              }
            >
              {isMicrophoneEnabled ? (
                <Mic size={20} />
              ) : (
                <MicOff size={20} className="text-red-500" />
              )}
            </button>
            <button
              className={`alpha-btn ${isCameraEnabled ? "active" : ""}`}
              onClick={() =>
                localParticipant.setCameraEnabled(!isCameraEnabled)
              }
            >
              {isCameraEnabled ? (
                <Video size={20} />
              ) : (
                <VideoOff size={20} className="text-red-500" />
              )}
            </button>

            {/* 🔴 BOTÓN DE GRABACIÓN - FACTORÍA DE ACTIVOS */}
            <button
              className={`alpha-btn ${isRecording ? "bg-red-600/20 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]" : ""}`}
              onClick={toggleRecording}
              title={
                isRecording
                  ? "DETENER GRABACIÓN"
                  : "INICIAR GRABACIÓN DE ACTIVO"
              }
            >
              {isRecording ? (
                <div className="relative flex items-center justify-center">
                  <Circle
                    size={20}
                    className="fill-red-500 text-red-500 animate-pulse"
                  />
                  <span className="absolute -top-1 -right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                </div>
              ) : (
                <Radio
                  size={20}
                  className="text-gray-400 hover:text-white transition-colors"
                />
              )}
            </button>
            
            {/* SEPARADOR TÁCTICO */}
            <div className="min-w-[1px] h-8 bg-white/10 mx-1" />

            {/* 🔗 BOTÓN DE INVITACIÓN (Link de Reclutamiento) */}
            <button
              className="alpha-btn hover:bg-cyan-600/20 hover:text-cyan-400 hover:border-cyan-500 transition-all"
              onClick={copyInviteLink}
              title="Copiar Enlace de la Sala"
            >
              <Share2 size={20} />
            </button>

            {/* SEPARADOR TÁCTICO */}
            <div className="min-w-[1px] h-8 bg-white/10 mx-1" />
            {/* 🚀 AQUÍ LO PEGAS: SELECTOR DE IDIOMA UNIVERSAL */}
            <select
              value={inputLang}
              onChange={(e) => setInputLang(e.target.value)}
              className="bg-zinc-900 text-cyan-400 text-[10px] font-black border border-white/10 rounded-xl px-2 h-[50px] min-w-[60px] outline-none hover:border-cyan-500 transition-all appearance-none cursor-pointer uppercase tracking-tighter text-center shadow-inner"
            >
              <option value="es-ES">🇲🇽 ES</option>
              <option value="en-US">🇺🇸 EN</option>
              <option value="it-IT">🇮🇹 IT</option>
              <option value="de-DE">🇩🇪 DE</option>
              <option value="uk-UA">🇺🇦 UK</option>
              <option value="fr-FR">🇫🇷 FR</option>
              <option value="pt-BR">🇧🇷 PT</option>
              <option value="zh-CN">🇨🇳 ZH</option>
            </select>

            {/* 🖥️ COMPARTIR PANTALLA (Dentro de la barra) */}
            <button
              className={`alpha-btn ${isScreenShareEnabled ? "active" : ""}`}
              onClick={() =>
                localParticipant.setScreenShareEnabled(!isScreenShareEnabled)
              }
            >
              <MonitorUp size={20} />
            </button>

            <button
              className={`alpha-btn ${showChat ? "active" : ""}`}
              onClick={() => setShowChat(!showChat)}
            >
              <MessageSquare size={20} />
            </button>
            <DisconnectButton className="alpha-btn-danger">
              <LogOut size={20} />
            </DisconnectButton>
          </div>
        </div>
      </div>

      {showChat && (
        <aside className="w-80 bg-[#050505] border-l border-white/10 flex flex-col z-[50]">
          <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono">
            {messages.map(
              (msg: any, i: number) =>
                !msg.content.includes("POWER_") &&
                !msg.content.includes("EFECTO_") &&
                !msg.content.includes("MODO_") && (
                  <div
                    key={i}
                    className="p-3 border-l-2 border-blue-600 bg-white/5 rounded-r-lg mb-2"
                  >
                    <div className="text-blue-400 font-bold mb-1 uppercase text-[8px]">
                      📡 {msg.sender_name}
                    </div>
                    <div className="text-gray-300 text-[11px]">
                      {msg.content}
                    </div>
                  </div>
                ),
            )}
          </div>
          <div className="p-4 bg-black border-t border-white/10">
            <input
              type="text"
              placeholder="TRANSMITIR..."
              className="w-full bg-zinc-900 border border-zinc-800 p-3 text-cyan-400 text-[11px] rounded-xl outline-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.currentTarget.value.trim()) {
                  // 🚀 LLAMADA DIRECTA A LA LÓGICA DE WINDOW
                  const val = e.currentTarget.value;
                  handleSend(val); // Esto debe disparar la función con el reloj de window
                  e.currentTarget.value = "";
                }
              }}
            />
          </div>
        </aside>
      )}
    </div>
  );
}

export default function BunkerComm({
  userIdentity,
  roomName,
  userRole = "miembro",
  lang = "es", // 👈 ESTO CONECTA LA ENTRADA PRINCIPAL
}: any) {
  const [token, setToken] = useState("");
  const [showChat, setShowChat] = useState(true);
  const [messages, setMessages] = useState<any[]>([]);
  const [currentSub, setCurrentSub] = useState(""); // <--- ESTA ES LA LÍNEA CLAVE
  useEffect(() => {
    const fetchMsgs = async () => {
      const { data } = await supabase
        .from("bunker_messages")
        .select("*")
        .eq("room_id", roomName)
        .order("created_at", { ascending: true });
      if (data) setMessages(data);
    };
    fetchMsgs();

    const ch = supabase
      .channel(`rt-${roomName}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "bunker_messages",
          filter: `room_id=eq.${roomName}`,
        },
        async (p) => {
          // 1. Pintamos el mensaje en el chat (Lo que ya hacías)
          setMessages((prev) => [...prev, p.new]);

          // 🚀 2. MOTOR BABEL: Si no es mensaje de sistema, lo traducimos y hablamos
          if (!p.new.is_system_msg) {
            try {
              const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  prompt: p.new.content,
                  lang: lang, // Asegúrate de tener la variable 'lang' (es/en) disponible
                }),
              });
              const d = await res.json();

              // Limpieza de JSON de Gemini
              let cleanText = d.text.replace(/```json|```/gi, "").trim();
              const parsed = JSON.parse(cleanText);

              if (parsed.text) {
                // 🔊 HABLAR: La IA dobla el mensaje en vivo
                const voice = new SpeechSynthesisUtterance(parsed.text);
                voice.lang = tL(lang, "es-ES", "en-US");
                window.speechSynthesis.cancel(); // Corta el audio anterior si hay fila
                window.speechSynthesis.speak(voice);

                // 📡 MOSTRAR SUBTÍTULO (Si tienes un estado 'setCurrentSub')
                if (typeof setCurrentSub === "function") {
                  setCurrentSub(parsed.text);
                  setTimeout(() => setCurrentSub(""), 4000);
                }
              }
            } catch (err) {
              console.error("Error en traducción en vivo:", err);
            }
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, [roomName, lang]); // Añadimos lang como dependencia

  // 🎟️ Pase de entrada: lo da el servidor solo con sesión y acceso a la comunidad.
  const [serverUrl, setServerUrl] = useState("");
  const [tokenError, setTokenError] = useState("");
  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch("/api/live/token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` },
        body: JSON.stringify({ room: roomName }),
      });
      const d = await resp.json().catch(() => ({}));
      if (!resp.ok || !d.token) {
        setTokenError(d.error || "ERROR");
        return;
      }
      setServerUrl(d.serverUrl);
      setToken(d.token);
    })();
  }, [roomName]);

  if (tokenError)
    return (
      <div className="h-[750px] bg-black flex items-center justify-center text-gray-400 text-sm px-8 text-center">
        {tokenError === "NO_AUTORIZADO"
          ? tL(lang, "Inicia sesión para entrar a la sala en vivo.", "Log in to join the live room.")
          : tokenError === "NO_ACCESS"
            ? tL(lang, "Necesitas ser miembro de esta comunidad para entrar a la sala en vivo.", "You need to be a member of this community to join the live room.")
            : tL(lang, "No pudimos abrir la sala en vivo. Recarga la página e inténtalo de nuevo.", "We couldn't open the live room. Reload the page and try again.")}
      </div>
    );

  if (!token)
    return (
      <div className="h-[750px] bg-black flex items-center justify-center text-cyan-500 font-mono italic animate-pulse tracking-widest">
        SISTEMA INICIANDO...
      </div>
    );

  return (
    <div className="flex w-full h-[750px] bg-black relative font-mono text-white overflow-hidden rounded-[40px] border border-white/10 shadow-2xl">
      <LiveKitRoom
        token={token}
        serverUrl={serverUrl}
        connect={true}
        options={ROOM_OPTIONS}
      >
        <BunkerInterface
          messages={messages}
          userIdentity={userIdentity}
          roomName={roomName}
          showChat={showChat}
          setShowChat={setShowChat}
          userRole={userRole}
          lang={lang || "es"} // 👈 ESTO CONECTA EL PADRE CON EL HIJO
        />
        <RoomAudioRenderer />
        <StartAudio
          label="⚠️ ACTIVAR AUDIO"
          className="absolute top-12 left-6 z-[200] bg-blue-700 text-white text-[10px] px-6 py-2 rounded-full font-bold shadow-lg"
        />
      </LiveKitRoom>

      {/* 🚀 PEGA EL PROYECTOR AQUÍ */}
      {currentSub && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[9999] animate-bounce pointer-events-none">
          <p className="bg-cyan-500 text-black font-black px-6 py-2 rounded-full shadow-[0_0_20px_rgba(6,182,212,0.5)] border-2 border-white uppercase text-sm tracking-tighter">
            📡 BABEL: {currentSub}
          </p>
        </div>
      )}

      <style jsx global>{`
        .lk-control-bar,
        .lk-settings-menu-toggle,
        .lk-chat-toggle,
        .lk-disconnect-button {
          display: none !important;
        }
        .lk-participant-tile {
          border-radius: 25px !important;
          transition: all 0.1s;
          border: 2px solid transparent !important;
          margin: 6px !important;
        }
        .lk-participant-tile[data-lk-speaking="true"] {
          border-color: #a855f7 !important;
          box-shadow: 0 0 30px rgba(168,85,247, 0.6) !important;
          transform: scale(1.02);
        }
        .interrogation-active
          .lk-participant-tile:not([data-lk-speaking="true"]) {
          filter: brightness(0.1);
          opacity: 0.1;
        }
        .god-glow {
          box-shadow: inset 0 0 100px rgba(16, 185, 129, 0.2);
        }
        @keyframes marquee {
          0% {
            transform: translateX(100%);
          }
          100% {
            transform: translateX(-100%);
          }
        }
        .animate-marquee {
          display: inline-block;
          animation: marquee 35s linear infinite;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .alpha-btn {
          min-width: 50px;
          height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          transition: 0.2s;
          cursor: pointer;
        }
        .alpha-btn.active {
          background: #7e22ce;
        }
        .active-gold {
          background: #fbbf24 !important;
          color: black !important;
          box-shadow: 0 0 20px #fbbf24;
        }
        .active-green {
          background: #22c55e !important;
          color: black !important;
        }
        .alpha-btn-rec.active {
          background: #991b1b;
        }
        .alpha-btn-danger {
          min-width: 50px;
          height: 50px;
          background: #991b1b;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        @keyframes power-rise {
          0% {
            transform: translate(-50%, 0) scale(0.6);
            opacity: 0;
          }
          10% {
            opacity: 0.5;
          }
          90% {
            opacity: 0.5;
          }
          100% {
            transform: translate(-50%, -1000px) scale(3);
            opacity: 0;
          }
        }
        .animate-power-rise {
          animation: power-rise 3s ease-in-out forwards;
          position: absolute;
        }
        @keyframes shake {
          25% {
            transform: translate(-5px, 3px);
            filter: hue-rotate(90deg);
          }
          75% {
            transform: translate(5px, -3px);
          }
        }
        .animate-shake {
          animation: shake 0.4s both;
        }
        .lk-video-conference-inner {
          background: transparent !important;
        }
      `}</style>
    </div>
  );
}
