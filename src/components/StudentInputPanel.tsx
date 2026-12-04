import React, { useRef, useState } from 'react';
import {
  ClipboardPaste,
  CornerDownLeft,
  Plus,
  Settings2,
  Shuffle,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { THEME_LIST } from '../data/groupThemes';
import { GroupSettings, Student } from '../types/group';

interface StudentInputPanelProps {
  students: Student[];
  settings: GroupSettings;
  hasUnassigned: boolean;
  onAddNames: (names: string[]) => void;
  onRemoveStudent: (id: string) => void;
  onClearStudents: () => void;
  onLoadSample: () => void;
  onOpenSettings: () => void;
  onToggleAutoAssign: () => void;
  onShuffleAll: () => void;
}

export const StudentInputPanel: React.FC<StudentInputPanelProps> = ({
  students,
  settings,
  hasUnassigned,
  onAddNames,
  onRemoveStudent,
  onClearStudents,
  onLoadSample,
  onOpenSettings,
  onToggleAutoAssign,
  onShuffleAll,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkValue, setBulkValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const currentTheme = THEME_LIST.find((t) => t.id === settings.themeCategory);

  const parseNames = (raw: string): string[] => {
    return raw
      .split(/[\n,;]+/)
      .map((name) => name.trim())
      .filter((name) => name.length > 0);
  };

  const handleSingleSubmit = () => {
    const names = parseNames(inputValue);
    if (names.length === 0) return;
    onAddNames(names);
    setInputValue('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Prevent duplicate submission during Korean IME composition
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSingleSubmit();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (text.includes('\n') || text.includes(',') || text.includes('\t')) {
      e.preventDefault();
      const names = text
        .split(/[\n,;\t]+/)
        .map((n) => n.trim())
        .filter((n) => n.length > 0);
      if (names.length > 0) {
        onAddNames(names);
      }
    }
  };

  const handleBulkSubmit = () => {
    const names = parseNames(bulkValue);
    if (names.length === 0) return;
    onAddNames(names);
    setBulkValue('');
    setBulkMode(false);
  };

  return (
    <aside className="no-print w-full lg:w-[370px] shrink-0 flex flex-col gap-5">
      {/* Input Card */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              학생 이름 입력
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              이름을 입력하고 Enter를 누르면 바로 추가됩니다
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBulkMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              bulkMode
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>{bulkMode ? '한 명씩 입력' : '일괄 붙여넣기'}</span>
          </button>
        </div>

        {!bulkMode ? (
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder="학생 이름 입력 후 Enter..."
                aria-label="학생 이름 입력"
                className="w-full h-11 pl-3.5 pr-9 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
              />
              <CornerDownLeft
                aria-hidden="true"
                className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
            </div>
            <button
              type="button"
              onClick={handleSingleSubmit}
              disabled={inputValue.trim().length === 0}
              aria-label="학생 추가"
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <textarea
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
              rows={4}
              placeholder="줄바꿈이나 쉼표(,)로 구분해 여러 이름을 붙여넣으세요.&#10;예: 김하은, 박서준, 이지안"
              aria-label="여러 학생 이름 일괄 입력"
              className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent resize-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkMode(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleBulkSubmit}
                disabled={parseNames(bulkValue).length === 0}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
              >
                명단 추가 ({parseNames(bulkValue).length}명)
              </button>
            </div>
          </div>
        )}

        {/* Auto-assign toggle */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
          <label
            htmlFor="auto-assign-toggle"
            className="text-xs font-medium text-slate-600 cursor-pointer select-none"
          >
            엔터 입력 시 즉시 무작위 팀 배정
          </label>
          <button
            id="auto-assign-toggle"
            type="button"
            role="switch"
            aria-checked={settings.autoAssignOnEnter}
            onClick={onToggleAutoAssign}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
              settings.autoAssignOnEnter ? 'bg-slate-900' : 'bg-slate-200'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                settings.autoAssignOnEnter ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Settings Summary & Modal Trigger */}
        <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
              <span className="font-medium text-slate-800">
                {settings.divisionMode === 'bySize'
                  ? `그룹당 약 ${settings.targetGroupSize}명`
                  : `총 ${settings.targetGroupCount}개 그룹`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{currentTheme?.label}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>인원·테마 설정</span>
          </button>
        </div>
      </section>

      {/* Roster List Card */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-900">입력된 학생</h3>
            <span className="text-xs font-mono-num text-slate-500 tabular-nums">
              {students.length}명
            </span>
          </div>

          <div className="flex items-center gap-2">
            {students.length === 0 ? (
              <button
                type="button"
                onClick={onLoadSample}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
              >
                예시 12명 채우기
              </button>
            ) : (
              <button
                type="button"
                onClick={onClearStudents}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>전체 삭제</span>
              </button>
            )}
          </div>
        </div>

        {students.length === 0 ? (
          <div className="py-8 text-center border-t border-slate-100">
            <p className="text-sm text-slate-500">아직 등록된 학생이 없습니다.</p>
            <p className="text-xs text-slate-400 mt-1">
              위 입력창에 이름을 쓰고 Enter를 눌러보세요.
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto pr-1 -mr-1">
              {students.map((student, idx) => (
                <li
                  key={student.id}
                  className="flex items-center justify-between py-2 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-xs font-mono-num text-slate-400 tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-medium text-slate-800 truncate">
                      {student.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveStudent(student.id)}
                    aria-label={`${student.name} 삭제`}
                    className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-col gap-2">
              {hasUnassigned && (
                <p className="text-xs text-amber-700 font-medium">
                  새로 추가된 학생을 포함해 배정 버튼을 눌러주세요.
                </p>
              )}
              <button
                type="button"
                onClick={onShuffleAll}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                <span>
                  {hasUnassigned ? '팀 배정 실행하기' : '무작위로 다시 섞기'}
                </span>
              </button>
            </div>
          </>
        )}
      </section>
    </aside>
  );
};
