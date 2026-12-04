-- Cobros en pesos (Nequi, PSE, tarjeta) de los productos de Umbral con Wompi.
-- Aplicado en producción (proyecto umbral) el 4 de diciembre de 2026 con apply_migration
-- ("wompi_charges"). Solo el servidor escribe (service role); cada usuario puede leer los suyos.
-- Lógica: app/lib/pesos-payments.ts. Avisos de Wompi: app/api/webhooks/wompi/route.ts.

create table if not exists public.wompi_charges (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  product text not null check (product in ('PREDATOR', 'IA_ENERGY', 'WHITELABEL', 'COMMISSION')),
  target_id uuid,
  amount_usd numeric not null check (amount_usd > 0),
  cop_per_usd integer not null check (cop_per_usd between 2000 and 8000),
  amount_cop integer not null check (amount_cop > 0),
  reference text not null unique,
  environment text not null check (environment in ('sandbox', 'production')),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'declined', 'voided', 'error', 'review')),
  wompi_tx_id text unique,
  payment_method text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  granted_at timestamptz
);

comment on table public.wompi_charges is
  'Cobros en pesos (Nequi, PSE, tarjeta) de los productos de Umbral con Wompi. Solo el servidor escribe.';
comment on column public.wompi_charges.amount_usd is 'Precio del producto en dólares (lo que se entrega y se anota en platform_earnings).';
comment on column public.wompi_charges.cop_per_usd is 'Pesos por dólar que fijó el admin cuando se creó el cobro.';
comment on column public.wompi_charges.amount_cop is 'Monto cobrado en pesos (entero, sin centavos). Wompi lo recibe en centavos (x100).';
comment on column public.wompi_charges.reference is 'Referencia única enviada a Wompi: umbral-<id>.';
comment on column public.wompi_charges.environment is 'sandbox (llaves de prueba, sin plata real) o production.';
comment on column public.wompi_charges.granted_at is 'Cuándo se entregó lo comprado. Sirve de candado para entregar una sola vez.';

create index if not exists wompi_charges_user_idx on public.wompi_charges (user_id, created_at desc);
create index if not exists wompi_charges_pending_idx on public.wompi_charges (created_at) where status = 'pending';

alter table public.wompi_charges enable row level security;
revoke all on public.wompi_charges from anon, authenticated;
grant select on public.wompi_charges to authenticated;

drop policy if exists wompi_charges_owner_read on public.wompi_charges;
create policy wompi_charges_owner_read on public.wompi_charges
  for select to authenticated
  using (user_id = (select auth.uid()));
