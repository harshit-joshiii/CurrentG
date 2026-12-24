import { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { MapExplorer } from "@/components/MapExplorer";
import { MapRadarLoader } from "@/components/MapRadarLoader";
import { createClient } from "@/lib/supabase/server";
import {
  normalizeCharger,
  type ChargerRecord,
  type MapCharger,
  type MapCurrentUser,
} from "@/lib/types/charger";

export const metadata: Metadata = {
  title: "Find EV Chargers — CurrentG",
  description:
    "Discover verified neighborhood EV chargers on our live dark-mode map and request a charging slot instantly.",
};

function MapPageFallback() {
  return (
    <div className="w-full h-[calc(100dvh-4rem)] bg-[var(--bg)]">
      <MapRadarLoader label="Loading live charger network…" />
    </div>
  );
}

async function MapPageContent() {
  const supabase = await createClient();

  const [userResult, chargersResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("chargers")
      .select(
        "id, host_id, title, address, lat, lng, connector_type, power_kw, price_per_hour, is_available, photo_url, created_at, profiles(full_name)"
      )
      .order("created_at", { ascending: false }),
  ]);

  const user = userResult.data.user;
  let currentUser: MapCurrentUser | null = null;

  if (user) {
    const { data: profileData } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    const profile = profileData as {
      full_name?: string | null;
      role?: string | null;
    } | null;

    const fullName =
      profile?.full_name?.trim() ||
      (typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name.trim()
        : "") ||
      user.email?.split("@")[0] ||
      "EV Driver";

    const role =
      profile?.role ||
      (typeof user.user_metadata?.role === "string"
        ? user.user_metadata.role
        : "driver");

    currentUser = {
      id: user.id,
      email: user.email ?? "",
      fullName,
      role,
    };
  }

  let initialChargers: MapCharger[] = [];
  let loadError: string | null = null;

  if (chargersResult.error) {
    loadError = chargersResult.error.message;
  } else if (chargersResult.data) {
    initialChargers = (chargersResult.data as ChargerRecord[]).map(
      normalizeCharger
    );
  }

  return (
    <MapExplorer
      initialChargers={initialChargers}
      currentUser={currentUser}
      loadError={loadError}
    />
  );
}

export default function MapPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <Navbar />
      <main className="flex-1 w-full">
        <Suspense fallback={<MapPageFallback />}>
          <MapPageContent />
        </Suspense>
      </main>
    </div>
  );
}
