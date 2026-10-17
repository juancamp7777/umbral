# Recuperación de Umbral (17 oct 2026)

El código de este repositorio es una versión antigua (marzo 2026). La versión que corre en
umbral.network se desplegó con la CLI de Vercel sin hacer commit, así que no estaba en GitHub.

## Qué hay en este commit

- `supabase/schema_completo.sql`: estructura completa de la base de datos (53 tablas, 41 funciones,
  147 políticas RLS, 13 triggers, 11 vistas, 4 tareas cron). Solo estructura, sin datos.
  Los secretos se reemplazaron por `<SHADOW_TOKEN_REDACTADO>` y `<JWT_REDACTADO>`.
- `supabase/functions/`: código de las edge functions `weekly-security-report` y `verify-captcha`.
  La función `release-mfa` está desplegada vacía en Supabase, por eso no se incluye.
- `recuperar-umbral.mjs`: descarga el código fuente actual desde el último despliegue de Vercel
  (`dpl_4XzDtVoigSvM4SG9UkGMBTHXznZ8`) y verifica cada archivo con su SHA1.

## Pendiente: traer el código actual del frontend

1. Crear un token en https://vercel.com/account/tokens
2. En una carpeta vacía: `$env:VERCEL_TOKEN="..."; node recuperar-umbral.mjs`
3. Copiar el contenido de `umbral-src/` sobre este repositorio y hacer commit + push.
