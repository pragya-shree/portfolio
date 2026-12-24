import { useState } from 'react';

interface ProjectEntry {
  index: string;
  title: string;
  subtitle?: string;
  featured?: boolean;
  imageSrc?: string;
  description: string;
  features?: string[];
  technologies: string[];
  repoUrl?: string;
  liveUrl?: string;
  demoVideoUrl?: string;
}

const PROJECTS: ProjectEntry[] = [
  {
    index: '01',
    title: 'Andaaz Se',
    featured: true,
    description:
      'A family recipe preservation platform that transforms spoken cooking instructions into structured recipes while preserving traditional measurements, family stories and cooking techniques.',
    features: [
      'Voice-based recipe extraction',
      'Andaaz Calibration Engine',
      'Missing Memory Detector',
      'Recipe Debugger',
      'Ask Dadi conversational assistant',
    ],
    technologies: [
      'React',
      'TypeScript',
      'Tailwind CSS',
      'Python',
      'FastAPI',
      'Gemini',
      'AWS Strands Agents',
    ],
    repoUrl: 'https://github.com/pragya-shree/Andaaz-se',
    liveUrl: 'https://andaaz-se.pages.dev/login',
    demoVideoUrl: 'https://youtu.be/g1Md0wMgfns?si=8PJ50ApvNA8gGHwO',
  },
  {
    index: '02',
    title: 'CommitIt',
    description:
      'A conversational GitHub repository assistant that allows developers to interact with codebases using natural language. It uses contextual code retrieval and reranking to help users find relevant information in their repositories.',
    technologies: ['React', 'Python', 'Tailwind CSS', 'RAG', 'BM25', 'FAISS'],
    repoUrl: 'https://github.com/pragya-shree/commitit',
    liveUrl: 'https://commitit-seven.vercel.app/',
  },
  {
    index: '03',
    title: 'QuizRizz',
    description:
      'A real-time classroom quiz platform designed for colleges. Faculty can host quizzes while students join using a code and participate in live quiz sessions.',
    technologies: ['React', 'TypeScript', 'FastAPI', 'WebSockets', 'PostgreSQL'],
    repoUrl: 'https://github.com/pragya-shree/QuizRizz',
    liveUrl: 'https://quizrizz.pages.dev/',
  },
  {
    index: '04',
    title: 'MVP-SERVER',
    description:
      'A tool that converts OpenAPI specifications into runnable MCP servers, enabling automated tool generation and integration with multiple APIs.',
    technologies: ['React', 'Python', 'TypeScript', 'FastAPI', 'MCP', 'OpenAPI'],
    repoUrl: 'https://github.com/pragya-shree/MVP-SERVER',
    liveUrl: 'https://mvp-server-nine.vercel.app/',
    demoVideoUrl: 'https://youtu.be/7C3wV_gmlPU?si=w9XMbzBe0R9Srkxk',
  },
  {
    index: '05',
    title: 'Heurix',
    subtitle: 'Timetable-CSP',
    description:
      'A college timetable scheduling system built using Constraint Satisfaction Problem techniques. It uses backtracking, MRV, forward checking and Min-Conflicts to generate valid schedules.',
    technologies: [
      'Python',
      'Streamlit',
      'Constraint Satisfaction Problems',
      'Backtracking',
    ],
    repoUrl: 'https://github.com/pragya-shree/Timetable-CSP',
    liveUrl: 'https://heurix.streamlit.app/',
    demoVideoUrl: 'https://youtu.be/WOxbiuKgoqc',
  },
  {
    index: '06',
    title: 'AI Movie Agent',
    description:
      'An AI-powered movie discovery assistant that helps users explore films through personalized, content-based recommendations and conversational interaction.',
    technologies: [
      'Python',
      'Streamlit',
      'Gemini',
      'NumPy',
      'pandas',
      'Scikit-learn',
      'TMDB API',
    ],
    repoUrl: 'https://github.com/pragya-shree/ai-movie-agent',
    liveUrl: 'https://ai-movie-agent-5fmsdmkjthdqb5tsjoxkrk.streamlit.app/',
    demoVideoUrl: 'https://youtu.be/DBqkQDr3FPs',
  },
];

export function ProjectsSection() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const active = activeIndex !== null ? PROJECTS[activeIndex] : null;

  const handleSelect = (idx: number) => {
    setActiveIndex((current) => (current === idx ? null : idx));
  };

  return (
    <section
      id="projects"
      className="projects-section"
      aria-labelledby="projects-heading"
    >
      <div className="projects-inner">
        <header className="projects-header">
          <h2 id="projects-heading" className="projects-heading">
            SELECTED WORKS
          </h2>
          <p className="projects-script-note" aria-hidden="true">
            built with curiosity
          </p>
        </header>

        <div className={`projects-showcase${active ? ' has-active' : ''}`}>
          {/* Left column: vertical index of all six projects */}
          <nav className="projects-list" aria-label="Project list">
            {PROJECTS.map((project, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={project.index}
                  type="button"
                  className={`projects-list-item${isActive ? ' is-active' : ''}${
                    project.featured ? ' is-featured' : ''
                  }`}
                  onClick={() => handleSelect(idx)}
                  aria-pressed={isActive}
                >
                  <span className="projects-list-index">{project.index}</span>
                  <span className="projects-list-name-wrap">
                    <span className="projects-list-title">{project.title}</span>
                    {project.subtitle && (
                      <span className="projects-list-subtitle">
                        {project.subtitle}
                      </span>
                    )}
                  </span>
                  <span className="projects-list-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Right column: revealed only after a project is selected */}
          {active && (
            <article
              key={active.index}
              className={`projects-preview${active.featured ? ' is-featured' : ''}`}
              aria-live="polite"
            >
              {active.imageSrc && (
                <div className="projects-preview-media">
                  <img
                    src={active.imageSrc}
                    alt={`${active.title} preview`}
                    className="projects-preview-img"
                  />
                </div>
              )}

              <div className="projects-preview-body">
                <div className="projects-preview-title-group">
                  <h3 className="projects-preview-title">{active.title}</h3>
                  {active.subtitle && (
                    <span className="projects-preview-subtitle">
                      {active.subtitle}
                    </span>
                  )}
                </div>

                <p className="projects-preview-desc">{active.description}</p>

                {active.features && active.features.length > 0 && (
                  <p className="projects-features-line">
                    {active.features.join(' · ')}
                  </p>
                )}

                <div className="projects-preview-footer">
                  <p className="projects-tech-line">
                    {active.technologies.join(' · ')}
                  </p>

                  <div className="projects-preview-links">
                    {active.repoUrl && (
                      <a
                        href={active.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="projects-link"
                      >
                        GitHub <span aria-hidden="true">↗</span>
                      </a>
                    )}

                    {active.liveUrl && (
                      <a
                        href={active.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="projects-link"
                      >
                        Live Demo <span aria-hidden="true">↗</span>
                      </a>
                    )}

                    {active.demoVideoUrl && (
                      <a
                        href={active.demoVideoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="projects-link"
                      >
                        Demo Video <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
