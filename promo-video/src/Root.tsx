import React from 'react';
import { Composition } from 'remotion';
import { Promo, PROMO_DURATION } from './Promo';
import { CoverComp, LogoComp } from './brand';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Promo"
      component={Promo}
      durationInFrames={PROMO_DURATION}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="LogoFull"
      component={LogoComp}
      durationInFrames={1}
      fps={30}
      width={1024}
      height={1024}
      defaultProps={{ detail: 'full' as const }}
    />
    <Composition
      id="LogoIcon"
      component={LogoComp}
      durationInFrames={1}
      fps={30}
      width={1024}
      height={1024}
      defaultProps={{ detail: 'icon' as const }}
    />
    <Composition
      id="Cover"
      component={CoverComp}
      durationInFrames={1}
      fps={30}
      width={1200}
      height={630}
      defaultProps={{ tag: 'THI ONLINE VB2', title: 'HỆ THỐNG LUYỆN THI VB2', subtitle: 'Nền tảng thi trực tuyến' }}
    />
  </>
);
