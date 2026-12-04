import React, { useEffect } from 'react';
import {
  FastForward,
  Mic,
  Play,
  RefreshCw,
  Shuffle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { PASTEL_PALETTES } from '../data/groupThemes';
import { Group } from '../types/group';
import { PresenterEffects } from './PresenterEffects';

interface PresentationModalProps {
  isOpen: boolean;
  groups: Group[];
  totalStudents: number;
  isRevealing: boolean;
  activeRevealGroupId: string | null;
  revealedStudentIds: Set<string> | null;
  kwangStudentIds: Set<string>;
  revealSessionId: number;
  presenterIds: Record<string, string>;
  presenterSessionId: number;
  soundEffects: boolean;
  onClose: () => void;
  onShuffleAll: () => void;
  onReplayReveal: () => void;
  onSkipReveal: () => void;
  onPickPresenters: () => void;
  onClearPresenters: () => void;
  onToggleSound: () => void;
  onRegenerateNames: () => void;
}

export const PresentationModal: React.FC<PresentationModalProps> = ({
  isOpen,
  groups,
  totalStudents,
  isRevealing,
  activeRevealGroupId,
  revealedStudentIds,
  kwangStudentIds,
  revealSessionId,
  presenterIds,
  presenterSessionId,
  soundEffects,
  onClose,
  onShuffleAll,
  onReplayReveal,
  onSkipReveal,
  onPickPresenters,
  onClearPresenters,
  onToggleSound,
  onRegenerateNames,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F8FA] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="교실 발표용 큰 화면"
    >
      <div className="px-6 sm:px-10 py-4 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            우리 반 모둠 편성표
          </h2>
          <span className="text-sm text-slate-500 tabular-nums">
            {groups.length}개 그룹 · 총 {totalStudents}명
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleSound}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl transition-colors cursor-pointer ${
              soundEffects
                ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                : 'bg-slate-100 text-slate-400 hover:text-slate-700'
            }`}
          >
            {soundEffects ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>효과음</span>
          </button>

          <button
            type="button"
            onClick={onPickPresenters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl transition-colors cursor-pointer"
          >
            <Mic className="w-4 h-4 text-amber-700" />
            <span>발표자 랜덤 정하기</span>
          </button>

          {Object.keys(presenterIds).length > 0 && (
            <button
              type="button"
              onClick={onClearPresenters}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <span>발표자 해제</span>
            </button>
          )}

          {isRevealing ? (
            <button
              type="button"
              onClick={onSkipReveal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <FastForward className="w-4 h-4" />
              <span>한번에 보기</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onReplayReveal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>피아노 다시보기</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRegenerateNames}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>그룹명 새로고침</span>
          </button>
          <button
            type="button"
            onClick={onShuffleAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            <span>다시 섞기</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="큰 화면 닫기"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>닫기</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 sm:p-10">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {groups.map((group) => {
            const palette =
              PASTEL_PALETTES[group.colorIndex % PASTEL_PALETTES.length];
            const isCurrentRevealTeam =
              isRevealing && activeRevealGroupId === group.id;
            return (
              <section
                key={group.id}
                className={`bg-white rounded-2xl border transition-all overflow-hidden flex flex-col ${
                  isCurrentRevealTeam
                    ? 'border-slate-900 ring-2 ring-slate-900/15'
                    : 'border-slate-200'
                }`}
              >
                <div
                  className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2"
                  style={{ backgroundColor: palette.headerTint }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: palette.swatchColor }}
                    />
                    <h3
                      className="text-xl font-bold truncate"
                      style={{ color: palette.inkText }}
                    >
                      {group.name}
                    </h3>
                  </div>
                  <span
                    className="text-sm font-semibold tabular-nums shrink-0"
                    style={{ color: palette.mutedInkText }}
                  >
                    {group.students.length}명
                  </span>
                </div>

                <ul className="p-4 space-y-2.5">
                  {group.students.map((student) => {
                    const isVisible =
                      revealedStudentIds === null ||
                      revealedStudentIds.has(student.id);
                    const isKwang = kwangStudentIds.has(student.id);
                    const isPresenter = presenterIds[group.id] === student.id;

                    if (!isVisible) {
                      return (
                        <li
                          key={`${student.id}-pending`}
                          style={{
                            backgroundColor: palette.headerTint,
                            borderColor: palette.cardBorder,
                            color: palette.mutedInkText,
                          }}
                          className="rounded-xl px-4 py-3 text-lg font-bold text-center border border-dashed opacity-65 select-none"
                        >
                          ?
                        </li>
                      );
                    }

                    return (
                      <motion.li
                        key={`${student.id}-pres-${revealSessionId}`}
                        initial={
                          isKwang
                            ? { opacity: 0, scale: 1.8, y: -20 }
                            : { opacity: 0, scale: 1.5, y: -14 }
                        }
                        animate={{
                          opacity: 1,
                          scale: isPresenter ? 1.04 : 1,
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
                        style={{
                          backgroundColor: palette.cardBg,
                          color: palette.inkText,
                          boxShadow: isPresenter
                            ? '0 0 0 2.5px #F59E0B, 0 10px 24px -4px rgba(245, 158, 11, 0.4)'
                            : undefined,
                        }}
                        className={`relative rounded-xl px-4 py-3 text-lg font-bold flex items-center justify-center gap-2 ${
                          isPresenter ? 'z-10' : ''
                        }`}
                      >
                        {isPresenter && (
                          <PresenterEffects
                            sessionId={presenterSessionId}
                            accentColor={palette.swatchColor}
                            large
                          />
                        )}
                        <span className="relative z-10">{student.name}</span>
                        {isPresenter && (
                          <span className="relative z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/90 text-amber-800 text-xs font-bold shadow-2xs">
                            <Mic className="w-3 h-3" />
                            <span>발표</span>
                          </span>
                        )}
                      </motion.li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
