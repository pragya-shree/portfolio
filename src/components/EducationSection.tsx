interface EducationEntry {
  year: string;
  highlight: string;
  institution: string;
  program: string;
  featured?: boolean;
}

const EDUCATION_ENTRIES: EducationEntry[] = [
  {
    year: '2025–2029',
    highlight: 'Currently pursuing',
    institution: 'Indian Institute of Information Technology, Kota (IIIT Kota)',
    program: 'B.Tech — Artificial Intelligence and Data Engineering',
    featured: true,
  },
  {
    year: '2024–2025',
    highlight: '87%',
    institution: 'Kendriya Vidyalaya, Sri Ganganagar',
    program: 'Class XII — CBSE',
  },
  {
    year: '2022–2023',
    highlight: '95%',
    institution: 'Kendriya Vidyalaya, Sri Ganganagar',
    program: 'Class X — CBSE',
  },
];

export function EducationSection() {
  return (
    <section
      id="education"
      className="education-section"
      aria-labelledby="education-heading"
    >
      <div className="education-inner">
        <header className="education-header">
          <h2 id="education-heading" className="education-heading">
            EDUCATION
          </h2>
          <p className="education-script-note" aria-hidden="true">
            my journey so far
          </p>
        </header>

        <ol className="education-pathway">
          {EDUCATION_ENTRIES.map((entry, idx) => (
            <li
              key={`${entry.institution}-${idx}`}
              className={`education-stop education-stop--${idx + 1}${
                entry.featured ? ' education-stop--featured' : ''
              }`}
            >
              <span className="education-marker" aria-hidden="true" />
              <div className="education-stop-body">
                <p className="education-stop-meta">
                  <span className="education-year">{entry.year}</span>
                  <span className="education-meta-sep" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={
                      entry.featured ? 'education-status' : 'education-score'
                    }
                  >
                    {entry.highlight}
                  </span>
                </p>
                <h3 className="education-stop-institution">
                  {entry.institution}
                </h3>
                <p className="education-stop-program">{entry.program}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
