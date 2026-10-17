# Recuperación de Umbral (17 oct 2026)

El código que corría en **umbral.network** se desplegó con la CLI de Vercel sin hacer commit,
así que la versión real nunca estuvo en GitHub (el repo tenía una versión vieja de marzo 2026).

Este commit trae el **frontend completo recuperado desde el último despliegue de producción**
de Vercel (`dpl_4XzDtVoigSvM4SG9UkGMBTHXznZ8`), 114 archivos de código fuente verificados uno a
uno con su SHA1 contra Vercel.

## Qué se subió
- Todo el `app/` real (rutas, componentes, `lib/`, API routes, webhooks), `public/`, config
  (`next.config.ts`, `vercel.json`, `tailwind`, `tsconfig`, `package.json`, etc.).
- `supabase/functions/` con las tres edge functions (`verify-captcha`, `weekly-security-report`,
  `release-mfa`) y `supabase/schema_completo.sql` (esquema de la DB, con secretos redactados).

## Qué se dejó FUERA a propósito (para no publicar secretos)
- `UMBRAL_MASTER_BACKUP_2026.tar.gz`: backup suelto que estaba en la raíz del deploy; contenía
  un `.env.local` con credenciales reales y una copia anidada del `.git`.
- `supabase/.temp/`: archivos temporales del CLI de Supabase; uno guardaba la cadena de conexión
  (con contraseña) a la base de datos.
Ambos quedaron además en `.gitignore`.

## Cómo se recuperó
`recuperar-umbral.mjs` descarga el código del despliegue de Vercel y verifica cada archivo con
su SHA1. Requiere una sesión de Vercel (`npx vercel login`) en el computador.

## Pendientes de seguridad (revisar)
- Hay un token quemado en el código de una pantalla de admin (se envía al navegador en un
  componente cliente): conviene rotarlo.
- En `public/` hay dos archivos descargables desde el sitio público (`admin_vault_backup_2026.zip`
  y `Contrato_Inversores_SerieA_2026.pdf`): revisar si son señuelos o información real.
