import type { ReactNode } from 'react';
import { VoiceNotePlayer } from './VoiceNotePlayer';

interface SocialIconLink {
  name: string;
  href: string;
  external?: boolean;
  icon: ReactNode;
}

const SOCIAL_LINKS: SocialIconLink[] = [
  {
    name: 'Email',
    href: 'mailto:pragyashree1667@gmail.com',
    external: false,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/pragyashree1667/',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.17 8.22C14.37 8.22 13.53 9.21 13.07 9.93V8.5H9.71C9.75 9.48 9.71 19.5 9.71 19.5H13.07V13.36C13.07 13.02 13.09 12.69 13.2 12.45C13.47 11.78 14.08 11.09 15.12 11.09C16.46 11.09 17.07 12.11 17.07 13.61V19.5H20.44V13.02Z" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    href: 'https://github.com/pragya-shree',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/pragya__1667/',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: 'LeetCode',
    href: 'https://leetcode.com/u/Pragya__shree/',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
      </svg>
    ),
  },
  {
    name: 'CodeChef',
    href: 'https://www.codechef.com/users/im_papaya',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 13.5a5.5 5.5 0 1 1 11 0v1.5h-11v-1.5Z" />
        <path d="M9 9.5a2.5 2.5 0 0 1 6 0" />
        <path d="M5 18.5h14" />
        <path d="M8 15v3.5M16 15v3.5" />
      </svg>
    ),
  },
];

export function ContactSection() {
  return (
    <footer
      id="contact"
      className="site-footer"
      aria-labelledby="contact-heading"
    >
      <div className="footer-inner">
        <div className="footer-top">
          <h2 id="contact-heading" className="footer-heading">
            LET&apos;S CONNECT
          </h2>
          <p className="footer-intro">
            Always open to interesting ideas, collaborations, and conversations.
          </p>

          <nav className="footer-socials" aria-label="Social links">
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="footer-social-link"
                aria-label={item.name}
                title={item.name}
                {...(item.external
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
              >
                {item.icon}
              </a>
            ))}
          </nav>

          <div className="footer-voice-slot">
            <VoiceNotePlayer
              coverSrc="/assets/audio.jpg"
              audioSrc="/assets/voice-note.ogg"
            />
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-credit">
            Designed &amp; Built with <span aria-label="love">❤️</span> by{' '}
            <span className="footer-name">Pragya Shree</span>
          </p>
          <p className="footer-tagline">
            Always learning. Always building. Always growing.
          </p>
          <p className="footer-copy">
            © 2026 Pragya Shree. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
