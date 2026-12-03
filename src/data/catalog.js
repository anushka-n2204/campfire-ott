export const OTT_PLATFORMS = {
  prime: { id: 'prime', name: 'Prime Video', color: '#00A8E1', badge: 'PRIME', logoUrl: '/logos/prime.svg' },
  netflix: { id: 'netflix', name: 'Netflix', color: '#E50914', badge: 'NETFLIX', logoUrl: '/logos/netflix.svg' },
  hulu: { id: 'hulu', name: 'Hulu', color: '#1CE783', badge: 'HULU', logoUrl: '/logos/hulu.svg' },
  youtube: { id: 'youtube', name: 'YouTube', color: '#FF0033', badge: 'YOUTUBE', logoUrl: '/logos/youtube.svg' }
};

export const MOODS = [
  { id: 'chill', label: 'Chill & Unwind', icon: '🌊', description: 'Easygoing, comforting, low-stakes' },
  { id: 'hyped', label: 'Hyped & Energetic', icon: '⚡', description: 'Fast-paced, high energy, adrenaline' },
  { id: 'funny', label: 'Laugh Out Loud', icon: '😂', description: 'Witty banter, light comedy, upbeat' },
  { id: 'curious', label: 'Curious & Mind-Bent', icon: '🧠', description: 'Docs, sci-fi puzzles, deep dives' },
  { id: 'cozy', label: 'Cozy & Nostalgic', icon: '☕', description: 'Warm stories, feel-good, comforting' },
  { id: 'thrilled', label: 'Edge of Seat', icon: '🔥', description: 'Suspense, mystery, gripping drama' },
  { id: 'melancholy', label: 'Reflective & Indie', icon: '🌙', description: 'Emotional, atmospheric, slow cinema' }
];

export const RAW_CATALOG = [
  {
    id: 'fallout',
    title: 'Fallout',
    year: 2024,
    type: 'Series',
    platform: 'prime',
    genres: ['Sci-Fi', 'Action', 'Dark Comedy'],
    moods: ['hyped', 'thrilled', 'curious'],
    idealTimeOfDay: ['evening', 'afternoon'],
    durationMinutes: 55,
    pacing: 'fast',
    rating: 8.4,
    maturity: 'TV-MA',
    accent: '#eab308',
    tagline: 'Vault meets wasteland in darkly funny retro-futuristic chaos.',
    synopsis: 'Two hundred years after the apocalypse, a gentle Vault dweller leaves comfort behind to navigate a wildly unpredictable wasteland.',
    deepLink: 'primevideo://watch/fallout-s1e1',
    scenes: [
      { time: 0, label: 'Vault 33 Opening Celebration', caption: 'Warm 1950s retro-futurism before everything turns upside down.' },
      { time: 30, label: 'Crossing Into the Wasteland', caption: 'Lucy steps onto the surface for the first time.' },
      { time: 60, label: 'Filly Market Standoff', caption: 'The Ghoul, Maximus, and Lucy cross paths.' }
    ]
  },
  {
    id: 'bear',
    title: 'The Bear',
    year: 2023,
    type: 'Series',
    platform: 'hulu',
    genres: ['Drama', 'Comedy'],
    moods: ['hyped', 'funny', 'melancholy'],
    idealTimeOfDay: ['evening', 'afternoon'],
    durationMinutes: 32,
    pacing: 'fast',
    rating: 8.6,
    maturity: 'TV-MA',
    accent: '#f97316',
    tagline: 'High-heat kitchen pressure, found family, and chaotic brilliance.',
    synopsis: 'A world-class chef returns to Chicago to run his family sandwich shop alongside a stubborn crew.',
    deepLink: 'hulu://watch/the-bear',
    scenes: [
      { time: 0, label: 'Morning Prep Rush', caption: 'Knives flying and timers beeping before doors open.' },
      { time: 30, label: 'Yes Chef!', caption: 'Turning chaos into culinary precision.' },
      { time: 60, label: 'Family Dinner Table', caption: 'A quiet breath after service closes.' }
    ]
  },
  {
    id: 'spider-verse',
    title: 'Spider-Man: Across the Spider-Verse',
    year: 2023,
    type: 'Movie',
    platform: 'netflix',
    genres: ['Animation', 'Action', 'Sci-Fi'],
    moods: ['hyped', 'curious', 'funny'],
    idealTimeOfDay: ['afternoon', 'evening'],
    durationMinutes: 140,
    pacing: 'fast',
    rating: 8.6,
    maturity: 'PG',
    accent: '#ec4899',
    tagline: 'A kaleidoscopic multiverse ride made for loud speakers and company.',
    synopsis: 'Miles Morales catapults across the Multiverse, meeting a team of Spider-People charged with protecting its existence.',
    deepLink: 'netflix://watch/across-the-spider-verse',
    scenes: [
      { time: 0, label: 'Gwen on Earth-65', caption: 'Watercolor skies and drumming angst.' },
      { time: 30, label: 'Mumbattan Chase', caption: 'High-energy comic panels exploding in motion.' },
      { time: 60, label: 'Spider-Society Confrontation', caption: 'Hundreds of Spider-heroes in pursuit.' }
    ]
  },
  {
    id: 'chef-show',
    title: 'The Chef Show',
    year: 2020,
    type: 'Docuseries',
    platform: 'netflix',
    genres: ['Food', 'Documentary', 'Lifestyle'],
    moods: ['chill', 'cozy', 'funny'],
    idealTimeOfDay: ['morning', 'afternoon', 'late_night'],
    durationMinutes: 28,
    pacing: 'slow',
    rating: 8.2,
    maturity: 'TV-MA',
    accent: '#f59e0b',
    tagline: 'Sizzling pans, easy banter, and zero stress.',
    synopsis: 'Jon Favreau and chef Roy Choi cook alongside friends, filmmakers, and culinary legends.',
    deepLink: 'netflix://watch/the-chef-show',
    scenes: [
      { time: 0, label: 'Grilled Cheese Mastery', caption: 'Crispy buttered sourdough and melted cheddar.' },
      { time: 30, label: 'Austin Brisket Pit', caption: 'Slow smoke and good stories.' },
      { time: 60, label: 'Late-Night Ramen Lab', caption: 'Rich broth simmered for hours.' }
    ]
  },
  {
    id: 'grand-tour',
    title: 'The Grand Tour: Sand Job',
    year: 2024,
    type: 'Special',
    platform: 'prime',
    genres: ['Adventure', 'Comedy', 'Unscripted'],
    moods: ['funny', 'chill', 'hyped'],
    idealTimeOfDay: ['afternoon', 'evening'],
    durationMinutes: 135,
    pacing: 'medium',
    rating: 8.3,
    maturity: 'TV-14',
    accent: '#d97706',
    tagline: 'Three friends, dubious convertibles, and Sahara mayhem.',
    synopsis: 'Clarkson, Hammond, and May tackle a grueling desert crossing across Mauritania in modified sports cars.',
    deepLink: 'primevideo://watch/grand-tour-sand-job',
    scenes: [
      { time: 0, label: 'The Iron Ore Train', caption: 'Lowering three sports cars onto the Sahara track.' },
      { time: 30, label: 'Dune Breakdowns', caption: 'Improvised desert engineering.' },
      { time: 60, label: 'Atlantic Finish Line', caption: 'Salt spray and victory banter.' }
    ]
  },
  {
    id: 'past-lives',
    title: 'Past Lives',
    year: 2023,
    type: 'Movie',
    platform: 'prime',
    genres: ['Romance', 'Drama', 'Indie'],
    moods: ['melancholy', 'cozy', 'chill'],
    idealTimeOfDay: ['late_night', 'evening'],
    durationMinutes: 106,
    pacing: 'slow',
    rating: 7.9,
    maturity: 'PG-13',
    accent: '#818cf8',
    tagline: 'Tender, quiet reflections on fate, time, and who we almost were.',
    synopsis: 'Nora and Hae Sung, deeply connected childhood friends, reunite in New York two decades later.',
    deepLink: 'primevideo://watch/past-lives',
    scenes: [
      { time: 0, label: 'Seoul Walk Home', caption: 'Childhood innocence on sloping stone steps.' },
      { time: 30, label: 'Video Calls Across Timezones', caption: 'Twelve years later, reconnecting online.' },
      { time: 60, label: 'East Village Night Walk', caption: 'Quiet neon streets and unspoken goodbyes.' }
    ]
  },
  {
    id: 'kurzgesagt-universe',
    title: 'The Edge of the Observable Universe',
    year: 2024,
    type: 'Short Film',
    platform: 'youtube',
    genres: ['Science', 'Documentary', 'Animation'],
    moods: ['curious', 'chill', 'cozy'],
    idealTimeOfDay: ['morning', 'afternoon', 'late_night'],
    durationMinutes: 16,
    pacing: 'medium',
    rating: 9.0,
    maturity: 'TV-G',
    accent: '#06b6d4',
    tagline: 'Bite-sized cosmic wonder tailored for coffee breaks or midnight curiosity.',
    synopsis: 'A crisp visual journey through galaxies, cosmic expansion, and what lies beyond the cosmic horizon.',
    deepLink: 'youtube://watch/edge-of-universe',
    scenes: [
      { time: 0, label: 'Leaving the Milky Way', caption: 'Zooming past local galaxy clusters.' },
      { time: 30, label: 'Cosmic Web Filaments', caption: 'Structures spanning billions of light-years.' },
      { time: 60, label: 'Beyond the Horizon', caption: 'Where light will never reach us.' }
    ]
  },
  {
    id: 'only-murders',
    title: 'Only Murders in the Building',
    year: 2023,
    type: 'Series',
    platform: 'hulu',
    genres: ['Mystery', 'Comedy'],
    moods: ['cozy', 'funny', 'curious'],
    idealTimeOfDay: ['evening', 'late_night', 'afternoon'],
    durationMinutes: 35,
    pacing: 'medium',
    rating: 8.1,
    maturity: 'TV-MA',
    accent: '#f43f5e',
    tagline: 'Autumn coats, Upper West Side secrets, and playful whodunit twists.',
    synopsis: 'Three strangers obsessed with true crime suddenly find themselves wrapped up in a murder in their apartment building.',
    deepLink: 'hulu://watch/only-murders',
    scenes: [
      { time: 0, label: 'The Arconia Elevator', caption: 'Three true-crime fans meet by chance.' },
      { time: 30, label: 'Midnight Podcast Recording', caption: 'Clues pinned to a corkboard.' },
      { time: 60, label: 'Secret Passageways', caption: 'Uncovering hidden doors behind the walls.' }
    ]
  },
  {
    id: 'f1-drive',
    title: 'Formula 1: Drive to Survive',
    year: 2024,
    type: 'Docuseries',
    platform: 'netflix',
    genres: ['Sports', 'Documentary'],
    moods: ['hyped', 'thrilled'],
    idealTimeOfDay: ['morning', 'afternoon', 'evening'],
    durationMinutes: 42,
    pacing: 'fast',
    rating: 8.5,
    maturity: 'TV-MA',
    accent: '#dc2626',
    tagline: '200 mph rivalries, pit-wall drama, and pure weekend energy.',
    synopsis: 'Drivers, managers, and team owners live life in the fast lane across a relentless Formula 1 season.',
    deepLink: 'netflix://watch/drive-to-survive',
    scenes: [
      { time: 0, label: 'Lights Out in Bahrain', caption: 'Engines roaring on opening grid.' },
      { time: 30, label: 'Paddock Contract Rumors', caption: 'High-stakes negotiations behind closed doors.' },
      { time: 60, label: 'Rain at Silverstone', caption: 'Split-second tire calls.' }
    ]
  },
  {
    id: 'lofi-tokyo',
    title: 'Midnight Walk Through Rainy Tokyo (4K HDR)',
    year: 2024,
    type: 'Ambient',
    platform: 'youtube',
    genres: ['Ambient', 'Travel', 'Music'],
    moods: ['chill', 'cozy', 'melancholy'],
    idealTimeOfDay: ['late_night', 'morning'],
    durationMinutes: 25,
    pacing: 'slow',
    rating: 8.9,
    maturity: 'TV-G',
    accent: '#a855f7',
    tagline: 'Neon reflections, soft rain acoustics, and gentle decompression.',
    synopsis: 'A peaceful binaural-audio stroll through Shinjuku side streets and lantern alleys in light rain.',
    deepLink: 'youtube://watch/rainy-tokyo-4k',
    scenes: [
      { time: 0, label: 'Shinjuku Crossing', caption: 'Umbrellas glowing under neon reflections.' },
      { time: 30, label: 'Omoide Yokocho Alley', caption: 'Steam rising from late-night izakayas.' },
      { time: 60, label: 'Quiet Station Platform', caption: 'Soft rain and distant train chimes.' }
    ]
  }
];

export const CATALOG = RAW_CATALOG.map((item) => ({
  ...item,
  posterUrl: `/posters/${item.id}.svg`
}));
