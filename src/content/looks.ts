/** How everybody looks. The drawings (src/ui/Art.tsx) and the 3D models (src/world/students.ts) both read this, so they match. All of them are students. */
export type Hair = 'short' | 'quiff' | 'curly' | 'topi' | 'bun' | 'pony' | 'braids' | 'long';
export interface Look { hair: Hair; ink: string; skin: string; top: string; wear: 'tee' | 'hoodie' | 'shirt' | 'kurta' | 'vest'; legs: string; bag: string; book?: string }

export const LOOKS: Record<string, Look> = {
  ram: { hair: 'short', ink: '#1d2833', skin: '#dba67c', top: '#d9962b', wear: 'hoodie', legs: '#4a6c9b', bag: '#3f5a49' },
  bishnu: { hair: 'topi', ink: '#1d2833', skin: '#c98d62', top: '#4f7ea6', wear: 'shirt', legs: '#4d4a52', bag: '#6b4a35' },
  gita: { hair: 'braids', ink: '#231a18', skin: '#dba67c', top: '#3a78b5', wear: 'kurta', legs: '#e9dfca', bag: '#a8483f' },
  anita: { hair: 'bun', ink: '#1d2833', skin: '#c98d62', top: '#c4513f', wear: 'tee', legs: '#3c5478', bag: '#e0a63f', book: '#2f8f83' },
  hari: { hair: 'quiff', ink: '#231a18', skin: '#a86f48', top: '#d9682b', wear: 'shirt', legs: '#6a6355', bag: '#2c5963' },
  maya: { hair: 'long', ink: '#1d2833', skin: '#dba67c', top: '#7a4fa3', wear: 'hoodie', legs: '#3b4a63', bag: '#d9b13c' },
  suman: { hair: 'curly', ink: '#1a1412', skin: '#a86f48', top: '#2f8f83', wear: 'vest', legs: '#4d4a52', bag: '#7a3b45', book: '#d9682b' },
  sita: { hair: 'pony', ink: '#231a18', skin: '#c98d62', top: '#a84a78', wear: 'kurta', legs: '#e9dfca', bag: '#3a5f8a', book: '#e0a63f' },
};

/** The other students on the street. */
export const CROWD: Look[] = [
  { hair: 'short', ink: '#1a1412', skin: '#a86f48', top: '#355c7d', wear: 'tee', legs: '#6a6355', bag: '#c4513f' },
  { hair: 'pony', ink: '#1d2833', skin: '#dba67c', top: '#5f9a63', wear: 'hoodie', legs: '#3c5478', bag: '#7a4fa3' },
  { hair: 'quiff', ink: '#1d2833', skin: '#c98d62', top: '#8a3f45', wear: 'vest', legs: '#4d4a52', bag: '#33506b' },
  { hair: 'long', ink: '#231a18', skin: '#c98d62', top: '#c9a24a', wear: 'kurta', legs: '#7a3b45', bag: '#2f8f83' },
  { hair: 'curly', ink: '#1a1412', skin: '#dba67c', top: '#d97b4a', wear: 'hoodie', legs: '#4a6c9b', bag: '#3b4a63' },
  { hair: 'braids', ink: '#1a1412', skin: '#a86f48', top: '#ece4d2', wear: 'shirt', legs: '#33506b', bag: '#a8483f', book: '#5f9a63' },
  { hair: 'short', ink: '#231a18', skin: '#dba67c', top: '#ece4d2', wear: 'shirt', legs: '#33506b', bag: '#4d4a52' },
  { hair: 'bun', ink: '#231a18', skin: '#a86f48', top: '#5a7fa8', wear: 'vest', legs: '#4d4a52', bag: '#d9962b', book: '#8a3f45' },
  { hair: 'topi', ink: '#1a1412', skin: '#a86f48', top: '#6b5a86', wear: 'hoodie', legs: '#6a6355', bag: '#2c5963' },
];
