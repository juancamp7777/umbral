/**
 * 📣 Aviso a Juan por Telegram (solo servidor). Nunca rompe el flujo que lo llama: si Telegram
 * no responde en 5 segundos o falla, se registra y se sigue.
 */
export async function sendTelegram(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5_000);
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, parse_mode: "Markdown" }),
      signal: ctrl.signal,
    });
  } catch (e: any) {
    console.error("Aviso de Telegram falló:", e?.message || e);
  } finally {
    clearTimeout(timer);
  }
}
