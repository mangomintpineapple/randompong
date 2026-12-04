export type DivisionMode = 'bySize' | 'byCount';

export type RemainderStrategy = 'balanced' | 'fillFirst';

export type ThemeCategory =
  | 'animals'
  | 'plants'
  | 'pureKorean'
  | 'space'
  | 'desserts'
  | 'weather'
  | 'gems'
  | 'fairytale'
  | 'mix';

export type NameSuffix = 'none' | 'modum' | 'team' | 'jo';

export interface Student {
  id: string;
  name: string;
  createdAt: number;
}

export interface PastelPalette {
  id: string;
  label: string;
  cardBg: string;
  cardHoverBg: string;
  cardBorder: string;
  headerTint: string;
  swatchColor: string;
  inkText: string;
  mutedInkText: string;
}

export interface Group {
  id: string;
  name: string;
  baseName: string;
  themeCategory: Exclude<ThemeCategory, 'mix'>;
  colorIndex: number;
  students: Student[];
}

export type RevealEffect = 'sequential' | 'instant';

export interface GroupSettings {
  divisionMode: DivisionMode;
  targetGroupSize: number;
  targetGroupCount: number;
  remainderStrategy: RemainderStrategy;
  themeCategory: ThemeCategory;
  nameSuffix: NameSuffix;
  autoAssignOnEnter: boolean;
  revealEffect: RevealEffect;
  soundEffects: boolean;
}
