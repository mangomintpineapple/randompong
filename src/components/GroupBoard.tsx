import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  CloudSun,
  Compass,
  Cookie,
  Copy,
  FastForward,
  Feather,
  Flower2,
  Gem,
  Maximize2,
  Mic,
  Minus,
  MoonStar,
  PawPrint,
  Pencil,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Settings2,
  Shuffle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PASTEL_PALETTES, THEME_LIST } from '../data/groupThemes';
import { Group, GroupSettings, ThemeCategory } from '../types/group';
import { PresenterEffects } from './PresenterEffects';

interface GroupBoardProps {
  groups: Group[];
  studentCount: number;
  settings: GroupSettings;
  hasUnassigned: boolean;
  isRevealing: boolean;
  activeRevealGroupId: string | null;
  revealedStudentIds: Set<string> | null;
  kwangStudentIds: Set<string>;
  revealSessionId: number;
  presenterIds: Record<string, string>;
  presenterSessionId: number;
  copied: boolean;
  onShuffleAll: () => void;
  onSkipReveal: () => void;
  onReplayReveal: () => void;
  onPickPresenters: () => void;
  onClearPresenters: () => void;
  onToggleSound: () => void;
  onRegenerateAllNames: () => void;
  onRegenerateSingleName: (groupId: string) => void;
  onRenameGroup: (groupId: string, newName: string) => void;
  onMoveStudent: (
    studentId: string,
    fromGroupId: string,
    toGroupId: string
  ) => void;
  onRemoveStudent: (studentId: string) => void;
  onQuickStepSize: (delta: number) => void;
  onQuickSelectTheme: (theme: ThemeCategory) => void;
  onOpenSettings: () => void;
  onCopyResult: () => void;
  onOpenPresentation: () => void;
  onLoadSample: () => void;
}

const CategoryIcon: React.FC<{
  category: Exclude<ThemeCategory, 'mix'>;
  color: string;
}> = ({ category, color }) => {
  const props = { className: 'w-4 h-4 shrink-0', style: { color } };
  switch (category) {
    case 'animals':
      return <PawPrint {...props} />;
    case 'plants':
      return <Flower2 {...props} />;
    case 'pureKorean':
      return <Feather {...props} />;
    case 'space':
      return <MoonStar {...props} />;
    case 'desserts':
      return <Cookie {...props} />;
    case 'weather':
      return <CloudSun {...props} />;
    case 'gems':
      return <Gem {...props} />;
    case 'fairytale':
      return <Compass {...props} />;
  }
};

export const GroupBoard: React.FC<GroupBoardProps> = ({
  groups,
  studentCount,
  settings,
  hasUnassigned,
  isRevealing,
  activeRevealGroupId,
  revealedStudentIds,
  kwangStudentIds,
  revealSessionId,
  presenterIds,
  presenterSessionId,
  copied,
  onShuffleAll,
  onSkipReveal,
  onReplayReveal,
  onPickPresenters,
  onClearPresenters,
  onToggleSound,
  onRegenerateAllNames,
  onRegenerateSingleName,
  onRenameGroup,
  onMoveStudent,
  onRemoveStudent,
  onQuickStepSize,
  onQuickSelectTheme,
  onOpenSettings,
  onCopyResult,
  onOpenPresentation,
  onLoadSample,
}) => {
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [draggedItem, setDraggedItem] = useState<{
    studentId: string;
    fromGroupId: string;
  } | null>(null);
  const [dragOverGroupId, setDragOverGroupId] = useState<string | null>(null);
  const [movingStudent, setMovingStudent] = useState<{
    studentId: string;
    fromGroupId: string;
  } | null>(null);

  const startEditing = (group: Group) => {
    setEditingGroupId(group.id);
    setEditingValue(group.name);
  };

  const commitEditing = (groupId: string) => {
    const trimmed = editingValue.trim();
    if (trimmed) {
      onRenameGroup(groupId, trimmed);
    }
    setEditingGroupId(null);
  };

  const currentThemeMeta = THEME_LIST.find(
    (t) => t.id === settings.themeCategory
  );

  const currentCountVal =
    settings.divisionMode === 'bySize'
      ? settings.targetGroupSize
      : settings.targetGroupCount;

  return (
    <main className="flex-1 min-w-0 flex flex-col gap-5">
      {/* Workspace Toolbar */}
      <div className="no-print bg-white border border-slate-200/90 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
          <h1 className="font-display text-base font-bold text-slate-900">
            모둠 편성 결과
          </h1>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-600 tabular-nums">
            {groups.length > 0
              ? `${groups.length}개 그룹 · 총 ${studentCount}명`
              : `대기 학생 ${studentCount}명`}
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-500 hidden sm:inline">
            테마: {currentThemeMeta?.label}
          </span>
        </div>

        {/* Quick inline controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Group Size Stepper */}
          <div className="inline-flex items-center bg-slate-100 rounded-xl p-0.5">
            <span className="text-xs font-medium text-slate-500 pl-2.5 pr-1.5 whitespace-nowrap">
              {settings.divisionMode === 'bySize' ? '그룹당' : '총 그룹'}
            </span>
            <button
              type="button"
              onClick={() => onQuickStepSize(-1)}
              disabled={currentCountVal <= 2}
              aria-label="인원/그룹 수 줄이기"
              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-bold text-slate-900 font-mono-num tabular-nums whitespace-nowrap">
              {currentCountVal}
              {settings.divisionMode === 'bySize' ? '명' : '팀'}
            </span>
            <button
              type="button"
              onClick={() => onQuickStepSize(1)}
              disabled={currentCountVal >= 15}
              aria-label="인원/그룹 수 늘리기"
              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Theme Select */}
          <select
            value={settings.themeCategory}
            onChange={(e) =>
              onQuickSelectTheme(e.target.value as ThemeCategory)
            }
            aria-label="그룹명 테마 빠른 선택"
            className="h-8 px-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/70 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-slate-900 cursor-pointer"
          >
            {THEME_LIST.map((t) => (
              <option key={t.id} value={t.id}>
                테마: {t.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleSound}
            title={settings.soundEffects ? '효과음 끄기' : '효과음 켜기'}
            aria-label={settings.soundEffects ? '효과음 끄기' : '효과음 켜기'}
            className={`inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
              settings.soundEffects
                ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                : 'bg-slate-100 border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            {settings.soundEffects ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">효과음</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>상세 설정</span>
          </button>

          {groups.length > 0 && (
            <>
              <button
                type="button"
                onClick={onPickPresenters}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200/90 border border-amber-300/80 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5 text-amber-700" />
                <span>발표자 랜덤 정하기</span>
              </button>

              {Object.keys(presenterIds).length > 0 && (
                <button
                  type="button"
                  onClick={onClearPresenters}
                  title="발표자 표시 지우기"
                  className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>발표자 해제</span>
                </button>
              )}

              {isRevealing ? (
                <button
                  type="button"
                  onClick={onSkipReveal}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>한번에 보기</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onReplayReveal}
                  title="피아노 화음 순차 등장 다시 재생"
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>피아노 다시보기</span>
                </button>
              )}

              <button
                type="button"
                onClick={onRegenerateAllNames}
                title="그룹명만 새로 생성"
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>그룹명 새로고침</span>
              </button>

              <button
                type="button"
                onClick={onCopyResult}
                title="결과 텍스트 복사"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span className={copied ? 'text-emerald-700 font-semibold' : ''}>
                  {copied ? '복사됨' : '복사'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenPresentation}
                title="발표용 큰 화면 보기"
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>큰 화면</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                title="인쇄하기"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">인쇄</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Empty State vs Populated Pastel Group Grid */}
      {groups.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-8 sm:p-12 flex flex-col items-center justify-center text-center min-h-[440px]">
          {/* Preview Pastel Name Cards Motif */}
          <div
            aria-hidden="true"
            className="grid grid-cols-3 gap-3 max-w-md w-full mb-8 opacity-90"
          >
            {[0, 1, 2].map((idx) => {
              const p = PASTEL_PALETTES[idx];
              const sampleGroup = ['아기 수달', '은방울꽃', '윤슬'][idx];
              const sampleNames = [
                ['김하은', '박서준'],
                ['이지안', '최도윤'],
                ['정서윤', '강민재'],
              ][idx];
              return (
                <div
                  key={p.id}
                  className="rounded-xl p-3 border border-slate-200/70 bg-slate-50/40 text-left"
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.swatchColor }}
                    />
                    <span className="text-[11px] font-semibold text-slate-700 truncate">
                      {sampleGroup}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {sampleNames.map((n) => (
                      <div
                        key={n}
                        className="rounded-lg px-2 py-1 text-[11px] font-medium"
                        style={{
                          backgroundColor: p.cardBg,
                          color: p.inkText,
                        }}
                      >
                        {n}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {studentCount === 0 ? (
            <>
              <h2 className="text-xl font-bold text-slate-900">
                학생 이름을 입력해 모둠을 만들어 보세요
              </h2>
              <p className="text-sm text-slate-500 max-w-md mt-2 leading-relaxed">
                왼쪽 입력창에서 학생 이름을 치고{' '}
                <kbd className="px-1.5 py-0.5 text-xs font-mono-num bg-slate-100 border border-slate-200 rounded">
                  Enter
                </kbd>
                를 누르면 그룹마다 서로 다른 파스텔 색상 이름카드로 무작위 배정됩니다.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>예시 학생 12명으로 바로 시작</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors cursor-pointer"
                >
                  <Settings2 className="w-4 h-4" />
                  <span>인원·테마 설정하기</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-slate-900">
                {studentCount}명의 학생이 배정을 기다리고 있습니다
              </h2>
              <p className="text-sm text-slate-500 max-w-md mt-2">
                아래 버튼을 누르면 설정된 기준에 따라 무작위로 그룹이 생성됩니다.
              </p>
              <button
                type="button"
                onClick={onShuffleAll}
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                <span>무작위 팀 배정하기</span>
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          {hasUnassigned && (
            <div className="no-print bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
              <p className="text-xs sm:text-sm font-medium text-amber-900">
                아직 그룹에 배정되지 않은 학생이 있습니다.
              </p>
              <button
                type="button"
                onClick={onShuffleAll}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-amber-900 hover:bg-amber-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                전체 포함 다시 배정
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <AnimatePresence mode="popLayout">
              {groups.map((group, groupIndex) => {
                const palette =
                  PASTEL_PALETTES[group.colorIndex % PASTEL_PALETTES.length];
                const isDragOver = dragOverGroupId === group.id;

                const visibleCount = revealedStudentIds
                  ? group.students.filter((s) => revealedStudentIds.has(s.id))
                      .length
                  : group.students.length;

                const isCurrentRevealTeam =
                  isRevealing && activeRevealGroupId === group.id;

                return (
                  <motion.article
                    key={group.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverGroupId !== group.id) {
                        setDragOverGroupId(group.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverGroupId === group.id) {
                        setDragOverGroupId(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverGroupId(null);
                      if (
                        draggedItem &&
                        draggedItem.fromGroupId !== group.id
                      ) {
                        onMoveStudent(
                          draggedItem.studentId,
                          draggedItem.fromGroupId,
                          group.id
                        );
                      }
                      setDraggedItem(null);
                    }}
                    className={`bg-white rounded-2xl border transition-all overflow-hidden flex flex-col ${
                      isDragOver || isCurrentRevealTeam
                        ? 'border-slate-900 ring-2 ring-slate-900/15'
                        : 'border-slate-200/90'
                    }`}
                  >
                    {/* Group Header with subtle pastel tint */}
                    <div
                      className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2"
                      style={{ backgroundColor: palette.headerTint }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0"
                          style={{ backgroundColor: palette.cardBg }}
                        >
                          <CategoryIcon
                            category={group.themeCategory}
                            color={palette.inkText}
                          />
                        </span>

                        <div className="min-w-0 flex-1">
                          {editingGroupId === group.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={editingValue}
                                onChange={(e) =>
                                  setEditingValue(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.nativeEvent.isComposing) return;
                                  if (e.key === 'Enter') {
                                    commitEditing(group.id);
                                  } else if (e.key === 'Escape') {
                                    setEditingGroupId(null);
                                  }
                                }}
                                onBlur={() => commitEditing(group.id)}
                                autoFocus
                                aria-label="그룹 이름 수정"
                                className="w-full px-2 py-0.5 text-sm font-bold text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                              />
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  commitEditing(group.id);
                                }}
                                aria-label="이름 저장"
                                className="p-1 text-slate-700 hover:text-slate-900 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => startEditing(group)}
                                title="클릭하여 그룹명 수정"
                                className="text-left text-base font-bold truncate hover:underline underline-offset-2 cursor-pointer"
                                style={{ color: palette.inkText }}
                              >
                                {group.name}
                              </button>
                            </div>
                          )}
                          <div
                            className="text-[11px] flex items-center gap-1.5 tabular-nums"
                            style={{ color: palette.mutedInkText }}
                          >
                            <span>그룹 {groupIndex + 1}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {isRevealing
                                ? `${visibleCount}/${group.students.length}명`
                                : `${group.students.length}명`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{palette.label}</span>
                          </div>
                        </div>
                      </div>

                      {/* Single group actions */}
                      <div className="no-print flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditing(group)}
                          title="그룹명 직접 수정"
                          aria-label={`${group.name} 이름 수정`}
                          className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white/80 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRegenerateSingleName(group.id)}
                          title="새 그룹명 자동 생성"
                          aria-label={`${group.name} 이름 새로 생성`}
                          className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white/80 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Pastel Student Name Cards */}
                    <div className="p-4 flex-1">
                      {group.students.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400">
                          학생 카드를 이곳으로 끌어다 놓을 수 있습니다
                        </div>
                      ) : (
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {group.students.map((student, sIdx) => {
                            const isVisible =
                              revealedStudentIds === null ||
                              revealedStudentIds.has(student.id);
                            const isKwang = kwangStudentIds.has(student.id);
                            const isMoving =
                              movingStudent?.studentId === student.id;
                            const isPresenter =
                              presenterIds[group.id] === student.id;

                            if (!isVisible) {
                              return (
                                <li key={`${student.id}-pending`}>
                                  <div
                                    style={{
                                      backgroundColor: palette.headerTint,
                                      borderColor: palette.cardBorder,
                                      color: palette.mutedInkText,
                                    }}
                                    className="rounded-xl px-3.5 py-2.5 border border-dashed flex items-center justify-between opacity-65 select-none"
                                  >
                                    <span className="text-[11px] font-mono-num tabular-nums">
                                      {String(sIdx + 1).padStart(2, '0')}
                                    </span>
                                    <span className="text-sm font-bold tracking-widest">
                                      ?
                                    </span>
                                    <span className="w-3" />
                                  </div>
                                </li>
                              );
                            }

                            return (
                              <li key={student.id} className="relative">
                                <motion.div
                                  key={`${student.id}-reveal-${revealSessionId}`}
                                  initial={
                                    isKwang
                                      ? {
                                          opacity: 0,
                                          scale: 1.75,
                                          y: -18,
                                        }
                                      : {
                                          opacity: 0,
                                          scale: 1.5,
                                          y: -12,
                                        }
                                  }
                                  animate={{
                                    opacity: 1,
                                    scale: isPresenter ? 1.03 : 1,
                                    y: 0,
                                  }}
                                  transition={
                                    isKwang
                                      ? {
                                          type: 'spring',
                                          stiffness: 650,
                                          damping: 16,
                                          mass: 1.0,
                                        }
                                      : {
                                          type: 'spring',
                                          stiffness: 600,
                                          damping: 19,
                                          mass: 0.8,
                                        }
                                  }
                                  draggable={!isRevealing}
                                  onDragStart={() =>
                                    setDraggedItem({
                                      studentId: student.id,
                                      fromGroupId: group.id,
                                    })
                                  }
                                  onDragEnd={() => {
                                    setDraggedItem(null);
                                    setDragOverGroupId(null);
                                  }}
                                  style={{
                                    backgroundColor: palette.cardBg,
                                    color: palette.inkText,
                                    boxShadow: isPresenter
                                      ? `0 0 0 2px #F59E0B, 0 8px 20px -4px rgba(245, 158, 11, 0.35)`
                                      : undefined,
                                  }}
                                  className={`group/card relative rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing transition-transform duration-150 hover:-translate-y-0.5 select-none ${
                                    isPresenter ? 'z-10' : ''
                                  }`}
                                >
                                  {isPresenter && (
                                    <PresenterEffects
                                      sessionId={presenterSessionId}
                                      accentColor={palette.swatchColor}
                                    />
                                  )}

                                  <div className="relative z-10 flex items-center gap-2 min-w-0">
                                    <span
                                      className="text-[11px] font-mono-num tabular-nums opacity-65 shrink-0"
                                      style={{ color: palette.inkText }}
                                    >
                                      {String(sIdx + 1).padStart(2, '0')}
                                    </span>
                                    <span className="text-sm font-semibold truncate">
                                      {student.name}
                                    </span>
                                    {isPresenter && (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white/85 text-amber-800 text-[10px] font-bold shrink-0 shadow-2xs">
                                        <Mic className="w-2.5 h-2.5" />
                                        <span>발표</span>
                                      </span>
                                    )}
                                  </div>

                                  <div className="no-print relative z-10 flex items-center gap-0.5 opacity-0 group-hover/card:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                                    {groups.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setMovingStudent(
                                            isMoving
                                              ? null
                                              : {
                                                  studentId: student.id,
                                                  fromGroupId: group.id,
                                                }
                                          )
                                        }
                                        title="다른 그룹으로 이동"
                                        aria-label={`${student.name} 다른 그룹으로 이동`}
                                        className="w-6 h-6 inline-flex items-center justify-center rounded-md hover:bg-black/10 transition-colors cursor-pointer"
                                      >
                                        <ArrowRightLeft className="w-3 h-3" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onRemoveStudent(student.id)
                                      }
                                      title="명단에서 제외"
                                      aria-label={`${student.name} 삭제`}
                                      className="w-6 h-6 inline-flex items-center justify-center rounded-md hover:bg-black/10 transition-colors cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                </motion.div>

                                {/* Quick group move popover */}
                                {isMoving && (
                                  <div className="no-print absolute left-0 right-0 top-full mt-1 z-20 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5">
                                    <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">
                                      이동할 그룹 선택
                                    </div>
                                    <div className="max-h-40 overflow-y-auto space-y-0.5">
                                      {groups
                                        .filter((g) => g.id !== group.id)
                                        .map((targetGroup) => {
                                          const tp =
                                            PASTEL_PALETTES[
                                              targetGroup.colorIndex %
                                                PASTEL_PALETTES.length
                                            ];
                                          return (
                                            <button
                                              key={targetGroup.id}
                                              type="button"
                                              onClick={() => {
                                                onMoveStudent(
                                                  student.id,
                                                  group.id,
                                                  targetGroup.id
                                                );
                                                setMovingStudent(null);
                                              }}
                                              className="w-full text-left px-2 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2 cursor-pointer"
                                            >
                                              <span
                                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                                style={{
                                                  backgroundColor:
                                                    tp.swatchColor,
                                                }}
                                              />
                                              <span className="truncate">
                                                {targetGroup.name}
                                              </span>
                                            </button>
                                          );
                                        })}
                                    </div>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        </>
      )}
    </main>
  );
};
