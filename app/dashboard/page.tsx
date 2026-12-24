import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Car, Mail, PlugZap } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SignOutButton } from "@/components/SignOutButton";
import { DashboardControlCenter } from "@/components/DashboardControlCenter";
import type { HostCharger } from "@/components/HostChargersPanel";
import { createClient } from "@/lib/supabase/server";
import {
  fetchUserBookingsWithProfiles,
  type NotificationRecord,
} from "@/lib/types/booking";

type ProfileRow = {
  id: string;
  full_name?: string | null;
  email?: string | null;
  role?: string | null;
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="surface-card rounded-2xl p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2.5">
            <div className="h-6 w-28 rounded-full bg-[var(--surface-subtle)]" />
            <div className="h-8 w-56 rounded-lg bg-[var(--surface-subtle)]" />
            <div className="h-4 w-48 rounded-lg bg-[var(--surface-subtle)]" />
          </div>
          <div className="h-10 w-28 rounded-lg bg-[var(--surface-subtle)]" />
        </div>
      </div>
      <div className="h-12 w-72 rounded-2xl bg-[var(--surface)] border border-[var(--border)]" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="surface-card rounded-2xl p-6 h-48 bg-[var(--surface)]" />
        <div className="surface-card rounded-2xl p-6 h-48 bg-[var(--surface)]" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const profile = profileData as ProfileRow | null;

  const displayName =
    profile?.full_name?.trim() ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "") ||
    user.email?.split("@")[0] ||
    "CurrentG User";

  const displayEmail = user.email ?? profile?.email ?? "";

  const rawRole =
    profile?.role ||
    (typeof user.user_metadata?.role === "string"
      ? user.user_metadata.role
      : "driver");
  const isHost = rawRole.toLowerCase() === "host";

  const [bookingsResult, notificationsResult, chargersResult] =
    await Promise.all([
      fetchUserBookingsWithProfiles(supabase, user.id),
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50),
      isHost
        ? supabase
            .from("chargers")
            .select("*")
            .eq("host_id", user.id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: null, error: null }),
    ]);

  const initialNotifications: NotificationRecord[] =
    (notificationsResult.data as NotificationRecord[] | null) ?? [];
  const initialNotificationsError = notificationsResult.error
    ? notificationsResult.error.message
    : null;

  let initialChargers: HostCharger[] = [];
  let initialChargersError: string | null = null;
  if (isHost) {
    if (chargersResult.error) {
      initialChargersError = chargersResult.error.message;
    } else if (chargersResult.data) {
      initialChargers = chargersResult.data as HostCharger[];
    }
  }

  return (
    <div className="space-y-7">
      {/* Account Summary Header */}
      <section className="surface-card rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold accent-chip">
              {isHost ? (
                <PlugZap className="w-3.5 h-3.5" />
              ) : (
                <Car className="w-3.5 h-3.5" />
              )}
              {isHost ? "Charger Host" : "EV Driver"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--fg)] truncate">
              {displayName}
            </h1>
            {displayEmail && (
              <p className="text-sm text-[var(--fg-muted)] flex items-center gap-2 truncate">
                <Mail className="w-4 h-4 shrink-0" />
                <span className="truncate">{displayEmail}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <SignOutButton className="w-full sm:w-auto" />
          </div>
        </div>
      </section>

      <DashboardControlCenter
        userId={user.id}
        userDisplayName={displayName}
        isHost={isHost}
        initialHostBookings={bookingsResult.hostBookings}
        initialDriverBookings={bookingsResult.driverBookings}
        initialBookingsError={bookingsResult.error}
        initialChargers={initialChargers}
        initialChargersError={initialChargersError}
        initialNotifications={initialNotifications}
        initialNotificationsError={initialNotificationsError}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <Navbar />
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent />
        </Suspense>
      </main>
    </div>
  );
}
