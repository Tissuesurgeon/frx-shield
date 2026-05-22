import { SiteHeader } from '@/components/layout/SiteHeader';
import { Footer } from '@/components/layout/Footer';
import { Hero } from '@/components/landing/Hero';
import { ProblemSection } from '@/components/landing/ProblemSection';
import { ExecutionPhilosophySection } from '@/components/landing/ExecutionPhilosophySection';
import { FlowComparisonSection } from '@/components/landing/FlowComparisonSection';
import { ArchitectureLayersSection } from '@/components/landing/ArchitectureLayersSection';
import { SmartAccountSection } from '@/components/landing/SmartAccountSection';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { FeaturesGrid } from '@/components/landing/FeaturesGrid';
import { RiskEngineSection } from '@/components/landing/RiskEngineSection';
import { ThreatScoringTable } from '@/components/landing/ThreatScoringTable';
import { TelegramPreview } from '@/components/landing/TelegramPreview';
import { PlatformSection } from '@/components/landing/PlatformSection';
import { CTASection } from '@/components/landing/CTASection';

export default function LandingPage() {
  return (
    <div className="mesh-bg min-h-screen">
      <SiteHeader />
      <main>
        <Hero />
        <ProblemSection />
        <ExecutionPhilosophySection />
        <FlowComparisonSection />
        <ArchitectureLayersSection />
        <SmartAccountSection />
        <HowItWorks />
        <FeaturesGrid />
        <RiskEngineSection />
        <ThreatScoringTable />
        <TelegramPreview />
        <PlatformSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
