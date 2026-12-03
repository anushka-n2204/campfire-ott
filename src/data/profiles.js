export const INITIAL_PROFILES = [
  {
    id: 'anushka',
    name: 'Anushka',
    avatar: '👩🏽‍💻',
    color: '#38bdf8',
    subscriptions: ['prime', 'netflix', 'disney', 'youtube'],
    preferredGenres: {
      'Sci-Fi': 0.92,
      Mystery: 0.85,
      Comedy: 0.72,
      Documentary: 0.78,
      Drama: 0.68,
      Animation: 0.75
    },
    moodBias: { curious: 0.9, chill: 0.75, thrilled: 0.7 },
    history: [
      { titleId: 'severance', action: 'completed', completion: 1.0, liked: true },
      { titleId: 'kurzgesagt-universe', action: 'rewatched', completion: 1.0, liked: true },
      { titleId: 'f1-drive', action: 'skipped', completion: 0.15, liked: false }
    ]
  },
  {
    id: 'rohan',
    name: 'Rohan',
    avatar: '🎧',
    color: '#f97316',
    subscriptions: ['prime', 'netflix', 'hulu', 'youtube'],
    preferredGenres: {
      Action: 0.9,
      Comedy: 0.88,
      Sports: 0.86,
      Food: 0.82,
      'Sci-Fi': 0.7,
      Mystery: 0.6
    },
    moodBias: { hyped: 0.92, funny: 0.9, chill: 0.65 },
    history: [
      { titleId: 'fallout', action: 'completed', completion: 0.95, liked: true },
      { titleId: 'f1-drive', action: 'rewatched', completion: 1.0, liked: true },
      { titleId: 'past-lives', action: 'skipped', completion: 0.2, liked: false }
    ]
  },
  {
    id: 'maya',
    name: 'Maya',
    avatar: '🍿',
    color: '#ec4899',
    subscriptions: ['netflix', 'disney', 'apple', 'youtube'],
    preferredGenres: {
      Animation: 0.92,
      'Feel-Good': 0.9,
      Comedy: 0.85,
      Indie: 0.82,
      Romance: 0.78,
      Food: 0.76
    },
    moodBias: { cozy: 0.95, funny: 0.85, melancholy: 0.75 },
    history: [
      { titleId: 'ted-lasso', action: 'rewatched', completion: 1.0, liked: true },
      { titleId: 'inside-out-2', action: 'completed', completion: 1.0, liked: true },
      { titleId: 'andor', action: 'skipped', completion: 0.25, liked: false }
    ]
  }
];
