// Laadt een regelset op naam.
export async function laadSet(naam) {
  if (naam === 'wingspan') return (await import('./wingspan/set.mjs')).maakWingspan();
  if (naam === 'academie') return (await import('../src/data/set.js')).maakAcademie();
  if (naam.endsWith('.mjs') || naam.endsWith('.js')) return (await import(naam)).default();
  throw new Error(`Onbekende set ${naam}`);
}
