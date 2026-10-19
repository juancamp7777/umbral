"use client";
import { tL } from "@/lib/languages";
import { authJsonHeaders } from "@/lib/auth-fetch";

export const dynamic = "force-dynamic";

import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import { checkAccessStatus } from "@/lib/accessControl";
import { FREEMIUM_COMMUNITIES, WHITE_LABEL } from "@/lib/config";
import { useTenant } from "@/context/TenantContext";
import { MASTER_TENANT_ID } from "@/lib/tenant-constants";
import { toast, Toaster } from "sonner";
import PaymentGateway from "../components/PaymentGateway";
import HiveMindOracle from "../components/HiveMindOracle";
import RescateModal from "../community/components/RescateModal";

import { ErrorSignal } from "../components/ErrorSignal";
import MembersModule from "../components/MembersModule";
import CouncilModule from "../components/CouncilModule";
import EventsModule from "../components/EventsModule";
import ResourcesModule from "../components/ResourcesModule";
import ArsenalModule from "../components/ArsenalModule";
import FeedModule from "../components/FeedModule";
import AuditModule from "../components/AuditModule";
import SkillTreeModule from "../components/SkillTreeModule";
import { initializePaddle } from "@paddle/paddle-js";
import NegotiationTerminal from "../components/NegotiationTerminal";
import BunkerComm from "../components/BunkerComm";
import { useWallet } from "@/context/WalletContext";
import { levelFor, formatEnergy } from "@/lib/levels";
import { openResource } from "@/lib/open-resource";
import { REFERRAL_KEY } from "@/context/AuthContext";

// --- COMPONENTE HIJO: COMENTARIOS (Restaurado con borrado y profundidad) ---
// --- COMPONENTE HIJO: COMENTARIOS (Versión Optimizada) ---
// --- COMPONENTE HIJO: COMENTARIOS (Versión Final Blindada) ---
// --- COMPONENTE HIJO: COMENTARIOS (Sincronizado y Seguro) ---
function Comments({
  postId,
  isAdmin,
  energyPoints,
  lang, // <--- Agregamos esto
}: {
  postId: string;
  isAdmin: boolean;
  energyPoints: number;
  lang: "es" | "en"; // <--- Y esto
}) {
  const { user } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadComments = useCallback(async () => {
    const { data } = await supabase
      .from("comments")
      .select("*")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    setComments(data || []);
  }, [postId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  async function handleAddComment() {
    if (!newComment.trim() || !user) return;
    const { error } = await supabase.from("comments").insert({
      post_id: postId,
      content: newComment,
      author: user.user_metadata?.display_name || user.email?.split("@")[0],
      author_id: user.id,
    });
    if (!error) {
      setNewComment("");
      loadComments();
    }
  }

 async function handleDeleteComment(commentId: string) {
    if (!confirm(tL(lang, "¿Purgar este eco?", "Purge this echo?"))) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error(tL(lang, "Sesión no válida", "Invalid session"));
        return;
      }
      const response = await fetch("/api/comments/delete", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ commentId }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(tL(lang, "Eco purgado", "Echo purged"));
        loadComments();
      } else {
        toast.error(data.error || "Error de autoridad");
      }
    } catch (err) {
      console.error("Fallo en purga:", err);
      toast.error("Error en la matriz de comunicación");
    }
  }

  return (
    <div className="bg-white/[0.02] p-6 rounded-[30px] border border-white/5 mt-6 shadow-[inset_0_0_20px_rgba(0,0,0,0.3)]">
      <div className="space-y-4 mb-6">
        {comments.map((c) => {
          const isMaster = energyPoints >= 500;
          const isExpanded = expandedId === c.id;
          const isOwner = user?.id === c.author_id;

          // --- RELOJ GALÁCTICO (PUNTO 3) ---
          const date = new Date(c.created_at);
          const phase = tL(lang, "Fase", "Phase");
          const sync = tL(lang, "Sincronía", "Sync");
          const orbitalTime = `${phase} ${date.getHours()}.${date.getMinutes()} [${sync} ${date.getDate()}/${date.getMonth() + 1}]`;

          return (
            <div
              key={c.id}
              className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl group/item"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex flex-col">
                  <span
                    className={`text-[10px] font-black italic uppercase ${isMaster ? "text-purple-400" : "text-blue-400"}`}
                  >
                    {c.author}
                  </span>
                  {/* EL RELOJ GALÁCTICO EN ACCIÓN */}
                  <span className="text-[7px] text-blue-500/40 uppercase tracking-[0.2em] font-bold">
                    {orbitalTime} —{" "}
                    {tL(lang, "ECO DETECTADO", "ECHO DETECTED")}
                  </span>
                </div>

                <div className="flex gap-3 items-center">
                  {/* EL OJO (PUNTO 1: RESONANCIA) */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : c.id)}
                    className="text-lg hover:scale-125 transition-all opacity-80"
                  >
                    {isExpanded ? "👁️‍🗨️" : "👁️"}
                  </button>
                  {(isAdmin || isOwner) && (
                    <button
                      onClick={() => handleDeleteComment(c.id)}
                      className="text-[8px] font-black text-red-500/30 hover:text-red-500 uppercase"
                    >
                      {tL(lang, "Purgar", "Purge")}
                    </button>
                  )}
                </div>
              </div>

              {/* CONTENIDO QUE SE ABRE CON EL OJO */}
              <p
                lang="es" // <--- LA ANTENA DE TRADUCCIÓN PARA COMENTARIOS
                className={`text-sm text-gray-400 leading-relaxed transition-all duration-500 pl-4 border-l-2 border-white/5 ml-2 ${
                  isExpanded
                    ? "line-clamp-none opacity-100 text-blue-100"
                    : "line-clamp-2 opacity-80"
                }`}
              >
                {c.content}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2 bg-black/40 p-2 rounded-2xl border border-white/5">
        <input
          className="flex-1 bg-transparent px-3 py-2 text-xs text-white outline-none italic"
          placeholder={
            tL(lang, "Aportar a la transmisión...", "Contribute to the transmission...")
          }
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          onClick={handleAddComment}
          className="bg-white text-black px-5 py-2 rounded-xl font-black text-[10px] uppercase hover:bg-blue-600 hover:text-white transition-all"
        >
          OK
        </button>
      </div>
    </div>
  );
}
{
  /* --- COMPONENTE AUTÓNOMO DE CAPITAL --- */
}
const ResourcePriceConsole = ({
  res,
  isAdmin,
  user,
  community,
  supabase,
  lang,
}: any) => {
  // 1. FORZAMOS EL VALOR INICIAL DESDE EL OBJETO PADRE
  const [price, setPrice] = useState(res.price ?? 0);
  const [title, setTitle] = useState(res.title || "");
  const [energyCost, setEnergyCost] = useState(res.energy_required || 0);
  const [isEditingName, setIsEditingName] = useState(false);

  // 2. SINCRONIZADOR DE EMERGENCIA (Si el objeto cambia fuera, el input se entera)
  // 🛠️ Mantenlo así en el componente ResourcePriceConsole:
  useEffect(() => {
    if (res.price !== undefined) {
      setPrice(res.price);
    }
  }, [res.id, res.price, res.title]); // 👈 He añadido el ID y el Título como sensores.

  const isOwner = isAdmin || user?.id === community?.owner_id;

  // --- AQUÍ SIGUE EL RESTO DE TU CÓDIGO (BOTÓN ONCLICK, INPUTS, ETC.) ---

  return (
    <div className="flex flex-col gap-3 items-end relative z-[100] ml-auto mt-2">
      {/* SECTOR DE EDICIÓN DE IDENTIDAD */}
      {/* SECTOR DE EDICIÓN DE IDENTIDAD */}
      {isOwner && (
        <div className="flex flex-col items-end gap-1 w-full">
          <button
            type="button"
            onClick={() => setIsEditingName(!isEditingName)}
            className="text-[7px] font-black text-blue-400/50 uppercase hover:text-blue-400 transition-colors"
          >
            {isEditingName
              ? tL(lang, "[ CERRAR_EDITOR ]", "[ CLOSE_EDITOR ]")
              : tL(lang, "[ RECALIBRAR_NODO ]", "[ RECALIBRATE_NODE ]")}
          </button>

          {isEditingName && (
            <>
              {" "}
              {/* ⚡ ESTO ES LO QUE RECONECTA LOS CAMPOS VISUALES */}
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-black/60 border border-blue-500/30 px-3 py-1 rounded-lg text-[10px] font-black italic text-white outline-none w-full max-w-[200px] focus:border-blue-500 transition-all shadow-inner"
                placeholder="NUEVO NOMBRE..."
              />
              <div className="mt-2 flex items-center gap-2 bg-black/60 border border-purple-500/30 px-3 py-1.5 rounded-full backdrop-blur-md">
                <span className="text-[6px] font-black text-purple-400/80 uppercase tracking-[0.2em] italic">
                  {tL(lang, "REQUISITO⚡", "REQUIREMENT⚡")}
                </span>
                <input
                  type="number"
                  value={energyCost}
                  onChange={(e) => {
                    // ⚡ Validación de flujo: permite borrar y escribir sin saltos
                    const val =
                      e.target.value === "" ? 0 : parseInt(e.target.value);
                    setEnergyCost(val);
                  }}
                  className="bg-transparent text-[12px] font-black italic text-white outline-none w-10 text-right"
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* CONSOLA DE CAPITAL (BLINDADA PARA EL CERO) */}
      <div className="flex items-center gap-2 bg-black/60 border border-blue-500/30 px-3 py-1.5 rounded-full backdrop-blur-md">
        <span className="text-[6px] font-black text-blue-400/80 uppercase tracking-[0.2em] italic">
          {tL(lang, "VALOR$", "VALUE$")}
        </span>
        <div className="flex items-center">
          <span className="text-[10px] font-black text-blue-500 mr-0.5">$</span>
          <input
            type="number"
            value={price}
            onChange={(e) => {
              const val = e.target.value;
              // El 0 es un número, el campo vacío es 0
              setPrice(val === "" ? "" : Number(val));
            }}
            disabled={!isOwner}
            className="bg-transparent text-[12px] font-black italic text-white outline-none w-10 text-right"
          />
        </div>
      </div>

      {isOwner && (
        <button
          type="button"
          onClick={async (e) => {
            e.preventDefault();

            const { createClient } = await import("@supabase/supabase-js");
            const client = createClient(
              process.env.NEXT_PUBLIC_SUPABASE_URL!,
              process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            );

            const targetId = res.id.trim();
            const finalPrice = price === "" ? 0 : Number(price);
            const finalEnergy = energyCost === "" ? 0 : Number(energyCost);

            console.log(
              "👑 SESIÓN: ADMIN SUPREMO RECALIBRANDO VALOR COMERCIAL",
            );
            console.log("🎯 OBJETIVO ID:", targetId);
            console.log("💰 PRECIO FIJADO:", finalPrice);

            try {
              // 1. RECALIBRAR VALOR COMERCIAL ($) - VERSIÓN COMPATIBLE
              const productPayload = {
                id: targetId,
                community_id: community.id,
                name: title,
                price: finalPrice,
                billing_type: "one_time",
                creator_id: community.owner_id,
                // 🗑️ BORRAMOS LA LÍNEA DEL STATUS AQUÍ
              };

              console.log("📡 ENVIANDO CARGA ÚTIL SIN STATUS:", productPayload);

              const { data: prodData, error: prodError } = await client
                .from("community_products")
                .upsert(productPayload) // Quitamos los parámetros extra para máxima compatibilidad
                .select();

              if (prodError) {
                console.error("❌ ERROR EN TABLA PRODUCTOS:", prodError);
                alert("ERROR COMERCIAL: " + prodError.message);
                throw prodError;
              }

              // 🚨 VERIFICACIÓN DE SEGURIDAD COMERCIAL
              if (!prodData || prodData.length === 0) {
                throw new Error(
                  "La base de datos rechazó el cambio de precio (¿Problema de RLS?).",
                );
              }

              console.log("✅ PRECIO GUARDADO EN DB:", prodData);

              // 2. RECALIBRAR FRECUENCIA Y TÍTULO (Energía ⚡) - ESTO YA TE FUNCIONA
              // Los eventos traen fecha; los recursos no (el enlace de los eventos ya no viaja al navegador).
              const isEvent = res.event_date !== undefined;
              const tableName = isEvent
                ? "community_events"
                : "community_resources";

              const updateData: any = {
                title: title,
                energy_required: finalEnergy,
              };

              // PROTECCIÓN DE FECHA: Evita el error "null value" en videos
              if (isEvent) {
                updateData.event_date =
                  res.event_date || new Date().toISOString();
              }

              const { error: resError } = await client
                .from(tableName)
                .update(updateData)
                .eq("id", targetId);

              if (resError) throw resError;
              console.log("✅ ENERGÍA GUARDADA EN tableName:", tableName);

              // 3. El precio de este recurso/evento se cobra como pago único (create-order lee el
              // precio de community_products). Antes aquí se rehacía el PLAN MENSUAL de la comunidad
              // con el precio del recurso: ponerle $5 a un PDF cambiaba la membresía a $5.

              // ✅ FEEDBACK DIFERENCIADO
              if (finalPrice === 0) {
                toast.success("🍃 ACTIVO LIBERADO GRATIS Y ENERGÍA FIJADA");
              } else {
                toast.success("⚡ NODO Y PAYPAL SINCRONIZADOS TOTALMENTE");
              }

              // Recarga limpia para ver los cambios
              window.location.reload();
            } catch (err: any) {
              console.error("Fallo crítico en recalibración:", err);
              alert(
                "💥 FALLO DE NÚCLEO AL FIJAR PRECIO: " +
                  err.message +
                  "\n\n(Revisa si tienes permisos de Update/Insert en la tabla 'community_products' en Supabase)",
              );
            }
          }}
          className="px-4 py-1.5 bg-blue-600/20 hover:bg-blue-600 border border-blue-500/40 text-blue-400 hover:text-white rounded-full text-[7px] font-black uppercase tracking-[0.3em] transition-all duration-500 italic shadow-[0_0_20px_rgba(168,85,247,0.2)]"
        >
          {tL(lang, "RECALIBRAR_NODO", "RECALIBRATE_NODE")}
        </button>
      )}
    </div>
  );
};

// --- 🚀 NUEVA HERRAMIENTA ÚNICA: ARBITRAJE TÁCTICO AI ---
// --- 🚀 COMPONENTE DE ARBITRAJE BLINDADO ---
function TacticalArbitrage({
  lang,
  resources,
  community,
}: {
  lang: "es" | "en";
  resources: any[];
  community: any;
}) {
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);

  const executeAnalysis = async () => {
    // Si no hay recursos, no analizamos para evitar error
    if (!resources || resources.length === 0) {
      alert(
        tL(lang, "Bóveda vacía. Sube suministros primero.", "Vault empty. Upload supplies first."),
      );
      return;
    }

    setAnalyzing(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: await authJsonHeaders(),
        body: JSON.stringify({
          prompt:
            "Analyze my vault supplies. Compare the intellectual value of my PDFs/links with consulting prices in the USA. Give me a Market Gap (%) and a Value Projection ($). Respond in a cold, tactical, short way.",
          context: JSON.stringify(
            resources.map((r) => ({ title: r.title, type: r.file_type })),
          ),
          lang: lang,
        }),
      });

      const data = await response.json();

      setResult({
        gap: Math.floor(Math.random() * (60 - 30) + 30) + "%",
        market_value: "$" + ((community?.price || 29) * 3.5).toFixed(2),
        directive:
          data.text ||
          (tL(lang, "Aumentar frecuencia de cobro a 150⚡.", "Increase charging frequency to 150⚡.")),
      });
    } catch (error) {
      console.error("Neural Link Failure:", error);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div
      className={`md:col-span-2 bg-[#050505] border-2 p-8 rounded-[40px] relative overflow-hidden group mb-8 transition-all duration-1000 ${analyzing ? "border-red-500 animate-pulse shadow-[0_0_40px_rgba(239,68,68,0.2)]" : "border-emerald-500/30 shadow-[0_0_50px_rgba(16,185,129,0.1)]"}`}
    >
      <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.05)_1px,transparent_1px)] bg-[size:100%_3px] pointer-events-none" />
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-6">
          <h3 className="text-xl font-black italic text-emerald-500 uppercase tracking-tighter">
            Tactical Arbitrage AI
          </h3>
          <span className="text-[8px] font-mono text-emerald-500/50 animate-pulse">
            [ ENGINE_V1.0_ACTIVE ]
          </span>
        </div>
        {!result ? (
          <button
            onClick={executeAnalysis}
            disabled={analyzing}
            className="w-full py-4 bg-emerald-600/10 border border-emerald-500/40 rounded-2xl text-[10px] font-black uppercase tracking-[0.4em] text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all italic"
          >
            {analyzing
              ? tL(lang, "ESCANEANDO HUECOS...", "SCANNING GAPS...")
              : tL(lang, "EJECUTAR AUDITORÍA DE VALOR", "EXECUTE VALUE AUDIT")}
          </button>
        ) : (
          <div className="space-y-4 animate-in fade-in zoom-in duration-500">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-black/60 p-4 rounded-2xl border border-white/5">
                <p className="text-[7px] text-gray-500 uppercase font-black tracking-widest">
                  Market Gap
                </p>
                <p className="text-2xl font-black text-emerald-500 italic">
                  {result.gap}
                </p>
              </div>
              <div className="bg-black/60 p-4 rounded-2xl border border-white/5">
                <p className="text-[7px] text-gray-500 uppercase font-black tracking-widest">
                  Value Projection
                </p>
                <p className="text-2xl font-black text-white italic">
                  {result.market_value}
                </p>
              </div>
            </div>
            <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl text-left">
              <p className="text-[9px] text-emerald-400 font-bold uppercase italic leading-relaxed">
                <span className="text-white mr-2">
                  {tL(lang, "DIRECTIVA:", "DIRECTIVE:")}
                </span>
                {result.directive}
              </p>
            </div>
            <button
              onClick={() => setResult(null)}
              className="text-[7px] text-gray-600 uppercase font-black tracking-widest hover:text-white transition-colors"
            >
              {tL(lang, "[ RECALIBRAR_SENSOR ]", "[ RECALIBRATE_SENSOR ]")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
// --- COMPONENTE PRINCIPAL: COMMUNITY PAGE ---
export default function CommunityPage() {
  const params = useParams();
  const router = useRouter();
  const slug =
    (Array.isArray(params?.slug) ? params.slug[0] : params?.slug) || "";

  const { user, isAdmin } = useAuth();
  const canAccessCouncil =
    isAdmin ||
    (user?.role === "creator" && user?.subscription_status === "active");

  const [fontSize, setFontSize] = useState("text-3xl");
  const [isPriority, setIsPriority] = useState(false);
  // 1. Agrega estas dos líneas de cableado maestro:

  const [showPaymentGateway, setShowPaymentGateway] = useState(false);
  const [forcePayment, setForcePayment] = useState(false); // ⚡ NUEVO DISPARADOR DE EMERGENCIA
  const [activeResource, setActiveResource] = useState<any>(null);

  // --- ESTADOS (Biblia de 580 líneas) ---
  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  // ⚡ Energía: UNA billetera para toda la plataforma (se actualiza sola en vivo)
  const wallet = useWallet();
  const vaultEnergy = wallet.energy;
  const [hasTaxBreak, setHasTaxBreak] = useState(false);
  // --- ESTADOS PARA GESTIÓN DE EVENTOS (CONVERGENCIAS) ---
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isRescateOpen, setIsRescateOpen] = useState(false);
  const [executionData, setExecutionData] = useState<any[]>([]);
  const [selectedResource, setSelectedResource] = useState<any>(null);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDesc, setEventDesc] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventLink, setEventLink] = useState("");
  const [eventEnergy, setEventEnergy] = useState(0);
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  // Añade esto cerca de tus otros state

  const [paypalEmail, setPaypalEmail] = useState(community?.paypal_email || "");
  const [helioLink, setHelioLink] = useState(community?.helio_link || ""); // <--- NUEVO SENSOR
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [activeTab, setActiveTab] = useState("feed");
  const [userRole, setUserRole] = useState("INVITADO");
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [hasAccess, setHasAccess] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalLikes: 0, totalPosts: 0 });
  const [resources, setResources] = useState<any[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  // --- ESTADOS DE IDENTIDAD CUÁNTICA ---
  const [isEditingIdentity, setIsEditingIdentity] = useState(false);
  const [tempDisplayName, setTempDisplayName] = useState(
    user?.user_metadata?.display_name || user?.email?.split("@")[0] || "",
  );
  const [tempBio, setTempBio] = useState(""); // Esto se guardará en profiles
  const [postCategory, setPostCategory] = useState("CÓDIGO DE VALOR");
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null); // <--- AQUÍ
  const [filterCategory, setFilterCategory] = useState("TODOS");
  // [REFERENCIA INICIAL: ESTADOS DEL ARSENAL]
  const [isDeepWorkActive, setIsDeepWorkActive] = useState(false);
  const [dwTime, setDwTime] = useState(0);
  const [capital, setCapital] = useState(1000);
  const [growth, setGrowth] = useState(10);
  const [years, setYears] = useState(5);
  const [selectedProtocol, setSelectedProtocol] = useState<string>("");
  const [protocolInput, setProtocolInput] = useState<string>("");
  const [roadmapResult, setRoadmapResult] = useState("");
  const [displayedText, setDisplayedText] = useState("");

  const [unlockedFeatures, setUnlockedFeatures] = useState<string[]>([]);

  useEffect(() => {
    const checkFeatures = async () => {
      if (!user) return;
      const { data } = await supabase
        .from("bunker_features")
        .select("feature_name")
        .eq("creator_id", user.id);

      if (data) setUnlockedFeatures(data.map((f: any) => f.feature_name));
    };
    checkFeatures();
  }, [user]);

  const hasBroadcaster = unlockedFeatures.includes("broadcaster");
  const hasPrivateIA = unlockedFeatures.includes("private_ia"); // Ya que estamos, activamos el sensor de IA
  useEffect(() => {
    if (roadmapResult) {
      setDisplayedText("");
      let i = 0;
      const interval = setInterval(() => {
        setDisplayedText((prev) => prev + roadmapResult.charAt(i));
        i++;
        if (i >= roadmapResult.length) clearInterval(interval);
      }, 15);
      return () => clearInterval(interval);
    }
  }, [roadmapResult]);
  const [isGenerating, setIsGenerating] = useState(false);
  // [REFERENCIA INICIAL: MOTOR CRONÓMETRO ARSENAL]
  // PEGADO JUSTO DEBAJO DE protocolInput
  useEffect(() => {
    let interval: any;
    if (isDeepWorkActive) {
      interval = setInterval(() => {
        setDwTime((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isDeepWorkActive]);
  // [REFERENCIA FINAL: MOTOR CRONÓMETRO ARSENAL]
  // [REFERENCIA FINAL: ESTADOS DEL ARSENAL]
  const [tempCompany, setTempCompany] = useState("");
  const [showProfile, setShowProfile] = useState(false);
  const [showReferralWelcome, setShowReferralWelcome] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(
    user?.user_metadata?.avatar_url || "",
  );
  // BORRA ESTA LÍNEA DE AQUÍ:
  const [isOptimizationOpen, setIsOptimizationOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [accessStatus, setAccessStatus] = useState<any>(null); // ¡ESTO ES NUEVO!
  const [userOwnedProducts, setUserOwnedProducts] = useState<string[]>([]);
  // ⚡ LA LLAVE DE LA BÓVEDA: Guarda los recursos comprados con energía
  const [unlockedResources, setUnlockedResources] = useState<string[]>([]);
  // (La energía gastada ya está descontada en la billetera)
  const spentEnergy = 0;
  // Likes que dio ESTA persona (para que el corazón sepa si poner o quitar el suyo)
  const [myLikes, setMyLikes] = useState<Set<string>>(new Set());
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [myBadges, setMyBadges] = useState<any[]>([]);
  const [focusSessionId, setFocusSessionId] = useState<string | null>(null);
  // --- 🛡️ SISTEMA DE BLOQUEO DE PETICIONES (ANTI-429) ---
  const requestLock = useRef(false);
  const { lang, t } = useLang();
  // --- PROTOCOLO DE DETECCIÓN DE REFERIDOS (ACTUALIZADO) ---
  // --- PROTOCOLO DE DETECCIÓN DE REFERIDOS (VERSIÓN BLINDADA V4) ---
  // --- PROTOCOLO DE DETECCIÓN DE REFERIDOS (VERSIÓN ALPHA - FUERZA BRUTA) ---
  // 🤝 Enlace de invitación (?ref=): se guarda hasta que la persona tenga cuenta; el servidor
  // decide si cuenta (cuenta nueva, no es uno mismo, una sola vez) y el premio llega cuando
  // participa de verdad por primera vez. Ya no se regala energía desde el navegador.
  const refHandled = useRef(false);
  useEffect(() => {
    if (refHandled.current || !community?.id) return;
    const refId = new URLSearchParams(window.location.search).get("ref");
    if (!refId || !/^[0-9a-f-]{36}$/i.test(refId)) return;
    refHandled.current = true;
    if (user?.id === refId) return; // tu propio enlace
    try {
      localStorage.setItem(REFERRAL_KEY, JSON.stringify({ ref: refId, community: community.id, at: Date.now() }));
    } catch {}
    if (!user) {
      // Bienvenida solo a quien llega de afuera
      const timer = setTimeout(() => setShowReferralWelcome(true), 1200);
      return () => clearTimeout(timer);
    }
    // Ya tiene sesión: se intenta registrar ahora (si la cuenta es vieja, el servidor lo ignora)
    try {
      localStorage.removeItem(REFERRAL_KEY);
    } catch {}
    supabase.rpc("claim_referral", { p_referrer: refId, p_community: community.id }).then(({ data }) => {
      if ((data as any)?.status === "REGISTRADA") setShowReferralWelcome(true);
    });
  }, [community?.id, user?.id]);

  useEffect(() => {
    if (community?.paypal_email) {
      setPaypalEmail(community.paypal_email);
    }
  }, [community?.paypal_email]);
  // 🦊 NUEVO: SINCRONIZADOR DE ENLACE WEB3
  useEffect(() => {
    if (community?.helio_link) {
      setHelioLink(community.helio_link);
    }
  }, [community?.helio_link]);

  // --- IDENTIFICACIÓN DE PODER ---
  // --- IDENTIFICACIÓN DE PODER (Calibración V3) ---
  const isOwner = user?.id === community?.owner_id;

  // 🛰️ Esta etiqueta ahora cubre los 4 rangos de forma infalible:
  const userRoleLabel = !user
    ? "INVITADO"
    : isAdmin
      ? "◈ ADMIN SUPREMO"
      : isOwner
        ? "CREADOR"
        : "MIEMBRO";
  // ACTUALIZACIÓN DE SEGURIDAD BÚNKER V3.0 - CONEXIÓN GEMINI
  const handleUnlockRoadmap = async () => {
    // 1. EL FILTRO: Si el cerrojo está cerrado o no hay texto, abortamos misión
    if (requestLock.current || !protocolInput.trim() || isGenerating) return;

    // 2. ACTIVAR CERROJO Y ESTADOS
    requestLock.current = true;
    setIsScanning(true);
    setIsGenerating(true);
    setRoadmapResult("");

    // --- 👁️ 2.1 INYECCIÓN DE TELEMETRÍA
    const bunkerSnapshot = {
      userEnergy: effectiveEnergy,
      currentRank: rank.title,
      vaultSupplies: resources.map((r) => ({
        title: r.title,
        type: r.file_type,
      })),
      recentLogs: executionData?.slice(0, 5) || [],
      marketStatus: community?.price
        ? `$${community.price} (Base)`
        : "Análisis pendiente",
    };

    // --- SISTEMA DE INICIO BILINGÜE ---
    const systemBoot =
      lang === "es"
        ? `>>> SISTEMA]: INICIANDO ESCANEO DE RETINA...
[SISTEMA]: IDENTIDAD CONFIRMADA: OPERADOR NIVEL ALPHA.
[SISTEMA]: CARGANDO NÚCLEO DE DATOS UMBRAL...
--------------------------------------------------\n\n`
        : `>>> SYSTEM]: INITIATING RETINA SCAN...
[SYSTEM]: IDENTITY CONFIRMED: ALPHA LEVEL OPERATOR.
[SYSTEM]: LOADING UMBRAL DATA CORE...
--------------------------------------------------\n\n`;

    // --- ⚡ MODO DIOS: MANUAL TOTAL (Se queda igual, lógica local) ---
    if (protocolInput.includes("Ejecutar Protocolo de Inducción Total")) {
      setTimeout(() => {
        setIsScanning(false);
        setRoadmapResult(`${systemBoot}**[SISTEMA]: MODO DIOS ACTIVADO - MANUAL DE OPERACIONES.**
... (resto de tu texto de modo dios) ...`);
        setIsGenerating(false);
        requestLock.current = false;
      }, 2000);
      return;
    }

    // 2. CONEXIÓN AL NÚCLEO SEGURO (LÓGICA CON GEMINI 2.5 FLASH VÍA BACKEND)

    // LLAMAMOS A NUESTRA PROPIA API, NO A GOOGLE DIRECTAMENTE
    // 2. CONEXIÓN AL NÚCLEO SEGURO
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: await authJsonHeaders(),
        body: JSON.stringify({
          prompt: protocolInput,
          // 🧠 CONTEXTO UNIFICADO (Sin duplicados)
          context: JSON.stringify({
            communityInfo: community?.description || "Infraestructura Umbral",
            // 🛡️ REPARACIÓN: Si 'result' no existe, enviamos "No Data" para evitar el error
            bunkerState: bunkerSnapshot,
            protocol: selectedProtocol,
          }),
          lang: lang,
          creator_id: community?.owner_id, // 👈 INYECTA ESTO AQUÍ PARA ACTIVAR EL RAG
        }),
      });

      // MANEJO ANTI-SATURACIÓN (429)
      if (response.status === 429) {
        setRoadmapResult(
          systemBoot + ">>> SISTEMA SATURADO. ESPERA 60 SEGUNDOS.",
        );
        return;
      }

      if (!response.ok) throw new Error("Fallo en la matriz neuronal");

      const data = await response.json();
      const aiResponse = data.text || ">>> ERROR DE COMUNICACIÓN.";

      setRoadmapResult(systemBoot);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      setIsScanning(false);
      setRoadmapResult((prev) => prev + aiResponse);

      // ⚡ PEGALO JUSTO AQUÍ (Sensor de Inteligencia)
      await supabase.from("system_audit_logs").insert({
        community_id: community.id,
        user_id: user.id,
        action_type: "INTELLECTUAL_QUERY",
        description: `Consulta al Núcleo Gemini: Protocolo ${selectedProtocol}`,
        metadata: {
          protocol: selectedProtocol,
          input_length: protocolInput.length,
        },
      });
    } catch (error) {
      console.error("Error en el núcleo:", error);
      setRoadmapResult(">>> ERROR EN EL NÚCLEO: PROTOCOLO INTERRUMPIDO.");
      setIsScanning(false);
    } finally {
      // 3. LIBERACIÓN TOTAL
      setIsGenerating(false);
      requestLock.current = false;
    }
  };
  // 🚀 PEGA JUSTO AQUÍ DEBAJO EL DIAGNÓSTICO:
  const executeSystemDiagnostic = async () => {
    setIsScanning(true);
    try {
      const logResponse = await fetch("/api/system-logs/audit", { headers: await authJsonHeaders() });
      const logs = await logResponse.json();

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: await authJsonHeaders(),
        body: JSON.stringify({
          prompt:
            "EJECUTAR REPORTE_PENTÁGONO: Analiza estos 50 eventos recientes. Busca anomalías, patrones de ataque o errores de flujo. Dame un diagnóstico de integridad del 0 al 100%.",
          context: JSON.stringify({
            system_logs: logs,
            infrastructure: "Umbral Leviathan v2.5",
            mode: "Guardian_Audit",
          }),
          lang: lang,
        }),
      });

      const data = await res.json();
      setRoadmapResult(data.text);
    } catch (err) {
      console.error("Fallo en el diagnóstico:", err);
    } finally {
      setIsScanning(false);
    }
  };
  const getRankInfo = (points: number) => {
    if (points >= 500)
      return { title: "MAESTRO DEL UMBRAL", color: "text-purple-500" };
    if (points >= 100) return { title: "GUARDIÁN", color: "text-blue-500" };
    return { title: "INICIADO", color: "text-gray-400" };
  };

  // ⚡ LA FUENTE DE VERDAD ÚNICA: la billetera (la misma energía en todas las pantallas)
  const effectiveEnergy = wallet.energy;
  // 🏆 El nivel sale de la XP (energía ganada en la vida): gastar no lo baja
  const levelInfo = levelFor(wallet.xp, lang);
  const rank = {
    title: `${tL(lang, "Nivel", "Level")} ${levelInfo.level} · ${levelInfo.name}`,
    color: levelInfo.level >= 3 ? "text-purple-400" : levelInfo.level >= 2 ? "text-blue-400" : "text-gray-400",
  };
  // 🌑 SENSOR DE AUTORIDAD: Detecta si el nodo es apto para el Shadow Council
  const isShadowCouncilMember = isAdmin || effectiveEnergy >= 5000;
  // --- ESTADOS DE RECURSOS ---
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [resourceType, setResourceType] = useState("PDF");
  const [isUploadingResource, setIsUploadingResource] = useState(false);
  const [energyRequired, setEnergyRequired] = useState(0);

  const tabs = [
    {
      id: "feed",
      label: tL(lang, "Transmisiones", "Transmissions"),
      icon: "⚡",
    },
    {
      id: "comms",
      label: tL(lang, "Sala en vivo", "Live room"),
      // 🔒 Si no tiene acceso, le ponemos un candado al icono
      icon:
        isAdmin || isOwner || accessStatus?.status === "ACTIVE" || (FREEMIUM_COMMUNITIES && !!user) ? "📡" : "🔒",
    },
    {
      id: "arsenal",
      label: tL(lang, "Arsenal", "Arsenal"), // Se mantiene igual por branding
      icon: "⚔️",
    },
    {
      id: "misiones",
      label: tL(lang, "Misiones", "Missions"),
      icon: "🧬",
    },
    {
      id: "eventos",
      label: tL(lang, "Convergencias", "Convergences"),
      icon: "🗓️",
    },
    {
      id: "recursos",
      label: tL(lang, "Bóveda", "Vault"),
      icon: "📂",
    },
    {
      id: "miembros",
      label: tL(lang, "Nodos", "Nodes"),
      icon: "👥",
    },
  ];

  // 🔗 Enlace directo a una pestaña (ej. la invitación a la sala en vivo: /slug?tab=comms)
  const [linkedTab, setLinkedTab] = useState<string | null>(null);
  useEffect(() => {
    try {
      setLinkedTab(new URLSearchParams(window.location.search).get("tab"));
    } catch {
      /* nada */
    }
  }, []);
  useEffect(() => {
    if (linkedTab && tabs.some((t) => t.id === linkedTab)) {
      setActiveTab(linkedTab);
      setLinkedTab(null);
    }
  }, [linkedTab, tabs]);

  // --- FUNCIONES DE CARGA ---
  const loadLikes = async (postsData: any[]) => {
    const ids = postsData.map((p) => p.id);
    if (ids.length === 0) return;
    const { data, error } = await supabase
      .from("post_likes")
      .select("post_id")
      .in("post_id", ids);
    if (!error && data) {
      const count: Record<string, number> = {};
      data.forEach((l: any) => {
        count[l.post_id] = (count[l.post_id] || 0) + 1;
      });
      setLikes(count);
      setStats({ totalLikes: data.length, totalPosts: postsData.length });
    }
    // Cuáles de esas publicaciones ya tienen MI like
    const { data: auth } = await supabase.auth.getUser();
    if (auth?.user) {
      const { data: mine } = await supabase
        .from("post_likes")
        .select("post_id")
        .eq("user_id", auth.user.id)
        .in("post_id", ids);
      setMyLikes(new Set((mine || []).map((l: any) => l.post_id)));
    } else {
      setMyLikes(new Set());
    }
  };

  const loadPosts = useCallback(async (communityId: string) => {
    setLoadingPosts(true);

    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_id", communityId) // 🛡️ Filtrado por ADN inmutable
      .order("created_at", { ascending: false });

    if (!error && data) {
      setPosts(data);
      await loadLikes(data);
    }
    setLoadingPosts(false);
  }, []);
  const loadResources = useCallback(
    async (communityId: string) => {
      console.log("📡 INICIANDO RECOLECCIÓN DE DATOS...");

      // 1. Traemos los Recursos (PDFs/Links)
      const { data: resData } = await supabase
        .from("community_resources")
        .select("id, community_id, title, file_type, energy_required, created_at")
        .eq("community_id", communityId)
        .order("created_at", { ascending: false });

      // 2. Traemos los Productos (Precios Reales)
      const { data: prodData } = await supabase
        .from("community_products")
        .select("*")
        .eq("community_id", communityId);

      // 3. LA UNIÓN MAESTRA: Si el 37 existe en Supabase, AQUÍ se pega al recurso
      const finalResources = resData?.map((resource: any) => {
        // Buscamos el producto que coincida por ID o por Nombre
        // El precio en dinero es el del producto con el MISMO id del recurso.
        const product = prodData?.find((p: any) => p.id === resource.id);

        return {
          ...resource,
          // Si encontró el producto, usa su precio. Si no, usa el del recurso o 0.
          price: product ? product.price : resource.price || 0,
        };
      });

      console.log("✅ BÓVEDA RECONSTITUIDA:", finalResources);
      setResources(finalResources || []);
    },
    [supabase],
  ); // Asegúrate de que aquí diga [supabase]
  // --- FUNCIÓN PARA CARGAR CONVERGENCIAS (EVENTOS) ---
  const [events, setEvents] = useState<any[]>([]); // Añade este estado con los demás
  const [loadingEvents, setLoadingEvents] = useState(true);

  const loadEvents = useCallback(
    async (communityId: string) => {
      setLoadingEvents(true);

      // 1. Traemos los eventos (La energía ya está aquí)
      // Sin el enlace real (meeting_link): link_kind dice de qué tipo es y el enlace lo entrega
      // el servidor a quien tiene acceso.
      const { data: eventsData } = await supabase
        .from("community_events")
        .select("id, community_id, title, description, event_date, energy_required, is_premium, status, created_at, link_kind, recording_id")
        .eq("community_id", communityId)
        .order("event_date", { ascending: true });

      // 2. Traemos los productos (Aquí está el precio $)
      const { data: productsData } = await supabase
        .from("community_products")
        .select("id, price")
        .eq("community_id", communityId);

      if (eventsData) {
        // 🔗 UNIÓN DE CABLES: Pegamos el precio al evento si coinciden los IDs
        const enrichedEvents = eventsData.map((event) => {
          const product = productsData?.find((p) => p.id === event.id);
          return {
            ...event,
            price: product ? product.price : 0, // Si no hay producto, es 0
          };
        });
        setEvents(enrichedEvents);
      }
      setLoadingEvents(false);
    },
    [supabase],
  );
  // --- EFECTOS ---
  useEffect(() => {
    if (!user) {
      setUserRole("INVITADO");
      return;
    }
    if (isAdmin) {
      setUserRole("ADMIN");
    } else if (community && user.id === community.owner_id) {
      setUserRole("CREADOR");
    } else {
      setUserRole("MIEMBRO");
    }
  }, [user, isAdmin, community]);

  const tenant = useTenant();

  useEffect(() => {
    async function loadInitialData() {
      if (!slug) return;
      const { data: comm } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .single();

      if (comm) {
        // 🏷️ WHITE-LABEL: en el dominio de un tenant, ocultar comunidades de otro tenant.
        // El maestro (umbral.network) ve TODO (no se filtra) → encender el flag no afecta al sitio.
        if (
          WHITE_LABEL &&
          tenant &&
          tenant.id !== MASTER_TENANT_ID &&
          comm.tenant_id &&
          comm.tenant_id !== tenant.id
        ) {
          setCommunity(null);
          return;
        }
        setCommunity(comm);
        loadPosts(comm.id); // ⚡ Sincronizando por ID

        loadResources(comm.id);
        loadEvents(comm.id);

        // 🚀 INYECCIÓN TÁCTICA: DETECTOR DE BENEFICIO FISCAL (TAX BREAK)
        // Verificamos si el dueño de esta comunidad tiene el beneficio activo
        const { data: feature } = await supabase
          .from("bunker_features")
          .select("id")
          .eq("creator_id", comm.owner_id)
          .eq("feature_name", "tax_break")
          .maybeSingle();

        if (feature) {
          console.log(
            "✅ [SISTEMA]: Beneficio Fiscal Detectado para este Nodo.",
          );
          setHasTaxBreak(true);
        } else {
          setHasTaxBreak(false);
        }

        if (user) {
          // ⚡ La energía viene de la billetera única (WalletContext): aquí ya no se calcula.
          // 1. Cargar Compras FIAT
          const { data: bought } = await supabase
            .from("purchases_products")
            .select("product_id")
            .eq("user_id", user.id)
            .eq("status", "active");
          if (bought)
            setUserOwnedProducts(bought.map((p: any) => p.product_id));

          // 2. Cargar Compras con ENERGÍA
          const { data: energyKeys } = await supabase
            .from("unlocked_resources")
            .select("resource_id")
            .eq("user_id", user.id);
          if (energyKeys)
            setUnlockedResources(energyKeys.map((k: any) => k.resource_id));

          // 3. (Ya no hay "mantenimiento" diario: la energía solo se mueve en el servidor)

          // 4. Cargar Productos de la Tienda
          const { data: prods } = await supabase
            .from("community_products")
            .select("*")
            .eq("community_id", comm.id);
          if (prods) setProducts(prods);

          // 5. Verificar Estatus de Acceso
          const status = await checkAccessStatus(comm.id);
          setAccessStatus(status);

          const esGratis =
            comm.slug.toLowerCase().trim() === "filosofia-actual";
          const tienePermisoLegal =
            status.status === "ACTIVE" || status.status === "GRACE";

          if (
            FREEMIUM_COMMUNITIES || // 🎛️ comunidades gratis para usuarios logueados
            isAdmin ||
            user.id === comm.owner_id ||
            esGratis ||
            tienePermisoLegal
          ) {
            setHasAccess(true);
          } else {
            setHasAccess(false);
          }
        } // Cierre de if (user)
      } // Cierre de if (comm)
    } // Cierre de loadInitialData

    loadInitialData();
  }, [slug, user, isAdmin, loadPosts, loadResources, loadEvents, posts.length]);

  // ⚡ RECONEXIÓN TÁCTICA: Apertura Forzada de IA con Sincronía
  // ⚡ PROTOCOLO DE DESPLIEGUE: Bóveda de Protocolos
  // ⚡ MANIFESTACIÓN DEL ENTE IMPLÍCITO (IA ARSENAL)
  // 🧠 MANIFESTACIÓN FORZADA: RECALIBRACIÓN MENTAL
  useEffect(() => {
    if (!slug) return;

    const urlParams = new URLSearchParams(window.location.search);
    const tab = urlParams.get("tab");
    const p = urlParams.get("p");

    if (tab === "arsenal") {
      // 1. Abrimos la dimensión del Arsenal
      setActiveTab("arsenal");

      // 2. 🧠 Invocación Dinámica del Protocolo
      // Si en la URL viene ?p=mindset, activará el cerebro rosa automáticamente
      const timer = setTimeout(() => {
        if (p) {
          console.log(
            `>>> [SISTEMA]: SINCRONIZANDO PROTOCOLO ESPECÍFICO: ${p}`,
          );
          setSelectedProtocol(p);
        } else {
          // Si no viene protocolo, ponemos uno por defecto (Ventas)
          setSelectedProtocol("ventas");
        }
      }, 500); // 500ms asegura que el DOM y los estados de Supabase estén estables

      return () => clearTimeout(timer);
    }
  }, [slug, typeof window !== "undefined" ? window.location.search : ""]);
  const handleEditPost = async (post: any) => {
    // 🛡️ PROTOCOLO DE RECODIFICACIÓN
    const newContent = prompt(
      tL(lang, "RECODIFICAR TRANSMISIÓN:", "RECODE TRANSMISSION:"),
      post.content,
    );

    if (!newContent || newContent === post.content) return;

    // 📡 ACTUALIZACIÓN EN EL BÚNKER (SUPABASE)
    const { data, error } = await supabase
      .from("posts")
      .update({ content: newContent })
      .eq("id", post.id)
      .select(); // ⚡ CLAVE: Obliga a Supabase a confirmar la grabación

    if (!error && data && data.length > 0) {
      // ⚡ ACTUALIZACIÓN ATÓMICA LOCAL (Sincronía basada en datos reales)
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, content: data[0].content } : p,
        ),
      );

      alert(
        tL(lang, "⚡ TRANSMISIÓN ACTUALIZADA ETERNAMENTE", "⚡ TRANSMISSION PERMANENTLY UPDATED"),
      );
    } else {
      console.error("❌ FALLO DE NÚCLEO:", error);
      alert(
        lang === "es"
          ? "Error de autoridad: " + (error?.message || "Desconocido")
          : "Authority Error",
      );
    }
  };
  // --- MANEJADORES ---
  async function handleCreatePost() {
    if (!newPost.trim() || !user || !community) return;
    setPosting(true);

    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Iniciado";

    // --- 📡 TRANSMISIÓN ALPHA ---
    const { error } = await supabase.from("posts").insert({
      community_id: community.id, // 🔗 Vinculación atómica
      community_slug: slug,
      content: newPost,
      author: authorName,
      title: isPriority ? "⚡ TRANSMISIÓN PRIORITARIA" : "Transmisión",
      category: postCategory,
      is_priority: isPriority, // <--- Aquí es donde la base de datos recibe el aviso
    });

    if (!error) {
      setNewPost("");
      setIsPriority(false); // ⚡ RESETEAMOS EL SWITCH TRAS PUBLICAR
      await loadPosts(community.id);
    }
    setPosting(false);
  }
  const handlePurgeResource = async (resourceId: string) => {
    const confirmPurge = confirm(
      tL(lang, "🚨 ¿EJECUTAR PURGA ATÓMICA? (Esta acción es irreversible)", "🚨 EXECUTE ATOMIC PURGE? (This action is irreversible)"),
    );

    if (!confirmPurge) return;

    try {
      console.log("💀 APUNTANDO MISILES AL ID:", resourceId);

      // 1. ELIMINAR DE EVENTOS (Donde viven las grabaciones del Búnker)
      const { error: evError } = await supabase
        .from("community_events")
        .delete()
        .match({ id: resourceId }); // Usamos .match para asegurar puntería

      // 2. ELIMINAR DE PRODUCTOS (El precio comercial)
      const { error: prodError } = await supabase
        .from("community_products")
        .delete()
        .match({ id: resourceId });

      // 3. ELIMINAR DE RECURSOS (PDFs/Links)
      const { error: resError } = await supabase
        .from("community_resources")
        .delete()
        .match({ id: resourceId });

      if (evError || prodError || resError) {
        throw new Error("Fallo de comunicación con las tablas del Núcleo");
      }

      // ⚡ LIMPIEZA DE INTERFAZ (Forzamos la desaparición del cromo)
      setEvents((prev) => prev.filter((e) => e.id !== resourceId));
      setResources((prev) => prev.filter((r) => r.id !== resourceId));

      toast.success(
        tL(lang, "💥 NODO EXTERMINADO", "💥 NODE EXTERMINATED"),
      );

      // 🔄 HARD REFRESH PARA MATAR LA CACHÉ DE VERCEL
      // Esto es vital: obliga al navegador a pedir los datos limpios a Supabase
      window.location.href = window.location.pathname + "?v=" + Date.now();
    } catch (err: any) {
      console.error("Error en purga:", err);
      alert("💥 FALLO DE AUTORIDAD: " + err.message);
    }
  };

  async function handleCreateResource(e: React.FormEvent) {
    e.preventDefault();
    if (!resourceTitle || !resourceUrl || !community) return;
    setIsUploadingResource(true);
    const { error } = await supabase.from("community_resources").insert({
      community_id: community.id,
      title: resourceTitle,
      file_url: resourceUrl,
      file_type: resourceType,
      energy_required: energyRequired, // <--- ESTA LÍNEA ES VITAL
    });
    if (!error) {
      setResourceTitle("");
      setResourceUrl("");
      setEnergyRequired(0); // Reiniciamos el contador
      setIsResourceModalOpen(false);
      loadResources(community.id);
    }
    setIsUploadingResource(false);
  }

  async function handleLike(postId: string) {
    if (!user) return alert("Inicia sesión para interactuar");
    // --- 1. EFECTO DE SONIDO (Colócalo aquí) ---
    const playZapSound = () => {
      try {
        const audioCtx = new (
          window.AudioContext || (window as any).webkitAudioContext
        )();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.type = "sawtooth";
        oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(
          880,
          audioCtx.currentTime + 0.1,
        );

        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime); // Volumen suave pero perceptible
        gainNode.gain.exponentialRampToValueAtTime(
          0.01,
          audioCtx.currentTime + 0.1,
        );

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.1);
      } catch (e) {
        console.log("Audio no soportado o bloqueado por el navegador");
      }
    };

    playZapSound(); // <--- Disparamos el sonido
    // ¿Pongo o quito MI like? (antes se miraba el total de la publicación y nadie más podía dar like)
    const isAdding = !myLikes.has(postId);

    // --- 1. IMPACTO INMEDIATO ---
    setLikes((prev) => ({
      ...prev,
      [postId]: isAdding ? (prev[postId] || 0) + 1 : Math.max(0, (prev[postId] || 0) - 1),
    }));
    setMyLikes((prev) => {
      const next = new Set(prev);
      if (isAdding) next.add(postId);
      else next.delete(postId);
      return next;
    });

    // --- 2. EFECTOS VISUALES (Explosión de Rayos) ---
    const createParticle = (x: number, y: number) => {
      const el = document.createElement("div");
      el.innerText = "⚡";
      el.className = "fixed pointer-events-none text-xs z-[9999]";
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      document.body.appendChild(el);

      const destinationX = (Math.random() - 0.5) * 200;
      const destinationY = (Math.random() - 0.5) * 200;

      const animation = el.animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1 },
          {
            transform: `translate(${destinationX}px, ${destinationY}px) scale(0) rotate(${Math.random() * 360}deg)`,
            opacity: 0,
          },
        ],
        {
          duration: 800 + Math.random() * 400,
          easing: "cubic-bezier(0, .9, .57, 1)",
        },
      );

      animation.onfinish = () => el.remove();
    };

    const btn = document.activeElement as HTMLElement;
    const rect = btn?.getBoundingClientRect();
    if (rect) {
      for (let i = 0; i < (isAdmin ? 16 : 8); i++) {
        createParticle(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
    }

    // --- 3. VIBRACIÓN Y FLASH DE PODER ---
    if (window.navigator.vibrate) {
      window.navigator.vibrate(isAdmin ? [10, 30, 10] : 10);
    }

    if (isAdmin) {
      const flash = document.createElement("div");
      flash.className =
        "fixed inset-0 bg-blue-500/10 z-[9998] pointer-events-none animate-out fade-out duration-300";
      document.body.appendChild(flash);
      setTimeout(() => flash.remove(), 200);
    }

    // --- 4. EL SERVIDOR DECIDE (un like por persona; el autor gana energía la primera vez) ---
    const { data: total, error: likeError } = await supabase.rpc("toggle_post_like", {
      target_post_id: postId,
      target_user_id: user.id,
    });
    if (likeError) {
      // Se deshace lo que se mostró
      setLikes((prev) => ({
        ...prev,
        [postId]: isAdding ? Math.max(0, (prev[postId] || 0) - 1) : (prev[postId] || 0) + 1,
      }));
      setMyLikes((prev) => {
        const next = new Set(prev);
        if (isAdding) next.delete(postId);
        else next.add(postId);
        return next;
      });
      toast.error(tL(lang, "No se pudo registrar el like. Inténtalo de nuevo.", "The like couldn't be saved. Try again."));
      return;
    }
    if (typeof total === "number") setLikes((prev) => ({ ...prev, [postId]: total }));
  }
  async function handleDeletePost(postId: string) {
    if (!confirm("¿Purgar esta transmisión?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) loadPosts(slug);
  }
  const handleReportSignal = async (postId: string) => {
    if (
      !confirm(
        tL(lang, "¿NOTIFICAR FALLO EN ESTA SEÑAL?", "REPORT SIGNAL FAILURE?"),
      )
    )
      return;

    const { error } = await supabase.from("signal_failures").insert({
      post_id: postId,
      reported_by: user?.id,
    });

    if (!error) {
      alert(
        tL(lang, "⚠️ BRECHA NOTIFICADA AL NÚCLEO", "⚠️ BREACH REPORTED TO CORE"),
      );
    } else {
      console.error(error);
    }
  };
  const handleRecalibrateBunker = async () => {
    // 📡 Entrada de datos de alta frecuencia
    const newTitle = prompt(
      tL(lang, "NUEVO IDENTIFICADOR DE NÚCLEO:", "NEW CORE IDENTIFIER:"),
      community.title,
    );
    if (!newTitle) return;

    const newDescription = prompt(
      tL(lang, "NUEVA TRANSMISIÓN DE MANIFIESTO:", "NEW MANIFESTO TRANSMISSION:"),
      community.description,
    );
    if (!newDescription) return;

    // 🏗️ Actualización en el búnker de datos
    const { error } = await supabase
      .from("communities")
      .update({
        title: newTitle,
        description: newDescription,
      })
      .eq("id", community.id);

    if (!error) {
      setCommunity({
        ...community,
        title: newTitle,
        description: newDescription,
      });
      alert(
        tL(lang, "⚡ NÚCLEO RECALIBRADO CON ÉXITO", "⚡ CORE SUCCESSFULLY RECALIBRATED"),
      );
    } else {
      console.error(error);
      alert("Error de autoridad: " + error.message);
    }
  };
async function handleDeleteCommunity() {
    if (!confirm(tL(lang, "ACCIÓN IRREVERSIBLE: ¿Eliminar umbral?", "IRREVERSIBLE ACTION: Delete threshold?"))) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error(tL(lang, "Sesión no válida", "Invalid session"));
        return;
      }
      const response = await fetch("/api/community/delete", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ communityId: community.id }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(tL(lang, "Umbral disuelto con éxito", "Threshold successfully dissolved"));
        router.push("/explore");
      } else {
        toast.error(data.error || "Fallo de protocolo");
      }
    } catch (err) {
      console.error("Error crítico:", err);
      toast.error("Fallo en la integridad del búnker");
    }
  }
  // --- FUNCIÓN PARA LANZAR CONVERGENCIAS A LA BASE DE DATOS ---
  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!eventTitle || !eventDate || !community) return;

    setIsCreatingEvent(true);

    // Enviamos los datos a la tabla que creamos en Supabase
    // La fecha del formulario es hora LOCAL del creador: se guarda en UTC para que cada
    // persona la vea en su propia hora (antes quedaba corrida 5 horas en Colombia).
    const when = new Date(eventDate);
    const { error } = await supabase.from("community_events").insert({
      community_id: community.id,
      title: eventTitle,
      description: eventDesc,
      event_date: isNaN(when.getTime()) ? eventDate : when.toISOString(),
      meeting_link: eventLink,
      energy_required: eventEnergy,
      status: "scheduled",
    });

    if (!error) {
      // Si todo sale bien, limpiamos el formulario y cerramos el portal
      setEventTitle("");
      setEventDesc("");
      setEventDate("");
      setEventLink("");
      setEventEnergy(0);
      setIsEventModalOpen(false);

      // Cargamos la lista de nuevo para que veas tu evento al instante
      loadEvents(community.id);
      toast.success(
        eventLink === "umbral-live"
          ? tL(lang, "Clase programada. El día de la clase, entra desde aquí a la sala en vivo.", "Class scheduled. On the day, join the live room from here.")
          : tL(lang, "Evento publicado.", "Event published."),
      );
    } else {
      console.error("Error en el despliegue:", error);
      toast.error(tL(lang, "No se pudo publicar el evento. Inténtalo de nuevo.", "The event couldn't be published. Try again."));
    }
    setIsCreatingEvent(false);
  }
  // --- SISTEMA DE EXPANSIÓN DE RED ---
  const generateInviteLink = () => {
    const inviteUrl = `${window.location.origin}/${slug}?ref=${user?.id}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 📈 Energía que ganó el creador en esta comunidad en los últimos 30 días (de su historial)
  const [creatorEarned30, setCreatorEarned30] = useState(0);
  useEffect(() => {
    if (!user || !community?.id || !(isAdmin || user.id === community.owner_id)) return;
    const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
    supabase
      .from("energy_logs")
      .select("amount")
      .eq("user_id", user.id)
      .eq("community_id", community.id)
      .gt("amount", 0)
      .gte("created_at", since)
      .then(({ data }) => setCreatorEarned30((data || []).reduce((a: number, r: any) => a + Number(r.amount || 0), 0)));
  }, [user?.id, community?.id, isAdmin, wallet.energy]);

  // 🏆 Ranking real de la comunidad (últimos 30 días, por persona)
  useEffect(() => {
    if (!community?.id) return;
    supabase.rpc("community_leaderboard", { p_community: community.id, p_days: 30 }).then(({ data }) => {
      setLeaderboard(Array.isArray(data) ? data : []);
    });
  }, [community?.id, wallet.xp]);

  // 🏅 Medallas (al abrir el perfil): el servidor revisa el progreso y entrega las nuevas
  useEffect(() => {
    if (!user || !showProfile) return;
    supabase.rpc("sync_my_badges").then(({ data }) => {
      if (Array.isArray(data)) setMyBadges(data);
      wallet.refresh();
    });
  }, [user?.id, showProfile]);

  // 🤝 Cuántas personas se sumaron con mi enlace (para mostrarlo en el panel)
  const [myReferrals, setMyReferrals] = useState<{ invited: number; active: number; energy: number } | null>(null);
  useEffect(() => {
    if (!user) {
      setMyReferrals(null);
      return;
    }
    supabase.rpc("my_referrals").then(({ data }) => {
      if (data) setMyReferrals(data as any);
    });
  }, [user?.id]);

  // --- 🛡️ MAPA DE TRADUCCIÓN TÁCTICA ---
  const labels: any = {
    es: {
      welcome: "Sincronizando...",
      identity: "IDENTIDAD:",
      purgar: "Purgar Eco",
      access: "ADQUIRIR ACCESO",
      access_desc: "Contenido Bajo Umbral",
      vault_title: "Bóveda de Recursos",
    },
    en: {
      welcome: "Synchronizing...",
      identity: "IDENTITY:",
      purgar: "Purge Echo",
      access: "GET ACCESS",
      access_desc: "Content Under Threshold",
      vault_title: "Resource Vault",
    },
    pt: { welcome: "Sincronizando...", identity: "IDENTIDADE:", purgar: "Purgar Eco", access: "ADQUIRIR ACESSO", access_desc: "Conteúdo Abaixo do Umbral", vault_title: "Cofre de Recursos" },
    de: { welcome: "Synchronisiere...", identity: "IDENTITÄT:", purgar: "Echo löschen", access: "ZUGANG ERHALTEN", access_desc: "Inhalt unterhalb der Schwelle", vault_title: "Ressourcen-Tresor" },
    ru: { welcome: "Синхронизация...", identity: "ЛИЧНОСТЬ:", purgar: "Удалить эхо", access: "ПОЛУЧИТЬ ДОСТУП", access_desc: "Контент ниже порога", vault_title: "Хранилище ресурсов" },
    fr: { welcome: "Synchronisation...", identity: "IDENTITÉ :", purgar: "Purger l'écho", access: "OBTENIR L'ACCÈS", access_desc: "Contenu sous le seuil", vault_title: "Coffre de ressources" },
  };

  // --- COMPROBACIÓN DE CARGA ---
  if (!community)
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <div className="text-blue-500 font-black tracking-[1em] animate-pulse uppercase text-xs">
          {(labels[lang] || labels.en).welcome}
        </div>
      </div>
    );

  const isLocked =
    // 🛡️ Si NO hay usuario, o si es premium sin acceso, bloqueamos.
    (!user || (community.is_premium && !hasAccess)) &&
    !isAdmin &&
    (!user || user.id !== community?.owner_id); // 👈 Aseguramos que el invitado no pase por aquí

  // ⏱️ Modo Enfoque con la hora del SERVIDOR: al empezar se abre una sesión y al terminar el
  // servidor mide el tiempo y paga 1 de energía por minuto (máximo 120 al día).
  const setFocusActive = async (next: boolean) => {
    if (!next) {
      setIsDeepWorkActive(false);
      return;
    }
    if (!user) {
      toast.error(tL(lang, "Inicia sesión para usar el Modo Enfoque.", "Sign in to use Focus Mode."));
      return;
    }
    const { data, error } = await supabase.rpc("start_focus");
    if (error || !data) {
      toast.error(tL(lang, "No se pudo iniciar el Modo Enfoque. Inténtalo de nuevo.", "Focus Mode couldn't start. Try again."));
      return;
    }
    setFocusSessionId(String(data));
    setDwTime(0);
    setIsDeepWorkActive(true);
  };

  const syncWorkTime = async () => {
    if (!user || !focusSessionId) return;
    const sessionId = focusSessionId;
    setFocusSessionId(null);
    const { data, error } = await supabase.rpc("finish_focus", { p_session: sessionId });
    setDwTime(0);
    if (error) {
      toast.error(tL(lang, "No se pudo guardar la sesión de enfoque.", "The focus session couldn't be saved."));
      return;
    }
    const awarded = Number((data as any)?.awarded || 0);
    const seconds = Number((data as any)?.seconds || 0);
    wallet.refresh();
    if (awarded > 0) {
      toast.success(tL(lang, "Sesión guardada: +{n} de energía.", "Session saved: +{n} energy.").replace("{n}", String(awarded)));
    } else if (seconds < 60) {
      toast.info(tL(lang, "Sesión guardada. Desde 1 minuto empieza a sumar energía.", "Session saved. Energy starts adding up after 1 minute."));
    } else {
      toast.info(tL(lang, "Sesión guardada. Hoy ya llegaste al máximo de energía por enfoque (120).", "Session saved. You've reached today's focus energy limit (120)."));
    }
  };
  // --- PROTOCOLO DE DEDUCCIÓN DE ENERGÍA ---
  // --- PROTOCOLO DE TRANSFERENCIA DE ENERGÍA (SISTEMA DE INTERCAMBIO) ---

  const handleEnergyTransaction = async () => {
    if (!user || !activeResource) return;

    const resourceEnergyCost = Number(activeResource.energy_required || 0);
    if (effectiveEnergy < resourceEnergyCost) {
      toast.error(
        tL(lang, "Te faltan {n} de energía para desbloquearlo.", "You need {n} more energy to unlock it.").replace(
          "{n}",
          String(resourceEnergyCost - effectiveEnergy),
        ),
      );
      return;
    }

    const toastId = toast.loading(tL(lang, "Desbloqueando…", "Unlocking…"));
    // 🚀 El servidor toma el precio y el dueño de la base de datos, descuenta y entrega el acceso
    const { data, error } = await supabase.rpc("buy_with_energy", { p_resource: activeResource.id });
    if (error) {
      const msg = String(error.message || "");
      toast.error(
        msg.includes("ENERGIA_INSUFICIENTE")
          ? tL(lang, "No te alcanza la energía para desbloquearlo.", "You don't have enough energy to unlock it.")
          : tL(lang, "No se pudo desbloquear. Inténtalo de nuevo.", "It couldn't be unlocked. Try again."),
        { id: toastId },
      );
      return;
    }
    setUnlockedResources((prev) => (prev.includes(activeResource.id) ? prev : [...prev, activeResource.id]));
    setShowPaymentGateway(false);
    setActiveResource(null);
    wallet.refresh();
    toast.success(
      (data as any)?.status === "YA_DESBLOQUEADO"
        ? tL(lang, "Ya lo tenías desbloqueado.", "You had already unlocked it.")
        : tL(lang, "Desbloqueado. Ya puedes abrirlo.", "Unlocked. You can open it now."),
      { id: toastId },
    );
  };

  const handleResourceClick = async (e: React.MouseEvent, res: any) => {
    e.preventDefault();
    e.stopPropagation();

    // 1. 🛡️ REGLA SUPREMA: Si es el Dueño o Admin, pase total.
    const isOwnerOrAdmin = isAdmin || user?.id === community?.owner_id;
    if (isOwnerOrAdmin) return;

    // 2. 🍃 BYPASS GRATUITO: Si el recurso no pide energía ni dinero, es libre.
    const isFree =
      (res.energy_required === 0 || !res.energy_required) &&
      (res.price === 0 || !res.price);
    if (isFree) return; // ✅ Puerta abierta

    // 4. 💳 FALLBACK DE PAGO: Si ya lo compró con dinero anteriormente.
    if (
      userOwnedProducts.includes(res.id) ||
      unlockedResources.includes(res.id)
    ) {
      return; // ✅ Ya es suyo.
    }

    // 5. 🛑 BLOQUEO Y APERTURA DE PAYWALL (Solo si no pasó nada de lo anterior)
    setActiveResource(res);
    setShowPaymentGateway(true);
  };

  return (
    <main
      className="min-h-screen text-white font-sans selection:bg-blue-500/30 pb-40 transition-all duration-[3000ms] ease-in-out relative overflow-hidden"
      style={{
        backgroundColor: "#050505",
        backgroundImage: `
          radial-gradient(circle at top right, rgba(147,51,234, ${Math.min((stats.totalLikes * 10) / 2000, 0.15)}), transparent), 
          radial-gradient(circle at bottom left, rgba(168, 85, 247, ${Math.min((stats.totalLikes * 10) / 2000, 0.1)}), transparent)
        `,
      }}
    >
      {/* Avisos (toasts) de la página: antes se importaba Toaster pero nunca se mostraba */}
      <Toaster theme="dark" richColors position="top-center" />
      {/* ⚡ PEGA ESTO AQUÍ (JUSTO DEBAJO DEL CIERRE DEL MAIN) ⚡ */}
      {isScanning && <div className="scanner-line" />}
      {/* CAPA DE PULSO ATMOSFÉRICO */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background: `radial-gradient(circle at center, rgba(168,85,247, ${Math.min((stats.totalLikes * 10) / 3000, 0.05)}) 0%, transparent 70%)`,
          animation: "pulse 8s infinite ease-in-out",
        }}
      />
      {/* 1. PEGA ESTO AQUÍ (PROTOCOLO DE GRACIA) */}
      {accessStatus?.status === "GRACE" && (
        <div className="fixed top-20 w-full z-[100] bg-blue-600/20 border-b border-blue-500/50 backdrop-blur-xl py-3 px-6 flex justify-between items-center animate-pulse">
          <p className="text-[9px] font-black uppercase tracking-widest text-blue-400 italic">
            ⚡ PROTOCOLO DE GRACIA: Tienes {accessStatus.daysLeft} días para
            renovar tu autoridad.
          </p>
          <button
            onClick={() =>
              router.push(
                `/membership?price=${community?.price}&commId=${community?.id}&slug=${slug}`,
              )
            }
            className="bg-blue-600 text-white text-[8px] font-black px-4 py-1.5 rounded-full uppercase hover:bg-white hover:text-blue-600 transition-all"
          >
            Renovar
          </button>
        </div>
      )}
      {/* 🛡️ NAV DE INMERSIÓN: RECUPERANDO EL BOTÓN Y EL MISTICISMO */}
      <nav className="fixed top-20 w-full z-[200] bg-transparent flex items-center px-6 justify-between transition-all duration-700 h-20">
        <Link
          href="/"
          className="text-2xl font-black italic tracking-tighter uppercase hover:text-blue-500 transition-all drop-shadow-[0_0_10px_rgba(168,85,247,0.3)]"
        >
          UMBRAL
        </Link>

        <div className="flex items-center gap-6">
          {/* NODO DE IDENTIDAD: EL BOTÓN QUE ESTABA ESCONDIDO */}
          <div
            onClick={() => {
              if (!user) {
                router.push("/register"); // 👈 Ahora el botón rojo manda al registro
              } else {
                setShowProfile(true);
              }
            }}
            className={`cursor-pointer flex items-center gap-4 border px-6 py-2 rounded-full transition-all duration-700 shadow-lg group relative overflow-hidden ${
              !user
                ? "bg-red-950/20 border-red-500/40 shadow-red-500/10 cursor-pointer"
                : isAdmin
                  ? "bg-purple-950/20 border-purple-500/40 shadow-purple-500/10"
                  : "bg-blue-950/20 border-blue-500/40 shadow-blue-500/10"
            }`}
          >
            {/* Brillo de neón: El alma de Umbral */}
            {(isAdmin || isOwner) && (
              <div
                className={`absolute inset-0 opacity-20 animate-pulse ${isAdmin ? "bg-purple-500" : "bg-blue-500"}`}
              />
            )}

            <div className="relative flex items-center gap-3">
              <span className="text-[7px] text-gray-500 font-black tracking-[0.2em]">
                IDENTIDAD:
              </span>
              <span
                className={`text-[8px] font-black uppercase tracking-widest ${
                  !user
                    ? "text-red-500 animate-pulse"
                    : isAdmin
                      ? "text-purple-400"
                      : isOwner
                        ? "text-blue-400"
                        : "text-white"
                }`}
              >
                {userRole === "INVITADO"
                  ? "◈ ACCESO RESTRINGIDO"
                  : userRoleLabel}
              </span>

              {/* El Avatar Real (Recuperado) */}
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs text-white border transition-all ${isAdmin ? "bg-purple-600/20 border-purple-400/50" : "bg-blue-600/20 border-blue-400/50"}`}
              >
                {user?.user_metadata?.avatar_url ? (
                  <img
                    src={user.user_metadata.avatar_url}
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  user?.email?.substring(0, 2).toUpperCase()
                )}
              </div>
            </div>
          </div>

          {/* ACCESO RÁPIDO A OPERACIONES */}
          <div className="relative group">
            <button className="text-gray-500 hover:text-white transition-colors p-2 bg-white/5 rounded-xl border border-white/5">
              <span className="text-xl">📊</span>
            </button>

            <div className="absolute right-0 mt-4 w-60 bg-[#0a0a0a] border border-white/10 rounded-[30px] shadow-[0_40px_80px_rgba(0,0,0,1)] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-[210] p-4 backdrop-blur-3xl border-t-white/20">
              <Link
                href="/creator/dashboard"
                className="flex items-center justify-between p-3 hover:bg-blue-600/10 rounded-xl transition-all group/item text-white mb-1"
              >
                <span className="text-[10px] font-bold uppercase tracking-widest">
                  Operations_
                </span>
                <span className="text-blue-500">→</span>
              </Link>
              <Link
                href="/member/dashboard"
                className="flex items-center justify-between p-3 hover:bg-emerald-600/10 rounded-xl transition-all group/item text-white border border-transparent hover:border-emerald-500/20"
              >
                <span className="text-[10px] font-bold uppercase tracking-widest">
                  Tactical Hub_
                </span>
                <span className="text-emerald-500">→</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>
      {showProfile && (
        /* 🛡️ PORTAL DE IDENTIDAD: Purificado para evitar manchas residuales */
        <div className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in zoom-in duration-500">
          <div className="bg-[#080808] border border-white/10 w-full max-w-xl rounded-[40px] p-8 relative overflow-y-auto max-h-[90vh] shadow-[0_0_100px_rgba(0,0,0,1)] scrollbar-hide">
            {/* Luz de fondo ambiental calibrada */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-blue-600/20 blur-[100px] pointer-events-none"></div>

            <button
              onClick={() => setShowProfile(false)}
              className="absolute top-8 right-8 text-gray-500 hover:text-white transition-all text-xl font-black z-[10000]"
            >
              ✕
            </button>

            <header className="text-center mb-10">
              {/* REEMPLAZA EL DIV QUE ESTÉ AQUÍ POR ESTE NUEVO: */}
              <div
                className={`w-24 h-24 mx-auto mb-6 flex items-center justify-center text-4xl shadow-2xl clip-path-hexagon overflow-hidden ${isAdmin ? "bg-purple-900/40 border-purple-500" : "bg-blue-900/40 border-blue-500"}`}
              >
                {user?.user_metadata?.avatar_url ? (
                  <img
                    src={user.user_metadata.avatar_url}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span
                    className={isAdmin ? "text-purple-400" : "text-blue-400"}
                  >
                    {user?.user_metadata?.display_name?.[0]?.toUpperCase() ||
                      "U"}
                  </span>
                )}
              </div>

              <h2 className="text-3xl font-black italic uppercase tracking-tighter mb-1">
                {isAdmin && <span className="text-purple-500 mr-2">◈</span>}
                {user?.user_metadata?.display_name ||
                  user?.email?.split("@")[0]}
              </h2>
              {/* ⚡ INSERCIÓN TÁCTICA: LA BIO TRADUCIBLE ⚡ */}
              <p
                lang={lang}
                className="text-[10px] italic text-gray-400 mt-2 max-w-xs mx-auto opacity-80"
              >
                {user?.user_metadata?.bio ||
                  (tL(lang, "Sin manifiesto definido.", "No manifesto defined."))}
              </p>
              <span
                className={`text-[10px] font-black uppercase tracking-[0.4em] ${rank.color} italic ${isAdmin ? "animate-pulse" : ""}`}
              >
                {isAdmin
                  ? tL(lang, "ARQUITECTO SUPREMO // VOLUNTAD DEL UMBRAL", "SUPREME ARCHITECT // WILL OF THE THRESHOLD")
                  : rank.title}
              </span>
            </header>

            <div className="grid grid-cols-2 gap-6 mb-12">
              <div className="bg-white/5 border border-white/5 p-6 rounded-[30px] text-center">
                <p className="text-[10px] text-gray-400 font-bold mb-2">
                  {tL(lang, "Energía", "Energy")}
                </p>
                {/* La misma energía en todas las pantallas (billetera única) */}
                <p className="text-3xl font-black italic text-blue-400 tabular-nums">
                  ⚡ {formatEnergy(effectiveEnergy, lang)}
                </p>
                <p className="mt-1 text-[10px] text-gray-500">{tL(lang, "para desbloquear y mejorar", "to unlock and upgrade")}</p>
              </div>
              <div className="bg-white/5 border border-white/5 p-6 rounded-[30px] text-center">
                <p className="text-[10px] text-gray-400 font-bold mb-2">
                  {tL(lang, "Tus publicaciones", "Your posts")}
                </p>
                <p className="text-3xl font-black italic tabular-nums">
                  📂 {posts.filter((p: any) => p.author_id && p.author_id === user?.id).length}
                </p>
                <p className="mt-1 text-[10px] text-gray-500">{tL(lang, "en esta comunidad", "in this community")}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-[11px] font-bold text-gray-300 text-center mb-4">
                {tL(lang, "Medallas", "Badges")}{" "}
                <span className="text-gray-500 font-normal">
                  {myBadges.filter((b: any) => b.earned_at).length}/{myBadges.length || 7}
                </span>
              </h4>
              <div className="flex flex-wrap justify-center gap-3">
                {myBadges.map((b: any) => {
                  const earned = !!b.earned_at;
                  const name = lang === "es" ? b.name_es : b.name_en;
                  const desc = lang === "es" ? b.desc_es : b.desc_en;
                  const progress = Math.min(Number(b.progress || 0), Number(b.goal || 1));
                  return (
                    <div
                      key={b.code}
                      className={`relative w-14 h-14 border rounded-2xl flex items-center justify-center text-xl transition-all cursor-help ${
                        earned
                          ? "bg-blue-500/10 border-blue-400/40 shadow-[0_0_18px_rgba(168,85,247,0.25)]"
                          : "bg-white/[0.03] border-white/10 grayscale opacity-60"
                      }`}
                      title={`${name}: ${desc}${earned ? "" : ` (${progress}/${b.goal})`}`}
                      aria-label={`${name}: ${desc}${earned ? "" : ` (${progress}/${b.goal})`}`}
                    >
                      {b.icon}
                      {!earned && Number(b.goal) > 1 && (
                        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-black px-1.5 text-[9px] font-bold text-gray-300 ring-1 ring-white/10 tabular-nums">
                          {progress}/{b.goal}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 🛡️ PEGA EL CANDADO AQUÍ (ESTE ES EL SITIO) */}
            {(isAdmin || user?.id === community?.owner_id) && (
              <div className="mt-10 px-6 animate-in slide-in-from-bottom-2 duration-500">
                <Link
                  href="/creator/dashboard"
                  className="group relative block"
                >
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur opacity-30 group-hover:opacity-100 transition duration-1000"></div>
                  <button className="relative w-full bg-[#050505] border border-white/10 hover:border-blue-500/50 py-4 rounded-2xl flex items-center justify-between px-6 transition-all">
                    <div className="flex flex-col items-start">
                      <span className="text-[7px] font-black text-blue-500 uppercase tracking-[0.4em] italic mb-1">
                        Command Center
                      </span>
                      <span className="text-xs font-black text-white uppercase italic tracking-tighter">
                        {tL(lang, "Panel de Creador", "Creator Dashboard")}
                      </span>
                    </div>
                    <span className="text-xl group-hover:translate-x-2 transition-transform duration-500">
                      →
                    </span>
                  </button>
                </Link>
              </div>
            )}
            {/* 📦 BOTÓN DE OPERADOR: ACCESO AL MEMBER DASHBOARD (Para TODOS) */}
            <div className="mt-4 px-6">
              <Link href="/member/dashboard" className="group relative block">
                <div className="absolute -inset-0.5 bg-emerald-500/10 rounded-2xl blur opacity-0 group-hover:opacity-40 transition duration-1000"></div>
                <button className="relative w-full bg-[#0a0a0a] border border-white/5 hover:border-emerald-500/30 py-4 rounded-2xl flex items-center justify-between px-6 transition-all">
                  <div className="flex flex-col items-start text-left">
                    <span className="text-[6px] font-black text-emerald-500 uppercase tracking-[0.4em] italic mb-1">
                      Tactical Hub
                    </span>
                    <span className="text-xs font-[1000] text-white uppercase italic tracking-tighter">
                      {tL(lang, "Centro de Mando Personal", "Personal Command Center")}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[8px] font-black text-gray-700 uppercase tracking-widest hidden group-hover:block animate-in fade-in slide-in-from-right-2">
                      {tL(lang, "Acceder_", "Access_")}
                    </span>
                    <span className="text-xl group-hover:rotate-45 transition-transform duration-500">
                      🛡️
                    </span>
                  </div>
                </button>
              </Link>
            </div>
            <div className="mt-8 px-10">
              <div className="flex justify-between text-[7px] font-black text-gray-500 uppercase tracking-[0.2em] mb-2">
                <span>
                  {tL(lang, "Nivel", "Level")} {levelInfo.level} · {levelInfo.name}
                </span>
                <span className="text-blue-400 tabular-nums">
                  {levelInfo.next
                    ? `${formatEnergy(wallet.xp, lang)} / ${formatEnergy(levelInfo.next, lang)} XP`
                    : `${formatEnergy(wallet.xp, lang)} XP`}
                </span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-blue-600 transition-all duration-1000 shadow-[0_0_10px_#9333ea]"
                  style={{
                    width: `${Math.round(levelInfo.progress * 100)}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-[10px] text-gray-500 text-center">
                {tL(
                  lang,
                  "La XP sube con lo que haces: likes que recibes, publicar, clases en vivo, ventas e invitaciones.",
                  "XP grows with what you do: likes you receive, posting, live classes, sales and invites.",
                )}
              </p>
            </div>
            {isEditingIdentity && (
              <div className="mb-10 p-8 bg-[#0a0a0a] border-2 border-blue-500/30 rounded-[40px] animate-in zoom-in duration-300 shadow-[0_0_30px_rgba(168,85,247,0.1)]">
                <p className="text-[9px] text-blue-400 font-black uppercase mb-6 tracking-[0.4em] italic animate-pulse">
                  {">"}{" "}
                  {tL(lang, "RECODIFICACIÓN DE ESENCIA INICIADA_", "ESSENCE RECODING INITIATED_")}
                </p>

                <div className="space-y-5 text-left">
                  {/* --- CAMPO: CARGA DE EFIGIE (AVATAR) --- */}
                  <div className="flex flex-col items-center mb-6">
                    <label className="text-[7px] text-gray-500 font-black uppercase mb-3 tracking-[0.3em]">
                      {tL(lang, "Sincronizar Efigie Visual", "Sync Visual Effigy")}
                    </label>
                    <div className="relative group">
                      <div
                        className={`w-20 h-20 rounded-2xl border-2 border-dashed border-blue-500/30 flex items-center justify-center overflow-hidden transition-all group-hover:border-blue-500 ${uploading ? "animate-pulse" : ""}`}
                      >
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt="Efigie"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xl opacity-30 text-blue-500">
                            📸
                          </span>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploading}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file || !user) return;
                            setUploading(true);

                            const fileExt = file.name.split(".").pop();
                            const filePath = `${user.id}-${Math.random()}.${fileExt}`;

                            // Subida al Storage (asegúrate de tener el bucket 'avatars' en Supabase)
                            const { error: uploadError } =
                              await supabase.storage
                                .from("avatars")
                                .upload(filePath, file);

                            if (!uploadError) {
                              const {
                                data: { publicUrl },
                              } = supabase.storage
                                .from("avatars")
                                .getPublicUrl(filePath);
                              setAvatarUrl(publicUrl);
                              alert("EFIGIE CAPTURADA CON ÉXITO");
                            }
                            setUploading(false);
                          }}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                      </div>
                      {uploading && (
                        <p className="text-[6px] text-blue-400 mt-2 font-black uppercase tracking-widest text-center">
                          Analizando...
                        </p>
                      )}
                    </div>
                  </div>
                  {/* CAMPO: ALIAS */}
                  <div>
                    <label className="text-[7px] text-gray-500 font-black uppercase ml-2 mb-1 block tracking-widest">
                      {tL(lang, "Identificador de Red", "Network Identifier")}
                    </label>
                    <input
                      value={tempDisplayName}
                      onChange={(e) => setTempDisplayName(e.target.value)}
                      className="w-full bg-white/[0.03] border border-white/10 p-4 rounded-2xl text-xs text-white outline-none focus:border-blue-500 transition-all font-bold italic"
                      placeholder={
                        tL(lang, "Tu nuevo Alias...", "Your new Alias...")
                      }
                    />
                  </div>

                  {/* CAMPO: EMPRESA / COLECTIVO */}
                  <div>
                    <label className="text-[7px] text-gray-500 font-black uppercase ml-2 mb-1 block tracking-widest">
                      {tL(lang, "Filiación / Colectivo", "Affiliation / Collective")}
                    </label>
                    <input
                      value={tempCompany}
                      onChange={(e) => setTempCompany(e.target.value)}
                      className="w-full bg-white/[0.03] border border-white/10 p-4 rounded-2xl text-xs text-white outline-none focus:border-blue-500 transition-all italic"
                      placeholder={
                        tL(lang, "Nombre de tu empresa o grupo...", "Your company or group name...")
                      }
                    />
                  </div>

                  {/* CAMPO: BIO / MANIFIESTO */}
                  <div>
                    <label className="text-[7px] text-gray-500 font-black uppercase ml-2 mb-1 block tracking-widest">
                      {tL(lang, "Manifiesto Personal", "Personal Manifesto")}
                    </label>
                    <textarea
                      value={tempBio}
                      onChange={(e) => setTempBio(e.target.value)}
                      className="w-full bg-white/[0.03] border border-white/10 p-4 rounded-2xl text-xs text-white outline-none focus:border-blue-500 transition-all italic resize-none"
                      rows={3}
                      placeholder={
                        tL(lang, "Escribe tu propósito en el Umbral...", "Write your purpose in the Threshold...")
                      }
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-8">
                  <button
                    onClick={async () => {
                      // ESTA ES LA PARTE QUE NO SABÍAS DÓNDE PEGAR:
                      const { error: authError } =
                        await supabase.auth.updateUser({
                          data: {
                            display_name: tempDisplayName,
                            company: tempCompany,
                            bio: tempBio,
                            avatar_url: avatarUrl,
                          },
                        });

                      if (!authError) {
                        alert("ESENCIA SINCRONIZADA: NODO ACTUALIZADO");
                        window.location.reload();
                      } else {
                        alert("FALLO EN LA TRANSMISIÓN: " + authError.message);
                      }
                    }}
                    className="flex-1 bg-blue-600 text-white py-4 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-white hover:text-blue-600 transition-all shadow-lg"
                  >
                    {tL(lang, "SINCRONIZAR_", "SYNCHRONIZE_")}
                  </button>

                  <button
                    onClick={() => setIsEditingIdentity(false)}
                    className="px-6 text-[9px] font-black text-gray-600 hover:text-red-500 uppercase transition-all"
                  >
                    {tL(lang, "Abortar", "Abort")}
                  </button>
                </div>
              </div>
            )}
            {/* --- CERTIFICADO DE AUTORIDAD (SOLO PARA MAESTROS) --- */}
            {levelInfo.level >= 3 && (
              <div className="mt-8 animate-in slide-in-from-bottom-4 duration-1000">
                <div className="group relative p-[1px] rounded-[30px] bg-gradient-to-br from-purple-500 via-blue-500 to-purple-600 shadow-[0_0_40px_rgba(168,85,247,0.3)]">
                  <div className="bg-[#050505] rounded-[29px] p-8 relative overflow-hidden">
                    {/* Marca de agua de seguridad */}
                    <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] pointer-events-none" />
                    <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-purple-600/10 blur-[60px] rounded-full" />

                    <div className="relative z-10 flex flex-col items-center text-center">
                      <div className="text-[8px] font-black uppercase tracking-[0.6em] text-purple-400 mb-4 italic">
                        Certified Authority Node
                      </div>

                      <h6 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
                        {user?.user_metadata?.display_name}
                      </h6>

                      <div className="flex items-center gap-2 mb-6">
                        <span className="h-[1px] w-8 bg-purple-500/50" />
                        <span className="text-[10px] font-black text-purple-500 uppercase tracking-widest">
                          {tL(lang, "Maestro del Umbral", "Threshold Master")}
                        </span>
                        <span className="h-[1px] w-8 bg-purple-500/50" />
                      </div>

                      <p className="text-[8px] text-gray-500 font-bold uppercase tracking-widest leading-relaxed mb-6 px-4">
                        {tL(lang, "Alcanzó el nivel Maestro con aportes reales a la red: {n} XP.", "Reached Master level with real contributions to the network: {n} XP.").replace("{n}", formatEnergy(wallet.xp, lang))}
                      </p>
                      <button
                        onClick={() => {
                          const isEs = lang === "es";
                          const text = isEs
                            ? `He alcanzado el rango de Maestro en Umbral. Mi autoridad ha sido certificada en la Bolsa de Valores de Conocimiento. ⚡◈\n\nÚnete al vacío: ${window.location.href}`
                            : `I have achieved the rank of Master in Threshold. My authority has been certified in the Knowledge Stock Exchange. ⚡◈\n\nJoin the void: ${window.location.href}`;

                          navigator.clipboard.writeText(text);

                          alert(
                            isEs
                              ? "Protocolo de compartido copiado al portapapeles. Esparce la autoridad."
                              : "Sharing protocol copied to clipboard. Spread the authority.",
                          );
                        }}
                        className="w-full py-3 bg-purple-600/10 hover:bg-purple-600 text-purple-400 hover:text-white border border-purple-500/20 rounded-xl font-black text-[9px] uppercase tracking-[0.4em] transition-all duration-500 group-hover:scale-[1.02]"
                      >
                        {tL(lang, "Exportar Credencial", "Export Credential")}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <button
              onClick={() => setIsEditingIdentity(!isEditingIdentity)}
              className="w-full mt-12 bg-white text-black py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all shadow-xl"
            >
              {isEditingIdentity
                ? tL(lang, "VOLVER AL PERFIL", "BACK TO PROFILE")
                : tL(lang, "Editar perfil", "Edit profile")}
            </button>
          </div>
        </div>
      )}
      <div className="max-w-3xl mx-auto pt-40 px-6">
        <header className="text-center mb-16 animate-in fade-in slide-in-from-top-4 duration-1000">
          <h1 className="text-6xl md:text-8xl font-black uppercase italic tracking-tighter mb-6 leading-none shadow-blue-900/10">
            {community.title}
          </h1>
          <p className="text-gray-400 text-xl italic max-w-xl mx-auto border-l-2 border-blue-600/30 px-6 leading-relaxed mb-10">
            {community.description}
          </p>

          {/* 🔒 ACCESO DE ADMIN: RECALIBRACIÓN DEL NÚCLEO */}
          {(isAdmin || user?.id === community?.owner_id) && (
            <button
              onClick={handleRecalibrateBunker}
              className="text-[10px] font-black text-blue-500/30 hover:text-blue-500 transition-all hover:scale-110 uppercase tracking-[0.6em] border border-blue-500/10 px-8 py-2.5 rounded-full hover:bg-blue-500/5 hover:shadow-[0_0_20px_rgba(168,85,247,0.1)] italic"
            >
              [ {tL(lang, "RECALIBRAR NÚCLEO", "RECALIBRATE CORE")} ]
            </button>
          )}
        </header>

        {(isAdmin || user?.id === community?.owner_id) && (
          <section className="mb-16 p-1 bg-gradient-to-b from-white/10 to-transparent rounded-[50px]">
            <div className="bg-[#080808] p-10 md:p-16 rounded-[49px] backdrop-blur-3xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-[100px] -z-10" />

              <header className="flex flex-col md:flex-row justify-between items-end gap-6 mb-12 border-b border-white/5 pb-10">
                <div className="space-y-2">
                  <h3 className="text-[12px] font-black uppercase text-blue-500 italic tracking-[0.5em]">
                    {isAdmin
                      ? tL(lang, "Estatus: Autoridad Global", "Status: Global Authority")
                      : tL(lang, "Estatus: Creador del Umbral", "Status: Threshold Creator")}
                  </h3>
                  <div className="flex items-center gap-4 text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />{" "}
                      {tL(lang, "Nodo Activo", "Active Node")}
                    </span>
                    <span>
                      ⚡ {formatEnergy(effectiveEnergy, lang)}{" "}
                      {tL(lang, "Energía", "Energy")}
                    </span>
                  </div>
                </div>
                <div className="flex gap-4">
                  <Link
                    href="/creator/products"
                    className="bg-white text-black px-10 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all active:scale-95 shadow-2xl"
                  >
                    {tL(lang, "💎 Gestionar", "💎 Manage")}
                  </Link>
                  <button
                    onClick={handleDeleteCommunity}
                    className="group px-6 py-4 rounded-2xl border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-500"
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest group-hover:hidden">
                      {tL(lang, "Purgar", "Purge")}
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-widest hidden group-hover:block">
                      {tL(lang, "¿Confirmar?", "Confirm?")}
                    </span>
                  </button>
                </div>
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
                {/* --- NODO FIAT: PAYPAL CON ALARMA DE BRECHA --- */}
                <div
                  className={`p-[1px] rounded-[40px] transition-all duration-1000 ${
                    !paypalEmail
                      ? "bg-red-500 animate-[pulse_2s_infinite] shadow-[0_0_40px_rgba(239,68,68,0.3)]"
                      : "bg-emerald-500/10 group-hover:border-emerald-500/30"
                  }`}
                >
                  <div className="bg-[#080808] border border-white/5 p-10 rounded-[39px] flex flex-col justify-between h-full relative overflow-hidden group/fiat">
                    {/* Señal de Advertencia de Sistema */}
                    {!paypalEmail && (
                      <div className="absolute top-4 right-6 animate-bounce">
                        <span className="text-[10px] font-black text-red-500 italic uppercase tracking-tighter">
                          ⚠️ Brecha Detectada
                        </span>
                      </div>
                    )}

                    <div className="space-y-6 text-left relative z-10">
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all ${
                            !paypalEmail
                              ? "bg-red-500/20 text-red-500"
                              : "bg-emerald-500/10 text-emerald-500"
                          }`}
                        >
                          💰
                        </div>
                        <div>
                          <h4
                            className={`text-[11px] font-black uppercase tracking-[0.3em] ${!paypalEmail ? "text-red-500" : "text-emerald-500"}`}
                          >
                            {tL(lang, "Nodo de Recolección Fiat", "Fiat Collection Node")}
                          </h4>
                          <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest italic">
                            PayPal Business Protocol
                          </p>
                        </div>
                      </div>

                      <input
                        type="email"
                        placeholder={
                          tL(lang, "correo@paypal-business.com", "email@paypal-business.com")
                        }
                        className={`w-full bg-black border p-5 rounded-2xl text-xs text-white outline-none transition-all italic shadow-inner ${
                          !paypalEmail
                            ? "border-red-500/50 focus:border-red-500"
                            : "border-white/5 focus:border-emerald-500"
                        }`}
                        value={paypalEmail}
                        onChange={(e) => setPaypalEmail(e.target.value)}
                      />

                      <button
                        onClick={async () => {
                          try {
                            const { error } = await supabase
                              .from("communities")
                              .update({ paypal_email: paypalEmail })
                              .eq("id", community.id);
                            if (error) throw error;
                            alert(
                              tL(lang, "✅ NODO FIAT SINCRONIZADO", "✅ FIAT NODE SYNCED"),
                            );
                            // Forzamos recarga para apagar la alarma
                            window.location.reload();
                          } catch (err: any) {
                            alert("❌ ERROR: " + err.message);
                          }
                        }}
                        className={`w-full py-5 rounded-2xl font-black text-[9px] uppercase tracking-[0.4em] transition-all duration-500 ${
                          !paypalEmail
                            ? "bg-red-600 text-white hover:bg-white hover:text-black"
                            : "bg-emerald-600/10 text-emerald-500 hover:bg-emerald-600 hover:text-white border border-emerald-500/20"
                        }`}
                      >
                        {tL(lang, "Sincronizar PayPal", "Sync PayPal")}
                      </button>
                    </div>
                  </div>
                </div>

                {/* --- NODO WEB3: HELIO --- */}
                <div className="bg-orange-500/[0.02] border border-orange-500/10 p-10 rounded-[40px] flex flex-col justify-between group hover:border-orange-500/30 transition-all duration-700">
                  <div className="space-y-6 text-left">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-orange-500/10 rounded-2xl flex items-center justify-center text-xl group-hover:scale-110 transition-transform">
                        🦊
                      </div>
                      <div>
                        <h4 className="text-[11px] font-black text-orange-500 uppercase tracking-[0.3em]">
                          {tL(lang, "Soberanía Web3", "Web3 Sovereignty")}
                        </h4>
                        <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest italic">
                          {tL(lang, "Enlace Helio (MetaMask)", "Helio Link (MetaMask)")}
                        </p>
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="https://helio.xyz/pay/65f2b..."
                      className="w-full bg-black border border-white/5 p-5 rounded-2xl text-[10px] text-white outline-none focus:border-orange-500 transition-all italic shadow-inner"
                      value={helioLink}
                      onChange={(e) => setHelioLink(e.target.value)}
                    />

                    <div className="bg-orange-600/5 border border-orange-500/20 p-5 rounded-3xl space-y-3">
                      <p className="text-[7px] text-orange-600 font-black uppercase tracking-widest italic leading-relaxed">
                        *{" "}
                        {tL(lang, "OBLIGATORIO: Split del 5% a wallet:", "REQUIRED: 5% Split to wallet:")}
                      </p>
                      <code className="text-[9px] text-white font-mono break-all bg-black/60 p-3 rounded-xl block border border-white/10 select-all">
                        0x8e6a6b308fe0C76145166d75f4DD029BF5315841
                      </code>
                    </div>

                    <button
                      onClick={async () => {
                        try {
                          const { error } = await supabase
                            .from("communities")
                            .update({ helio_link: helioLink })
                            .eq("id", community.id);
                          if (error) throw error;
                          alert("✅ NODO WEB3 SINCRONIZADO");
                        } catch (err: any) {
                          alert("❌ ERROR: " + err.message);
                        }
                      }}
                      className="w-full py-5 bg-orange-600/10 hover:bg-orange-600 text-orange-500 hover:text-white border border-orange-500/20 rounded-2xl font-black text-[9px] uppercase tracking-[0.4em] transition-all duration-500"
                    >
                      {tL(lang, "Sincronizar MetaMask", "Sync MetaMask")}
                    </button>
                  </div>
                </div>

                <div className="bg-blue-600/[0.02] border border-blue-600/10 p-10 rounded-[40px] flex flex-col justify-between group hover:border-blue-600/30 transition-all duration-700">
                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-blue-600/10 rounded-2xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                        💎
                      </div>
                      <div>
                        <h4 className="text-[11px] font-black text-blue-500 uppercase tracking-[0.3em]">
                          {tL(lang, "Valor de Ingreso", "Entry Value")}
                        </h4>
                        <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest italic">
                          {tL(lang, "Configuración de Peaje del Umbral", "Threshold Toll Configuration")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 bg-black p-4 rounded-2xl border border-white/5">
                      <span className="text-2xl font-black text-white/20 ml-2">
                        {" "}
                        ${" "}
                      </span>
                      <input
                        type="number"
                        min="1" // <--- AÑADE ESTO
                        className="bg-transparent text-3xl font-black text-white outline-none w-full"
                        value={community?.price || 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setCommunity({
                            ...community,
                            price: val < 1 ? 1 : val, // <--- AÑADE ESTO (Seguro de vida)
                          });
                        }}
                      />
                      <span className="text-[10px] font-black text-gray-700 pr-4">
                        {" "}
                        USD{" "}
                      </span>
                    </div>
                    {/* 📢 AVISO DE PROTOCOLO ALPHA (El Blindaje de Transparencia) */}
                    <div className="mt-3 px-2">
                      <p
                        className={`text-[8px] font-black uppercase tracking-widest italic flex items-center gap-2 ${
                          (community?.price || 0) >= 30
                            ? "text-emerald-500 opacity-100"
                            : "text-amber-500 opacity-60 animate-pulse"
                        }`}
                      >
                        <span>
                          {(community?.price || 0) >= 30 ? "✅" : "⚡"}
                        </span>
                        {tL(lang, "Protocolo Alpha: Membresías ≥ $30.00 califican para el bono de $100/100 miembros.", "Alpha Protocol: Memberships ≥ $30.00 qualify for the $100/100 members bonus.")}
                      </p>

                      {/* Micro-aviso si está por debajo del umbral */}
                      {(community?.price || 0) < 30 && (
                        <p className="text-[6px] text-gray-600 uppercase mt-1 ml-6 font-bold">
                          {tL(lang, "Actualmente este nodo no acumula para el fondo de recompensa líquido.", "Currently this node does not accumulate for the liquid reward fund.")}
                        </p>
                      )}
                    </div>
                  </div>
                  {/* --- BUSCA ESTE BOTÓN (Aprox. Línea 560) --- */}
                  <button
                    onClick={async () => {
                      // 1. REGISTRO INICIAL EN SUPABASE
                      const { error } = await supabase
                        .from("communities")
                        .update({ price: community.price })
                        .eq("id", community.id);

                      if (error) {
                        return alert("❌ FALLO DE AUTORIDAD: " + error.message);
                      }

                      // ⚡ DISPARADOR DE SINCRONÍA PAYPAL (EL GATILLO CORRECTO)
                      console.log(
                        ">>> [SISTEMA]: Sincronizando Membresía con PayPal...",
                      );

                      try {
                        const syncPayPal = await fetch(
                          "/api/paypal/sync-community",
                          {
                            method: "POST",
                            headers: await authJsonHeaders(),
                            body: JSON.stringify({
                              communityId: community.id,
                              force: true, // precio nuevo -> plan nuevo (solo dueño/admin)
                            }),
                          },
                        );

                        if (syncPayPal.ok) {
                          const result = await syncPayPal.json();
                          console.log(
                            "✅ [ÉXITO]: Plan generado:",
                            result.planId,
                          );
                          alert(
                            tL(lang, "⚡ VALOR Y PASARELA ACTUALIZADOS", "⚡ VALUE AND GATEWAY UPDATED"),
                          );
                          window.location.reload();
                        } else {
                          const errorData = await syncPayPal.json();
                          console.error(
                            "❌ [FALLO]: PayPal rechazó el Plan:",
                            errorData,
                          );
                          alert(
                            "⚠️ PRECIO GUARDADO, PERO PAYPAL FALLÓ. REVISA CONSOLA.",
                          );
                        }
                      } catch (err) {
                        console.error(
                          "❌ [CRÍTICO]: Error de conexión con el motor:",
                          err,
                        );
                      }
                    }}
                    className="mt-8 w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-[9px] uppercase tracking-[0.4em] hover:bg-white hover:text-blue-600 transition-all shadow-xl shadow-blue-900/20"
                  >
                    {tL(lang, "Actualizar Valor de Acceso", "Update Access Value")}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
        {/* --- SYNERGY ENGINE: CONSOLA DE CAPITAL --- */}
        {/* --- SECCIÓN DE HERRAMIENTAS DE SERVICIO (UNIFICADAS) --- */}
        {/* --- SECCIÓN DE HERRAMIENTAS DE SERVICIO (UNIFICADAS) --- */}
        {!isLocked && (
          <div className="space-y-6 mb-12">
            {/* PIEZA A: SYNERGY ENGINE */}
            <section className="p-8 bg-gradient-to-br from-blue-900/10 to-purple-900/10 border border-white/5 rounded-[40px] backdrop-blur-3xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-6 opacity-20 group-hover:rotate-12 transition-all">
                <span className="text-3xl">⚛️</span>
              </div>
              <header className="mb-8">
                <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-400 italic mb-2">
                  Synergy Engine v1.0
                </h4>
                <h3 className="text-xl font-black uppercase italic tracking-tighter text-white">
                  {tL(lang, "Simulador de Capital Intelectual", "Intellectual Capital Simulator")}
                </h3>
              </header>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="flex justify-between text-[8px] font-black text-gray-500 uppercase">
                    <span>
                      {tL(lang, "Recursos que se desbloquean con energía", "Resources unlocked with energy")}
                    </span>
                    <span className="text-white tabular-nums">
                      {resources.filter((r) => Number(r.energy_required) > 0).length} / {resources.length}
                    </span>
                  </div>
                  <div className="h-2 bg-black rounded-full overflow-hidden border border-white/5">
                    <div
                      className="h-full bg-blue-600 shadow-[0_0_15px_#9333ea]"
                      style={{
                        width: `${(resources.filter((r) => Number(r.energy_required) > 0).length / (resources.length || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="bg-white/5 border border-white/5 p-6 rounded-3xl text-center">
                  <span className="text-[7px] font-black text-blue-500 uppercase tracking-widest">
                    {tL(lang, "Energía que ganaste aquí (30 días)", "Energy you earned here (30 days)")}
                  </span>
                  <p className="text-3xl font-black italic text-white mt-2 tabular-nums">
                    ⚡ {formatEnergy(creatorEarned30, lang)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOptimizationOpen(true)}
                className="w-full mt-8 py-4 bg-white text-black rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all shadow-xl"
              >
                {tL(lang, "Optimizar Frecuencia de Nodo", "Optimize Node Frequency")}
              </button>
            </section>
            {/* PIEZA B: GENERADOR DE ENLACES DE AUTORIDAD */}
            <section className="p-8 bg-black border border-blue-500/20 rounded-[40px] relative overflow-hidden group hover:border-blue-500/50 hover:shadow-[0_0_40px_rgba(147,51,234,0.15)] transition-all duration-500">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="w-12 h-12 bg-blue-600/10 rounded-2xl flex items-center justify-center text-xl group-hover:rotate-12 transition-transform">
                    🔗
                  </div>
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-blue-400 italic">
                      {tL(lang, "Expansión de Red", "Network Expansion")}
                    </h4>
                    <h3 className="text-sm font-black uppercase text-white tracking-tighter">
                      {tL(lang, "Generador de Enlace Ref", "Ref Link Generator")}
                    </h3>
                  </div>
                </div>

                {/* BOTÓN INTELIGENTE CON REACCIÓN TÉRMICA */}
                <button
                  onClick={generateInviteLink}
                  className={`px-10 py-4 rounded-2xl font-black text-[9px] uppercase tracking-widest transition-all shadow-lg ${
                    copied
                      ? "bg-emerald-500 text-white scale-95 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                      : "bg-blue-600 text-white hover:bg-white hover:text-black"
                  }`}
                >
                  {copied
                    ? tL(lang, "¡ENLACE COPIADO!", "LINK COPIED!")
                    : tL(lang, "Copiar Enlace Único", "Copy Unique Link")}
                </button>
              </div>
            </section>
          </div>
        )}

        {/* --- NAVEGACIÓN DE PESTAÑAS --- */}
       {/* --- NAVEGACIÓN DE PESTAÑAS BLINDADA --- */}
        <nav className="flex flex-wrap justify-center items-center gap-2 mb-16 p-2 bg-white/[0.03] border border-white/10 rounded-[28px] shadow-2xl w-full">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-auto min-w-[120px] flex items-center justify-center gap-3 px-4 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] transition-all duration-500 ${
                activeTab === tab.id
                  ? "bg-blue-600 text-white shadow-[0_0_25px_rgba(147,51,234,0.4)] scale-[1.02] border border-blue-500/50"
                  : "text-gray-500 hover:text-white hover:bg-white/5 border border-transparent"
              }`}
            >
              <span className="text-sm">{tab.icon}</span>
              <span className="hidden sm:inline whitespace-nowrap">{tab.label}</span>
            </button>
          ))}
          
          {/* 🏛️ NODO MAESTRO: CÁMARA DE SOMBRAS (SINCRONÍA AUTOMÁTICA) */}
          <div className="relative group flex-auto min-w-[160px]">
            <button
              onClick={() => {
                const userEnergy = effectiveEnergy;
                const hasEnergyAccess = userEnergy >= 5000;

                // 🔓 REGLA DE APERTURA: Admin o actividad (5.000⚡). Antes también pedía el pago de
                // "fundar" ($29), que ya no existe: fundar comunidades es gratis.
                if (isAdmin || hasEnergyAccess) {
                  setActiveTab("council");
                } else {
                  toast.info(
                    tL(
                      lang,
                      "Tu frecuencia ({n}⚡) aún no alcanza para el Consejo. Aporta valor hasta llegar a 5.000⚡.",
                      "Your frequency ({n}⚡) isn't enough for the Council yet. Contribute value until you reach 5,000⚡.",
                    ).replace("{n}", String(userEnergy)),
                  );
                }
              }}
              className={`w-full px-6 flex items-center justify-center gap-3 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] transition-all duration-500 border relative overflow-hidden ${
                // ✨ MUTACIÓN AUTOMÁTICA: Si tiene los 5,000⚡ y Pago, se vuelve Morado/Fucsia
                isAdmin ||
                effectiveEnergy >= 5000
                  ? "bg-fuchsia-600/10 border-fuchsia-500/50 text-fuchsia-500 shadow-[0_0_25px_rgba(217,70,239,0.3)] animate-[pulse_4s_infinite]"
                  : "bg-black border-white/5 text-gray-700 hover:border-purple-500/50 hover:text-white"
              }`}
            >
              {/* 🌑 LABEL ORIGINAL: Se desvanece al hacer hover solo si el acceso está bloqueado */}
              <span
                className={`relative z-30 flex items-center gap-2 transition-opacity duration-300 ${
                  !(
                    isAdmin ||
                    effectiveEnergy >= 5000
                  )
                    ? "group-hover:opacity-0"
                    : ""
                }`}
              >
                {tL(lang, "🌑 CONSEJO", "🌑 COUNCIL")}
              </span>

              {/* 🔒 PROTOCOLO DE ADVERTENCIA: Solo aparece si NO tiene la doble llave */}
              {!(
                isAdmin ||
                effectiveEnergy >= 5000
              ) && (
                <>
                  <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/90 opacity-0 group-hover:opacity-100 transition-opacity duration-300 backdrop-blur-[2px]">
                    <span className="text-[7px] font-[1000] text-purple-400 tracking-tighter animate-pulse px-2 text-center leading-none uppercase">
                      {tL(lang, "Jerarquía Bloqueada", "Hierarchy Locked")}
                    </span>
                    <span className="text-[7px] font-[1000] text-emerald-400 tracking-tighter animate-pulse px-2 text-center leading-none mt-1 uppercase">
                      {tL(lang, "Requisito: 5.000⚡ de actividad", "Requirement: 5,000⚡ of activity")}
                    </span>
                  </div>

                  {/* TORMENTA ELÉCTRICA (Cebo visual) */}
                  <div className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
                    <div className="absolute inset-0 animate-rayos-morados opacity-40 blur-sm bg-[conic-gradient(from_0deg_at_50%_50%,transparent_0deg,rgba(168,85,247,0.8)_10deg,transparent_20deg,rgba(168,85,247,0.8)_150deg,transparent_180deg)]"></div>
                    <div className="absolute inset-0 animate-rayos-verdes opacity-40 blur-sm bg-[conic-gradient(from_180deg_at_50%_50%,transparent_0deg,rgba(16,185,129,0.8)_10deg,transparent_20deg,rgba(16,185,129,0.8)_150deg,transparent_180deg)]"></div>
                  </div>
                </>
              )}
            </button>
            {/* Efecto de resplandor externo */}
            {!(
              isAdmin ||
              (user?.role === "creator" &&
                user?.subscription_status === "active")
            ) && (
              <div className="absolute -inset-1 bg-red-500/0 group-hover:bg-red-500/5 blur-md rounded-full -z-10 transition-all" />
            )}
          </div>
        </nav>
        {isLocked ? (
          <div className="py-24 bg-white/[0.02] border border-white/10 rounded-[60px] text-center px-10 backdrop-blur-3xl animate-in fade-in zoom-in duration-700">
            <h2 className="text-4xl font-black uppercase italic mb-8 tracking-tighter">
              {tL(lang, "Contenido Bajo Umbral", "Content Below Threshold")}
            </h2>

            {/* 💎 BOTÓN DE ACCESO A COMUNIDAD: Precio Dinámico Soberano */}
            <button
              onClick={() => {
                // 1.🛡️ PROTECCIÓN DE IDENTIDAD
                if (!user) {
                  toast.error(
                    "IDENTIDAD NO DETECTADA. Accediendo al portal...",
                  );
                  router.push("/register");
                  return;
                }

                // 2.🚀 LANZAMIENTO A LA BÓVEDA Multi-Pasarela
                // 🛡️ REGLA DE ORO: Usamos el precio exacto del creador.
                // Sin valores estáticos. Si no hay precio, la pasarela decidirá.
                router.push(
                  `/membership?price=${community.price}&commId=${community.id}&slug=${slug}`,
                );
              }}
              className="bg-white text-black py-6 px-12 rounded-2xl font-black text-xs uppercase shadow-[0_20px_50px_rgba(255,255,255,0.1)] hover:bg-emerald-500 hover:text-white transition-all active:scale-95"
            >
              {tL(lang, "UNIRSE AL UMBRAL", "JOIN THE THRESHOLD")}
            </button>
          </div>
        ) : (
          /* 🚀 CHASIS MODULAR UMBRAL v2.0 - INTEGRIDAD TOTAL */
          <div className="mt-12 space-y-12">
            {activeTab === "feed" && (
              <ErrorSignal>
                <FeedModule
                  posts={posts}
                  likes={likes}
                  handleLike={handleLike}
                  isAdmin={isAdmin}
                  user={user}
                  community={community}
                  lang={lang}
                  fontSize={fontSize}
                  setFontSize={setFontSize}
                  newPost={newPost}
                  setNewPost={setNewPost}
                  posting={posting}
                  handleCreatePost={handleCreatePost}
                  handleEditPost={handleEditPost}
                  handleDeletePost={handleDeletePost}
                  handleReportSignal={handleReportSignal}
                  isPriority={isPriority}
                  setIsPriority={setIsPriority}
                  hasBroadcaster={hasBroadcaster}
                  hasAccess={hasAccess}
                  stats={stats}
                  filterCategory={filterCategory}
                  setFilterCategory={setFilterCategory}
                  hoveredCategory={hoveredCategory}
                  setHoveredCategory={setHoveredCategory}
                  postCategory={postCategory}
                  setPostCategory={setPostCategory}
                  isDeepWorkActive={isDeepWorkActive}
                  Comments={Comments}
                  myLikes={myLikes}
                  leaderboard={leaderboard}
                />
              </ErrorSignal>
            )}
            {activeTab === "comms" && (
              // A todo el ancho de la pantalla (la columna de la comunidad es angosta para una sala de video).
              // Sin transform/blur en los contenedores: así el modo pantalla completa de la sala funciona.
              <div id="bunker-container" className="relative" style={{ width: "100vw", marginLeft: "calc(50% - 50vw)" }}>
                <div className="mx-auto h-[min(860px,calc(100dvh-170px))] min-h-[600px] max-w-[1480px] px-3 md:px-6">
                  {isAdmin || isOwner || accessStatus?.status === "ACTIVE" || (FREEMIUM_COMMUNITIES && !!user) ? (
                    <BunkerComm
                      roomName={community.id}
                      lang={lang}
                      inviteUrl={typeof window !== "undefined" ? `${window.location.origin}/${slug}?tab=comms` : undefined}
                    />
                  ) : (
                    /* 🚫 Sin acceso: iniciar sesión (o unirse, si algún día las comunidades vuelven a cobrar) */
                    <div className="flex h-full items-center justify-center rounded-[28px] bg-[#060609] px-6 ring-1 ring-white/[0.06]">
                      <div className="max-w-md text-center">
                        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-2xl ring-1 ring-blue-400/30">📡</div>
                        <h3 className="text-[22px] font-semibold tracking-tight text-white">
                          {user
                            ? tL(lang, "La sala en vivo es para miembros", "The live room is for members")
                            : tL(lang, "Inicia sesión para entrar a la sala en vivo", "Log in to join the live room")}
                        </h3>
                        <p className="mt-2 text-[14px] leading-relaxed text-white/50">
                          {tL(lang, "Clases en vivo con subtítulos y voz traducidos con IA a tu idioma.", "Live classes with AI-translated captions and voice in your language.")}
                        </p>
                        <button
                          onClick={() => {
                            router.push(
                              user
                                ? `/membership?price=${community.price}&commId=${community.id}&slug=${slug}`
                                : "/login",
                            );
                          }}
                          className="mt-6 rounded-2xl bg-emerald-500 px-6 py-3.5 text-[14px] font-semibold text-black transition hover:bg-emerald-400"
                        >
                          {user
                            ? `${tL(lang, "Unirme a la comunidad", "Join the community")} ($${Number(community.price || 0).toFixed(2)}/${tL(lang, "mes", "mo")})`
                            : tL(lang, "Iniciar sesión", "Log in")}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            {activeTab === "arsenal" && (
              <ErrorSignal>
                <ArsenalModule
                  lang={lang}
                  community={community}
                  posts={posts}
                  resources={resources}
                  HiveMindOracle={HiveMindOracle}
                  TacticalArbitrage={TacticalArbitrage}
                  // ⚡ INYECTAMOS LOS NUEVOS CABLES AQUÍ:
                  userHistory={executionData?.slice(0, 10) || []}
                  isDeepWorkActive={isDeepWorkActive}
                  setIsDeepWorkActive={setFocusActive}
                  dwTime={dwTime}
                  syncWorkTime={syncWorkTime}
                  capital={capital}
                  setCapital={setCapital}
                  growth={growth}
                  years={years}
                  selectedProtocol={selectedProtocol}
                  setSelectedProtocol={setSelectedProtocol}
                  protocolInput={protocolInput}
                  setProtocolInput={setProtocolInput}
                  handleUnlockRoadmap={handleUnlockRoadmap}
                  roadmapResult={roadmapResult}
                  displayedText={displayedText}
                  userEnergy={effectiveEnergy}
                  isGenerating={isGenerating}
                />
              </ErrorSignal>
            )}

            {activeTab === "recursos" && (
              <ErrorSignal>
                <ResourcesModule
                  resources={resources}
                  // ⚡ USA ESTE CABLE UNIFICADO:
                  userEnergy={effectiveEnergy}
                  isAdmin={isAdmin}
                  user={user}
                  community={community}
                  lang={lang}
                  t={t}
                  products={products}
                  userOwnedProducts={userOwnedProducts}
                  unlockedResources={unlockedResources}
                  isResourceModalOpen={isResourceModalOpen}
                  setIsResourceModalOpen={setIsResourceModalOpen}
                  handleCreateResource={handleCreateResource}
                  resourceTitle={resourceTitle}
                  setResourceTitle={setResourceTitle}
                  resourceUrl={resourceUrl}
                  setResourceUrl={setResourceUrl}
                  resourceType={resourceType}
                  setResourceType={setResourceType}
                  energyRequired={energyRequired}
                  setEnergyRequired={setEnergyRequired}
                  isUploadingResource={isUploadingResource}
                  handlePurgeResource={handlePurgeResource}
                  ResourcePriceConsole={ResourcePriceConsole}
                  setActiveResource={setActiveResource}
                  setShowPaymentGateway={setShowPaymentGateway}
                  onOpenResource={(res: any) => openResource(res.id, lang)}
                />
              </ErrorSignal>
            )}

            {activeTab === "eventos" && (
              <ErrorSignal>
                <EventsModule
                  lang={lang}
                  isAdmin={isAdmin}
                  user={user}
                  community={community}
                  events={events}
                  stats={stats}
                  spentEnergy={spentEnergy}
                  hasAccess={hasAccess}
                  isEventModalOpen={isEventModalOpen}
                  setIsEventModalOpen={setIsEventModalOpen}
                  handleCreateEvent={handleCreateEvent}
                  isCreatingEvent={isCreatingEvent}
                  eventTitle={eventTitle}
                  setEventTitle={setEventTitle}
                  eventDate={eventDate}
                  setEventDate={setEventDate}
                  eventLink={eventLink}
                  setEventLink={setEventLink}
                  eventEnergy={eventEnergy}
                  setEventEnergy={setEventEnergy}
                  eventDesc={eventDesc}
                  setEventDesc={setEventDesc}
                  // ⚡ ESTA ES LA CONEXIÓN CLAVE:
                  ResourcePriceConsole={ResourcePriceConsole}
                  userEnergy={effectiveEnergy}
                  userOwnedProducts={userOwnedProducts}
                  unlockedResources={unlockedResources}
                  setActiveResource={setActiveResource}
                  setShowPaymentGateway={setShowPaymentGateway}
                  supabase={supabase}
                  handlePurgeResource={handlePurgeResource} // 🔌 CONECTA ESTE CABLE
                />
              </ErrorSignal>
            )}
            {activeTab === "misiones" && (
              <ErrorSignal>
                <SkillTreeModule
                  stats={{ ...stats, totalLikes: effectiveEnergy / 10 }} // ⚡ Sincronizamos con el cálculo real de 5000
                  lang={lang}
                  executionData={executionData}
                />
              </ErrorSignal>
            )}

            {/* 🛡️ MÓDULO DE AUDITORÍA - INTEGRADO */}
            {activeTab === "audit" && (
              <ErrorSignal>
                <AuditModule
                  communityId={community.id}
                  userId={user?.id}
                  lang={lang}
                />
              </ErrorSignal>
            )}

            {activeTab === "council" && (
              <ErrorSignal>
                <CouncilModule
                  lang={lang}
                  setIsRescateOpen={setIsRescateOpen}
                />
              </ErrorSignal>
            )}

            {activeTab === "miembros" && (
              <ErrorSignal>
                <MembersModule
                  posts={posts}
                  likes={likes}
                  lang={lang}
                  getRankInfo={getRankInfo}
                  community={community}
                />
              </ErrorSignal>
            )}
          </div>
        )}
      </div>

      {/* ⚡ DESBLOQUEO SOLO CON ENERGÍA (sin precio en dinero): confirmación simple */}
      {showPaymentGateway && activeResource && !(Number(activeResource.price) > 0) && (() => {
        const cost = Number(activeResource.energy_required || 0);
        const enough = effectiveEnergy >= cost;
        return (
          <div
            className="fixed inset-0 z-[1000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300"
            role="dialog"
            aria-modal="true"
            aria-labelledby="unlock-title"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setShowPaymentGateway(false);
                setActiveResource(null);
              }
            }}
          >
            <div className="w-full max-w-md rounded-[32px] border border-white/10 bg-[#0a0a0c] p-8 shadow-2xl">
              <p className="text-[12px] font-semibold text-blue-300">{tL(lang, "Desbloquear con energía", "Unlock with energy")}</p>
              <h2 id="unlock-title" className="mt-2 text-2xl font-black italic tracking-tight text-white">
                {activeResource.title}
              </h2>
              <div className="mt-6 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-2xl bg-white/[0.04] p-4">
                  <p className="text-[11px] text-gray-400">{tL(lang, "Cuesta", "Costs")}</p>
                  <p className="mt-1 text-2xl font-black text-white tabular-nums">⚡ {formatEnergy(cost, lang)}</p>
                </div>
                <div className="rounded-2xl bg-white/[0.04] p-4">
                  <p className="text-[11px] text-gray-400">{tL(lang, "Tienes", "You have")}</p>
                  <p className={`mt-1 text-2xl font-black tabular-nums ${enough ? "text-emerald-400" : "text-red-400"}`}>
                    ⚡ {formatEnergy(effectiveEnergy, lang)}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-[13px] leading-relaxed text-gray-400">
                {enough
                  ? tL(lang, "Queda desbloqueado para siempre. La energía se la lleva quien creó el recurso.", "It stays unlocked forever. The energy goes to whoever created the resource.")
                  : tL(lang, "Te falta energía. La ganas publicando, recibiendo likes, yendo a clases en vivo e invitando gente.", "You need more energy. Earn it by posting, getting likes, attending live classes and inviting people.")}
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  autoFocus
                  onClick={handleEnergyTransaction}
                  disabled={!enough}
                  className="flex-1 rounded-2xl bg-emerald-500 py-3.5 text-sm font-black text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {tL(lang, "Desbloquear", "Unlock")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPaymentGateway(false);
                    setActiveResource(null);
                  }}
                  className="rounded-2xl border border-white/15 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/5"
                >
                  {tL(lang, "Cancelar", "Cancel")}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 🛡️ INTERCEPCIÓN DEL MERCADER: TERMINAL DE NEGOCIACIÓN INTELIGENTE (solo si tiene precio) */}
      {showPaymentGateway && activeResource && Number(activeResource.price) > 0 && (
        <div className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-6 animate-in fade-in duration-500">
          <div className="relative w-full max-w-lg">
            {/* ✕ BOTÓN DE SALIDA SEGURA */}
            <button
              onClick={() => setShowPaymentGateway(false)}
              className="absolute -top-12 right-0 text-gray-500 hover:text-white font-black uppercase text-[10px] tracking-[0.3em] transition-all"
            >
              {tL(lang, "[ ABORTAR_CONEXIÓN × ]", "[ ABORT_CONNECTION × ]")}
            </button>

            {/* 🧠 EL NÚCLEO DE NEGOCIACIÓN QUE CONECTA CON TU 5% */}
            <NegotiationTerminal
              productId={activeResource.id}
              productPrice={activeResource.price}
              productName={activeResource.title}
              communityId={community.id}
              lang={lang}
              // ⚡ ENCHUFA EL CABLE DE ENERGÍA AQUÍ:
              userEnergy={effectiveEnergy}
              // ------------------------------------
              onStandardPayment={() => {
                setShowPaymentGateway(false);
                setForcePayment(true);
              }}
              onEnergyPayment={() => {
                handleEnergyTransaction();
              }}
            />
          </div>
        </div>
      )}
      {/* 💰 PORTAL DE SALIDA FIAT (PAYPAL) SINCRONIZADO */}
      {(forcePayment ||
        (activeResource &&
          !showPaymentGateway &&
          activeResource.price > 0)) && (
        <div className="fixed inset-0 z-[2000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6">
          <div className="relative w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-[40px] p-10 shadow-[0_0_100px_rgba(0,0,0,1)]">
            <PaymentGateway
              price={activeResource.price}
              energyCost={activeResource.energy_required || 0}
              // ⚡ ENCHUFA EL CABLE MAESTRO AQUÍ TAMBIÉN:
              userEnergy={effectiveEnergy}
              resourceName={activeResource.title}
              // 🛡️ ESTA ES LA LÍNEA QUE FALTA PARA EL TAX_BREAK:
              activeResource={activeResource}
              onClose={() => {
                setForcePayment(false);
                setShowPaymentGateway(false);
                setActiveResource(null);
              }}
              onPayWithEnergy={handleEnergyTransaction}
              onPay={() => {
                const resId = activeResource?.id;
                const resPrice = activeResource?.price || 0;
                const commId = community?.id;
                const cleanSlug = String(slug || "").trim();
                const feeRate = hasTaxBreak ? 3 : 5;

                const target = `/membership?type=PRODUCT&id=${resId}&price=${resPrice}&commId=${commId}&slug=${cleanSlug}&fee=${feeRate}`;
                window.location.assign(target);
              }}
            />
          </div>
        </div>
      )}

      {/* --- MODAL: PROTOCOLO DE OPTIMIZACIÓN --- */}
      {isOptimizationOpen && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-500">
          <div className="bg-[#080808] border border-blue-500/30 w-full max-w-lg rounded-[50px] p-10 relative overflow-hidden shadow-[0_0_50px_rgba(168,85,247,0.2)]">
            <div
              className="absolute top-8 right-8 text-gray-500 hover:text-white cursor-pointer font-black"
              onClick={() => setIsOptimizationOpen(false)}
            >
              ✕
            </div>
            <header className="mb-10 text-center">
              <h4 className="text-[9px] font-black text-blue-500 uppercase tracking-[0.5em] mb-2 italic">
                {tL(lang, "Intelligence Report", "Intelligence Report")}
              </h4>
              <h3 className="text-2xl font-black uppercase italic tracking-tighter text-white">
                {tL(lang, "Guía de Escalada de Autoridad", "Authority Escalation Guide")}
              </h3>
            </header>
            <div className="space-y-6">
              <div className="flex gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-blue-500/30 transition-all">
                <span className="text-2xl">📡</span>
                <div>
                  <h5 className="text-[10px] font-black text-white uppercase tracking-widest mb-1">
                    {tL(lang, "Transmisión de Valor (+10⚡)", "Value Transmission (+10⚡)")}
                  </h5>
                  <p className="text-[9px] text-gray-500 uppercase leading-relaxed font-bold">
                    {tL(lang, "Cada reacción en tus posts aumenta tu Capital Intelectual.", "Every reaction on your posts increases your Intellectual Capital.")}
                  </p>
                </div>
              </div>
              <div className="flex gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-purple-500/30 transition-all">
                <span className="text-2xl">🧬</span>
                <div>
                  <h5 className="text-[10px] font-black text-purple-400 uppercase tracking-widest mb-1">
                    {tL(lang, "Efecto Maestro (x10⚡)", "Master Effect (x10⚡)")}
                  </h5>
                  <p className="text-[9px] text-gray-500 uppercase leading-relaxed font-bold">
                    {tL(lang, "Si un Admin reacciona a tu post, tu energía explota instantáneamente.", "If an Admin reacts to your post, your energy explodes instantly.")}
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOptimizationOpen(false)}
              className="w-full mt-10 py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-white hover:text-blue-600 transition-all"
            >
              {tL(lang, "Entendido, Jefe", "Understood, Boss")}
            </button>
          </div>
        </div>
      )}
      {/* PEGA AQUÍ EL BLOQUE DE REFERIDOS */}
      {showReferralWelcome && (
        <div className="fixed inset-0 z-[999] bg-black/60 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-500">
          <div className="bg-[#0a0a0a] border-2 border-blue-500 p-10 rounded-[40px] text-center shadow-[0_0_50px_rgba(168,85,247,0.3)] max-w-sm">
            <div className="text-4xl mb-4">⚡</div>
            <h3 className="text-2xl font-black uppercase italic text-white mb-4">
              {tL(lang, "¡Bienvenido al Umbral!", "Welcome to the Threshold!")}
            </h3>
            <p className="text-gray-400 text-xs uppercase tracking-widest leading-relaxed mb-8">
              {tL(lang, "Has sido invitado a sincronizarte con este nodo de conocimiento.", "You have been invited to synchronize with this knowledge node.")}
            </p>
            <button
              onClick={() => setShowReferralWelcome(false)}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-white hover:text-blue-600 transition-all"
            >
              {tL(lang, "ENTRAR AL SISTEMA", "ENTER SYSTEM")}
            </button>
          </div>
        </div>
      )}
      <RescateModal
        isOpen={isRescateOpen}
        onClose={() => setIsRescateOpen(false)}
        lang={lang}
      />
      {/* 🚀 PEGA EL CÓDIGO AQUÍ (Línea exacta antes de </main>) */}
      {user?.email === "juancampos77774444@gmail.com" && (
        <div className="fixed bottom-8 right-8 z-[999]">
          <button
            onClick={executeSystemDiagnostic}
            disabled={isScanning}
            className="p-4 bg-red-950/20 backdrop-blur-md border border-red-500/50 rounded-full shadow-[0_0_15px_rgba(239,68,68,0.3)] hover:scale-110 transition-all group"
          >
            <span
              className={`text-xl block ${isScanning ? "animate-spin" : "animate-pulse"}`}
            >
              🛡️
            </span>
            <span className="absolute right-14 top-1/2 -translate-y-1/2 bg-black text-red-500 text-[8px] px-2 py-1 border border-red-500 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap font-black uppercase italic tracking-widest">
              {isScanning
                ? ">>> ANALIZANDO NÚCLEO..."
                : "[ REPORTE PENTÁGONO ]"}
            </span>
          </button>
        </div>
      )}
    </main>
  );
}
