import { HeadlightPreloader } from "@/components/HeadlightPreloader";
import { ScrollProgress } from "@/components/ScrollProgress";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ChargingScrollStage } from "@/components/ChargingScrollStage";
import { HowItWorks } from "@/components/HowItWorks";
import { HostEstimator } from "@/components/HostEstimator";
import { Footer } from "@/components/Footer";

export default function Page() {
  return (
    <main className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] selection:bg-[var(--glow-1)] selection:text-[var(--fg)]">
      <HeadlightPreloader />
      <ScrollProgress />
      <Navbar />
      <Hero />
      <ChargingScrollStage />
      <HowItWorks />
      <HostEstimator />
      <Footer />
    </main>
  );
}

