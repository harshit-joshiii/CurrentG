import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowRight,
  CalendarClock,
  Car,
  Mail,
  MapPin,
  PlugZap,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SignOutButton } from "@/components/SignOutButton";
import {
  HostChargersPanel,
  type HostCharger,
} from "@/components/HostChargersPanel";
import { createClient } from "@/lib/supabase/server";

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
      <div className="surface-card rounded-2xl p-6 h-56 bg-[var(--surface)]" />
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

  let initialChargers: HostCharger[] = [];
  let chargersLoadError: string | null = null;

  if (isHost) {
    const { data: chargers, error } = await supabase
      .from("chargers")
      .select("*")
      .eq("host_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      chargersLoadError = error.message;
    } else if (chargers) {
      initialChargers = chargers as HostCharger[];
    }
  }

  return (
    <div className="space-y-8">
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

      {isHost ? (
        <HostChargersPanel
          userId={user.id}
          initialChargers={initialChargers}
          initialLoadError={chargersLoadError}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Explore Chargers Card */}
          <section className="surface-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl accent-chip flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--fg)]">
                Find your next charge
              </h2>
              <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                Browse verified neighborhood EV chargers on the live map, compare
                connector types and hourly rates, and pick a spot that fits your route.
              </p>
            </div>

            <div>
              <Link
                href="/map"
                className="btn-primary-gradient w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                Explore Nearby Chargers
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>

          {/* Booking Requests Placeholder */}
          <section className="surface-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="w-11 h-11 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--fg-muted)]">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <span className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)]">
                  Coming next
                </span>
              </div>
              <h2 className="text-xl font-semibold text-[var(--fg)]">
                Your Booking Requests
              </h2>
              <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                Once booking requests are enabled, your upcoming, pending, and past
                charging sessions will appear here.
              </p>
            </div>

            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/40 px-4 py-5 text-center">
              <p className="text-sm font-medium text-[var(--fg)]">
                No booking requests yet
              </p>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                Ready for the booking flow in our next step.
              </p>
            </div>
          </section>
        </div>
      )}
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
