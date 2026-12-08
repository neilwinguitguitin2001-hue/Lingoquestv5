import { useLandingMotion } from '../hooks/useLandingMotion';
import { Compass } from 'lucide-react';
import { HomeArchipelagoScene } from './HomeArchipelagoScene';
import { LandingExplorers } from './LandingExplorers';
import { LingoQuestEmblem } from './LingoQuestLogo';

export function LandingQuestPreview() {
  const art = useLandingMotion();

  return (
    <div className="lq-landing-showcase">
      <div ref={art} className="lq-landing-art" aria-hidden="true">
        <div className="lq-landing-device">
          <span className="lq-landing-device-camera" />
          <div className="lq-landing-device-screen">
            <div className="lq-landing-device-nav">
              <LingoQuestEmblem size={20} />
              <span>Island Quests</span>
              <Compass size={16} />
            </div>
            <HomeArchipelagoScene />
            <span className="lq-landing-device-home" />
          </div>
        </div>
        <LandingExplorers />
        <img className="lq-landing-coin" src="/media/landing/quest-coin.svg" alt="" width="72" height="72" />
        <div className="lq-landing-lesson">
          <img src="/media/landing/restored-bridge.svg" alt="" width="40" height="40" />
          <div>
            <span>Pass the quiz</span>
            <strong>Restore a bridge</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
