import { useEffect, useRef } from 'react';
import { BookOpen, Check, Compass, Grid3x3, Image, Laptop, PencilLine, Smartphone } from 'lucide-react';
import { IslandBoat } from './IslandBoat';
import './LandingFeatureTour.css';

export function LandingFeatureTour() {
  const tour = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = tour.current;
    if (!root || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio } of entries) {
        const visible = intersectionRatio >= 0.25;
        target.toggleAttribute('data-loop-visible', visible);
        if (visible) target.setAttribute('data-in-view', '');
      }
    }, { threshold: 0.25 });

    root.querySelectorAll('.lq-feature-art').forEach(scene => observer.observe(scene));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={tour} className="lq-feature-tour">
      <section className="lq-feature lq-feature--lesson" aria-labelledby="landing-feature-lessons">
        <div className="lq-feature-copy">
          <p><BookOpen size={17} aria-hidden="true" /> English lessons</p>
          <h2 id="landing-feature-lessons">See the rule in action.</h2>
          <p>Read a worked example, explore its visual explanation, and mark the lesson complete when you’re ready for the quiz.</p>
        </div>
        <div className="lq-feature-art" aria-hidden="true">
          <div className="lq-feature-book">
            <div className="lq-feature-book-page">
              <span className="lq-feature-small">Grade 7 · Quarter 1</span>
              <strong>Analogy</strong>
              <span>Match the relationship in both pairs.</span>
            </div>
            <div className="lq-feature-book-page">
              <span className="lq-feature-pair">wheel → bicycle</span>
              <span className="lq-feature-pair">page → book</span>
              <span className="lq-feature-small">Part → whole</span>
            </div>
          </div>
          <span className="lq-feature-pin"><BookOpen size={26} /></span>
        </div>
      </section>
      <section className="lq-feature lq-feature--games" aria-labelledby="landing-feature-games">
        <div className="lq-feature-copy">
          <p><Grid3x3 size={17} aria-hidden="true" /> Quiz quests</p>
          <h2 id="landing-feature-games">Put your English to play.</h2>
          <p>Use visual clues in Picture &amp; Concept Hunt, solve crossing words in Crossword, or try a Full Quest Mix.</p>
        </div>
        <div className="lq-feature-art" aria-hidden="true">
          <div className="lq-feature-game lq-feature-game--picture">
            <Image size={25} />
            <strong>Picture &amp; Concept Hunt</strong>
            <img src="/media/landing/restored-bridge.svg" alt="" width="64" height="64" />
          </div>
          <div className="lq-feature-game lq-feature-game--crossword">
            <Grid3x3 size={25} />
            <strong>Crossword</strong>
            <div className="lq-feature-crossword">
              {['··W··', 'BOAT·', '··V··', '··E··'].join('').split('').map((letter, index) => (
                <span key={index} className={letter === '·' ? 'lq-feature-crossword-block' : undefined}>{letter === '·' ? '' : letter}</span>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="lq-feature lq-feature--route" aria-labelledby="landing-feature-route">
        <div className="lq-feature-copy">
          <p><Compass size={17} aria-hidden="true" /> Island progress</p>
          <h2 id="landing-feature-route">Restore a bridge. Sail onward.</h2>
          <p>Pass a module quiz to restore its bridge and unlock the next stop. Check My Progress to see how far you’ve sailed.</p>
        </div>
        <div className="lq-feature-art" aria-hidden="true">
          <div className="lq-feature-route">
            <svg viewBox="0 0 400 182" focusable="false">
              <path d="M0 0h400v104H0Z" fill="#1c668d" />
              <circle cx="314" cy="38" r="20" fill="#ffe49a" />
              <path d="M0 79 47 48l47 26 37-16 79 41H0m400-38-34-13-55 44h89" fill="#3687a3" />
              <path d="M44 29q7-9 16-6 6-13 17-7 5 2 8 7 11-2 16 6Zm148 18q9-11 19-7 7-12 18-6l6 6q11-3 18 7Z" fill="#cbf0eb" />
              <path d="M0 92h400v90H0Z" fill="#147d94" />
              <path d="M0 148q50-13 100 0t100 0 100 0 100 0v34H0Z" fill="#11667f" />
              <path className="lq-feature-bridge-waves" d="M19 153q17-5 34 0m23 13q17-5 34 0m32-20q16-5 32 0m16 23q15-4 31 0m52-11q21-5 42 0m20-14q17-5 34 0" fill="none" stroke="#9be5db" strokeWidth="2.5" strokeLinecap="round" />
              <g stroke="#205754" strokeWidth="2" strokeLinejoin="round">
                <path d="M0 96q52-26 81-7l48 26q-19 22-72 19L0 121Zm400-1q-48-24-78-7l-48 29q24 21 68 18l58-15Z" fill="#f5ce80" />
                <path d="M0 94q44-36 74-15l39 34q-29 9-62-4L0 107Zm400 0q-44-35-73-15l-35 34q29 8 62-4l46-3Z" fill="#42ae7d" />
              </g>
              <path d="M66 91q1-23 12-41m258 41q1-24-10-41" fill="none" stroke="#604735" strokeWidth="5" strokeLinecap="round" />
              <path d="M77 51q-15-23-34-12 20-2 34 12-26-5-31 13 15-8 31-13 6-17 26-15-4 10-26 15 24-3 29 14-13-9-29-14Zm250 0q-17-19-34-7 18-3 34 7-23 0-27 14 12-9 27-14 10-19 26-10-16 1-26 10 22-1 28 14-13-8-28-14Z" fill="#75d391" />
              <g strokeLinecap="round" strokeLinejoin="round">
                <path d="M99 112q101 32 202 0" fill="none" stroke="#553c2d" strokeWidth="12" />
                <path d="M99 110q101 29 202 0" fill="none" stroke="#f5c571" strokeWidth="6" />
                <path d="M104 87v32m192-32v32" stroke="#744c32" strokeWidth="6" />
                <path d="M104 88q96 46 192 0m-170 10v18m26-9v16m24-11v16m24-14v15m24-17v16m25-21v16m25-25v18" fill="none" stroke="#ffdda0" strokeWidth="2.5" />
              </g>
              <g transform="translate(260 155) scale(.8)"><IslandBoat /></g>
            </svg>
            <span className="lq-feature-route-badge"><Check size={17} /> Bridge restored</span>
          </div>
          <img className="lq-feature-route-coin" src="/media/landing/quest-coin.svg" alt="" width="72" height="72" />
        </div>
      </section>
      <section className="lq-feature lq-feature--writing" aria-labelledby="landing-feature-writing">
        <div className="lq-feature-copy">
          <p><PencilLine size={17} aria-hidden="true" /> Writing Lab</p>
          <h2 id="landing-feature-writing">Take your next draft with you.</h2>
          <p>Practice writing in your browser on a phone, tablet, or computer. Use Writing Lab feedback to plan what to revise.</p>
        </div>
        <div className="lq-feature-art" aria-hidden="true">
          <div className="lq-feature-draft">
            <Laptop size={22} />
            <strong>Writing Lab</strong>
            <div className="lq-feature-draft-lines"><i /><i /><i /></div>
            <span>Review your draft</span>
          </div>
          <div className="lq-feature-phone"><Smartphone size={22} /><strong>Writing Lab</strong><i /><i /><i /></div>
        </div>
      </section>
    </div>
  );
}
