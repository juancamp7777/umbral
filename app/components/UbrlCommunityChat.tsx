"use client";

import { useEffect } from "react";
import UbrlChat from "./UbrlChat";
import { claimCommunityChat } from "@/lib/ubrl-scope";

/** UBRL dentro de una comunidad: mientras esta página está abierta, oculta la burbuja de soporte general. */
export default function UbrlCommunityChat({ communityId, communityTitle }: { communityId: string; communityTitle?: string }) {
  useEffect(() => claimCommunityChat(), []);
  return <UbrlChat communityId={communityId} communityTitle={communityTitle} />;
}
