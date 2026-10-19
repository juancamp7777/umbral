"use client";
import React from "react";
import LiveRoom from "./live/LiveRoom";

/**
 * 🎥 Sala en vivo de la comunidad (pestaña "Comunicaciones") y de las clases programadas.
 * Este componente se mantiene por compatibilidad: toda la sala vive en ./live/LiveRoom.
 * (Antes la sala era el prefab genérico de LiveKit con una traducción que no funcionaba.)
 */
export default function BunkerComm({
  roomName,
  lang = "es",
  inviteUrl,
  className,
  autoImmersive,
  onExit,
}: {
  roomName: string;
  lang?: string;
  inviteUrl?: string;
  className?: string;
  autoImmersive?: boolean;
  onExit?: () => void;
  // Props viejas que ya no se usan (la identidad y el rol los decide el servidor)
  userIdentity?: string;
  userRole?: string;
}) {
  return (
    <LiveRoom
      roomName={roomName}
      lang={lang}
      inviteUrl={inviteUrl}
      className={className}
      autoImmersive={autoImmersive}
      onExit={onExit}
    />
  );
}
