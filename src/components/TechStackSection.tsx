interface SkillCategory {
  number: string;
  label: string;
  items: string[];
  accentItalic?: boolean;
}

const SKILL_CATEGORIES: SkillCategory[] = [
  {
    number: '01',
    label: 'Programming Languages',
    items: ['C++', 'Python'],
  },
  {
    number: '02',
    label: 'Frontend',
    items: ['HTML', 'CSS', 'React'],
    accentItalic: true,
  },
  {
    number: '03',
    label: 'Backend',
    items: ['FastAPI', 'Node.js', 'Express.js'],
  },
  {
    number: '04',
    label: 'Databases',
    items: ['PostgreSQL', 'MySQL'],
    accentItalic: true,
  },
  {
    number: '05',
    label: 'AI / ML',
    items: ['RAG', 'Scikit-learn', 'NumPy', 'pandas'],
  },
  {
    number: '06',
    label: 'Tools',
    items: ['Git', 'GitHub', 'VS Code', 'Postman'],
    accentItalic: true,
  },
  {
    number: '07',
    label: 'Cloud & Deployment',
    items: ['AWS', 'Cloudflare Pages', 'Render', 'Neon'],
  },
];

export function TechStackSection() {
  return (
    <section
      id="tech-stack"
      className="stack-section"
      aria-labelledby="stack-heading"
    >
      <div className="stack-inner">
        <header className="stack-header">
          <h2 id="stack-heading" className="stack-heading">
            TECH STACK
          </h2>
          <p className="stack-script-note" aria-hidden="true">
            tools I build with
          </p>
        </header>

        <div className="stack-ledger">
          {SKILL_CATEGORIES.map((category) => (
            <div key={category.number} className="stack-row">
              <div className="stack-category">
                <span className="stack-index">{category.number}</span>
                <h3
                  className={`stack-label${
                    category.accentItalic ? ' stack-label--italic' : ''
                  }`}
                >
                  {category.label}
                </h3>
              </div>

              <p className="stack-items">
                {category.items.map((item, idx) => (
                  <span key={item} className="stack-item">
                    {item}
                    {idx < category.items.length - 1 && (
                      <span className="stack-sep" aria-hidden="true">
                        /
                      </span>
                    )}
                  </span>
                ))}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
