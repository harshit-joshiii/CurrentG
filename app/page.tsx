import { HeadlightPreloader } from "@/components/HeadlightPreloader";
import { ScrollProgress } from "@/components/ScrollProgress";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { HostEstimator } from "@/components/HostEstimator";
import { Footer } from "@/components/Footer";

export default function Page() {
  return (
    <main className="min-h-screen flex flex-col bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 selection:bg-emerald-500/20 selection:text-emerald-600">
      <HeadlightPreloader />
      <ScrollProgress />
      <Navbar />
      <Hero />
      <HowItWorks />
      <HostEstimator />
      <Footer />
    </main>
  );
}

