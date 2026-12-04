export const messages: string[] = [];
export async function sendTelegram(text: string) {
  messages.push(text);
}
