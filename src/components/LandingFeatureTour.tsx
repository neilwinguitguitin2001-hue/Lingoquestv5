import { useLandingMotion } from '../hooks/useLandingMotion';
import { BookOpen, Check, Compass, Grid3x3, Image, Laptop, PencilLine, Smartphone } from 'lucide-react';
import { QuizFinishArtwork } from './QuizFinishScene';
import './LandingFeatureTour.css';

export function LandingFeatureTour() {
  const tour = useLandingMotion('.lq-feature-art, .lq-feature-copy');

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
            <QuizFinishArtwork outcome="passed" confetti={false} />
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
