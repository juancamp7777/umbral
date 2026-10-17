-- Respaldo del esquema de Supabase (proyecto umbral, ujdmrdruondxyftxzytt)
-- Generado el 2026-10-17. Solo estructura y logica, sin datos.

-- ===== EXTENSIONES =====
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS plpgsql WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_stat_statements WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS supabase_vault WITH SCHEMA vault;
CREATE EXTENSION IF NOT EXISTS pgsodium WITH SCHEMA pgsodium;

-- ===== TABLAS =====
-- TABLE public.active_tax_discounts (RLS ON)
CREATE TABLE public.active_tax_discounts (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  creator_id uuid,
  discount_rate numeric(3,2) DEFAULT 0.02,
  expires_at timestamp with time zone NOT NULL,
  activated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT active_tax_discounts_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT active_tax_discounts_pkey PRIMARY KEY (id)
);

-- TABLE public.bunker_features (RLS ON)
CREATE TABLE public.bunker_features (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  creator_id uuid,
  feature_name text NOT NULL,
  unlocked_at timestamp with time zone DEFAULT now(),
  CONSTRAINT bunker_features_creator_id_feature_name_key UNIQUE (creator_id, feature_name),
  CONSTRAINT bunker_features_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT bunker_features_pkey PRIMARY KEY (id)
);

-- TABLE public.bunker_knowledge (RLS ON)
CREATE TABLE public.bunker_knowledge (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  creator_id uuid,
  file_name text NOT NULL,
  file_url text NOT NULL,
  content_summary text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT bunker_knowledge_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT bunker_knowledge_pkey PRIMARY KEY (id)
);

-- TABLE public.bunker_messages (RLS ON)
CREATE TABLE public.bunker_messages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  content text NOT NULL,
  sender_name text NOT NULL,
  sender_id text,
  room_id text DEFAULT 'BUNKER'::text,
  is_system_msg boolean DEFAULT false,
  video_timestamp double precision DEFAULT 0,
  CONSTRAINT bunker_messages_pkey PRIMARY KEY (id)
);

-- TABLE public.bunker_wisdom_fragments (RLS ON)
CREATE TABLE public.bunker_wisdom_fragments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  creator_id uuid,
  document_id uuid,
  content text,
  embedding vector(1536),
  metadata jsonb,
  CONSTRAINT bunker_wisdom_fragments_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT bunker_wisdom_fragments_document_id_fkey FOREIGN KEY (document_id) REFERENCES bunker_knowledge(id) ON DELETE CASCADE,
  CONSTRAINT bunker_wisdom_fragments_pkey PRIMARY KEY (id)
);

-- TABLE public.commands (RLS ON)
CREATE TABLE public.commands (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  target_node text NOT NULL,
  command_type text NOT NULL,
  payload text,
  status text DEFAULT 'PENDING'::text,
  result_url text,
  result_data jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT commands_pkey PRIMARY KEY (id)
);

-- TABLE public.comments (RLS ON)
CREATE TABLE public.comments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  post_id uuid,
  content text NOT NULL,
  author_name text DEFAULT 'Miembro de la comunidad'::text,
  created_at timestamp with time zone DEFAULT now(),
  author text DEFAULT 'Miembro de la comunidad'::text,
  author_energy integer DEFAULT 0,
  author_id uuid DEFAULT auth.uid(),
  CONSTRAINT comments_author_id_fkey FOREIGN KEY (author_id) REFERENCES auth.users(id),
  CONSTRAINT comments_pkey PRIMARY KEY (id)
);

-- TABLE public.communities (RLS ON)
CREATE TABLE public.communities (
  title text NOT NULL,
  description text,
  category text,
  is_premium boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  slug text NOT NULL,
  owner_id uuid,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  price numeric DEFAULT 29.00,
  paypal_email text,
  status text,
  paypal_plan_id text,
  helio_link text,
  CONSTRAINT communities_creator_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id),
  CONSTRAINT communities_pkey PRIMARY KEY (id),
  CONSTRAINT communities_slug_unique UNIQUE (slug)
);

-- TABLE public.community_events (RLS ON)
CREATE TABLE public.community_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  community_id uuid,
  title text NOT NULL,
  description text,
  event_date timestamp with time zone NOT NULL,
  meeting_link text,
  energy_required integer DEFAULT 0,
  is_premium boolean DEFAULT false,
  status text DEFAULT 'scheduled'::text,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT community_events_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT community_events_pkey PRIMARY KEY (id)
);

-- TABLE public.community_intelligence (RLS ON)
CREATE TABLE public.community_intelligence (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  community_id uuid,
  topic text,
  sentiment_score double precision,
  density integer DEFAULT 1,
  directive_ai text,
  status text DEFAULT 'DETECTED'::text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT community_intelligence_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT community_intelligence_pkey PRIMARY KEY (id)
);

-- TABLE public.community_products (RLS ON)
CREATE TABLE public.community_products (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  community_id uuid,
  name text NOT NULL,
  description text,
  price numeric NOT NULL,
  billing_type text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  creator_id uuid,
  helio_link text,
  paddle_price_id text,
  CONSTRAINT community_products_billing_type_check CHECK ((billing_type = ANY (ARRAY['one_time'::text, 'ONE_TIME'::text, 'subscription'::text, 'SUBSCRIPTION'::text]))),
  CONSTRAINT community_products_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT community_products_id_key UNIQUE (id),
  CONSTRAINT community_products_id_pkey_unique UNIQUE (id),
  CONSTRAINT community_products_pkey PRIMARY KEY (id)
);

-- TABLE public.community_resources (RLS ON)
CREATE TABLE public.community_resources (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  community_id uuid,
  title text NOT NULL,
  file_url text NOT NULL,
  file_type text DEFAULT 'PDF'::text,
  energy_required integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  paddle_price_id text,
  CONSTRAINT community_resources_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT community_resources_pkey PRIMARY KEY (id)
);

-- TABLE public.creator_balances (RLS ON)
CREATE TABLE public.creator_balances (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL,
  total_earned numeric DEFAULT '0'::numeric,
  available_balance numeric DEFAULT '0'::numeric,
  pending_balance numeric DEFAULT '0'::numeric,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT chk_creator_available_balance_non_negative CHECK ((available_balance >= (0)::numeric)),
  CONSTRAINT creator_balances_creator_id_key UNIQUE (creator_id),
  CONSTRAINT creator_balances_pkey PRIMARY KEY (id)
);

-- TABLE public.creator_rewards_log (RLS ON)
CREATE TABLE public.creator_rewards_log (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  creator_id uuid,
  community_id uuid,
  milestone_count integer,
  amount_paid numeric DEFAULT 100.00,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT creator_rewards_log_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id),
  CONSTRAINT creator_rewards_log_community_id_milestone_count_key UNIQUE (community_id, milestone_count),
  CONSTRAINT creator_rewards_log_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES auth.users(id),
  CONSTRAINT creator_rewards_log_pkey PRIMARY KEY (id)
);

-- TABLE public.creator_transactions (RLS ON)
CREATE TABLE public.creator_transactions (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  creator_id uuid,
  amount numeric NOT NULL,
  type text NOT NULL,
  status text DEFAULT 'available'::text,
  reference_id text,
  created_at timestamp without time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT creator_transactions_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES profiles(id) ON DELETE CASCADE,
  CONSTRAINT creator_transactions_pkey PRIMARY KEY (id)
);

-- TABLE public.dev_suggestions (RLS ON)
CREATE TABLE public.dev_suggestions (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  title text NOT NULL,
  description text NOT NULL,
  code_snippet text,
  status text DEFAULT 'under_review'::text,
  votes integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT dev_suggestions_pkey PRIMARY KEY (id),
  CONSTRAINT dev_suggestions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.dlocal_payments (RLS ON)
CREATE TABLE public.dlocal_payments (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  community_id uuid,
  order_id text,
  amount numeric,
  currency text DEFAULT 'USD'::text,
  status text DEFAULT 'pending'::text,
  payment_method text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT dlocal_payments_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id),
  CONSTRAINT dlocal_payments_order_id_key UNIQUE (order_id),
  CONSTRAINT dlocal_payments_pkey PRIMARY KEY (id),
  CONSTRAINT dlocal_payments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- TABLE public.energy_burn_logs (RLS ON)
CREATE TABLE public.energy_burn_logs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  amount integer NOT NULL,
  reason text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT energy_burn_logs_pkey PRIMARY KEY (id),
  CONSTRAINT energy_burn_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- TABLE public.energy_logs (RLS ON)
CREATE TABLE public.energy_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  user_id uuid,
  amount integer NOT NULL,
  reason text,
  community_id uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  CONSTRAINT energy_logs_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE SET NULL,
  CONSTRAINT energy_logs_pkey PRIMARY KEY (id),
  CONSTRAINT energy_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.identity_verifications (RLS ON)
CREATE TABLE public.identity_verifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  document_url text,
  selfie_url text,
  extracted_full_name text,
  verification_status text DEFAULT 'pending'::text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT identity_verifications_pkey PRIMARY KEY (id),
  CONSTRAINT identity_verifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT identity_verifications_verification_status_check CHECK ((verification_status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))
);

-- TABLE public.mfa_recovery_requests (RLS ON)
CREATE TABLE public.mfa_recovery_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  requested_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone DEFAULT (now() + '48:00:00'::interval),
  status text DEFAULT 'pending'::text,
  CONSTRAINT mfa_recovery_requests_pkey PRIMARY KEY (id),
  CONSTRAINT mfa_recovery_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'completed'::text, 'cancelled'::text]))),
  CONSTRAINT mfa_recovery_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT mfa_recovery_requests_user_id_status_key UNIQUE (user_id, status)
);

-- TABLE public.network_ranks (RLS ON)
CREATE TABLE public.network_ranks (
  id integer NOT NULL,
  name text,
  required_members integer,
  bonus_amount numeric,
  platform_fee_percentage numeric,
  CONSTRAINT network_ranks_pkey PRIMARY KEY (id)
);

-- TABLE public.payout_requests (RLS ON)
CREATE TABLE public.payout_requests (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  creator_id uuid,
  amount numeric DEFAULT 100.00,
  status text DEFAULT 'PENDING'::text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  community_name text,
  members_verified integer,
  CONSTRAINT payout_requests_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES auth.users(id),
  CONSTRAINT payout_requests_pkey PRIMARY KEY (id)
);

-- TABLE public.pending_communities (RLS OFF)
CREATE TABLE public.pending_communities (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  title text,
  slug text,
  description text,
  category text,
  is_premium boolean,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT pending_communities_pkey PRIMARY KEY (id),
  CONSTRAINT pending_communities_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- TABLE public.platform_earnings (RLS ON)
CREATE TABLE public.platform_earnings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  community_id uuid,
  amount numeric(12,2) NOT NULL,
  source text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  details text,
  CONSTRAINT platform_earnings_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT platform_earnings_pkey PRIMARY KEY (id)
);

-- TABLE public.platform_treasury (RLS ON)
CREATE TABLE public.platform_treasury (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  amount numeric NOT NULL,
  source_user_id uuid,
  community_id uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT platform_treasury_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id),
  CONSTRAINT platform_treasury_pkey PRIMARY KEY (id),
  CONSTRAINT platform_treasury_source_user_id_fkey FOREIGN KEY (source_user_id) REFERENCES auth.users(id)
);

-- TABLE public.post_likes (RLS ON)
CREATE TABLE public.post_likes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  post_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  user_id uuid DEFAULT auth.uid(),
  CONSTRAINT post_likes_pkey PRIMARY KEY (id),
  CONSTRAINT post_likes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- TABLE public.posts (RLS ON)
CREATE TABLE public.posts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  community_slug text NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  author text DEFAULT 'Miembro de la comunidad'::text,
  is_pinned boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  category text DEFAULT 'CÓDIGO DE VALOR'::text,
  energy_cost numeric DEFAULT 0,
  price numeric DEFAULT 0,
  is_premium boolean DEFAULT false,
  is_priority boolean DEFAULT false,
  community_id uuid,
  author_id uuid,
  CONSTRAINT posts_author_id_fkey FOREIGN KEY (author_id) REFERENCES auth.users(id),
  CONSTRAINT posts_pkey PRIMARY KEY (id)
);

-- TABLE public.profiles (RLS ON)
CREATE TABLE public.profiles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  email text DEFAULT 'unique'::text,
  role text DEFAULT 'miembro'::text,
  display_name text,
  avatar_url text,
  is_active boolean DEFAULT true,
  has_active_subscription boolean DEFAULT false,
  is_creator boolean DEFAULT false,
  active_members_count integer DEFAULT 0,
  rank_level integer DEFAULT 1,
  total_work_seconds bigint DEFAULT 0,
  wallet_address text,
  balance numeric(12,2) DEFAULT 0,
  credits integer DEFAULT 20,
  instagram_id text,
  onboarding_step integer DEFAULT 0,
  capital_score bigint DEFAULT 100,
  last_activity_at timestamp with time zone DEFAULT now(),
  CONSTRAINT capital_not_negative CHECK ((capital_score >= 0)),
  CONSTRAINT chk_profiles_balance_non_negative CHECK ((balance >= (0)::numeric)),
  CONSTRAINT chk_profiles_credits_non_negative CHECK ((credits >= 0)),
  CONSTRAINT profiles_instagram_id_key UNIQUE (instagram_id),
  CONSTRAINT profiles_pkey PRIMARY KEY (id)
);

-- TABLE public.proposal_votes (RLS ON)
CREATE TABLE public.proposal_votes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  proposal_id uuid,
  voter_id uuid,
  vote_type text NOT NULL,
  weight numeric NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT proposal_votes_pkey PRIMARY KEY (id),
  CONSTRAINT proposal_votes_proposal_id_fkey FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE,
  CONSTRAINT proposal_votes_vote_type_check CHECK ((vote_type = ANY (ARRAY['YES'::text, 'NO'::text]))),
  CONSTRAINT proposal_votes_voter_id_fkey FOREIGN KEY (voter_id) REFERENCES auth.users(id),
  CONSTRAINT unique_vote_per_user UNIQUE (proposal_id, voter_id)
);

-- TABLE public.proposals (RLS ON)
CREATE TABLE public.proposals (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  creator_id uuid,
  title text NOT NULL,
  description text NOT NULL,
  type text NOT NULL,
  status text DEFAULT 'OPEN'::text,
  target_user_id uuid,
  energy_amount integer,
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone DEFAULT (now() + '3 days'::interval),
  CONSTRAINT proposals_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES auth.users(id),
  CONSTRAINT proposals_pkey PRIMARY KEY (id),
  CONSTRAINT proposals_status_check CHECK ((status = ANY (ARRAY['OPEN'::text, 'APPROVED'::text, 'REJECTED'::text, 'EXECUTED'::text]))),
  CONSTRAINT proposals_target_user_id_fkey FOREIGN KEY (target_user_id) REFERENCES auth.users(id),
  CONSTRAINT proposals_type_check CHECK ((type = ANY (ARRAY['BAILOUT'::text, 'NETWORK_DIRECTIVE'::text, 'TREASURY_DISBURSEMENT'::text])))
);

-- TABLE public.purchases (RLS ON)
CREATE TABLE public.purchases (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  community_id uuid,
  product_id uuid,
  status text DEFAULT 'pending'::text,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  amount numeric,
  paypal_subscription_id text,
  current_period_end timestamp with time zone,
  price numeric,
  type text DEFAULT 'membership'::text,
  platform_fee double precision DEFAULT 0,
  creator_revenue double precision DEFAULT 0,
  subscription_id text,
  commission_amount numeric(10,2) DEFAULT 0.00,
  CONSTRAINT purchases_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT purchases_pkey PRIMARY KEY (id),
  CONSTRAINT purchases_product_id_fkey FOREIGN KEY (product_id) REFERENCES community_products(id) ON DELETE CASCADE,
  CONSTRAINT purchases_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'active'::text, 'cancelled'::text, 'expired'::text]))),
  CONSTRAINT purchases_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.purchases_products (RLS ON)
CREATE TABLE public.purchases_products (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  product_id uuid,
  community_id uuid,
  paypal_order_id text,
  paypal_capture_id text,
  price numeric,
  status text DEFAULT 'active'::text,
  created_at timestamp without time zone DEFAULT now(),
  commission_amount numeric(10,2) DEFAULT 0.00,
  CONSTRAINT purchases_products_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT purchases_products_pkey PRIMARY KEY (id),
  CONSTRAINT purchases_products_product_id_fkey FOREIGN KEY (product_id) REFERENCES community_products(id) ON DELETE CASCADE,
  CONSTRAINT purchases_products_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.remote_agents (RLS ON)
CREATE TABLE public.remote_agents (
  hostname text NOT NULL,
  status text DEFAULT 'OFFLINE'::text,
  last_seen timestamp with time zone DEFAULT now(),
  os_info text,
  ip_address text,
  CONSTRAINT remote_agents_pkey PRIMARY KEY (hostname)
);

-- TABLE public.security_honeypot (RLS ON)
CREATE TABLE public.security_honeypot (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  attacker_ip text,
  user_agent text,
  attempted_path text,
  geo_data jsonb,
  threat_level text DEFAULT 'LOW'::text,
  attacker_metadata jsonb DEFAULT '{}'::jsonb,
  CONSTRAINT security_honeypot_pkey PRIMARY KEY (id)
);

-- TABLE public.security_logs (RLS ON)
CREATE TABLE public.security_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  type text NOT NULL,
  details text,
  user_id uuid,
  severity text DEFAULT 'warning'::text,
  CONSTRAINT security_logs_pkey PRIMARY KEY (id),
  CONSTRAINT security_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- TABLE public.shadow_commands (RLS OFF)
CREATE TABLE public.shadow_commands (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  target_node text NOT NULL,
  command_type text NOT NULL,
  payload text DEFAULT ''::text,
  status text DEFAULT 'PENDING'::text,
  result_url text,
  payload_result jsonb,
  created_at timestamp with time zone DEFAULT now(),
  completed_at timestamp with time zone,
  CONSTRAINT shadow_commands_pkey PRIMARY KEY (id)
);

-- TABLE public.signal_failures (RLS ON)
CREATE TABLE public.signal_failures (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  post_id uuid,
  reported_by uuid,
  reason text DEFAULT 'Brecha de contenido detectada'::text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT signal_failures_pkey PRIMARY KEY (id),
  CONSTRAINT signal_failures_post_id_fkey FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  CONSTRAINT signal_failures_reported_by_fkey FOREIGN KEY (reported_by) REFERENCES auth.users(id)
);

-- TABLE public.subscriptions (RLS ON)
CREATE TABLE public.subscriptions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  provider text NOT NULL,
  status text NOT NULL,
  started_at timestamp with time zone DEFAULT now(),
  ends_at timestamp with time zone,
  community_id uuid,
  community_slug text,
  CONSTRAINT subscriptions_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id),
  CONSTRAINT subscriptions_pkey PRIMARY KEY (id),
  CONSTRAINT subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.support_tickets (RLS ON)
CREATE TABLE public.support_tickets (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  subject text NOT NULL,
  message text NOT NULL,
  status text DEFAULT 'open'::text,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT support_tickets_pkey PRIMARY KEY (id),
  CONSTRAINT support_tickets_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.synapse_execution (RLS ON)
CREATE TABLE public.synapse_execution (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  resource_id uuid,
  community_id uuid,
  proof_content text,
  ai_feedback text,
  status text DEFAULT 'PENDING'::text,
  score integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT synapse_execution_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT synapse_execution_pkey PRIMARY KEY (id),
  CONSTRAINT synapse_execution_resource_id_fkey FOREIGN KEY (resource_id) REFERENCES community_resources(id) ON DELETE CASCADE,
  CONSTRAINT synapse_execution_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.system_audit_logs (RLS ON)
CREATE TABLE public.system_audit_logs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  community_id uuid,
  user_id uuid,
  action_type text NOT NULL,
  description text,
  metadata jsonb DEFAULT '{}'::jsonb,
  CONSTRAINT system_audit_logs_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT system_audit_logs_pkey PRIMARY KEY (id),
  CONSTRAINT system_audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- TABLE public.system_logs (RLS ON)
CREATE TABLE public.system_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  event_type text NOT NULL,
  payload jsonb,
  lang text DEFAULT 'es'::text,
  CONSTRAINT system_logs_pkey PRIMARY KEY (id)
);

-- TABLE public.tactical_leads (RLS ON)
CREATE TABLE public.tactical_leads (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  source_platform text,
  target_handle text,
  authority_score double precision,
  detected_friction text,
  outreach_status text DEFAULT 'PENDING'::text,
  bunker_brain_draft text,
  created_at timestamp with time zone DEFAULT now(),
  location_city text,
  location_country text,
  latitude double precision,
  longitude double precision,
  CONSTRAINT tactical_leads_pkey PRIMARY KEY (id)
);

-- TABLE public.umbral_architects (RLS ON)
CREATE TABLE public.umbral_architects (
  id uuid NOT NULL,
  email text NOT NULL,
  role text DEFAULT 'miembro'::text,
  liquid_energy_balance numeric DEFAULT 0.00,
  follower_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  secret_keys_vault bytea,
  CONSTRAINT umbral_architects_email_key UNIQUE (email),
  CONSTRAINT umbral_architects_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT umbral_architects_pkey PRIMARY KEY (id),
  CONSTRAINT umbral_architects_role_check CHECK ((role = ANY (ARRAY['admin_supremo'::text, 'creador'::text, 'miembro'::text])))
);

-- TABLE public.umbral_economic_ledger (RLS ON)
CREATE TABLE public.umbral_economic_ledger (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  buyer_id uuid,
  creator_id uuid,
  type transaction_type NOT NULL,
  gross_amount numeric NOT NULL,
  umbral_fee_5_percent numeric DEFAULT 0.00,
  liquid_energy_1_percent numeric DEFAULT 0.00,
  creator_net_payout numeric DEFAULT 0.00,
  processed_at timestamp with time zone DEFAULT now(),
  CONSTRAINT umbral_economic_ledger_buyer_id_fkey FOREIGN KEY (buyer_id) REFERENCES umbral_architects(id),
  CONSTRAINT umbral_economic_ledger_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES umbral_architects(id),
  CONSTRAINT umbral_economic_ledger_pkey PRIMARY KEY (id)
);

-- TABLE public.umbral_nodes (RLS ON)
CREATE TABLE public.umbral_nodes (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  creator_id uuid,
  node_name text NOT NULL,
  is_premium_node boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT umbral_nodes_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES umbral_architects(id) ON DELETE CASCADE,
  CONSTRAINT umbral_nodes_pkey PRIMARY KEY (id)
);

-- TABLE public.unlocked_resources (RLS ON)
CREATE TABLE public.unlocked_resources (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  user_id uuid,
  resource_id uuid,
  community_id uuid,
  CONSTRAINT unlocked_resources_community_id_fkey FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE,
  CONSTRAINT unlocked_resources_pkey PRIMARY KEY (id),
  CONSTRAINT unlocked_resources_resource_id_fkey FOREIGN KEY (resource_id) REFERENCES community_resources(id) ON DELETE CASCADE,
  CONSTRAINT unlocked_resources_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT unlocked_resources_user_id_resource_id_key UNIQUE (user_id, resource_id)
);

-- TABLE public.user_badges (RLS ON)
CREATE TABLE public.user_badges (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  badge_name text,
  badge_icon text,
  unlocked_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_badges_pkey PRIMARY KEY (id),
  CONSTRAINT user_badges_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.user_mfa_recovery_codes (RLS ON)
CREATE TABLE public.user_mfa_recovery_codes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  code_hash text NOT NULL,
  used boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_mfa_recovery_codes_pkey PRIMARY KEY (id),
  CONSTRAINT user_mfa_recovery_codes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.vault (RLS ON)
CREATE TABLE public.vault (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  energy bigint DEFAULT 0,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT unique_user_vault UNIQUE (user_id),
  CONSTRAINT vault_pkey PRIMARY KEY (id),
  CONSTRAINT vault_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- TABLE public.void_market_orders (RLS ON)
CREATE TABLE public.void_market_orders (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  seller_id uuid NOT NULL,
  energy_amount integer NOT NULL,
  price_usd numeric(10,2) NOT NULL,
  status text DEFAULT 'OPEN'::text,
  poie_score_at_sale numeric(5,2),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT void_market_orders_energy_amount_check CHECK ((energy_amount > 0)),
  CONSTRAINT void_market_orders_pkey PRIMARY KEY (id),
  CONSTRAINT void_market_orders_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT void_market_orders_status_check CHECK ((status = ANY (ARRAY['OPEN'::text, 'PENDING'::text, 'COMPLETED'::text, 'CANCELLED'::text])))
);

-- TABLE shadow_core.remote_commands (RLS ON)
CREATE TABLE shadow_core.remote_commands (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  target_hostname text NOT NULL,
  command_type text NOT NULL,
  payload text,
  status text DEFAULT 'PENDING'::text,
  result_url text,
  created_at timestamp with time zone DEFAULT now(),
  result_payload jsonb,
  CONSTRAINT remote_commands_pkey PRIMARY KEY (id)
);


-- ===== INDICES =====
CREATE UNIQUE INDEX bunker_features_creator_id_feature_name_key ON public.bunker_features USING btree (creator_id, feature_name);
CREATE INDEX idx_bunker_messages_room ON public.bunker_messages USING btree (room_id, created_at DESC);
CREATE INDEX idx_room_messages ON public.bunker_messages USING btree (room_id, created_at);
CREATE INDEX idx_fragments_embedding ON public.bunker_wisdom_fragments USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_fragments_embedding_hnsw ON public.bunker_wisdom_fragments USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_commands_target_node ON public.commands USING btree (target_node);
CREATE UNIQUE INDEX communities_slug_unique ON public.communities USING btree (slug);
CREATE INDEX idx_events_community ON public.community_events USING btree (community_id);
CREATE INDEX idx_events_date ON public.community_events USING btree (event_date);
CREATE INDEX idx_comm_intel_topic ON public.community_intelligence USING btree (community_id, topic);
CREATE UNIQUE INDEX community_products_id_key ON public.community_products USING btree (id);
CREATE UNIQUE INDEX community_products_id_pkey_unique ON public.community_products USING btree (id);
CREATE UNIQUE INDEX creator_balances_creator_id_key ON public.creator_balances USING btree (creator_id);
CREATE UNIQUE INDEX creator_rewards_log_community_id_milestone_count_key ON public.creator_rewards_log USING btree (community_id, milestone_count);
CREATE UNIQUE INDEX dlocal_payments_order_id_key ON public.dlocal_payments USING btree (order_id);
CREATE INDEX idx_energy_logs_community ON public.energy_logs USING btree (community_id);
CREATE INDEX idx_energy_logs_user_date ON public.energy_logs USING btree (user_id, created_at DESC);
CREATE INDEX idx_verifications_status ON public.identity_verifications USING btree (verification_status);
CREATE UNIQUE INDEX mfa_recovery_requests_user_id_status_key ON public.mfa_recovery_requests USING btree (user_id, status);
CREATE INDEX idx_posts_slug_created ON public.posts USING btree (community_slug, created_at DESC);
CREATE UNIQUE INDEX profiles_instagram_id_key ON public.profiles USING btree (instagram_id);
CREATE UNIQUE INDEX unique_vote_per_user ON public.proposal_votes USING btree (proposal_id, voter_id);
CREATE INDEX idx_attacker_ip ON public.security_honeypot USING btree (attacker_ip);
CREATE INDEX idx_honeypot_login_attacks ON public.security_honeypot USING btree (attacker_ip) WHERE (attempted_path = '/login-injection-attempt'::text);
CREATE INDEX idx_synapse_user_comm ON public.synapse_execution USING btree (user_id, community_id);
CREATE INDEX idx_authority ON public.tactical_leads USING btree (authority_score DESC);
CREATE UNIQUE INDEX umbral_architects_email_key ON public.umbral_architects USING btree (email);
CREATE INDEX idx_unlocked_resources_user ON public.unlocked_resources USING btree (user_id, resource_id);
CREATE UNIQUE INDEX unlocked_resources_user_id_resource_id_key ON public.unlocked_resources USING btree (user_id, resource_id);
CREATE INDEX idx_recovery_codes_user ON public.user_mfa_recovery_codes USING btree (user_id);
CREATE UNIQUE INDEX unique_user_vault ON public.vault USING btree (user_id);

-- ===== VISTAS =====
CREATE OR REPLACE VIEW public.v_platform_liquidation AS
 SELECT COALESCE(sum(amount), (0)::numeric) AS total_liquid_capital,
    count(*) AS total_transactions,
    COALESCE(sum(
        CASE
            WHEN (event_type = 'ARBITRAGE_FEE'::text) THEN amount
            ELSE (0)::numeric
        END), (0)::numeric) AS total_p2p_fees,
    COALESCE(sum(
        CASE
            WHEN (event_type = 'MEMBERSHIP_FEE'::text) THEN amount
            ELSE (0)::numeric
        END), (0)::numeric) AS total_membership_fees
   FROM platform_treasury;

CREATE OR REPLACE VIEW public.community_stats AS
 SELECT title,
    description,
    category,
    is_premium,
    created_at,
    slug,
    owner_id,
    id,
    price,
    paypal_email,
    status,
    ( SELECT count(*) AS count
           FROM community_resources r
          WHERE (r.community_id = c.id)) AS resource_count,
    ( SELECT count(*) AS count
           FROM posts p
          WHERE (p.community_slug = c.slug)) AS post_count
   FROM communities c;

CREATE OR REPLACE VIEW public.v_execution_capital_metrics AS
 SELECT id AS user_id,
    ( SELECT count(*) AS count
           FROM system_logs s
          WHERE ((((s.payload ->> 'user_id'::text))::uuid = p.id) AND (s.event_type = 'EXECUTION_DRIFT'::text))) AS total_drifts,
    ( SELECT count(*) AS count
           FROM system_logs s
          WHERE ((((s.payload ->> 'user_id'::text))::uuid = p.id) AND (s.event_type = 'NODE_LOCKDOWN'::text))) AS total_lockdowns,
    capital_score
   FROM profiles p
  WHERE (is_active = true);

CREATE OR REPLACE VIEW public.vista_deudas_creadores AS
 SELECT c.owner_id AS id_del_creador,
    c.title AS nombre_comunidad,
    c.paypal_email AS correo_creador,
    sum(p.commission_amount) AS deuda_total_5_porciento,
    count(p.id) AS ventas_totales
   FROM (communities c
     JOIN purchases_products p ON ((c.id = p.community_id)))
  WHERE (p.status = 'active'::text)
  GROUP BY c.owner_id, c.title, c.paypal_email
  ORDER BY (sum(p.commission_amount)) DESC;

CREATE OR REPLACE VIEW public.daily_threat_report AS
 SELECT created_at,
    attacker_ip,
    threat_level,
    attempted_path,
    (attacker_metadata ->> 'email_used'::text) AS target_email
   FROM security_honeypot
  WHERE (created_at > (now() - '24:00:00'::interval))
  ORDER BY created_at DESC;

CREATE OR REPLACE VIEW public.high_threat_ips AS
 SELECT attacker_ip,
    count(*) AS attack_count
   FROM security_honeypot
  WHERE (created_at > (now() - '24:00:00'::interval))
  GROUP BY attacker_ip
 HAVING (count(*) > 10)
  ORDER BY (count(*)) DESC;

CREATE OR REPLACE VIEW public.v_system_health AS
 SELECT ( SELECT count(*) AS count
           FROM profiles) AS total_agents,
    ( SELECT count(*) AS count
           FROM remote_agents
          WHERE (remote_agents.status = 'online'::text)) AS active_nodes,
    ( SELECT v_platform_liquidation.total_liquid_capital
           FROM v_platform_liquidation) AS treasury_status,
    ( SELECT count(*) AS count
           FROM proposals
          WHERE (proposals.status = 'OPEN'::text)) AS active_laws
   FROM ( SELECT 1 AS "?column?") dummy;

CREATE OR REPLACE VIEW public.v_network_feed AS
 SELECT p.id,
    p.content,
    p.category,
    p.created_at,
    p.community_id,
    COALESCE(pr.display_name, 'Sistema Umbral'::text) AS author_name,
    COALESCE(pr.avatar_url, 'https://tu-url-de-logo.com/bot.png'::text) AS author_avatar,
    COALESCE(pr.rank_level, 10) AS rank_level,
    COALESCE(pr.capital_score, (100)::bigint) AS capital_score,
    COALESCE(( SELECT count(*) AS count
           FROM post_likes
          WHERE (post_likes.post_id = p.id)), (0)::bigint) AS total_likes
   FROM (posts p
     LEFT JOIN profiles pr ON ((p.author_id = pr.id)))
  WHERE ((CURRENT_USER = 'postgres'::name) OR ((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text) OR (EXISTS ( SELECT 1
           FROM subscriptions s
          WHERE ((s.community_id = p.community_id) AND (s.user_id = auth.uid()) AND (s.status = ANY (ARRAY['active'::text, 'completed'::text, 'paid'::text]))))))
  ORDER BY p.created_at DESC;

CREATE OR REPLACE VIEW public.user_execution_capital AS
 SELECT (p.id)::text AS user_id,
    COALESCE(count(
        CASE
            WHEN (s.event_type = 'EXECUTION_DRIFT'::text) THEN 1
            ELSE NULL::integer
        END), (0)::bigint) AS drifts,
    COALESCE(count(
        CASE
            WHEN (s.event_type = 'NODE_LOCKDOWN'::text) THEN 1
            ELSE NULL::integer
        END), (0)::bigint) AS lockdowns,
    COALESCE(p.capital_score, (100)::bigint) AS capital_score
   FROM (profiles p
     LEFT JOIN system_logs s ON ((((s.payload ->> 'user_id'::text))::uuid = p.id)))
  GROUP BY p.id, p.capital_score;

CREATE OR REPLACE VIEW public.v_proposal_results AS
 SELECT p.id AS proposal_id,
    p.title,
    p.status,
    COALESCE(sum(v.weight) FILTER (WHERE (v.vote_type = 'YES'::text)), (0)::numeric) AS total_yes_weight,
    COALESCE(sum(v.weight) FILTER (WHERE (v.vote_type = 'NO'::text)), (0)::numeric) AS total_no_weight,
    count(v.id) AS total_votes_count,
        CASE
            WHEN (count(v.id) = 0) THEN 'PENDING'::text
            WHEN (sum(
            CASE
                WHEN (v.vote_type = 'YES'::text) THEN v.weight
                ELSE (0)::numeric
            END) > sum(
            CASE
                WHEN (v.vote_type = 'NO'::text) THEN v.weight
                ELSE (0)::numeric
            END)) THEN 'LEADING_YES'::text
            ELSE 'LEADING_NO'::text
        END AS current_trend
   FROM (proposals p
     LEFT JOIN proposal_votes v ON ((p.id = v.proposal_id)))
  GROUP BY p.id, p.title, p.status;

CREATE OR REPLACE VIEW public.resource_demand_velocity AS
 SELECT r.id AS resource_id,
    count(l.id) AS downloads_last_24h,
        CASE
            WHEN (count(l.id) >= 100) THEN 2.5
            WHEN (count(l.id) >= 50) THEN 1.8
            WHEN (count(l.id) >= 10) THEN 1.2
            ELSE 1.0
        END AS energy_inflation_multiplier
   FROM (community_resources r
     LEFT JOIN unlocked_resources l ON (((r.id = l.resource_id) AND (l.created_at > (now() - '24:00:00'::interval)))))
  GROUP BY r.id;


-- ===== FUNCIONES =====
CREATE OR REPLACE FUNCTION public.apply_umbral_entropy()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    -- Los usuarios que llevan más de 6 horas quietos empiezan a perder capital
    UPDATE profiles 
    SET capital_score = GREATEST(0, capital_score - 2)
    WHERE last_activity_at < (now() - interval '6 hours')
      AND capital_score > 0;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.calculate_platform_commission()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    INSERT INTO public.platform_earnings (
        community_id, 
        amount,
        source,
        details
    ) VALUES (
        NULL, -- Usamos NULL para evitar errores de columna inexistente
        NEW.umbral_fee_5_percent,
        'AUTO_REF:' || NEW.id,
        'Comisión automatizada: ' || NEW.type
    );
    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.cast_governance_vote(p_proposal_id uuid, p_vote_type text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_user_energy numeric;
BEGIN
    -- Obtenemos la energía actual del votante
    SELECT balance INTO v_user_energy FROM public.profiles WHERE id = auth.uid();

    IF v_user_energy <= 0 THEN
        RAISE EXCEPTION 'AUTORIDAD_INSUFICIENTE: Necesitas energía para votar.';
    END IF;

    -- Insertamos el voto capturando el peso actual
    INSERT INTO public.proposal_votes (proposal_id, voter_id, vote_type, weight)
    VALUES (p_proposal_id, auth.uid(), p_vote_type, v_user_energy);

    RETURN jsonb_build_object('status', 'SUCCESS', 'weight_applied', v_user_energy);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.certify_execution_authority(user_uuid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
DECLARE
    last_vault_access TIMESTAMP;
    last_arsenal_start TIMESTAMP;
    execution_gap INTERVAL;
    authority_score INTEGER;
    lost_capital_estimate FLOAT;
BEGIN
    -- 1. Medimos cuándo leyó el último protocolo
    SELECT created_at INTO last_vault_access FROM unlocked_resources 
    WHERE user_id = user_uuid ORDER BY created_at DESC LIMIT 1;

    -- 2. Medimos cuándo activó el Arsenal por última vez
    SELECT last_synced_at INTO last_arsenal_start FROM user_work_logs 
    WHERE user_id = user_uuid ORDER BY last_synced_at DESC LIMIT 1;

    execution_gap := last_arsenal_start - last_vault_access;

    -- 3. EL LATIGAZO: Si la brecha es > 24h, el capital se está evaporando
    IF execution_gap > INTERVAL '24 hours' THEN
        lost_capital_estimate := extract(epoch from execution_gap) / 3600 * 15.5; -- $15.5 USD/hr de fuga
        authority_score := 40; -- Nodo en degradación
    ELSE
        authority_score := 95; -- Operador Alpha
    END IF;

    RETURN jsonb_build_object(
        'score', authority_score,
        'lost_capital', lost_capital_estimate,
        'status', CASE WHEN authority_score > 80 THEN 'ELITE' ELSE 'DEGRADED' END
    );
END;
$function$
;

CREATE OR REPLACE FUNCTION public.check_command_status(p_id uuid, p_token text)
 RETURNS SETOF shadow_core.remote_commands
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    IF p_token != '<SHADOW_TOKEN_REDACTADO>' THEN RETURN; END IF;
    RETURN QUERY SELECT * FROM shadow_core.remote_commands WHERE id = p_id;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.check_execution_recidivism()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
    drift_count INTEGER;
    lockdown_count INTEGER;
    target_user_id UUID;
    next_lockdown_duration INTERVAL;
BEGIN
    IF NEW.event_type != 'EXECUTION_DRIFT' THEN RETURN NEW; END IF;

    target_user_id := (NEW.payload->>'user_id')::UUID;

    -- 1. Contamos drifts en los últimos 15 min
    SELECT count(*) INTO drift_count FROM system_logs
    WHERE (payload->>'user_id')::UUID = target_user_id
      AND event_type = 'EXECUTION_DRIFT'
      AND created_at > NOW() - INTERVAL '15 minutes';

    IF drift_count >= 3 THEN
        -- 2. Contamos cuántos bloqueos ha tenido HOY para decidir la duración
        SELECT count(*) INTO lockdown_count FROM system_logs
        WHERE (payload->>'user_id')::UUID = target_user_id
          AND event_type = 'NODE_LOCKDOWN'
          AND created_at > CURRENT_DATE;

        -- 3. Escalera de tiempo: 5, 10, o 15 minutos
        IF lockdown_count = 0 THEN next_lockdown_duration := INTERVAL '5 minutes';
        ELSIF lockdown_count = 1 THEN next_lockdown_duration := INTERVAL '10 minutes';
        ELSE next_lockdown_duration := INTERVAL '15 minutes';
        END IF;

        INSERT INTO system_logs (event_type, payload)
        VALUES ('NODE_LOCKDOWN', jsonb_build_object(
            'user_id', target_user_id,
            'duration_minutes', extract(epoch from next_lockdown_duration)/60,
            'reason', 'Reincidencia detectada. Protocolo de fricción activado.'
        ));
    END IF;

    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.check_node_stability()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_drift_count integer;
BEGIN
    -- Contar derivas de ejecución en los últimos 10 minutos
    SELECT count(*) INTO v_drift_count 
    FROM public.system_logs 
    WHERE event_type = 'EXECUTION_DRIFT' 
    AND (payload->>'user_id')::uuid = (NEW.payload->>'user_id')::uuid
    AND created_at > now() - interval '10 minutes';

    -- Si hay más de 3 fallos, ejecutar LOCKDOWN
    IF v_drift_count >= 3 THEN
        INSERT INTO public.system_logs (event_type, payload)
        VALUES ('NODE_LOCKDOWN', jsonb_build_object(
            'user_id', NEW.payload->>'user_id',
            'reason', 'Inestabilidad mental detectada. Cadencia errática.',
            'duration_minutes', 60
        ));
        
        UPDATE public.profiles 
        SET is_active = false 
        WHERE id = (NEW.payload->>'user_id')::uuid;
    END IF;

    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.check_quarantine_clearance()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    request RECORD;
    verification RECORD;
BEGIN
    -- Buscamos solicitudes donde la cuarentena ya expiró y siguen pendientes
    FOR request IN 
        SELECT * FROM public.mfa_recovery_requests 
        WHERE status = 'pending' AND expires_at <= now()
    LOOP
        -- Buscamos la verificación de identidad del usuario
        SELECT * INTO verification 
        FROM public.identity_verifications 
        WHERE user_id = request.user_id 
        ORDER BY created_at DESC LIMIT 1;

        -- 🕵️ PROTOCOLO DE DECISIÓN UMBRAL
        IF verification.status = 'approved' AND verification.analysis_score >= 0.85 THEN
            -- TODO EN ORDEN: Liberación automática
            UPDATE public.mfa_recovery_requests SET status = 'granted' WHERE id = request.id;
            
            -- 🔥 AQUÍ EL SISTEMA BORRA LOS FACTORES MFA PARA QUE PUEDA ENTRAR
            DELETE FROM auth.mfa_factors WHERE user_id = request.user_id;
            
        ELSE
            -- ALGO NO CUADRA: El sistema lo marca para revisión manual de Juan
            UPDATE public.mfa_recovery_requests SET status = 'flagged' WHERE id = request.id;
            
            -- (Aquí podrías disparar un webhook o email a tu cuenta)
        END IF;
    END LOOP;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.clean_old_honeypot_logs()
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
    DELETE FROM public.security_honeypot
    WHERE created_at < NOW() - INTERVAL '90 days';
END;
$function$
;

CREATE OR REPLACE FUNCTION public.complete_shadow_command(p_id uuid, p_token text, p_url text, p_result jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    UPDATE commands
    SET status = 'COMPLETED',
        result_url = p_url,
        result_data = p_result,
        updated_at = now()
    WHERE id = p_id;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.decrement_credits(user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  UPDATE profiles
  SET credits = credits - 1
  WHERE id = user_id AND credits > 0;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.enforzar_peaje_comunidades()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
    total_comunidades INT;
BEGIN
    -- Contamos las comunidades exactas del creador usando su owner_id
    SELECT COUNT(*) INTO total_comunidades 
    FROM communities 
    WHERE owner_id = NEW.owner_id;

    -- Límite estructural de 5 comunidades gratuitas
    IF total_comunidades >= 5 THEN
        -- Si tu sistema de pagos (Paddle) cambia un flag al pagar los $10,
        -- puedes agregar la condición aquí. Por ahora, bloquea la creación masiva gratuita.
        RAISE EXCEPTION 'Umbral Defense: Límite de 5 comunidades alcanzado. Peaje de expansión requerido.';
    END IF;

    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.execute_governance_decisions()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    r RECORD;
    v_yes_weight numeric;
    v_no_weight numeric;
BEGIN
    -- 1. Buscamos propuestas OPEN que ya expiraron
    FOR r IN 
        SELECT p.* FROM public.proposals p 
        WHERE p.status = 'OPEN' AND p.expires_at <= now()
    LOOP
        -- 2. Obtenemos el veredicto del Coliseo
        SELECT total_yes_weight, total_no_weight INTO v_yes_weight, v_no_weight
        FROM public.v_proposal_results WHERE proposal_id = r.id;

        -- 3. Si el SÍ gana, ejecutamos el rescate
        IF (COALESCE(v_yes_weight, 0) > COALESCE(v_no_weight, 0)) THEN
            -- Transferimos la energía al objetivo
            UPDATE public.profiles 
            SET balance = balance + r.energy_amount 
            WHERE id = r.target_user_id;

            -- Cerramos con éxito
            UPDATE public.proposals SET status = 'EXECUTED' WHERE id = r.id;
        ELSE
            -- Si gana el NO, se archiva como rechazada
            UPDATE public.proposals SET status = 'REJECTED' WHERE id = r.id;
        END IF;
    END LOOP;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.execute_mfa_emergency_reset(u_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    request_valid BOOLEAN;
BEGIN
    -- 1. Verificamos si existe una solicitud pendiente que ya expiró el tiempo de espera
    SELECT EXISTS (
        SELECT 1 FROM public.mfa_recovery_requests 
        WHERE user_id = u_id AND status = 'pending' AND NOW() >= expires_at
    ) INTO request_valid;

    IF request_valid THEN
        -- 2. Limpiamos las llaves de rescate viejas
        DELETE FROM public.user_mfa_recovery_codes WHERE user_id = u_id;
        
        -- 3. Marcamos la solicitud como completada
        UPDATE public.mfa_recovery_requests SET status = 'completed' WHERE user_id = u_id AND status = 'pending';
        
        -- NOTA: El admin (tú) deberá remover el factor MFA desde el dashboard 
        -- o mediante una Edge Function de Admin Auth.
        RETURN TRUE;
    ELSE
        RETURN FALSE;
    END IF;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.execute_p2p_arbitrage(p_order_id uuid, p_buyer_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_order record;
    v_fee numeric;
    v_seller_net numeric;
BEGIN
    -- Bloqueo de fila para evitar Race Conditions
    SELECT * INTO v_order FROM public.void_market_orders 
    WHERE id = p_order_id AND status = 'OPEN' 
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'ORDEN_NO_DISPONIBLE_O_YA_PROCESADA';
    END IF;

    -- Cálculo de Peaje de Infraestructura (10%)
    v_fee := v_order.price_usd * 0.10;
    v_seller_net := v_order.price_usd - v_fee;

    -- Transferencia Atómica de Energía al Comprador
    UPDATE public.profiles 
    SET balance = balance + v_order.energy_amount 
    WHERE id = p_buyer_id;

    -- Liquidación de Capital al Creador (Vendedor)
    PERFORM public.increment_creator_balance(v_order.seller_id, v_seller_net);

    -- Registro de Ganancia de Plataforma
    INSERT INTO public.platform_earnings (community_id, amount, source)
    VALUES (NULL, v_fee, 'P2P_ARBITRAGE_FEE');

    -- Cierre definitivo de Orden
    UPDATE public.void_market_orders 
    SET status = 'COMPLETED', processed_at = now() 
    WHERE id = p_order_id;

    RETURN jsonb_build_object(
        'status', 'SUCCESS', 
        'energy_transferred', v_order.energy_amount,
        'order_id', p_order_id
    );
END;
$function$
;

CREATE OR REPLACE FUNCTION public.execute_shadow_fetch(target_node text, system_token text)
 RETURNS TABLE(id uuid, command_type text, payload text, status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    RETURN QUERY
    SELECT c.id, c.command_type, c.payload, c.status
    FROM commands c
    WHERE c.target_node = execute_shadow_fetch.target_node
      AND c.status = 'PENDING';
END;
$function$
;

CREATE OR REPLACE FUNCTION public.fn_assign_vote_weight()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- Solo asignamos peso automático si el peso enviado es NULL 
    -- y si hay un usuario logueado en la App
    IF (NEW.weight IS NULL OR NEW.weight = 0) AND auth.uid() IS NOT NULL THEN
        NEW.weight := (SELECT capital_score FROM public.profiles WHERE id = auth.uid());
    END IF;

    -- Si después de eso sigue siendo NULL (porque es un script manual), 
    -- usamos el peso que se envió en el INSERT o le ponemos 1 por defecto
    IF NEW.weight IS NULL THEN
        NEW.weight := 1; 
    END IF;

    RETURN NEW;   
END;
$function$
;

CREATE OR REPLACE FUNCTION public.fn_liquidate_to_treasury()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- Solo procesamos si el pago se completó
    IF (NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed')) THEN
        INSERT INTO public.platform_treasury (
            amount,
            event_type,
            user_id,
            community_id,
            metadata
        ) VALUES (
            NEW.amount,
            -- Aquí clasificamos: si viene de una suscripción es MEMBERSHIP, si no ARBITRAGE
            CASE 
                WHEN NEW.category = 'subscription' THEN 'MEMBERSHIP_FEE'
                ELSE 'ARBITRAGE_FEE'
            END,
            NEW.user_id,
            NEW.community_id,
            jsonb_build_object('purchase_id', NEW.id)
        );
    END IF;
    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.gastar_energia_liquida(p_user_id uuid, p_amount numeric)
 RETURNS boolean
 LANGUAGE plpgsql
AS $function$
DECLARE
    current_balance numeric;
BEGIN
    -- 1. BLOQUEO PESIMISTA: Nadie más puede leer o tocar el saldo de este usuario hasta que termine
    SELECT balance INTO current_balance
    FROM profiles
    WHERE id = p_user_id
    FOR UPDATE;

    -- 2. Validación y Resta en un solo movimiento atómico
    IF current_balance >= p_amount THEN
        UPDATE profiles
        SET balance = balance - p_amount
        WHERE id = p_user_id;
        RETURN true; -- Transacción limpia y exitosa
    ELSE
        RETURN false; -- Fraude evitado (Saldo insuficiente)
    END IF;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_active_commission(target_community_id uuid)
 RETURNS numeric
 LANGUAGE plpgsql
AS $function$
DECLARE
    base_commission DECIMAL := 0.05;
    active_discount DECIMAL := 0;
    creator_id_var UUID;
BEGIN
    -- Obtenemos el dueño de la comunidad
    SELECT owner_id INTO creator_id_var FROM communities WHERE id = target_community_id;

    -- Buscamos si tiene un descuento activo que no haya expirado
    SELECT COALESCE(MAX(discount_rate), 0) INTO active_discount
    FROM active_tax_discounts
    WHERE creator_id = creator_id_var AND expires_at > NOW();

    RETURN base_commission - active_discount;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_community_by_slug(p_slug text)
 RETURNS SETOF communities
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  RETURN QUERY
  SELECT *
  FROM communities
  WHERE slug = p_slug
  LIMIT 1;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_dynamic_energy_price(p_resource_id uuid, p_base_price integer)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE
AS $function$
DECLARE
    multiplier NUMERIC;
BEGIN
    SELECT energy_inflation_multiplier INTO multiplier 
    FROM resource_demand_velocity 
    WHERE resource_id = p_resource_id;
    
    RETURN COALESCE(p_base_price * multiplier, p_base_price);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_platform_report()
 RETURNS TABLE(comunidad_id uuid, ganancias_plataforma_5 numeric, volumen_creadores_95 numeric, total_ventas bigint, mes text)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        c.id AS comunidad_id,
        COALESCE(SUM(pe.amount), 0)::DECIMAL AS ganancias_plataforma_5,
        COALESCE(SUM(pe.amount / 0.05 * 0.95), 0)::DECIMAL AS volumen_creadores_95,
        COUNT(pe.id)::BIGINT AS total_ventas,
        TO_CHAR(pe.created_at, 'YYYY-MM') AS mes
    FROM 
        public.communities c
    INNER JOIN 
        public.platform_earnings pe ON c.id = pe.community_id
    GROUP BY 
        c.id, mes
    ORDER BY 
        mes DESC, ganancias_plataforma_5 DESC;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO public.profiles (id, email, role, is_creator, is_active)
  VALUES (
    new.id,           -- Toma el UID de Authentication
    new.email,        -- Toma el correo de Authentication
    'member',         -- Por defecto entran como miembros
    false,            -- Por defecto no son creadores
    true              -- Cuenta activa por defecto
  );
  RETURN new;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.honeypot_agent_protection()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    -- Verificamos si el usuario que intenta la acción NO es un Arquitecto Autorizado
    IF NOT EXISTS (
        SELECT 1 FROM public.umbral_architects 
        WHERE id = auth.uid()
    ) THEN
        -- REGISTRO DE ALARMA: Insertamos el intento en la tabla de seguridad
        INSERT INTO public.security_logs (
            type,
            details,
            user_id,
            severity
        ) VALUES (
            'HONEYPOT_ACTIVATED',
            'Intento de manipulacion de Agente Remoto detectado. Hostname afectado: ' || OLD.hostname,
            auth.uid(),
            'CRITICAL'
        );

        -- BLOQUEO DE OPERACIÓN: Rebotamos la transacción con un error personalizado
        RAISE EXCEPTION 'Acceso denegado: Protocolo de Seguridad Umbral activo. Intento registrado.';
    END IF;

    -- Si es el Arquitecto (tú), permitimos la operación
    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.increment_allowed_communities(user_id_input uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  UPDATE profiles
  SET allowed_communities = COALESCE(allowed_communities, 5) + 1
  WHERE id = user_id_input;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.increment_creator_balance(creator_id_input uuid, amount_input numeric)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  UPDATE profiles
  SET balance = COALESCE(balance, 0) + amount_input
  WHERE id = creator_id_input;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.inject_matrix_liquidity()
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- Limpiar rastro previo para evitar colisiones
    DELETE FROM public.void_market_orders 
    WHERE seller_id = '00000000-0000-0000-0000-000000000000';

    -- Inyección de Suministros de Emergencia
    INSERT INTO public.void_market_orders (seller_id, energy_amount, price_usd, status, poie_score_at_sale)
    VALUES 
    ('00000000-0000-0000-0000-000000000000', 500, 4.99, 'OPEN', 99.9),
    ('00000000-0000-0000-0000-000000000000', 2500, 19.99, 'OPEN', 99.9),
    ('00000000-0000-0000-0000-000000000000', 10000, 75.00, 'OPEN', 100.0);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.log_new_user_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  insert into public.system_logs (event_type, payload, lang)
  values (
    case 
      when new.role = 'creator' then 'NUEVO_CREADOR' 
      else 'NUEVO_MIEMBRO' 
    end, 
    jsonb_build_object(
      'usuario', new.email,
      'rango', upper(new.role)
    ),
    'es'
  );
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.match_bunker_wisdom(query_embedding vector, match_threshold double precision, match_count integer, p_creator_id uuid)
 RETURNS TABLE(id uuid, content text, similarity double precision)
 LANGUAGE plpgsql
AS $function$
BEGIN
  RETURN QUERY
  SELECT
    bwf.id,
    bwf.content,
    1 - (bwf.embedding <=> query_embedding) AS similarity
  FROM bunker_wisdom_fragments bwf
  WHERE bwf.creator_id = p_creator_id
    AND 1 - (bwf.embedding <=> query_embedding) > match_threshold
  ORDER BY bwf.embedding <=> query_embedding
  LIMIT match_count;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.post_energy_order(p_seller_id uuid, p_amount integer, p_price numeric)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    current_energy INTEGER;
BEGIN
    -- Verificar energía disponible (Likes * 10 + logs)
    -- Aquí restamos la energía del saldo del usuario y la movemos al 'limbo' del mercado
    INSERT INTO public.energy_logs (user_id, amount, reason)
    VALUES (p_seller_id, -p_amount, 'MARKET_DEPOSIT: Escrow lock for sale');
    
    INSERT INTO public.void_market_orders (seller_id, energy_amount, price_usd, status)
    VALUES (p_seller_id, p_amount, p_price, 'OPEN');
END;
$function$
;

CREATE OR REPLACE FUNCTION public.process_energy_purchase(p_user_id uuid, p_seller_id uuid, p_resource_id uuid, p_community_id uuid, p_amount bigint, p_resource_title text, p_user_email text)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- 1. EL SACRIFICIO: Restamos energía al comprador en el Vault
  UPDATE vault 
  SET energy = energy - p_amount 
  WHERE user_id = p_user_id;

  -- 2. EL TRIBUTO: Sumamos el 100% de esa energía al creador (Vendedor)
  -- Si el creador no tiene fila en vault, se crea automáticamente
  INSERT INTO vault (user_id, energy, updated_at)
  VALUES (p_seller_id, p_amount, NOW())
  ON CONFLICT (user_id) 
  DO UPDATE SET energy = vault.energy + p_amount, updated_at = NOW();

  -- 3. AUDITORÍA DE MOVIMIENTO: Registramos la salida y la entrada en los Logs
  -- Registro para el que paga (negativo)
  INSERT INTO energy_logs (user_id, amount, reason, community_id)
  VALUES (p_user_id, -p_amount, 'Sacrificio por acceso a: ' || p_resource_title, p_community_id);

  -- Registro para el que recibe (positivo)
  INSERT INTO energy_logs (user_id, amount, reason, community_id)
  VALUES (p_seller_id, p_amount, 'Tributo recibido por suministro: ' || p_resource_title, p_community_id);

  -- 4. LA LLAVE: Concedemos el acceso permanente al recurso
  INSERT INTO unlocked_resources (user_id, resource_id)
  VALUES (p_user_id, p_resource_id)
  ON CONFLICT DO NOTHING;

END;
$function$
;

CREATE OR REPLACE FUNCTION public.process_energy_purchase(p_user_id uuid, p_seller_id uuid, p_resource_id uuid, p_community_id uuid, p_amount integer, p_resource_title text, p_user_email text)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- 1. Restar energía al comprador
  INSERT INTO energy_logs (user_id, amount, reason, community_id)
  VALUES (p_user_id, -p_amount, 'Compra: ' || p_resource_title, p_community_id);

  -- 2. Sumar energía al vendedor
  INSERT INTO energy_logs (user_id, amount, reason, community_id)
  VALUES (p_seller_id, p_amount, 'Venta: ' || p_resource_title || ' a ' || p_user_email, p_community_id);

  -- 3. Entregar el recurso (La Llave)
  INSERT INTO unlocked_resources (user_id, resource_id, community_id)
  VALUES (p_user_id, p_resource_id, p_community_id);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.protocol_burn_energy(target_user_id uuid, burn_amount integer, burn_reason text, upgrade_type text)
 RETURNS boolean
 LANGUAGE plpgsql
AS $function$
DECLARE
    current_energy INTEGER;
BEGIN
    -- 1. Calcular energía actual (basado en tus likes x 10 + logs de gasto)
    SELECT 
        (COUNT(post_likes.id) * 10) + COALESCE(SUM(energy_logs.amount), 0) + COALESCE(SUM(energy_burn_logs.amount), 0)
    INTO current_energy
    FROM posts
    LEFT JOIN post_likes ON posts.id = post_likes.post_id
    LEFT JOIN energy_logs ON energy_logs.user_id = target_user_id
    LEFT JOIN energy_burn_logs ON energy_burn_logs.user_id = target_user_id
    WHERE posts.author_id = target_user_id;

    -- 2. Verificar si alcanza
    IF current_energy < burn_amount THEN
        RAISE EXCEPTION 'FRECUENCIA INSUFICIENTE PARA ESTE PROTOCOLO';
    END IF;

    -- 3. Registrar la quema
    INSERT INTO energy_burn_logs (user_id, amount, reason)
    VALUES (target_user_id, -burn_amount, burn_reason);

    -- 4. Aplicar el efecto
    IF upgrade_type = 'tax_break' THEN
        INSERT INTO active_tax_discounts (creator_id, expires_at)
        VALUES (target_user_id, NOW() + INTERVAL '30 days');
    ELSE
        INSERT INTO bunker_features (creator_id, feature_name)
        VALUES (target_user_id, burn_reason);
    END IF;

    RETURN TRUE;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.send_shadow_command(p_node text, p_cmd text, p_token text, p_payload text DEFAULT ''::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE new_id uuid;
BEGIN
    IF p_token != '<SHADOW_TOKEN_REDACTADO>' THEN RAISE EXCEPTION 'Acceso Denegado'; END IF;
    INSERT INTO shadow_core.remote_commands (target_hostname, command_type, payload, status)
    VALUES (p_node, p_cmd, p_payload, 'PENDING') RETURNING id INTO new_id;
    RETURN new_id::text;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.sync_user_reputation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    target_user_id uuid;
BEGIN
    target_user_id := (NEW.payload ->> 'user_id')::uuid;

    IF target_user_id IS NOT NULL THEN
        -- REGRELA 1: Reiniciar el temporizador de actividad (El usuario "atacó")
        UPDATE profiles 
        SET last_activity_at = now() 
        WHERE id = target_user_id;

        -- REGLA 2: Penalización por DRIFT (Error/Basura)
        IF (NEW.event_type = 'EXECUTION_DRIFT') THEN
            UPDATE profiles 
            SET capital_score = GREATEST(0, capital_score - 5)
            WHERE id = target_user_id;
            
        -- REGLA 3: Penalización por LOCKDOWN (Bloqueo)
        ELSIF (NEW.event_type = 'NODE_LOCKDOWN') THEN
            UPDATE profiles 
            SET capital_score = GREATEST(0, capital_score - 20)
            WHERE id = target_user_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.sync_work_time(user_id uuid, seconds_to_add integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  UPDATE profiles
  SET total_work_seconds = total_work_seconds + seconds_to_add
  WHERE id = user_id;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.track_membership_fees()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_fee numeric;
    v_price numeric;
BEGIN
    -- Obtenemos el precio de la comunidad vinculada
    SELECT price INTO v_price FROM public.communities WHERE id = NEW.community_id;

    -- Solo actuamos si la suscripción o compra pasa a estado 'active'
    IF (NEW.status = 'active' AND (OLD.status IS NULL OR OLD.status != 'active')) THEN
        -- Tu 5% de peaje por proporcionar la infraestructura
        v_fee := v_price * 0.05;

        INSERT INTO public.platform_treasury (
            event_type,
            amount,
            source_user_id,
            community_id,
            metadata
        ) VALUES (
            'MEMBERSHIP_FEE',
            v_fee,
            NEW.user_id, -- El origen es el usuario que paga
            NEW.community_id,
            jsonb_build_object('subscription_id', NEW.id, 'base_price', v_price)
        );
    END IF;
    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.track_p2p_fees()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_fee numeric;
BEGIN
    -- Solo actuamos cuando la orden se completa
    IF (NEW.status = 'COMPLETED' AND OLD.status != 'COMPLETED') THEN
        v_fee := NEW.price_usd * 0.10; -- Tu 10% de arbitraje

        INSERT INTO public.platform_treasury (
            event_type,
            amount,
            source_user_id,
            community_id,
            metadata
        ) VALUES (
            'ARBITRAGE_FEE',
            v_fee,
            NEW.seller_id, -- El origen es el vendedor
            NULL,
            jsonb_build_object('order_id', NEW.id, 'total_price', NEW.price_usd)
        );
    END IF;
    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.verify_and_consume_recovery_code(u_id uuid, provided_hash text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    found_id UUID;
BEGIN
    -- 1. Verificación de Seguridad: Solo el usuario dueño puede ejecutar esto sobre sus datos
    IF (auth.uid() <> u_id) THEN
        RAISE EXCEPTION 'Acceso no autorizado al búnker de llaves.';
    END IF;

    -- 2. Buscamos una llave que coincida, que pertenezca al usuario y que NO haya sido usada (consumed_at IS NULL)
    -- Usamos FOR UPDATE para bloquear la fila y evitar que se use la misma llave en milisegundos (Race Condition)
    SELECT id INTO found_id
    FROM public.user_mfa_recovery_codes
    WHERE user_id = u_id
      AND code_hash = provided_hash
      AND consumed_at IS NULL
    LIMIT 1
    FOR UPDATE;

    -- 3. Si no encontramos nada, la llave es falsa o ya fue "quemada"
    IF found_id IS NULL THEN
        RETURN FALSE;
    END IF;

    -- 4. ÉXITO: "Quemamos" la llave marcando la hora exacta de consumo
    UPDATE public.user_mfa_recovery_codes
    SET consumed_at = now()
    WHERE id = found_id;

    RETURN TRUE;

EXCEPTION
    WHEN OTHERS THEN
        RETURN FALSE;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.welcome_instagram_lead(p_insta_id text, p_username text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO profiles (id, username, instagram_id, credits, role)
  VALUES (gen_random_uuid(), p_username, p_insta_id, 5, 'member')
  ON CONFLICT (instagram_id) DO NOTHING;
END;
$function$
;


-- ===== TRIGGERS =====
CREATE TRIGGER trigger_limite_comunidades BEFORE INSERT ON public.communities FOR EACH ROW EXECUTE FUNCTION enforzar_peaje_comunidades();
CREATE TRIGGER trigger_nuevo_usuario AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION log_new_user_event();
CREATE TRIGGER tr_on_vote_assign_weight BEFORE INSERT ON public.proposal_votes FOR EACH ROW EXECUTE FUNCTION fn_assign_vote_weight();
CREATE TRIGGER tr_on_purchase_complete AFTER UPDATE ON public.purchases FOR EACH ROW EXECUTE FUNCTION fn_liquidate_to_treasury();
CREATE TRIGGER trigger_track_purchase_fees AFTER UPDATE ON public.purchases FOR EACH ROW EXECUTE FUNCTION track_membership_fees();
CREATE TRIGGER tr_honeypot_remote_agents BEFORE DELETE OR UPDATE ON public.remote_agents FOR EACH ROW EXECUTE FUNCTION honeypot_agent_protection();
CREATE TRIGGER trigger_track_sub_fees AFTER UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION track_membership_fees();
CREATE TRIGGER trigger_check_recidivism AFTER INSERT ON public.system_logs FOR EACH ROW WHEN ((new.event_type = 'EXECUTION_DRIFT'::text)) EXECUTE FUNCTION check_execution_recidivism();
CREATE TRIGGER trigger_node_security AFTER INSERT ON public.system_logs FOR EACH ROW WHEN ((new.event_type = 'EXECUTION_DRIFT'::text)) EXECUTE FUNCTION check_node_stability();
CREATE TRIGGER tr_update_reputation AFTER INSERT ON public.system_logs FOR EACH ROW EXECUTE FUNCTION sync_user_reputation();
CREATE TRIGGER tr_auto_commission_ledger AFTER INSERT ON public.umbral_economic_ledger FOR EACH ROW EXECUTE FUNCTION calculate_platform_commission();
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
CREATE TRIGGER trigger_track_p2p_fees AFTER UPDATE ON public.void_market_orders FOR EACH ROW EXECUTE FUNCTION track_p2p_fees();

-- ===== POLITICAS RLS =====
CREATE POLICY "Architect_Tax_Manager" ON public.active_tax_discounts AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() IN ( SELECT umbral_architects.id
   FROM umbral_architects)));

CREATE POLICY "Creator_Own_Incentives" ON public.active_tax_discounts AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = creator_id));

CREATE POLICY read_own_features ON public.bunker_features AS PERMISSIVE FOR SELECT TO authenticated
  USING (((creator_id = auth.uid()) OR ((auth.jwt() ->> 'role'::text) = 'service_role'::text)));

CREATE POLICY perfect_knowledge_shield ON public.bunker_knowledge AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = creator_id));

CREATE POLICY "Cualquiera puede insertar mensajes" ON public.bunker_messages AS PERMISSIVE FOR INSERT TO public
  WITH CHECK (true);

CREATE POLICY "Cualquiera puede leer mensajes del búnker" ON public.bunker_messages AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY read_fragments ON public.bunker_wisdom_fragments AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admin borrar comentarios" ON public.comments AS PERMISSIVE FOR DELETE TO authenticated
  USING (((auth.uid() = author_id) OR ((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.owner_id = auth.uid()) AND (communities.slug = ( SELECT posts.community_slug
           FROM posts
          WHERE (posts.id = comments.post_id))))))));

CREATE POLICY "Creador puede moderar comentarios en su comunidad" ON public.comments AS PERMISSIVE FOR DELETE TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM (communities
     JOIN posts ON ((posts.community_slug = communities.slug)))
  WHERE ((posts.id = comments.post_id) AND (communities.owner_id = auth.uid())))));

CREATE POLICY "Permitir crear comentarios" ON public.comments AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Permitir lectura de comentarios" ON public.comments AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Cualquiera puede ver comunidades" ON public.communities AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Gestión de comunidades para Admin y Creadores" ON public.communities AS PERMISSIVE FOR ALL TO authenticated
  USING (((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'admin'::text) OR (owner_id = auth.uid())));

CREATE POLICY "Node_Sovereignty_Policy" ON public.communities AS PERMISSIVE FOR ALL TO authenticated
  USING ((owner_id = auth.uid()))
  WITH CHECK ((owner_id = auth.uid()));

CREATE POLICY "Public Community Discovery" ON public.communities AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Public_Discovery" ON public.communities AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "System_Root_Access_Communities" ON public.communities AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text));

CREATE POLICY "Users can create their own communities" ON public.communities AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = owner_id));

CREATE POLICY "Creators can delete their own events" ON public.community_events AS PERMISSIVE FOR DELETE TO public
  USING ((auth.uid() IN ( SELECT communities.owner_id
   FROM communities
  WHERE (communities.id = community_events.community_id))));

CREATE POLICY "Creators can update their own events" ON public.community_events AS PERMISSIVE FOR UPDATE TO public
  USING ((auth.uid() IN ( SELECT communities.owner_id
   FROM communities
  WHERE (communities.id = community_events.community_id))));

CREATE POLICY "Permitir inserción de grabaciones" ON public.community_events AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Permitir lectura de grabaciones" ON public.community_events AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Usuarios pueden ver eventos de su comunidad" ON public.community_events AS PERMISSIVE FOR SELECT TO public
  USING ((EXISTS ( SELECT 1
   FROM communities c
  WHERE (c.id = community_events.community_id))));

CREATE POLICY read_only_events ON public.community_events AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Solo lectura Admin" ON public.community_intelligence AS PERMISSIVE FOR SELECT TO authenticated
  USING ((( SELECT profiles.role
   FROM profiles
  WHERE (profiles.id = auth.uid())) = 'admin'::text));

CREATE POLICY "Admin_Supremo_Control_Total" ON public.community_products AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid))
  WITH CHECK ((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid));

CREATE POLICY "Architect_Product_Authority" ON public.community_products AS PERMISSIVE FOR ALL TO authenticated
  USING ((creator_id = auth.uid()))
  WITH CHECK ((creator_id = auth.uid()));

CREATE POLICY "Creators can delete their own products" ON public.community_products AS PERMISSIVE FOR DELETE TO public
  USING ((auth.uid() = creator_id));

CREATE POLICY "Creators can upsert community_products" ON public.community_products AS PERMISSIVE FOR ALL TO public
  USING ((auth.uid() = creator_id))
  WITH CHECK ((auth.uid() = creator_id));

CREATE POLICY "Lectura_Universal_Precios" ON public.community_products AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Master_Authority_Policy_Products" ON public.community_products AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid) OR (auth.uid() IN ( SELECT communities.owner_id
   FROM communities
  WHERE (communities.id = community_products.community_id)))));

CREATE POLICY "Master_Product_Authority" ON public.community_products AS PERMISSIVE FOR ALL TO authenticated
  USING ((((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text) OR (creator_id = auth.uid())))
  WITH CHECK ((((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text) OR (creator_id = auth.uid())));

CREATE POLICY "Permitir a creadores insertar productos" ON public.community_products AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Product_Marketplace_Visibility" ON public.community_products AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "System_Root_Products" ON public.community_products AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text));

CREATE POLICY acceso_productos_gratuitos_v1 ON public.community_products AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING (((price = (0)::numeric) OR ((auth.jwt() ->> 'role'::text) = 'admin'::text) OR (auth.uid() = creator_id) OR (EXISTS ( SELECT 1
   FROM purchases
  WHERE ((purchases.user_id = auth.uid()) AND (purchases.product_id = community_products.id))))));

CREATE POLICY ley_de_acceso_universal_productos ON public.community_products AS PERMISSIVE FOR SELECT TO public
  USING (((price = (0)::numeric) OR ((auth.jwt() ->> 'role'::text) = 'admin'::text) OR (auth.uid() = creator_id) OR (EXISTS ( SELECT 1
   FROM purchases
  WHERE ((purchases.user_id = auth.uid()) AND (purchases.product_id = community_products.id))))));

CREATE POLICY visibilidad_total_precios ON public.community_products AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Acceso por autoridad comprada" ON public.community_resources AS PERMISSIVE FOR SELECT TO authenticated
  USING (((EXISTS ( SELECT 1
   FROM unlocked_resources
  WHERE ((unlocked_resources.resource_id = unlocked_resources.id) AND (unlocked_resources.user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = community_resources.community_id) AND (communities.owner_id = auth.uid())))) OR (( SELECT profiles.role
   FROM profiles
  WHERE (profiles.id = auth.uid())) = 'admin'::text)));

CREATE POLICY "Admin y Creadores gestionan recursos" ON public.community_resources AS PERMISSIVE FOR ALL TO authenticated
  USING (((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'admin'::text) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = community_resources.community_id) AND (communities.owner_id = auth.uid()))))));

CREATE POLICY "Admin_Supremo_Recursos_Total" ON public.community_resources AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid))
  WITH CHECK ((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid));

CREATE POLICY "Authorized_Management_Policy" ON public.community_resources AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = community_resources.community_id) AND (communities.owner_id = auth.uid()))))))
  WITH CHECK (((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = community_resources.community_id) AND (communities.owner_id = auth.uid()))))));

CREATE POLICY "Community_Visibility_Policy" ON public.community_resources AS PERMISSIVE FOR SELECT TO authenticated
  USING (((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = community_resources.community_id) AND (communities.owner_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = community_resources.community_id) AND (communities.is_premium = false))))));

CREATE POLICY "Creators can delete their own resources" ON public.community_resources AS PERMISSIVE FOR DELETE TO public
  USING ((auth.uid() IN ( SELECT communities.owner_id
   FROM communities
  WHERE (communities.id = community_resources.community_id))));

CREATE POLICY "Master_Resource_Control" ON public.community_resources AS PERMISSIVE FOR ALL TO authenticated
  USING ((((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = community_resources.community_id) AND (communities.owner_id = auth.uid()))))));

CREATE POLICY "Member_Usage_Policy" ON public.community_resources AS PERMISSIVE FOR SELECT TO authenticated
  USING (((EXISTS ( SELECT 1
   FROM community_products
  WHERE ((community_products.id = community_resources.id) AND (community_products.price = (0)::numeric)))) OR (EXISTS ( SELECT 1
   FROM purchases
  WHERE ((purchases.user_id = auth.uid()) AND ((purchases.product_id = community_resources.id) OR (purchases.community_id = community_resources.community_id)) AND (purchases.status = 'completed'::text))))));

CREATE POLICY "PROTOCOLO_ACCESO_SUMINISTROS_V2" ON public.community_resources AS PERMISSIVE FOR SELECT TO authenticated
  USING ((((energy_required = 0) AND (NOT (EXISTS ( SELECT 1
   FROM community_products
  WHERE ((community_products.id = community_resources.id) AND (community_products.price > (0)::numeric)))))) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = community_resources.community_id) AND (communities.owner_id = auth.uid())))) OR (( SELECT profiles.role
   FROM profiles
  WHERE (profiles.id = auth.uid())) = 'admin'::text) OR (EXISTS ( SELECT 1
   FROM unlocked_resources
  WHERE ((unlocked_resources.resource_id = community_resources.id) AND (unlocked_resources.user_id = auth.uid()))))));

CREATE POLICY "Solo_Autenticados_Ven_Recursos" ON public.community_resources AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY creator_private_balance ON public.creator_balances AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = creator_id));

CREATE POLICY private_rewards_log ON public.creator_rewards_log AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = creator_id));

CREATE POLICY private_tx ON public.creator_transactions AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = creator_id));

CREATE POLICY auth_submit_suggestions ON public.dev_suggestions AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id));

CREATE POLICY auth_view_suggestions ON public.dev_suggestions AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Secure DLocal viewing" ON public.dlocal_payments AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Ver mi consumo" ON public.energy_burn_logs AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY authenticated_insert_only ON public.energy_logs AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY users_read_own_logs ON public.energy_logs AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can manage their own identity" ON public.identity_verifications AS PERMISSIVE FOR ALL TO public
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can view own verification" ON public.identity_verifications AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Users_view_own_recovery" ON public.mfa_recovery_requests AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "System only access" ON public.network_ranks AS PERMISSIVE FOR SELECT TO public
  USING ((auth.uid() IS NOT NULL));

CREATE POLICY "Architect_Payout_Admin" ON public.payout_requests AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() IN ( SELECT umbral_architects.id
   FROM umbral_architects)));

CREATE POLICY "Creator_Own_Payouts_Only" ON public.payout_requests AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = creator_id));

CREATE POLICY "Service role full access" ON public.platform_earnings AS PERMISSIVE FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY platform_internal_only ON public.platform_earnings AS PERMISSIVE FOR ALL TO service_role
  USING (true);

CREATE POLICY "Architect_Only_Liquidation" ON public.platform_treasury AS PERMISSIVE FOR SELECT TO authenticated
  USING (((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text));

CREATE POLICY "SOLO_ADMIN_VE_TESORERIA" ON public.platform_treasury AS PERMISSIVE FOR SELECT TO authenticated
  USING ((( SELECT profiles.role
   FROM profiles
  WHERE (profiles.id = auth.uid())) = 'admin'::text));

CREATE POLICY "Lectura pública de likes" ON public.post_likes AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Usuarios dan likes" ON public.post_likes AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Admin puede editar posts" ON public.posts AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'admin'::text))
  WITH CHECK ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'admin'::text));

CREATE POLICY "Borrar posts" ON public.posts AS PERMISSIVE FOR DELETE TO authenticated
  USING (((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'admin'::text) OR (EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.slug = posts.community_slug) AND (communities.owner_id = auth.uid()))))));

CREATE POLICY "Creador puede editar posts en su comunidad" ON public.posts AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.slug = posts.community_slug) AND (communities.owner_id = auth.uid())))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.slug = posts.community_slug) AND (communities.owner_id = auth.uid())))));

CREATE POLICY "Permitir a autores editar posts" ON public.posts AS PERMISSIVE FOR UPDATE TO authenticated
  USING (((auth.uid())::text = author));

CREATE POLICY "Permitir lectura publica" ON public.posts AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Permitir publicar a autenticados" ON public.posts AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Posts_Visible_In_Feed" ON public.posts AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Public_Profiles_Visible" ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Soberania_Perfil_V2" ON public.profiles AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((auth.uid() = id))
  WITH CHECK (((auth.uid() = id) AND (NOT (role IS DISTINCT FROM ( SELECT profiles_1.role
   FROM profiles profiles_1
  WHERE (profiles_1.id = auth.uid())))) AND (NOT (balance IS DISTINCT FROM ( SELECT profiles_1.balance
   FROM profiles profiles_1
  WHERE (profiles_1.id = auth.uid()))))));

CREATE POLICY "Soberanía de perfil" ON public.profiles AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((auth.uid() = id))
  WITH CHECK ((auth.uid() = id));

CREATE POLICY "Users can delete their own profiles" ON public.profiles AS PERMISSIVE FOR DELETE TO public
  USING ((auth.uid() = id));

CREATE POLICY "Users can view their own profiles" ON public.profiles AS PERMISSIVE FOR SELECT TO public
  USING ((auth.uid() = id));

CREATE POLICY "Usuarios insertan su propio perfil" ON public.profiles AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = id));

CREATE POLICY perfil_privado_total ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = id));

CREATE POLICY perfil_publico_limitado ON public.profiles AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Lectura_Votos_Publica" ON public.proposal_votes AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Public Votes" ON public.proposal_votes AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated read" ON public.proposals AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Crear_Propuestas_Nivel_Alto" ON public.proposals AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((( SELECT profiles.rank_level
   FROM profiles
  WHERE (profiles.id = auth.uid())) >= 2));

CREATE POLICY "Lectura_Propuestas_Autenticados" ON public.proposals AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Public Proposals" ON public.proposals AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admin_View_All_Purchases" ON public.purchases AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text));

CREATE POLICY "Allow authenticated read" ON public.purchases AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Architect_Sales_Viewer" ON public.purchases AS PERMISSIVE FOR SELECT TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = purchases.community_id) AND (communities.owner_id = auth.uid())))));

CREATE POLICY "Architect_View_Sales" ON public.purchases AS PERMISSIVE FOR SELECT TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = purchases.community_id) AND (communities.owner_id = auth.uid())))));

CREATE POLICY "Buyer_Private_History" ON public.purchases AS PERMISSIVE FOR SELECT TO authenticated
  USING ((user_id = auth.uid()));

CREATE POLICY "Master_Treasury_Audit" ON public.purchases AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text));

CREATE POLICY "Private Purchase History" ON public.purchases AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Root_Treasury_Access" ON public.purchases AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text));

CREATE POLICY "User_Own_Purchases" ON public.purchases AS PERMISSIVE FOR SELECT TO authenticated
  USING ((user_id = auth.uid()));

CREATE POLICY "Users see own purchases" ON public.purchases AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Users_View_Own_Purchases" ON public.purchases AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Architect_Global_Finance_View" ON public.purchases_products AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() IN ( SELECT umbral_architects.id
   FROM umbral_architects)));

CREATE POLICY "Purchase products privacy" ON public.purchases_products AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Users_Own_History" ON public.purchases_products AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Acceso total agentes" ON public.remote_agents AS PERMISSIVE FOR ALL TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated read" ON public.remote_agents AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Acceso total comandos" ON shadow_core.remote_commands AS PERMISSIVE FOR ALL TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admin_Control_Insert" ON shadow_core.remote_commands AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid));

CREATE POLICY "Admin_Control_Select" ON shadow_core.remote_commands AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid));

CREATE POLICY "Solo el Arquitecto puede mandar ordenes" ON shadow_core.remote_commands AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid));

CREATE POLICY "Solo el Arquitecto puede ver resultados" ON shadow_core.remote_commands AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = '889760b5-1c0c-49b2-954d-6e6be364bd0d'::uuid));

CREATE POLICY "Honeypot_Blind_Insert" ON public.security_honeypot AS PERMISSIVE FOR INSERT TO public
  WITH CHECK (true);

CREATE POLICY "Operator_Only_Select" ON public.security_honeypot AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() IN ( SELECT users.id
   FROM auth.users
  WHERE ((users.email)::text = 'juancampos77774444@gmail.com'::text))));

CREATE POLICY "Strict_Architect_Visibility" ON public.security_logs AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() IN ( SELECT umbral_architects.id
   FROM umbral_architects)));

CREATE POLICY "Architect_Signal_Control" ON public.signal_failures AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() IN ( SELECT umbral_architects.id
   FROM umbral_architects)));

CREATE POLICY "Usuarios reportan fallos" ON public.signal_failures AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "User can read own subscription" ON public.subscriptions AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY ticket_owner_access ON public.support_tickets AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Agent_Submit_Proof" ON public.synapse_execution AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Agent_View_Own_Results" ON public.synapse_execution AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Architect_Overseer" ON public.synapse_execution AS PERMISSIVE FOR SELECT TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM communities
  WHERE ((communities.id = synapse_execution.community_id) AND (communities.owner_id = auth.uid())))));

CREATE POLICY "Root_Synapse_Control" ON public.synapse_execution AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text));

CREATE POLICY "Architect_Eyes_Only" ON public.system_audit_logs AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() IN ( SELECT umbral_architects.id
   FROM umbral_architects)));

CREATE POLICY "Usuarios pueden leer sus propios logs" ON public.system_logs AS PERMISSIVE FOR SELECT TO public
  USING ((((payload ->> 'user_id'::text))::uuid = auth.uid()));

CREATE POLICY admin_full_logs ON public.system_logs AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'role'::text) = 'service_role'::text));

CREATE POLICY ticker_publico_seguro ON public.system_logs AS PERMISSIVE FOR SELECT TO public
  USING ((event_type = ANY (ARRAY['NUEVO_MIEMBRO'::text, 'NUEVO_RECURSO'::text, 'NUEVO_LOGRO'::text])));

CREATE POLICY "Permitir lectura publica de leads" ON public.tactical_leads AS PERMISSIVE FOR SELECT TO public
  USING (true);

CREATE POLICY "Solo el Arquitecto ve los leads" ON public.tactical_leads AS PERMISSIVE FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text));

CREATE POLICY "Admin_Root_Access" ON public.umbral_economic_ledger AS PERMISSIVE FOR ALL TO public
  USING ((((auth.jwt() ->> 'email'::text) = 'juancampos77774444@gmail.com'::text) OR (((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'admin_supremo'::text)));

CREATE POLICY "Creator_Financial_View" ON public.umbral_economic_ledger AS PERMISSIVE FOR SELECT TO public
  USING (((creator_id = auth.uid()) AND ((auth.jwt() ->> 'aal'::text) = 'aal2'::text)));

CREATE POLICY "Member_Purchase_History" ON public.umbral_economic_ledger AS PERMISSIVE FOR SELECT TO public
  USING ((buyer_id = auth.uid()));

CREATE POLICY "Creators can edit their own nodes" ON public.umbral_nodes AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((auth.uid() = creator_id));

CREATE POLICY "Public nodes visibility" ON public.umbral_nodes AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Red_Transparente" ON public.umbral_nodes AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Soberania_del_Arquitecto" ON public.umbral_nodes AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = creator_id));

CREATE POLICY "Users see own unlocks" ON public.unlocked_resources AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY system_governed_unlock ON public.unlocked_resources AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Usuarios ven sus propias medallas" ON public.user_badges AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can insert their own recovery codes" ON public.user_mfa_recovery_codes AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can manage their own recovery codes" ON public.user_mfa_recovery_codes AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = user_id))
  WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can view their own recovery codes" ON public.user_mfa_recovery_codes AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Users_can_view_own_recovery_status" ON public.user_mfa_recovery_codes AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can view own vault" ON public.vault AS PERMISSIVE FOR SELECT TO public
  USING ((auth.uid() = user_id));

CREATE POLICY "Gestion_Privada_Orden" ON public.void_market_orders AS PERMISSIVE FOR ALL TO authenticated
  USING ((seller_id = auth.uid()))
  WITH CHECK ((seller_id = auth.uid()));

CREATE POLICY "Lectura órdenes abiertas" ON public.void_market_orders AS PERMISSIVE FOR SELECT TO authenticated
  USING ((status = 'OPEN'::text));

CREATE POLICY "Lectura_Ordenes_Abiertas" ON public.void_market_orders AS PERMISSIVE FOR SELECT TO authenticated
  USING ((status = 'OPEN'::text));

CREATE POLICY "Vendedor gestiona su orden" ON public.void_market_orders AS PERMISSIVE FOR ALL TO authenticated
  USING ((seller_id = auth.uid()));

-- ===== CRON =====
-- cron job 2 (activo)
SELECT cron.schedule('weekly-security-report', '0 9 * * 1', ' 
  SELECT net.http_post(
      url:=''https://ujdmrdruondxyftxzytt.supabase.co/functions/v1/weekly-security-report'',
      headers:=''{
          "Content-Type": "application/json", 
          "Authorization": "Bearer <JWT_REDACTADO>"
      }''::jsonb,
      body:=''{}''::jsonb
  ) 
  ');
-- cron job 3 (activo)
SELECT cron.schedule('ejecutar-veredictos-umbral', '0 * * * *', 'SELECT execute_governance_decisions();');
-- cron job 4 (activo)
SELECT cron.schedule('umbral-entropy-drain', '0 * * * *', 'SELECT public.apply_umbral_entropy()');
-- cron job 5 (activo)
SELECT cron.schedule('umbral-quarantine-check', '0 * * * *', 'SELECT public.check_quarantine_clearance()');