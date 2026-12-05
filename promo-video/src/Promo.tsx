import React from 'react';
import { Audio, Sequence, interpolate, staticFile } from 'remotion';
import {
  SceneExam,
  SceneHistory,
  SceneIntro,
  SceneLibrary,
  SceneManual,
  SceneOutro,
  SceneResult,
  SceneUpload,
} from './scenes';

const SCENES: { id: string; duration: number; Comp: React.FC<{ duration: number }> }[] = [
  { id: 'intro', duration: 150, Comp: SceneIntro },
  { id: 'library', duration: 270, Comp: SceneLibrary },
  { id: 'exam', duration: 360, Comp: SceneExam },
  { id: 'result', duration: 270, Comp: SceneResult },
  { id: 'upload', duration: 360, Comp: SceneUpload },
  { id: 'manual', duration: 390, Comp: SceneManual },
  { id: 'history', duration: 210, Comp: SceneHistory },
  { id: 'outro', duration: 240, Comp: SceneOutro },
];

export const PROMO_DURATION = SCENES.reduce((s, x) => s + x.duration, 0);

export const Promo: React.FC = () => {
  let start = 0;
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0a1e16' }}>
      {SCENES.map(({ id, duration, Comp }) => {
        const from = start;
        start += duration;
        return (
          <Sequence key={id} from={from} durationInFrames={duration}>
            <Comp duration={duration} />
          </Sequence>
        );
      })}
      <Audio
        src={staticFile('music.wav')}
        volume={(f) =>
          interpolate(f, [0, 30, PROMO_DURATION - 60, PROMO_DURATION], [0, 0.5, 0.5, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        }
      />
    </div>
  );
};
