import { useCallback, useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { GameArena } from './components/GameArena';
import { HeroesDossierView } from './components/HeroesDossierView';
import { IntroCastleScene } from './components/IntroCastleScene';
import { ProfileOnboardingModal } from './components/ProfileOnboardingModal';
import { ProfileView } from './components/ProfileView';
import { VerticalWorldMap } from './components/VerticalWorldMap';
import { AppPhase, GameSaveData, NavTab, PlayerProfile } from './types/game';
import { sfx } from './utils/audio';
import { preloadCharacterImages } from './utils/avatarRenderer';
import {
  applyLevelAttempt,
  applyLevelWin,
  createDefaultSaveData,
  loadSaveData,
  persistSaveData,
  updatePlayerProfile,
} from './utils/storage';

export default function App() {
  const [saveData, setSaveData] = useState<GameSaveData>(() => loadSaveData());
  const [phase, setPhase] = useState<AppPhase>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'map';
    }
    return saveData.introCompleted ? 'map' : 'intro';
  });
  const [activeTab, setActiveTab] = useState<NavTab>('map');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);

  useEffect(() => {
    preloadCharacterImages();
    sfx.setMuted(saveData.muted);
  }, [saveData.muted]);

  useEffect(() => {
    persistSaveData(saveData);
  }, [saveData]);

  useEffect(() => {
    if (phase === 'intro') {
      document.body.dataset.state = 'title';
    } else if (phase === 'map') {
      document.body.dataset.state = 'map';
    }
  }, [phase]);

  const handleToggleMute = useCallback(() => {
    setSaveData((prev) => {
      const nextMuted = !prev.muted;
      sfx.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const handleIntroComplete = useCallback(() => {
    setSaveData((prev) => ({ ...prev, introCompleted: true }));
    setPhase('map');
    setActiveTab('map');
    if (!saveData.profileOnboarded) {
      setShowOnboarding(true);
    }
  }, [saveData.profileOnboarded]);

  const handleOnboardingComplete = useCallback(
    (patch: Partial<PlayerProfile>) => {
      setSaveData((prev) => ({
        ...updatePlayerProfile(prev, patch),
        profileOnboarded: true,
      }));
      setShowOnboarding(false);
    },
    []
  );

  const handleUpdateProfile = useCallback((patch: Partial<PlayerProfile>) => {
    setSaveData((prev) => updatePlayerProfile(prev, patch));
  }, []);

  const handleSelectLevel = useCallback((levelId: number) => {
    setActiveLevelId(levelId);
    setPhase('playing');
  }, []);

  const handleWinLevel = useCallback(
    (levelId: number, score: number, durationSec: number) => {
      setSaveData((prev) => applyLevelWin(prev, levelId, score, durationSec));
    },
    []
  );

  const handleAttemptLevel = useCallback(
    (levelId: number, score: number, durationSec: number) => {
      setSaveData((prev) => applyLevelAttempt(prev, levelId, score, durationSec));
    },
    []
  );

  const handleResetProgress = useCallback(() => {
    const fresh = createDefaultSaveData();
    setSaveData(fresh);
    persistSaveData(fresh);
    setActiveTab('map');
    setPhase('intro');
  }, []);

  return (
    <main className="w-full h-full bg-[#f7ecde] text-[#3c241d] overflow-hidden">
      {phase === 'intro' && (
        <IntroCastleScene
          muted={saveData.muted}
          onToggleMute={handleToggleMute}
          onComplete={handleIntroComplete}
        />
      )}

      {phase === 'map' && (
        <div className="relative w-full h-full">
          {activeTab === 'map' && (
            <VerticalWorldMap
              saveData={saveData}
              onSelectLevel={handleSelectLevel}
            />
          )}
          {activeTab === 'profile' && (
            <ProfileView
              saveData={saveData}
              onUpdateProfile={handleUpdateProfile}
              onResetProgress={handleResetProgress}
            />
          )}
          {activeTab === 'heroes' && <HeroesDossierView saveData={saveData} />}

          <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

          {showOnboarding && (
            <ProfileOnboardingModal
              initialProfile={saveData.profile}
              onComplete={handleOnboardingComplete}
            />
          )}
        </div>
      )}

      {phase === 'playing' && (
        <GameArena
          levelId={activeLevelId}
          profile={saveData.profile}
          simonRescued={saveData.simonRescued}
          muted={saveData.muted}
          onToggleMute={handleToggleMute}
          onWinLevel={handleWinLevel}
          onAttemptLevel={handleAttemptLevel}
          onNextLevel={(nextId) => setActiveLevelId(nextId)}
          onExitToMap={() => setPhase('map')}
        />
      )}
    </main>
  );
}
