import AboutSection from '../../components/home/AboutSection';
import CategoriesGrid from '../../components/home/CategoriesGrid';
import CtaBand from '../../components/home/CtaBand';
import FeaturedSections from '../../components/home/FeaturedSections';
import Hero from '../../components/home/Hero';
import HowItWorks from '../../components/home/HowItWorks';
import LatestNeeds from '../../components/home/LatestNeeds';
import ParticipateSection from '../../components/home/ParticipateSection';
import StatsStrip from '../../components/home/StatsStrip';
import { useHomeData } from '../../hooks/useHomeData';

export default function HomePage() {
  const { stats, needs, initiatives, surveys } = useHomeData();
  return (
    <>
      <Hero />
      <StatsStrip stats={stats} />
      <AboutSection />
      <CategoriesGrid stats={stats} />
      <LatestNeeds needs={needs} />
      <HowItWorks />
      <ParticipateSection />
      <FeaturedSections initiatives={initiatives} surveys={surveys} />
      <CtaBand />
    </>
  );
}
