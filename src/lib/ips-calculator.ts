// IPS calculation utilities - Privacy First: no grades stored

export interface CourseGrade {
  courseId: string;
  courseName: string;
  sks: number;
  nilai: number | null;
}

export interface GradePoint {
  letter: string;
  point: number;
  minScore: number;
}

export const GRADE_SCALE: GradePoint[] = [
  { letter: "A",  point: 4.00, minScore: 86 },
  { letter: "A-", point: 3.70, minScore: 80 },
  { letter: "B+", point: 3.30, minScore: 75 },
  { letter: "B",  point: 3.00, minScore: 70 },
  { letter: "B-", point: 2.70, minScore: 66 },
  { letter: "C+", point: 2.30, minScore: 61 },
  { letter: "C",  point: 2.00, minScore: 56 },
  { letter: "D",  point: 1.00, minScore: 41 },
  { letter: "E",  point: 0.00, minScore: 0 },
];

export function getGradePoint(score: number): GradePoint {
  for (const gp of GRADE_SCALE) {
    if (score >= gp.minScore) return gp;
  }
  return GRADE_SCALE[GRADE_SCALE.length - 1];
}

export function calculateIPS(grades: CourseGrade[]): number | null {
  const valid = grades.filter(g => g.nilai !== null && g.nilai >= 0);
  if (valid.length === 0) return null;

  let totalBobot = 0;
  let totalSKS = 0;

  for (const g of valid) {
    const gp = getGradePoint(g.nilai!);
    totalBobot += gp.point * g.sks;
    totalSKS += g.sks;
  }

  if (totalSKS === 0) return null;
  return Math.round((totalBobot / totalSKS) * 100) / 100;
}

export type ColorLabel = "Hijau" | "Biru" | "Kuning" | "Merah";

export function getColorLabel(ips: number): ColorLabel {
  if (ips >= 3.80) return "Hijau";
  if (ips >= 3.50) return "Biru";
  if (ips >= 3.00) return "Kuning";
  return "Merah";
}

export function getColorClasses(color: ColorLabel | null): {
  bg: string;
  bgLight: string;
  text: string;
  border: string;
} {
  switch (color) {
    case "Hijau":
      return { bg: "bg-ips-hijau", bgLight: "bg-ips-hijau-light", text: "ips-hijau", border: "border-ips-hijau/30" };
    case "Biru":
      return { bg: "bg-ips-biru", bgLight: "bg-ips-biru-light", text: "ips-biru", border: "border-ips-biru/30" };
    case "Kuning":
      return { bg: "bg-ips-kuning", bgLight: "bg-ips-kuning-light", text: "ips-kuning", border: "border-ips-kuning/30" };
    case "Merah":
      return { bg: "bg-ips-merah", bgLight: "bg-ips-merah-light", text: "ips-merah", border: "border-ips-merah/30" };
    default:
      return { bg: "bg-muted", bgLight: "bg-muted", text: "text-muted-foreground", border: "border-border" };
  }
}
