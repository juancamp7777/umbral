"use client";
import React, { useState, useEffect, useRef } from "react";
import { authJsonHeaders } from "@/lib/auth-fetch";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  Languages,
  Zap,
} from "lucide-react";

interface BunkerMessage {
  id: string;
  content: string;
  video_timestamp: number;
}

interface BunkerPlayerProps {
  videoUrl: string;
  roomId: string;
  initialLang?: string;
  supabase: any;
}

const BunkerPlayer: React.FC<BunkerPlayerProps> = ({
  videoUrl,
  roomId,
  initialLang = "es",
  supabase,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showControls, setShowControls] = useState<boolean>(true);

  const [telemetry, setTelemetry] = useState<BunkerMessage[]>([]);
  const [currentSub, setCurrentSub] = useState<string>("");
  const [lang, setLang] = useState<string>(initialLang);
  const triggeredMessages = useRef<Set<string>>(new Set());

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 📡 CARGA DE TELEMETRÍA
  useEffect(() => {
    const loadTelemetry = async () => {
      if (!roomId || !supabase) return;
      const { data } = await supabase
        .from("bunker_messages")
        .select("id, content, video_timestamp")
        .eq("room_id", roomId)
        .not("video_timestamp", "is", null)
        .order("video_timestamp", { ascending: true });
      if (data) setTelemetry(data as BunkerMessage[]);
    };
    loadTelemetry();
  }, [roomId, supabase]);

  // 📡 MOTOR BABEL
  useEffect(() => {
    const match = telemetry.find((m) => {
      const diff = Math.abs(m.video_timestamp - currentTime);
      return diff < 0.15 && !triggeredMessages.current.has(m.id);
    });

    if (match) {
      triggeredMessages.current.add(match.id);
      processBabel(match.content);
    }
  }, [currentTime, telemetry]);

  const processBabel = async (content: string) => {
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: await authJsonHeaders(),
        body: JSON.stringify({ prompt: content, mode: "BABEL", lang: lang }),
      });
      const d = await res.json();
      const cleanText = d.text?.replace(/```json|```/gi, "").trim() || "{}";
      const parsed = JSON.parse(cleanText);

      if (parsed.text) {
        setCurrentSub(parsed.text);
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const voice = new SpeechSynthesisUtterance(parsed.text);
          const voiceLang =
            lang === "es"
              ? "es-ES"
              : lang === "en"
                ? "en-US"
                : `${lang}-${lang.toUpperCase()}`;
          voice.lang = voiceLang;
          voice.rate = 1.05;
          window.speechSynthesis.speak(voice);
        }
        setTimeout(() => setCurrentSub(""), 4000);
      }
    } catch (e) {
      console.error("Fallo táctico en Aegis Babel:", e);
    }
  };

  // 🛠️ HANDLERS Y FULLSCREEN BLINDADO
  const togglePlay = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) return;
    videoRef.current.paused
      ? videoRef.current.play()
      : videoRef.current.pause();
    setIsPlaying(!videoRef.current.paused);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      } else if ((containerRef.current as any).webkitRequestFullscreen) {
        (containerRef.current as any).webkitRequestFullscreen();
      } else if ((videoRef.current as any).webkitEnterFullscreen) {
        (videoRef.current as any).webkitEnterFullscreen(); // iOS Safari Fallback
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        (document as any).webkitExitFullscreen();
      }
    }
  };

  // Escuchar si el usuario sale de pantalla completa con la tecla "Esc"
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(
        !!document.fullscreenElement ||
          !!(document as any).webkitFullscreenElement,
      );
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60);
    return `${min}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className={`relative w-full aspect-video bg-black overflow-hidden group border border-white/10 font-mono text-white select-none transition-all duration-500 ${isFullscreen ? "rounded-none" : "rounded-xl shadow-xl"}`}
    >
      {/* 🚀 BRANDING ALPHA - FANTASMA */}
      <div
        className={`absolute z-[60] pointer-events-none transition-opacity duration-500 opacity-70 group-hover:opacity-100 ${isFullscreen ? "top-6 left-6" : "top-3 left-3"}`}
      >
        <div
          className={`flex flex-col bg-black/60 backdrop-blur-md border border-cyan-500/30 shadow-lg ${isFullscreen ? "gap-1 px-5 py-3 rounded-2xl" : "gap-0.5 px-3 py-1.5 rounded-lg"}`}
        >
          <div className="flex items-center whitespace-nowrap">
            <Zap
              className={`text-cyan-400 fill-cyan-400 animate-pulse ${isFullscreen ? "w-4 h-4 mr-2" : "w-3 h-3 mr-1.5"}`}
            />
            <span
              className={`font-black text-cyan-400 uppercase ${isFullscreen ? "text-[12px] tracking-[0.3em]" : "text-[8px] tracking-[0.2em]"}`}
            >
              AEGIS PROTOCOL
            </span>
          </div>
        </div>
      </div>

      <video
        ref={videoRef}
        src={videoUrl}
        className="w-full h-full object-contain cursor-pointer"
        onTimeUpdate={() =>
          videoRef.current && setCurrentTime(videoRef.current.currentTime)
        }
        onLoadedMetadata={() =>
          videoRef.current && setDuration(videoRef.current.duration)
        }
        onClick={togglePlay}
        playsInline
      />

      {/* 📡 PROYECTOR CYAN */}
      {currentSub && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] flex justify-center pointer-events-none z-50">
          <div className="relative">
            <div
              className={`absolute inset-0 bg-cyan-500 opacity-20 animate-pulse ${isFullscreen ? "blur-[80px]" : "blur-xl"}`}
            />
            <p
              className={`relative bg-cyan-500 text-black font-black text-center uppercase tracking-tighter shadow-2xl animate-in zoom-in-90 duration-300 border-white ${isFullscreen ? "py-5 px-10 rounded-[40px] text-3xl border-4" : "py-2 px-4 rounded-xl text-[10px] border-2"}`}
            >
              {currentSub}
            </p>
          </div>
        </div>
      )}

      {/* OVERLAY PLAY */}
      {!isPlaying && (
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center cursor-pointer z-30"
          onClick={togglePlay}
        >
          <div
            className={`bg-white/10 rounded-full border border-white/20 transition-transform hover:scale-110 ${isFullscreen ? "p-10" : "p-4"}`}
          >
            <Play
              className={`text-white fill-white ${isFullscreen ? "w-16 h-16 ml-2" : "w-8 h-8 ml-1"}`}
            />
          </div>
        </div>
      )}

      {/* 🛠️ PANEL DE CONTROL - DINÁMICO SEGÚN isFullscreen */}
      <div
        className={`absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/95 to-transparent transition-all duration-500 z-40 ${showControls ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"} ${isFullscreen ? "p-8" : "p-3"}`}
      >
        {/* BARRA DE PROGRESO */}
        <div
          className={`relative flex items-center ${isFullscreen ? "mb-6 gap-5" : "mb-2 gap-2"}`}
        >
          <span
            className={`font-black text-cyan-400 text-right ${isFullscreen ? "text-[12px] min-w-[50px]" : "text-[8px] min-w-[30px]"}`}
          >
            {formatTime(currentTime)}
          </span>
          <div className={`flex-1 relative ${isFullscreen ? "h-2" : "h-1.5"}`}>
            <input
              type="range"
              min="0"
              max={duration || 0}
              value={currentTime}
              onChange={(e) => {
                const time = Number(e.target.value);
                if (videoRef.current) videoRef.current.currentTime = time;
                triggeredMessages.current.clear();
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-50"
            />
            <div className="absolute inset-0 bg-white/10 rounded-full">
              <div
                className="h-full bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.8)] transition-all duration-100 rounded-full"
                style={{
                  width: `${(duration > 0 ? currentTime / duration : 0) * 100}%`,
                }}
              />
            </div>
          </div>
          <span
            className={`font-black text-gray-500 ${isFullscreen ? "text-[12px] min-w-[50px]" : "text-[8px] min-w-[30px]"}`}
          >
            {formatTime(duration)}
          </span>
        </div>

        {/* BOTONES INFERIORES */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={togglePlay}
              className={`hover:scale-110 transition-transform ${isFullscreen ? "p-2" : "p-1"}`}
            >
              {isPlaying ? (
                <Pause
                  className={isFullscreen ? "w-8 h-8" : "w-5 h-5"}
                  fill="currentColor"
                />
              ) : (
                <Play
                  className={isFullscreen ? "w-8 h-8" : "w-5 h-5"}
                  fill="currentColor"
                />
              )}
            </button>

            {/* Solo mostrar RotateCcw si estamos en pantalla completa */}
            {isFullscreen && (
              <button
                onClick={() =>
                  videoRef.current && (videoRef.current.currentTime -= 10)
                }
                className="text-gray-400 hover:text-white transition-colors mr-2"
              >
                <RotateCcw className="w-7 h-7" />
              </button>
            )}

            {/* Selector Babel adaptativo */}
            <div
              className={`flex items-center bg-cyan-500/10 border border-cyan-500/30 group/babel ${isFullscreen ? "gap-4 px-5 py-2.5 rounded-2xl" : "gap-1.5 px-2 py-1 rounded-lg"}`}
            >
              <Languages
                className={`text-cyan-400 ${isFullscreen ? "w-5 h-5" : "w-3 h-3"}`}
              />
              <select
                value={lang}
                onChange={(e) => {
                  setLang(e.target.value);
                  triggeredMessages.current.clear();
                }}
                className={`bg-transparent font-black outline-none appearance-none cursor-pointer uppercase text-white ${isFullscreen ? "text-[12px]" : "text-[8px]"}`}
              >
                <option value="es" className="bg-zinc-900">
                  MX
                </option>
                <option value="en" className="bg-zinc-900">
                  EN
                </option>
                <option value="it" className="bg-zinc-900">
                  IT
                </option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Volumen visible solo en Pantalla Completa */}
            {isFullscreen && (
              <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-xl border border-white/10 mr-2">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="text-gray-400 hover:text-white"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    if (videoRef.current) videoRef.current.volume = v;
                    setIsMuted(v === 0);
                  }}
                  className="w-16 h-1 accent-white appearance-none bg-white/20 rounded-full"
                />
              </div>
            )}

            <button
              onClick={toggleFullscreen}
              className={`text-gray-400 hover:text-white transition-colors hover:bg-white/5 ${isFullscreen ? "p-3 rounded-xl" : "p-1.5 rounded-lg"}`}
            >
              {isFullscreen ? (
                <Minimize className="w-7 h-7" />
              ) : (
                <Maximize className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BunkerPlayer;
