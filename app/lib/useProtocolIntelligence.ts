"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "./supabaseClient"; // Asegúrate de que la ruta apunte a tu cliente de supabase

/**
 * 🧠 MÓDULO DE INTELIGENCIA DE PROTOCOLO (Sincronización de SkillTree)
 * Este hook gestiona el estado de ejecución de los nodos sin interferir
 * con la lógica principal de la comunidad.
 */
export function useProtocolIntelligence(
  communityId: string,
  userId: string | undefined,
) {
  const [executionData, setExecutionData] = useState<any[]>([]);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState<any>(null);

  // 1. CARGA DE MÉTRICAS DE EJECUCIÓN (SYNAPSE)
  const loadExecutionMetrics = useCallback(async () => {
    if (!communityId || !userId) return;

    const { data, error } = await supabase
      .from("synapse_execution")
      .select("*")
      .eq("community_id", communityId)
      .eq("user_id", userId);

    if (!error) {
      setExecutionData(data || []);
    }
  }, [communityId, userId]);

  // 2. ESCUCHA ACTIVA (REALTIME NASA STANDARD)
  useEffect(() => {
    if (!communityId || !userId) return;

    loadExecutionMetrics();

    // Suscripción al canal de cambios para iluminar el SkillTree al instante
    const channel = supabase
      .channel(`execution_sync_${communityId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "synapse_execution",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          console.log("⚡ [SISTEMA]: Actualización de ejecución detectada.");
          loadExecutionMetrics();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [communityId, userId, loadExecutionMetrics]);

  // 3. CONTROLADORES DE INTERFAZ
  const openAudit = (node: any) => {
    setSelectedNode(node);
    setIsAuditOpen(true);
  };

  const closeAudit = () => {
    setSelectedNode(null);
    setIsAuditOpen(false);
  };

  return {
    executionData, // Los nodos ya aprobados/rechazados
    isAuditOpen, // Estado del modal
    selectedNode, // Nodo que se está auditando
    openAudit, // Función para abrir el portal
    closeAudit, // Función para cerrar el portal
    refreshMetrics: loadExecutionMetrics, // Forzar recarga manual si es necesario
  };
}
