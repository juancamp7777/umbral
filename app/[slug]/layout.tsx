import type { Metadata } from "next";
import { getTenant, MASTER_TENANT_ID } from "../lib/tenant";
import { communityBySlug } from "../lib/site";

/**
 * 🏘️ Título y descripción de cada comunidad para buscadores, IA y vistas previas al compartir
 * el enlace (la página es de cliente y no puede declararlos).
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenant();
  const community = await communityBySlug(tenant, slug);
  if (!community) return {};
  const description = community.description.slice(0, 200) || undefined;
  const image = tenant.id === MASTER_TENANT_ID ? "/og-image.png" : tenant.logo_url || undefined;
  return {
    title: community.title,
    description,
    openGraph: { type: "website", title: community.title, description, images: image ? [{ url: image }] : undefined },
    twitter: { card: "summary_large_image", title: community.title, description, images: image ? [image] : undefined },
  };
}

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
