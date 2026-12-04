import { PASTEL_PALETTES, THEME_NAMES } from '../data/groupThemes';
import {
  Group,
  GroupSettings,
  NameSuffix,
  Student,
  ThemeCategory,
} from '../types/group';

const ALL_CATEGORIES = Object.keys(THEME_NAMES) as Exclude<
  ThemeCategory,
  'mix'
>[];

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatGroupName(baseName: string, suffix: NameSuffix): string {
  switch (suffix) {
    case 'modum':
      return `${baseName} 모둠`;
    case 'team':
      return `${baseName} 팀`;
    case 'jo':
      return `${baseName} 조`;
    default:
      return baseName;
  }
}

export function generateGroupNameEntry(
  theme: ThemeCategory,
  excludeBaseNames: Set<string>
): { baseName: string; themeCategory: Exclude<ThemeCategory, 'mix'> } {
  const pool: { baseName: string; themeCategory: Exclude<ThemeCategory, 'mix'> }[] =
    [];

  if (theme === 'mix') {
    for (const cat of ALL_CATEGORIES) {
      for (const name of THEME_NAMES[cat]) {
        if (!excludeBaseNames.has(name)) {
          pool.push({ baseName: name, themeCategory: cat });
        }
      }
    }
  } else {
    for (const name of THEME_NAMES[theme]) {
      if (!excludeBaseNames.has(name)) {
        pool.push({ baseName: name, themeCategory: theme });
      }
    }
  }

  if (pool.length > 0) {
    const picked = pool[Math.floor(Math.random() * pool.length)];
    return picked;
  }

  // Fallback if all names in a single theme are exhausted (e.g. > 24 groups)
  const fallbackCategory: Exclude<ThemeCategory, 'mix'> =
    theme === 'mix'
      ? ALL_CATEGORIES[Math.floor(Math.random() * ALL_CATEGORIES.length)]
      : theme;
  const baseCandidates = THEME_NAMES[fallbackCategory];
  const base =
    baseCandidates[Math.floor(Math.random() * baseCandidates.length)];
  let index = 2;
  while (excludeBaseNames.has(`${base} ${index}`)) {
    index++;
  }
  return {
    baseName: `${base} ${index}`,
    themeCategory: fallbackCategory,
  };
}

export function computeGroupSizes(
  totalStudents: number,
  settings: GroupSettings
): number[] {
  if (totalStudents <= 0) return [];

  if (settings.divisionMode === 'byCount') {
    const count = Math.max(1, Math.min(settings.targetGroupCount, totalStudents));
    const base = Math.floor(totalStudents / count);
    const remainder = totalStudents % count;
    return Array.from({ length: count }, (_, idx) =>
      idx < remainder ? base + 1 : base
    );
  }

  const targetSize = Math.max(1, settings.targetGroupSize);
  const numGroups = Math.max(1, Math.ceil(totalStudents / targetSize));

  if (settings.remainderStrategy === 'fillFirst') {
    const sizes: number[] = [];
    let remaining = totalStudents;
    for (let i = 0; i < numGroups; i++) {
      const take = Math.min(targetSize, remaining);
      sizes.push(take);
      remaining -= take;
    }
    return sizes;
  }

  // Balanced distribution across numGroups so sizes differ by at most 1
  const base = Math.floor(totalStudents / numGroups);
  const remainder = totalStudents % numGroups;
  return Array.from({ length: numGroups }, (_, idx) =>
    idx < remainder ? base + 1 : base
  );
}

export function assignStudentsToGroups(
  students: Student[],
  settings: GroupSettings
): Group[] {
  if (students.length === 0) return [];

  const shuffledStudents = shuffleArray(students);
  const sizes = computeGroupSizes(shuffledStudents.length, settings);
  const usedNames = new Set<string>();
  const colorOrder = shuffleArray(
    Array.from({ length: PASTEL_PALETTES.length }, (_, i) => i)
  );

  const groups: Group[] = [];
  let cursor = 0;

  for (let i = 0; i < sizes.length; i++) {
    const chunk = shuffledStudents.slice(cursor, cursor + sizes[i]);
    cursor += sizes[i];

    const entry = generateGroupNameEntry(settings.themeCategory, usedNames);
    usedNames.add(entry.baseName);

    groups.push({
      id: `group-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      baseName: entry.baseName,
      name: formatGroupName(entry.baseName, settings.nameSuffix),
      themeCategory: entry.themeCategory,
      colorIndex: colorOrder[i % colorOrder.length],
      students: chunk,
    });
  }

  return groups;
}

export function addStudentToExistingGroups(
  student: Student,
  currentGroups: Group[],
  settings: GroupSettings
): Group[] {
  if (currentGroups.length === 0) {
    return assignStudentsToGroups([student], settings);
  }

  if (settings.divisionMode === 'byCount') {
    const targetCount = Math.max(1, settings.targetGroupCount);
    if (currentGroups.length < targetCount) {
      const usedNames = new Set(currentGroups.map((g) => g.baseName));
      const usedColors = new Set(currentGroups.map((g) => g.colorIndex));
      const availableColors = Array.from(
        { length: PASTEL_PALETTES.length },
        (_, i) => i
      ).filter((c) => !usedColors.has(c));
      const colorIndex =
        availableColors.length > 0
          ? availableColors[Math.floor(Math.random() * availableColors.length)]
          : currentGroups.length % PASTEL_PALETTES.length;
      const entry = generateGroupNameEntry(settings.themeCategory, usedNames);

      return [
        ...currentGroups,
        {
          id: `group-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          baseName: entry.baseName,
          name: formatGroupName(entry.baseName, settings.nameSuffix),
          themeCategory: entry.themeCategory,
          colorIndex,
          students: [student],
        },
      ];
    }
  } else {
    // bySize: check if all groups have reached targetGroupSize
    const targetSize = Math.max(1, settings.targetGroupSize);
    const hasRoom = currentGroups.some((g) => g.students.length < targetSize);
    if (!hasRoom) {
      const usedNames = new Set(currentGroups.map((g) => g.baseName));
      const usedColors = new Set(currentGroups.map((g) => g.colorIndex));
      const availableColors = Array.from(
        { length: PASTEL_PALETTES.length },
        (_, i) => i
      ).filter((c) => !usedColors.has(c));
      const colorIndex =
        availableColors.length > 0
          ? availableColors[Math.floor(Math.random() * availableColors.length)]
          : currentGroups.length % PASTEL_PALETTES.length;
      const entry = generateGroupNameEntry(settings.themeCategory, usedNames);

      return [
        ...currentGroups,
        {
          id: `group-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          baseName: entry.baseName,
          name: formatGroupName(entry.baseName, settings.nameSuffix),
          themeCategory: entry.themeCategory,
          colorIndex,
          students: [student],
        },
      ];
    }
  }

  // Pick randomly among the groups with the fewest students
  const minCount = Math.min(...currentGroups.map((g) => g.students.length));
  const candidates = currentGroups
    .map((g, index) => ({ g, index }))
    .filter(({ g }) => g.students.length === minCount);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];

  return currentGroups.map((group, idx) =>
    idx === chosen.index
      ? { ...group, students: [...group.students, student] }
      : group
  );
}

export function getDivisionPreviewText(
  studentCount: number,
  settings: GroupSettings
): string {
  if (studentCount === 0) {
    if (settings.divisionMode === 'bySize') {
      return `학생을 입력하면 한 그룹당 약 ${settings.targetGroupSize}명씩 나뉩니다.`;
    }
    return `학생을 입력하면 전체 ${settings.targetGroupCount}개 그룹으로 나뉩니다.`;
  }

  const sizes = computeGroupSizes(studentCount, settings);
  const countsMap = new Map<number, number>();
  for (const s of sizes) {
    countsMap.set(s, (countsMap.get(s) ?? 0) + 1);
  }
  const summaryParts = Array.from(countsMap.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([size, count]) => `${size}명(${count}팀)`);

  return `총 ${studentCount}명 → ${sizes.length}개 그룹 · ${summaryParts.join(', ')}`;
}
