import { InabelWovenStrip } from './FilipinianaMotifs';
import { LingoQuestLogo } from './LingoQuestLogo';
import './SiteFooter.css';

type FooterLink = { label: string } & (
  | { href: string }
  | { onClick: () => void; opensDialog?: boolean }
);

const legalLinks: FooterLink[] = [
  { label: 'Privacy Notice', href: '#legal/privacy' },
  { label: 'AI Transparency', href: '#legal/ai' },
  { label: 'Terms of Use', href: '#legal/terms' },
];

function FooterGroup({ title, links, note }: { title: string; links: FooterLink[]; note?: string }) {
  return (
    <div>
      <h2 className="mb-2 text-base font-extrabold text-teal-200">{title}</h2>
      <ul>
        {links.map(link => (
          <li key={link.label}>
            {'href' in link ? (
              <a href={link.href}>{link.label}</a>
            ) : (
              <button type="button" aria-haspopup={link.opensDialog ? 'dialog' : undefined} onClick={link.onClick}>
                {link.label}
              </button>
            )}
          </li>
        ))}
      </ul>
      {note && <p className="mt-2 text-sm leading-relaxed text-slate-400">{note}</p>}
    </div>
  );
}

export function SiteFooter({ explore, account, accountNote, reserveHelpSpace = false }: {
  explore: FooterLink[];
  account: FooterLink[];
  accountNote?: string;
  reserveHelpSpace?: boolean;
}) {
  return (
    <footer className="relative z-20 w-full border-t border-[#254561] bg-[#051326] text-slate-300">
      <div className="pointer-events-none absolute inset-x-0 top-0" aria-hidden="true">
        <InabelWovenStrip variant="azure" height={8} />
      </div>
      <div className={`lq-page pt-10 sm:pt-14 ${reserveHelpSpace ? 'pb-24 sm:pb-20' : 'pb-6'}`}>
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(13rem,1fr)_2.5fr]">
          <div className="max-w-xs">
            <LingoQuestLogo size="sm" textColor="light" showTagline={false} />
            <p className="mt-3 text-sm leading-relaxed">
              An English learning platform for Grades 7–10 in the DepEd Schools Division of Davao Oriental.
            </p>
          </div>
          <nav aria-label="Footer navigation" className="lq-site-footer-links grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 sm:gap-x-8">
            <FooterGroup title="Explore" links={explore} />
            <FooterGroup title="Account help" links={account} note={accountNote} />
            <FooterGroup title="Privacy and terms" links={legalLinks} />
          </nav>
        </div>
        <p className="mt-7 border-t border-[#254561] pt-4 text-xs text-slate-400">DepEd Region XI · Davao Oriental</p>
      </div>
    </footer>
  );
}
