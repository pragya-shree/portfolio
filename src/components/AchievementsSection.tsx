interface MilestoneEntry {
  number: string;
  title: string;
  description: string;
  date?: string;
  stat?: string;
  linkLabel?: string;
  linkUrl?: string;
  featured?: boolean;
}

const MILESTONES: MilestoneEntry[] = [
  {
    number: '01',
    title: 'Flipkart GRiD 8.0',
    description: 'National Semi-Finalist',
    date: 'September 2026',
    featured: true,
  },
  {
    number: '02',
    title: 'NxtWave Launchpad',
    description: 'College Hackathon Winner (MVP-SERVER)',
    featured: true,
  },
  {
    number: '03',
    title: 'Adobe University Hackathon 2026',
    description: 'Round 1 Online Assessment',
    date: 'August 2026',
  },
  {
    number: '04',
    title: 'WeMakeDevs Winter Hacks',
    description: 'Certificate of Participation',
    date: 'December 2026',
  },
  {
    number: '05',
    title: 'CTRL+V',
    description: 'Devpost Hackathon',
  },
  {
    number: '06',
    title: 'AWS Educate Certifications',
    description:
      'Machine Learning Foundations and Introduction to Generative AI',
  },
  {
    number: '07',
    title: 'LeetCode',
    stat: '220+',
    description: 'problems solved',
    linkLabel: 'View profile',
    linkUrl: 'https://leetcode.com/u/Pragya__shree/',
  },
  {
    number: '08',
    title: 'CodeChef',
    stat: '1500+',
    description: 'rating',
    linkLabel: 'View profile',
    linkUrl: 'https://www.codechef.com/users/im_papaya',
  },
];

const SUPPORTING_ACTIVITIES = [
  { number: '01', title: 'Artive', detail: 'Content Lead' },
  { number: '02', title: 'Clutch', detail: 'Content Lead' },
  { number: '03', title: 'CACS', detail: 'Junior Executive (one year)' },
  { number: '04', title: 'NCC', detail: "'A' Certificate" },
  { number: '05', title: 'Scouts & Guides', detail: 'Rajya Puraskar' },
];

export function AchievementsSection() {
  return (
    <section
      id="achievements"
      className="achievements-section"
      aria-labelledby="achievements-heading"
    >
      <div className="achievements-inner">
        <header className="achievements-header">
          <h2 id="achievements-heading" className="achievements-heading">
            MILESTONES &amp; MORE
          </h2>
          <p className="achievements-script-note" aria-hidden="true">
            along the way
          </p>
        </header>

        <ol className="achievements-sequence">
          {MILESTONES.map((item) => (
            <li
              key={item.number}
              className={`achievement-entry${
                item.featured ? ' achievement-entry--featured' : ''
              }`}
            >
              <span className="achievement-number">{item.number}</span>

              <div className="achievement-body">
                <div className="achievement-top-row">
                  <h3 className="achievement-title">{item.title}</h3>
                  {item.stat && (
                    <span className="achievement-stat">{item.stat}</span>
                  )}
                  {item.date && (
                    <span className="achievement-date">{item.date}</span>
                  )}
                </div>

                <p className="achievement-desc">{item.description}</p>

                {item.linkUrl && item.linkLabel && (
                  <a
                    href={item.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="achievement-link"
                  >
                    {item.linkLabel} <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>

        {/* Compact staggered supporting milestones (Cultural & Extracurricular) */}
        <div className="supporting-milestones">
          <p className="supporting-label">Beyond the Code</p>
          <ol className="supporting-list">
            {SUPPORTING_ACTIVITIES.map((item, idx) => {
              const side = idx % 2 === 0 ? 'left' : 'right';
              return (
                <li
                  key={item.number}
                  className={`supporting-item supporting-item--${side}`}
                >
                  <span className="supporting-number">{item.number}</span>
                  <span className="supporting-content">
                    <span className="supporting-sep" aria-hidden="true">
                      —
                    </span>
                    <span className="supporting-title">{item.title}</span>
                    <span className="supporting-dot" aria-hidden="true">
                      ·
                    </span>
                    <span className="supporting-detail">{item.detail}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
