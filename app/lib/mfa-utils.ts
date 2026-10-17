/**
 * 🛰️ PROTOCOLO DE GENERACIÓN DE LLAVES (Nivel NASA)
 * Genera 10 códigos únicos usando entropía criptográfica real.
 */
export const createRecoveryCodes = (): string[] => {
  return Array.from({ length: 10 }, () => {
    // 🛡️ Usamos la Web Crypto API para aleatoriedad no predecible
    const array = new Uint32Array(2);
    crypto.getRandomValues(array);

    // Convertimos a Base36 y extraemos una cadena de 8 caracteres
    const randomPart = (array[0].toString(36) + array[1].toString(36))
      .substring(2, 10)
      .toUpperCase();

    // Formato final: UMB-XXXX-XXXX
    return `UMB-${randomPart.slice(0, 4)}-${randomPart.slice(4)}`;
  });
};

/**
 * 🕵️ HASHING CRIPTOGRÁFICO (SHA-256)
 * Genera la huella digital del código para guardarla en la base de datos.
 */
export const hashCode = async (code: string) => {
  const encoder = new TextEncoder();
  const data = encoder.encode(code);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};
