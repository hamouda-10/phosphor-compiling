export const MEDIA = {
  heroLoopVideo:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_052837_d9e45929-36e7-4080-b7ae-1d6e0b3612fc.mp4',
  heroPosterStill:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_052643_7d69d62b-d00e-4d3d-b505-11c8a6880ff8.png&w=1920&q=85',
  diveVideo:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_052900_326755b7-0208-470f-a280-cf6feb400b92.mp4',
  returnVideo:
    'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/84e0f229-61cf-4457-a722-5f6e53f55f9d.mp4',
  crtStill:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_052834_0c2266d6-ecd0-4214-9c0f-962ee0a75f91.png&w=1920&q=85',
  posterSheet:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_052646_70e44779-a76d-4d71-8b3b-22a0ff0cc17d.png&w=2048&q=85',
  pcGlb:
    'https://cdn.jsdelivr.net/gh/MahumSamar/crt-dive-studio-model@v1/pc.glb',
} as const;

export interface UserPortrait {
  id: string;
  channel: string;
  src: string;
  label: string;
  sublabel: string;
  objectPosition: string;
}

export const USER_PORTRAITS: UserPortrait[] = [
  {
    id: '01',
    channel: 'CH-01',
    src: '/assets/aistudio/1F44706A-A0AC-4850-B30F-53F006238A76__2__03220c09.png',
    label: 'CREATOR SIGNAL',
    sublabel: 'STUDIO PORTRAIT · LIVE FEED',
    objectPosition: '50% 20%',
  },
  {
    id: '02',
    channel: 'CH-02',
    src: '/assets/aistudio/621DC156-F7AD-4184-B616-15BDFEDD618C_00b05c0c.png',
    label: 'FULL PRESENCE',
    sublabel: 'AMBIENT LIGHT · FRAME 02',
    objectPosition: '50% 22%',
  },
  {
    id: '03',
    channel: 'CH-03',
    src: '/assets/aistudio/7c7a7fae50a0381c9bf07b8e32708857_c3a0659a.jpeg',
    label: 'DIRECT LINE',
    sublabel: 'OPEN CHANNEL · FRAME 03',
    objectPosition: '50% 18%',
  },
];

export interface OfferPanelData {
  num: string;
  filled: number;
  word: string;
  copyLines: [string, string];
}

export const OFFER_PANELS: OfferPanelData[] = [
  {
    num: '01',
    filled: 1,
    word: '64K',
    copyLines: [
      'BUILDERS ALREADY SHIPPING',
      'WORLDS ON OPEN CREATIVE RAILS.',
    ],
  },
  {
    num: '02',
    filled: 2,
    word: 'OPEN',
    copyLines: [
      'EVERY TOOL IS FORKABLE.',
      'TAKE IT APART, MAKE IT YOURS.',
    ],
  },
  {
    num: '03',
    filled: 3,
    word: '1UP',
    copyLines: [
      'DROP A COIN, RUN ANY WORLD',
      'THE COMMUNITY HAS BUILT.',
    ],
  },
  {
    num: '04',
    filled: 4,
    word: 'CREW',
    copyLines: [
      '900+ MAKERS SWAPPING CODE,',
      'SPRITES AND SOUND EVERY WEEK.',
    ],
  },
];

export const MARQUEE_ITEMS = [
  'BIT FOREST',
  'KERNEL KIDS',
  'NULL ISLAND',
  'RAM RIDERS',
  'SIGNAL LOST',
  'BYTE HARBOR',
  'SPRITE CLUB',
] as const;

export interface PosterCardData {
  title: string;
  crew: string;
  pos: string;
}

export const POSTER_CARDS: PosterCardData[] = [
  { title: 'RAM RIDERS', crew: 'Crew of 12', pos: '96.69% 3.51%' },
  { title: 'BIT FOREST', crew: 'Crew of 8', pos: '3.40% 3.51%' },
  { title: 'SIGNAL LOST', crew: 'Crew of 5', pos: '3.40% 94.03%' },
  { title: 'NULL ISLAND', crew: 'Crew of 9', pos: '96.69% 94.03%' },
  { title: 'RAM RIDERS II', crew: 'Crew of 15', pos: '96.69% 3.51%' },
  { title: 'BIT FOREST: ROOTS', crew: 'Crew of 6', pos: '3.40% 3.51%' },
];
