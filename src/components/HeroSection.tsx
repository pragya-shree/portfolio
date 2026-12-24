import { CursorPhotoReveal } from './CursorPhotoReveal';

export function HeroSection() {
  return (
    <section id="hero" className="hero-section" aria-label="Pragya Shree hero">
      <CursorPhotoReveal imageSrc="/assets/hero-collage.jpg" />

      <header className="hero-nav" aria-label="Primary navigation">
        <nav className="hero-nav-links" aria-label="Sections">
          <a href="#about" className="hero-nav-link">
            about
          </a>
          <a href="#education" className="hero-nav-link">
            education
          </a>
          <a href="#projects" className="hero-nav-link">
            projects
          </a>
          <a href="#achievements" className="hero-nav-link">
            milestones
          </a>
          <a href="#contact" className="hero-nav-link">
            contact
          </a>
        </nav>
      </header>

      <div className="hero-content">
        <h1 className="hero-brand" aria-label="PRAGYA Shree">
          <span className="hero-brand-first">PRAGYA</span>
          <span className="hero-brand-last">Shree</span>
        </h1>

        <div className="hero-intro">
          <p className="hero-intro-role">AI &amp; DATA ENGINEERING STUDENT</p>
          <p className="hero-intro-meta">IIIT KOTA · 2025–2029</p>
        </div>
      </div>
    </section>
  );
}
