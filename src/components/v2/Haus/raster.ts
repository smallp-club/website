/** Erzeugt mit dem Haus in Blender. Anteile am Bild, Fenster von oben links gezählt.
 *  Das erste ist von Anfang an hell, die anderen gehen in dieser Reihenfolge an. */

export interface Raster {
  spalten: number;
  links: number;
  oben: number;
  breite: number;
  hoehe: number;
  hell: readonly number[];
}

export const RASTER: Record<'schmal' | 'breit', Raster> = {
  schmal: {
    spalten: 10,
    links: 0.00847,
    oben: 0.03566,
    breite: 0.09831,
    hoehe: 0.09078,
    hell: [
      55, 86, 62, 54, 23, 82, 93, 96, 60, 14, 25, 43, 38, 45, 89, 32, 81, 74, 36, 8, 7, 5, 17, 57,
      64, 29, 71, 30, 51, 80, 28, 95, 6, 84, 12, 99, 78, 49, 1, 26, 19, 37, 53, 91, 68,
    ],
  },
  breit: {
    spalten: 20,
    links: 0.01271,
    oben: 0.0953,
    breite: 0.04872,
    hoehe: 0.15524,
    hell: [
      90, 83, 56, 51, 23, 79, 92, 94, 55, 14, 24, 40, 39, 42, 88, 34, 76, 65, 35, 8, 5, 2, 16, 54,
      58, 29, 64, 32, 48, 71, 28, 93, 3, 80, 12, 99, 68, 46, 1, 26, 18, 37, 50, 89, 61,
    ],
  },
};
