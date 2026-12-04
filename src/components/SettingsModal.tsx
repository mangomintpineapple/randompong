import React, { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { SUFFIX_LABELS, THEME_LIST } from '../data/groupThemes';
import {
  DivisionMode,
  GroupSettings,
  NameSuffix,
  RemainderStrategy,
  ThemeCategory,
} from '../types/group';
import { getDivisionPreviewText } from '../utils/grouping';

interface SettingsModalProps {
  isOpen: boolean;
  settings: GroupSettings;
  studentCount: number;
  onClose: () => void;
  onSave: (newSettings: GroupSettings, reshuffle: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  studentCount,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<GroupSettings>(settings);

  useEffect(() => {
    if (isOpen) {
      setDraft(settings);
    }
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const previewText = getDivisionPreviewText(studentCount, draft);
  const currentValue =
    draft.divisionMode === 'bySize'
      ? draft.targetGroupSize
      : draft.targetGroupCount;

  const updateNumberValue = (next: number) => {
    const clamped = Math.max(2, Math.min(15, next));
    if (draft.divisionMode === 'bySize') {
      setDraft({ ...draft, targetGroupSize: clamped });
    } else {
      setDraft({ ...draft, targetGroupCount: clamped });
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h2
              id="settings-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              모둠 편성 설정
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              한 그룹 인원수, 남은 인원 처리, 자동 생성 그룹명 테마를 설정합니다
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="설정창 닫기"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="px-6 py-5 overflow-y-auto space-y-7">
          {/* 1. Division Mode & Count */}
          <section>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                1. 그룹 나누기 기준
              </h3>
              <div className="inline-flex p-1 bg-slate-100 rounded-xl self-start">
                {(
                  [
                    { id: 'bySize', label: '그룹당 인원수' },
                    { id: 'byCount', label: '전체 그룹 수' },
                  ] as { id: DivisionMode; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, divisionMode: tab.id })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      draft.divisionMode === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center justify-between gap-4 mb-3">
                <span className="text-sm font-medium text-slate-700">
                  {draft.divisionMode === 'bySize'
                    ? '한 그룹당 인원수'
                    : '만들 그룹 개수'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateNumberValue(currentValue - 1)}
                    disabled={currentValue <= 2}
                    aria-label="감소"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-20 text-center font-display text-xl font-bold text-slate-900 tabular-nums">
                    {currentValue}
                    <span className="text-sm font-medium text-slate-600 ml-0.5">
                      {draft.divisionMode === 'bySize' ? '명' : '팀'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => updateNumberValue(currentValue + 1)}
                    disabled={currentValue >= 15}
                    aria-label="증가"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={2}
                max={15}
                value={currentValue}
                onChange={(e) => updateNumberValue(Number(e.target.value))}
                aria-label={
                  draft.divisionMode === 'bySize'
                    ? '한 그룹당 인원수 조절'
                    : '전체 그룹 수 조절'
                }
                className="w-full accent-slate-900 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mt-1 tabular-nums">
                <span>2</span>
                <span>5</span>
                <span>8</span>
                <span>12</span>
                <span>15</span>
              </div>

              <p className="mt-3 pt-3 border-t border-slate-200/70 text-xs font-medium text-slate-700 tabular-nums">
                {previewText}
              </p>
            </div>

            {draft.divisionMode === 'bySize' && (
              <div className="mt-4">
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  인원이 딱 나누어 떨어지지 않을 때
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      {
                        id: 'balanced',
                        title: '고르게 나누기 (추천)',
                        desc: '모든 그룹 인원 차이를 1명 이내로 맞춥니다',
                      },
                      {
                        id: 'fillFirst',
                        title: '정원 먼저 채우기',
                        desc: '앞 그룹부터 설정 인원을 채우고 나머지를 묶습니다',
                      },
                    ] as { id: RemainderStrategy; title: string; desc: string }[]
                  ).map((opt) => {
                    const active = draft.remainderStrategy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, remainderStrategy: opt.id })
                        }
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-semibold">{opt.title}</div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            active ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 2. Group Name Theme */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  2. 자동 생성 그룹명 테마
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  동물, 식물, 순우리말 등 원하는 테마에서 그룹 이름을 자동으로 지어줍니다
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {THEME_LIST.map((theme) => {
                const selected = draft.themeCategory === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        themeCategory: theme.id as ThemeCategory,
                      })
                    }
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="text-xs font-semibold">{theme.label}</div>
                    <div
                      className={`text-[11px] mt-1 truncate ${
                        selected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {theme.samples.join(' · ')}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Name Suffix */}
            <div className="mt-4">
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                그룹명 뒤 호칭 스타일
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(SUFFIX_LABELS) as NameSuffix[]).map((suffixKey) => {
                  const active = draft.nameSuffix === suffixKey;
                  const shortLabel =
                    suffixKey === 'none'
                      ? '이름만'
                      : suffixKey === 'modum'
                        ? 'OO 모둠'
                        : suffixKey === 'team'
                          ? 'OO 팀'
                          : 'OO 조';
                  return (
                    <button
                      key={suffixKey}
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, nameSuffix: suffixKey })
                      }
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Behavior & Reveal Effect */}
          <section className="pt-5 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  팀별 하나씩 피아노 화음 순차 등장
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  한 팀씩 순서대로 인원수에 맞춘 아름다운 화음과 함께 카드가 등장합니다
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.revealEffect === 'sequential'}
                onClick={() =>
                  setDraft({
                    ...draft,
                    revealEffect:
                      draft.revealEffect === 'sequential'
                        ? 'instant'
                        : 'sequential',
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                  draft.revealEffect === 'sequential'
                    ? 'bg-slate-900'
                    : 'bg-slate-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                    draft.revealEffect === 'sequential'
                      ? 'translate-x-5'
                      : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  맑은 그랜드피아노 효과음
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  팀 인원수에 맞춰 도·미·솔·도 등 아름다운 화음으로 연주합니다
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.soundEffects}
                onClick={() =>
                  setDraft({
                    ...draft,
                    soundEffects: !draft.soundEffects,
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                  draft.soundEffects ? 'bg-slate-900' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                    draft.soundEffects ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  이름 입력(Enter) 즉시 자동 배정
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  켜두면 학생 이름을 입력하는 순간 바로 비어 있는 무작위 그룹에 배치됩니다
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.autoAssignOnEnter}
                onClick={() =>
                  setDraft({
                    ...draft,
                    autoAssignOnEnter: !draft.autoAssignOnEnter,
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                  draft.autoAssignOnEnter ? 'bg-slate-900' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                    draft.autoAssignOnEnter ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => onSave(draft, false)}
            className="px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            설정만 저장
          </button>
          <button
            type="button"
            onClick={() => onSave(draft, true)}
            className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            적용하고 팀 배정하기
          </button>
        </div>
      </div>
    </div>
  );
};
