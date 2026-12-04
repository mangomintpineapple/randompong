import { useCallback, useEffect, useMemo, useState } from 'react';
import { GroupBoard } from './components/GroupBoard';
import { AppTab, Header } from './components/Header';
import { LadderView } from './components/LadderView';
import { PresentationModal } from './components/PresentationModal';
import { SettingsModal } from './components/SettingsModal';
import { StudentInputPanel } from './components/StudentInputPanel';
import { TimerClockView } from './components/TimerClockView';
import { SAMPLE_STUDENTS } from './data/groupThemes';
import { Group, GroupSettings, Student, ThemeCategory } from './types/group';
import {
  addStudentToExistingGroups,
  assignStudentsToGroups,
  formatGroupName,
  generateGroupNameEntry,
} from './utils/grouping';
import {
  playEnterPianoNote,
  playMozartPresenterSound,
  playTeamHarmonyNote,
} from './utils/sound';

const DEFAULT_SETTINGS: GroupSettings = {
  divisionMode: 'bySize',
  targetGroupSize: 4,
  targetGroupCount: 4,
  remainderStrategy: 'balanced',
  themeCategory: 'mix',
  nameSuffix: 'modum',
  autoAssignOnEnter: true,
  revealEffect: 'sequential',
  soundEffects: true,
};

interface RevealStep {
  studentId: string;
  groupId: string;
  teamIndex: number;
  memberIndex: number;
  teamSize: number;
  isKwang: boolean;
  isTeamStart: boolean;
}

function buildRevealQueue(targetGroups: Group[]): RevealStep[] {
  const queue: RevealStep[] = [];

  for (let gIdx = 0; gIdx < targetGroups.length; gIdx++) {
    const group = targetGroups[gIdx];
    const teamSize = group.students.length;
    for (let sIdx = 0; sIdx < teamSize; sIdx++) {
      const student = group.students[sIdx];
      const isLastInGroup = sIdx === teamSize - 1;
      queue.push({
        studentId: student.id,
        groupId: group.id,
        teamIndex: gIdx,
        memberIndex: sIdx,
        teamSize,
        isKwang: isLastInGroup && teamSize > 1,
        isTeamStart: sIdx === 0,
      });
    }
  }
  return queue;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('grouping');
  const [students, setStudents] = useState<Student[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [settings, setSettings] = useState<GroupSettings>(DEFAULT_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPresentationOpen, setIsPresentationOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [revealQueue, setRevealQueue] = useState<RevealStep[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [revealSessionId, setRevealSessionId] = useState(0);
  const [presenterIds, setPresenterIds] = useState<Record<string, string>>({});
  const [presenterSessionId, setPresenterSessionId] = useState(0);

  const isRevealing =
    revealQueue.length > 0 && revealedCount < revealQueue.length;

  const activeRevealGroupId = useMemo(() => {
    if (!isRevealing) return null;
    if (revealedCount === 0) {
      return revealQueue[0]?.groupId ?? null;
    }
    const lastRevealed = revealQueue[revealedCount - 1];
    const upcoming = revealQueue[revealedCount];
    // Keep spotlight on previous team briefly until next team's first card hits, or move to upcoming
    return upcoming?.isTeamStart ? upcoming.groupId : (lastRevealed?.groupId ?? null);
  }, [isRevealing, revealQueue, revealedCount]);

  const revealedStudentIds = useMemo(() => {
    if (!isRevealing) return null;
    return new Set(
      revealQueue.slice(0, revealedCount).map((item) => item.studentId)
    );
  }, [isRevealing, revealQueue, revealedCount]);

  const kwangStudentIds = useMemo(() => {
    return new Set(
      revealQueue.filter((item) => item.isKwang).map((item) => item.studentId)
    );
  }, [revealQueue]);

  const triggerReveal = useCallback(
    (
      targetGroups: Group[],
      activeSettings: GroupSettings = settings,
      force = false
    ) => {
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (
        reducedMotion ||
        (!force && activeSettings.revealEffect === 'instant') ||
        targetGroups.length === 0
      ) {
        setRevealQueue([]);
        setRevealedCount(0);
        return;
      }

      const queue = buildRevealQueue(targetGroups);
      if (queue.length === 0) {
        setRevealQueue([]);
        setRevealedCount(0);
        return;
      }

      setRevealSessionId((id) => id + 1);
      setRevealQueue(queue);
      setRevealedCount(0);
    },
    [settings]
  );

  useEffect(() => {
    if (!isRevealing) return;

    const currentItem = revealQueue[revealedCount];
    if (!currentItem) return;

    // Brisk rolled-chord arpeggio ("또로롱!") within each team, with brief breathing pause before next team
    const delayMs =
      revealedCount === 0
        ? 90
        : currentItem.isTeamStart
          ? 460
          : currentItem.isKwang
            ? 145
            : 115;

    const timer = window.setTimeout(() => {
      if (settings.soundEffects) {
        playTeamHarmonyNote(
          currentItem.teamIndex,
          currentItem.memberIndex,
          currentItem.teamSize
        );
      }
      setRevealedCount((prev) => prev + 1);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isRevealing, revealQueue, revealedCount, settings.soundEffects]);

  const handleSkipReveal = useCallback(() => {
    setRevealedCount(revealQueue.length);
  }, [revealQueue.length]);

  const handleReplayReveal = useCallback(() => {
    if (groups.length === 0) return;
    triggerReveal(groups, settings, true);
  }, [groups, settings, triggerReveal]);

  const handlePickPresenters = useCallback(() => {
    if (groups.length === 0) return;
    const nextPresenters: Record<string, string> = {};
    for (const group of groups) {
      if (group.students.length === 0) continue;
      const picked =
        group.students[Math.floor(Math.random() * group.students.length)];
      nextPresenters[group.id] = picked.id;
    }

    if (isRevealing) {
      setRevealedCount(revealQueue.length);
    }
    setPresenterIds(nextPresenters);
    setPresenterSessionId((id) => id + 1);

    if (settings.soundEffects) {
      playMozartPresenterSound();
    }
  }, [groups, isRevealing, revealQueue.length, settings.soundEffects]);

  const handleClearPresenters = useCallback(() => {
    setPresenterIds({});
  }, []);

  const assignedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const g of groups) {
      for (const s of g.students) {
        ids.add(s.id);
      }
    }
    return ids;
  }, [groups]);

  const hasUnassigned = useMemo(() => {
    if (students.length === 0) return false;
    return students.some((s) => !assignedIds.has(s.id));
  }, [students, assignedIds]);

  const handleAddNames = useCallback(
    (rawNames: string[]) => {
      const now = Date.now();
      const newStudents: Student[] = rawNames.map((name, idx) => ({
        id: `stu-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        createdAt: now + idx,
      }));

      setStudents((prev) => [...prev, ...newStudents]);

      if (settings.autoAssignOnEnter) {
        setRevealQueue([]);
        setRevealedCount(0);
        setGroups((prevGroups) => {
          let updated = prevGroups;
          for (const stu of newStudents) {
            updated = addStudentToExistingGroups(stu, updated, settings);
          }
          return updated;
        });
        if (settings.soundEffects) {
          playEnterPianoNote(students.length);
        }
      }
    },
    [settings, students.length]
  );

  const handleRemoveStudent = useCallback((studentId: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    setGroups((prev) =>
      prev
        .map((g) => ({
          ...g,
          students: g.students.filter((s) => s.id !== studentId),
        }))
        .filter((g) => g.students.length > 0)
    );
    setPresenterIds((prev) => {
      const next: Record<string, string> = {};
      for (const [gId, sId] of Object.entries(prev)) {
        if (sId !== studentId) next[gId] = sId;
      }
      return next;
    });
  }, []);

  const handleClearStudents = useCallback(() => {
    setStudents([]);
    setGroups([]);
    setRevealQueue([]);
    setRevealedCount(0);
    setPresenterIds({});
  }, []);

  const handleLoadSample = useCallback(() => {
    const now = Date.now();
    const sampleList: Student[] = SAMPLE_STUDENTS.map((name, idx) => ({
      id: `stu-sample-${now}-${idx}`,
      name,
      createdAt: now + idx,
    }));
    const newGroups = assignStudentsToGroups(sampleList, settings);
    setStudents(sampleList);
    setGroups(newGroups);
    setPresenterIds({});
    triggerReveal(newGroups, settings);
  }, [settings, triggerReveal]);

  const handleShuffleAll = useCallback(() => {
    if (students.length === 0) return;
    const newGroups = assignStudentsToGroups(students, settings);
    setGroups(newGroups);
    setPresenterIds({});
    triggerReveal(newGroups, settings);
  }, [students, settings, triggerReveal]);

  const handleRegenerateAllNames = useCallback(() => {
    setGroups((prev) => {
      if (prev.length === 0) return prev;
      const used = new Set<string>();
      return prev.map((group) => {
        const entry = generateGroupNameEntry(settings.themeCategory, used);
        used.add(entry.baseName);
        return {
          ...group,
          baseName: entry.baseName,
          themeCategory: entry.themeCategory,
          name: formatGroupName(entry.baseName, settings.nameSuffix),
        };
      });
    });
  }, [settings.themeCategory, settings.nameSuffix]);

  const handleRegenerateSingleName = useCallback(
    (groupId: string) => {
      setGroups((prev) => {
        const used = new Set(
          prev.filter((g) => g.id !== groupId).map((g) => g.baseName)
        );
        const target = prev.find((g) => g.id === groupId);
        if (target) {
          used.add(target.baseName);
        }
        const entry = generateGroupNameEntry(settings.themeCategory, used);
        return prev.map((g) =>
          g.id === groupId
            ? {
                ...g,
                baseName: entry.baseName,
                themeCategory: entry.themeCategory,
                name: formatGroupName(entry.baseName, settings.nameSuffix),
              }
            : g
        );
      });
    },
    [settings.themeCategory, settings.nameSuffix]
  );

  const handleRenameGroup = useCallback((groupId: string, newName: string) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, name: newName } : g))
    );
  }, []);

  const handleMoveStudent = useCallback(
    (studentId: string, fromGroupId: string, toGroupId: string) => {
      if (fromGroupId === toGroupId) return;
      setGroups((prev) => {
        const source = prev.find((g) => g.id === fromGroupId);
        const student = source?.students.find((s) => s.id === studentId);
        if (!student) return prev;

        return prev.map((g) => {
          if (g.id === fromGroupId) {
            return {
              ...g,
              students: g.students.filter((s) => s.id !== studentId),
            };
          }
          if (g.id === toGroupId) {
            return { ...g, students: [...g.students, student] };
          }
          return g;
        });
      });
    },
    []
  );

  const handleSaveSettings = useCallback(
    (newSettings: GroupSettings, reshuffle: boolean) => {
      setSettings(newSettings);
      setIsSettingsOpen(false);

      if (reshuffle && students.length > 0) {
        const newGroups = assignStudentsToGroups(students, newSettings);
        setGroups(newGroups);
        setPresenterIds({});
        triggerReveal(newGroups, newSettings);
      } else if (groups.length > 0) {
        const themeChanged =
          newSettings.themeCategory !== settings.themeCategory;
        const suffixChanged = newSettings.nameSuffix !== settings.nameSuffix;

        if (themeChanged) {
          const used = new Set<string>();
          setGroups((prev) =>
            prev.map((g) => {
              const entry = generateGroupNameEntry(
                newSettings.themeCategory,
                used
              );
              used.add(entry.baseName);
              return {
                ...g,
                baseName: entry.baseName,
                themeCategory: entry.themeCategory,
                name: formatGroupName(entry.baseName, newSettings.nameSuffix),
              };
            })
          );
        } else if (suffixChanged) {
          setGroups((prev) =>
            prev.map((g) => ({
              ...g,
              name: formatGroupName(g.baseName, newSettings.nameSuffix),
            }))
          );
        }
      }
    },
    [
      students,
      groups.length,
      settings.themeCategory,
      settings.nameSuffix,
      triggerReveal,
    ]
  );

  const handleQuickStepSize = useCallback(
    (delta: number) => {
      const nextValue =
        settings.divisionMode === 'bySize'
          ? Math.max(2, Math.min(15, settings.targetGroupSize + delta))
          : Math.max(2, Math.min(15, settings.targetGroupCount + delta));
      const nextSettings: GroupSettings =
        settings.divisionMode === 'bySize'
          ? { ...settings, targetGroupSize: nextValue }
          : { ...settings, targetGroupCount: nextValue };

      setSettings(nextSettings);
      if (students.length > 0 && groups.length > 0) {
        const newGroups = assignStudentsToGroups(students, nextSettings);
        setGroups(newGroups);
        setPresenterIds({});
        triggerReveal(newGroups, nextSettings);
      }
    },
    [settings, students, groups.length, triggerReveal]
  );

  const handleQuickSelectTheme = useCallback(
    (theme: ThemeCategory) => {
      const nextSettings: GroupSettings = {
        ...settings,
        themeCategory: theme,
      };
      setSettings(nextSettings);
      setGroups((prevGroups) => {
        if (prevGroups.length === 0) return prevGroups;
        const used = new Set<string>();
        return prevGroups.map((g) => {
          const entry = generateGroupNameEntry(theme, used);
          used.add(entry.baseName);
          return {
            ...g,
            baseName: entry.baseName,
            themeCategory: entry.themeCategory,
            name: formatGroupName(entry.baseName, nextSettings.nameSuffix),
          };
        });
      });
    },
    [settings]
  );

  const handleToggleAutoAssign = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      autoAssignOnEnter: !prev.autoAssignOnEnter,
    }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      soundEffects: !prev.soundEffects,
    }));
  }, []);

  const handleCopyResult = useCallback(async () => {
    if (groups.length === 0) return;
    const formatted = groups
      .map(
        (g, idx) =>
          `[${idx + 1}. ${g.name}] (${g.students.length}명)\n` +
          g.students
            .map((s) =>
              presenterIds[g.id] === s.id
                ? `- ${s.name} (발표)`
                : `- ${s.name}`
            )
            .join('\n')
      )
      .join('\n\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  }, [groups, presenterIds]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F7F8FA]">
      <Header
        activeTab={activeTab}
        hasStudents={students.length > 0}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onShuffleAll={handleShuffleAll}
      />

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Non-sticky mobile tab bar */}
        <div className="no-print md:hidden mb-5 flex items-center gap-1 p-1 bg-white border border-slate-200/90 rounded-xl">
          {(
            [
              { id: 'grouping', label: '모둠 편성' },
              { id: 'ladder', label: '사다리타기' },
              { id: 'timer', label: '타이머·시계' },
            ] as { id: AppTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'grouping' && (
          <div className="flex flex-col lg:flex-row items-start gap-6">
            <StudentInputPanel
              students={students}
              settings={settings}
              hasUnassigned={hasUnassigned}
              onAddNames={handleAddNames}
              onRemoveStudent={handleRemoveStudent}
              onClearStudents={handleClearStudents}
              onLoadSample={handleLoadSample}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onToggleAutoAssign={handleToggleAutoAssign}
              onShuffleAll={handleShuffleAll}
            />

            <GroupBoard
              groups={groups}
              studentCount={students.length}
              settings={settings}
              hasUnassigned={hasUnassigned}
              isRevealing={isRevealing}
              activeRevealGroupId={activeRevealGroupId}
              revealedStudentIds={revealedStudentIds}
              kwangStudentIds={kwangStudentIds}
              revealSessionId={revealSessionId}
              presenterIds={presenterIds}
              presenterSessionId={presenterSessionId}
              copied={copied}
              onShuffleAll={handleShuffleAll}
              onSkipReveal={handleSkipReveal}
              onReplayReveal={handleReplayReveal}
              onPickPresenters={handlePickPresenters}
              onClearPresenters={handleClearPresenters}
              onToggleSound={handleToggleSound}
              onRegenerateAllNames={handleRegenerateAllNames}
              onRegenerateSingleName={handleRegenerateSingleName}
              onRenameGroup={handleRenameGroup}
              onMoveStudent={handleMoveStudent}
              onRemoveStudent={handleRemoveStudent}
              onQuickStepSize={handleQuickStepSize}
              onQuickSelectTheme={handleQuickSelectTheme}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onCopyResult={handleCopyResult}
              onOpenPresentation={() => setIsPresentationOpen(true)}
              onLoadSample={handleLoadSample}
            />
          </div>
        )}

        {activeTab === 'ladder' && (
          <LadderView
            students={students}
            groups={groups}
            soundEffects={settings.soundEffects}
          />
        )}

        {activeTab === 'timer' && (
          <TimerClockView soundEffects={settings.soundEffects} />
        )}
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        studentCount={students.length}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
      />

      <PresentationModal
        isOpen={isPresentationOpen}
        groups={groups}
        totalStudents={students.length}
        isRevealing={isRevealing}
        activeRevealGroupId={activeRevealGroupId}
        revealedStudentIds={revealedStudentIds}
        kwangStudentIds={kwangStudentIds}
        revealSessionId={revealSessionId}
        presenterIds={presenterIds}
        presenterSessionId={presenterSessionId}
        soundEffects={settings.soundEffects}
        onClose={() => setIsPresentationOpen(false)}
        onShuffleAll={handleShuffleAll}
        onReplayReveal={handleReplayReveal}
        onSkipReveal={handleSkipReveal}
        onPickPresenters={handlePickPresenters}
        onClearPresenters={handleClearPresenters}
        onToggleSound={handleToggleSound}
        onRegenerateNames={handleRegenerateAllNames}
      />
    </div>
  );
}
