import { OpeningTransition } from './components/OpeningTransition';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { EducationSection } from './components/EducationSection';
import { ProjectsSection } from './components/ProjectsSection';
import { TechStackSection } from './components/TechStackSection';
import { AchievementsSection } from './components/AchievementsSection';
import { ContactSection } from './components/ContactSection';

export function App() {
  return (
    <main>
      <OpeningTransition
        videoSrc="/assets/clip.mp4"
        fallbackImageSrc="/assets/pragya.png"
        heroId="hero"
      />
      <HeroSection />
      <AboutSection />
      <EducationSection />
      <ProjectsSection />
      <TechStackSection />
      <AchievementsSection />
      <ContactSection />
    </main>
  );
}

export default App;
