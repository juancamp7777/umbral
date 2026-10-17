import { AccessToken, TrackSource } from "livekit-server-sdk";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const room = searchParams.get("room") || "BUNKER";
    const username = searchParams.get("username") || "OPERADOR";

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Faltan credenciales en .env" },
        { status: 500 },
      );
    }

    // 🔑 Generamos el token con identidad única
    const at = new AccessToken(apiKey, apiSecret, {
      identity: username,
      ttl: "2h",
    });

    // 🛡️ PERMISOS ALPHA (Sin esto, el hardware no enciende)
    at.addGrant({
      roomJoin: true,
      room: room,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true, // Chat
      canUpdateOwnMetadata: true,
      canPublishSources: [
        TrackSource.CAMERA,
        TrackSource.MICROPHONE,
        TrackSource.SCREEN_SHARE,
        TrackSource.SCREEN_SHARE_AUDIO,
      ],
    });

    const token = await at.toJwt();

    return NextResponse.json(
      { token },
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
}
