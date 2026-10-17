export const sanitizeInput = (text: string) => {
  const dangerousPatterns = [
    /<script/i,
    /drop table/i,
    /delete from/i,
    /ignore previous/i, // Anti-IA Injection
    /system_instruction/i,
    /SELECT \* FROM/i,
  ];

  const isDangerous = dangerousPatterns.some((pattern) => pattern.test(text));

  if (isDangerous) {
    return { clean: "", threat: true };
  }

  // Limpia HTML básico
  const cleanText = text.replace(/<[^>]*>?/gm, "");
  return { clean: cleanText, threat: false };
};
