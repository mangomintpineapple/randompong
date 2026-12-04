import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  Plus,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Trash2,
  Users,
} from 'lucide-react';
import { PASTEL_PALETTES } from '../data/groupThemes';
import { Group, Student } from '../types/group';
import { shuffleArray } from '../utils/grouping';
import {
  playLadderAllFanfare,
  playLadderFinishSound,
  playLadderWalkingMelody,
  stopLadderSound,
} from '../utils/sound';

interface LadderViewProps {
  students: Student[];
  groups: Group[];
  soundEffects: boolean;
}

const LADDER_ROWS = 11;
const DEFAULT_PARTICIPANTS = ['김하은', '박서준', '이지안', '최도윤', '정서윤'];
const DEFAULT_RESULTS = ['1번째 발표', '2번째 발표', '3번째 발표', '4번째 발표', '5번째 발표'];

function generateRungs(cols: number, rows: number): boolean[][] {
  const grid: boolean[][] = Array.from({ length: rows }, () =>
    Array(Math.max(0, cols - 1)).fill(false)
  );

  if (cols < 2) return grid;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols - 1; c++) {
      // Never place adjacent horizontal rungs on the same row
      if (c > 0 && grid[r][c - 1]) continue;
      if (Math.random() < 0.42) {
        grid[r][c] = true;
      }
    }
  }

  // Guarantee at least one rung per vertical gap for fair mixing
  for (let c = 0; c < cols - 1; c++) {
    const hasAny = grid.some((row) => row[c]);
    if (!hasAny) {
      const candidates: number[] = [];
      for (let r = 0; r < rows; r++) {
        const leftBusy = c > 0 && grid[r][c - 1];
        const rightBusy = c < cols - 2 && grid[r][c + 1];
        if (!leftBusy && !rightBusy) candidates.push(r);
      }
      if (candidates.length > 0) {
        const pickedRow =
          candidates[Math.floor(Math.random() * candidates.length)];
        grid[pickedRow][c] = true;
      }
    }
  }

  return grid;
}

function traceLadder(
  startCol: number,
  rungs: boolean[][],
  cols: number
): { endCol: number; points: { x: number; y: number }[] } {
  const width = 1000;
  const topY = 24;
  const bottomY = 396;
  const stepY = (bottomY - topY) / (rungs.length + 1);
  const getColX = (c: number) => ((c + 0.5) / cols) * width;

  let col = startCol;
  const points: { x: number; y: number }[] = [{ x: getColX(col), y: topY }];

  for (let r = 0; r < rungs.length; r++) {
    const y = topY + stepY * (r + 1);
    points.push({ x: getColX(col), y });

    if (col < cols - 1 && rungs[r][col]) {
      col = col + 1;
      points.push({ x: getColX(col), y });
    } else if (col > 0 && rungs[r][col - 1]) {
      col = col - 1;
      points.push({ x: getColX(col), y });
    }
  }

  points.push({ x: getColX(col), y: bottomY });
  return { endCol: col, points };
}

const LADDER_TRACE_DURATION_MS = 3200;

function getPointAlongPath(
  points: { x: number; y: number }[],
  progress: number
): { x: number; y: number } | null {
  if (points.length === 0) return null;
  if (progress <= 0) return points[0];
  if (progress >= 1) return points[points.length - 1];

  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    const dy = points[i + 1].y - points[i].y;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }

  if (total === 0) return points[0];
  const target = progress * total;
  let acc = 0;

  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (acc + len >= target) {
      const ratio = len === 0 ? 0 : (target - acc) / len;
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * ratio,
        y: points[i].y + (points[i + 1].y - points[i].y) * ratio,
      };
    }
    acc += len;
  }

  return points[points.length - 1];
}

export const LadderView: React.FC<LadderViewProps> = ({
  students,
  groups,
  soundEffects,
}) => {
  const [participants, setParticipants] =
    useState<string[]>(DEFAULT_PARTICIPANTS);
  const [results, setResults] = useState<string[]>(DEFAULT_RESULTS);
  const [rungs, setRungs] = useState<boolean[][]>(() =>
    generateRungs(DEFAULT_PARTICIPANTS.length, LADDER_ROWS)
  );

  const [activeCol, setActiveCol] = useState<number | null>(null);
  const [traceRunId, setTraceRunId] = useState(0);
  const [traceProgress, setTraceProgress] = useState(1);
  const [isTracing, setIsTracing] = useState(false);
  const [revealedCols, setRevealedCols] = useState<Set<number>>(new Set());
  const [hideRungs, setHideRungs] = useState(false);

  const soundEffectsRef = useRef(soundEffects);
  soundEffectsRef.current = soundEffects;

  const cols = participants.length;

  const tracedPaths = useMemo(() => {
    return participants.map((_, idx) => traceLadder(idx, rungs, cols));
  }, [participants, rungs, cols]);

  useEffect(() => {
    return () => {
      stopLadderSound();
    };
  }, []);

  useEffect(() => {
    if (traceRunId === 0 || activeCol === null) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setTraceProgress(1);
      setIsTracing(false);
      setRevealedCols((prev) => {
        const next = new Set(prev);
        next.add(activeCol);
        return next;
      });
      if (soundEffectsRef.current) {
        playLadderFinishSound(activeCol);
      }
      return;
    }

    setTraceProgress(0);
    setIsTracing(true);

    if (soundEffectsRef.current) {
      playLadderWalkingMelody(LADDER_TRACE_DURATION_MS / 1000, activeCol);
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const nextProgress = Math.min(1, elapsed / LADDER_TRACE_DURATION_MS);
      setTraceProgress(nextProgress);

      if (nextProgress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setIsTracing(false);
        setRevealedCols((prev) => {
          const next = new Set(prev);
          next.add(activeCol);
          return next;
        });
        if (soundEffectsRef.current) {
          playLadderFinishSound(activeCol);
        }
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      stopLadderSound();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traceRunId]);

  const regenerateLadder = (nextParticipants = participants) => {
    stopLadderSound();
    setRungs(generateRungs(nextParticipants.length, LADDER_ROWS));
    setActiveCol(null);
    setIsTracing(false);
    setTraceProgress(1);
    setRevealedCols(new Set());
  };

  const handleUpdateCount = (nextCount: number) => {
    const clamped = Math.max(2, Math.min(10, nextCount));
    const nextP = Array.from({ length: clamped }, (_, i) =>
      participants[i] ? participants[i] : `참가자 ${i + 1}`
    );
    const nextR = Array.from({ length: clamped }, (_, i) =>
      results[i] ? results[i] : `${i + 1}번째`
    );
    setParticipants(nextP);
    setResults(nextR);
    regenerateLadder(nextP);
  };

  const handleImportStudents = () => {
    if (students.length === 0) return;
    const imported = students.slice(0, 10).map((s) => s.name);
    const finalP = imported.length >= 2 ? imported : [...imported, '참가자 2'];
    const nextR = finalP.map((_, i) => `${i + 1}번째 발표`);
    setParticipants(finalP);
    setResults(nextR);
    regenerateLadder(finalP);
  };

  const handleImportGroups = () => {
    if (groups.length === 0) return;
    const imported = groups.slice(0, 10).map((g) => g.name);
    const finalP = imported.length >= 2 ? imported : [...imported, '모둠 2'];
    const nextR = finalP.map((_, i) => `${i + 1}번째 발표`);
    setParticipants(finalP);
    setResults(nextR);
    regenerateLadder(finalP);
  };

  const handleApplyPreset = (preset: 'order' | 'lucky' | 'clean') => {
    let nextR: string[];
    if (preset === 'order') {
      nextR = participants.map((_, i) => `${i + 1}번째 발표`);
    } else if (preset === 'lucky') {
      nextR = participants.map((_, i) => (i === 0 ? '당첨!' : '다음 기회에'));
      nextR = shuffleArray(nextR);
    } else {
      const roles = [
        '교실 정리',
        '칠판 닦기',
        '간식 배부',
        '분리수거',
        '면제!',
        '창문 환기',
        '자료 정리',
        '면제!',
        '책상 줄맞춤',
        '면제!',
      ];
      nextR = shuffleArray(participants.map((_, i) => roles[i % roles.length]));
    }
    setResults(nextR);
    regenerateLadder();
  };

  const handleStartTrace = (colIndex: number) => {
    setHideRungs(false);
    setActiveCol(colIndex);
    setTraceRunId((id) => id + 1);
  };

  const handleRevealAll = () => {
    stopLadderSound();
    setHideRungs(false);
    setIsTracing(false);
    setTraceProgress(1);
    setActiveCol(null);
    setRevealedCols(new Set(participants.map((_, i) => i)));
    if (soundEffects) {
      playLadderAllFanfare();
    }
  };

  const handleResetProgress = () => {
    stopLadderSound();
    setActiveCol(null);
    setIsTracing(false);
    setTraceProgress(1);
    setRevealedCols(new Set());
  };

  const getColXPercent = (c: number) => ((c + 0.5) / cols) * 100;

  return (
    <div className="flex flex-col gap-6">
      {/* Top Control Bar */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900">
            파스텔 사다리타기
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            위쪽 참가자 카드를 클릭하면 사다리를 타고 내려가 결과를 확인합니다
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {students.length >= 2 && (
            <button
              type="button"
              onClick={handleImportStudents}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>입력된 학생 불러오기</span>
            </button>
          )}
          {groups.length >= 2 && (
            <button
              type="button"
              onClick={handleImportGroups}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>현재 모둠명 불러오기</span>
            </button>
          )}

          <div className="inline-flex items-center bg-slate-100 rounded-xl p-0.5">
            <span className="text-xs font-medium text-slate-500 pl-2.5 pr-1">
              인원
            </span>
            <button
              type="button"
              onClick={() => handleUpdateCount(cols - 1)}
              disabled={cols <= 2}
              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-35 cursor-pointer"
            >
              -
            </button>
            <span className="px-2 text-xs font-bold font-mono-num tabular-nums text-slate-900">
              {cols}명
            </span>
            <button
              type="button"
              onClick={() => handleUpdateCount(cols + 1)}
              disabled={cols >= 10}
              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-35 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setHideRungs((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{hideRungs ? '사다리 보이기' : '사다리 가리기'}</span>
          </button>

          <button
            type="button"
            onClick={() => regenerateLadder()}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>사다리 새로 그리기</span>
          </button>

          <button
            type="button"
            onClick={handleRevealAll}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>전체 결과 한 번에</span>
          </button>
        </div>
      </section>

      {/* Preset Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-slate-500">결과 빠른 채우기:</span>
          <button
            type="button"
            onClick={() => handleApplyPreset('order')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            발표 순서 (1~{cols}번)
          </button>
          <button
            type="button"
            onClick={() => handleApplyPreset('lucky')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            당첨 1명 뽑기
          </button>
          <button
            type="button"
            onClick={() => handleApplyPreset('clean')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            역할·당번 정하기
          </button>
          <button
            type="button"
            onClick={() => {
              setResults((prev) => shuffleArray(prev));
              handleResetProgress();
            }}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            아래 결과만 섞기
          </button>
        </div>

        {revealedCols.size > 0 && (
          <button
            type="button"
            onClick={handleResetProgress}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>진행 초기화</span>
          </button>
        )}
      </div>

      {/* Interactive Ladder Stage */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 overflow-x-auto">
        <div className="min-w-[620px]">
          {/* Top Participants Row */}
          <div
            className="grid gap-2 mb-2"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            }}
          >
            {participants.map((name, idx) => {
              const palette = PASTEL_PALETTES[idx % PASTEL_PALETTES.length];
              const isSelected = activeCol === idx;
              const isDone = revealedCols.has(idx);

              return (
                <div key={`top-${idx}`} className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStartTrace(idx)}
                    style={{
                      backgroundColor: palette.cardBg,
                      color: palette.inkText,
                      boxShadow: isSelected
                        ? `0 0 0 2px ${palette.swatchColor}`
                        : undefined,
                    }}
                    className="w-full rounded-xl px-2 py-2.5 text-center transition-transform hover:-translate-y-0.5 cursor-pointer"
                  >
                    <div className="text-[10px] font-medium opacity-70">
                      {isDone ? '완료 · 다시 보기' : '클릭해 출발'}
                    </div>
                    <div className="text-sm font-bold truncate">{name}</div>
                  </button>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      const next = [...participants];
                      next[idx] = e.target.value;
                      setParticipants(next);
                    }}
                    aria-label={`참가자 ${idx + 1} 이름 수정`}
                    className="w-full px-2 py-1 text-xs text-center bg-slate-50 border border-slate-200/80 rounded-lg text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              );
            })}
          </div>

          {/* SVG Ladder Canvas */}
          <div className="relative w-full h-[360px] my-1">
            {hideRungs ? (
              <div className="w-full h-full rounded-xl bg-slate-50 border border-dashed border-slate-200 flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm font-semibold text-slate-700">
                  사다리 다리가 가려져 있습니다
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  위쪽 참가자를 클릭하거나 &apos;사다리 보이기&apos;를 누르면 경로가 공개됩니다
                </p>
              </div>
            ) : (
              <svg
                viewBox="0 0 1000 420"
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible"
              >
                {/* Vertical rails */}
                {participants.map((_, c) => {
                  const x = (getColXPercent(c) / 100) * 1000;
                  return (
                    <line
                      key={`rail-${c}`}
                      x1={x}
                      y1={24}
                      x2={x}
                      y2={396}
                      stroke="#CBD5E1"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Horizontal rungs */}
                {rungs.map((rowArr, r) => {
                  const y = 24 + ((396 - 24) / (rungs.length + 1)) * (r + 1);
                  return rowArr.map((hasRung, c) => {
                    if (!hasRung) return null;
                    const x1 = (getColXPercent(c) / 100) * 1000;
                    const x2 = (getColXPercent(c + 1) / 100) * 1000;
                    return (
                      <line
                        key={`rung-${r}-${c}`}
                        x1={x1}
                        y1={y}
                        x2={x2}
                        y2={y}
                        stroke="#CBD5E1"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                    );
                  });
                })}

                {/* Previously revealed paths (subtle) */}
                {Array.from(revealedCols).map((colIdx) => {
                  if (colIdx === activeCol) return null;
                  const pathData = tracedPaths[colIdx];
                  if (!pathData) return null;
                  const palette =
                    PASTEL_PALETTES[colIdx % PASTEL_PALETTES.length];
                  const pointsStr = pathData.points
                    .map((p) => `${p.x},${p.y}`)
                    .join(' ');
                  return (
                    <polyline
                      key={`done-path-${colIdx}`}
                      points={pointsStr}
                      fill="none"
                      stroke={palette.swatchColor}
                      strokeOpacity="0.35"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}

                {/* Active traced path + moving dot */}
                {activeCol !== null &&
                  tracedPaths[activeCol] &&
                  (() => {
                    const activeColor =
                      PASTEL_PALETTES[activeCol % PASTEL_PALETTES.length]
                        .swatchColor;
                    const pts = tracedPaths[activeCol].points;
                    const dotPos = isTracing
                      ? getPointAlongPath(pts, traceProgress)
                      : null;

                    return (
                      <g>
                        <polyline
                          points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
                          fill="none"
                          stroke={activeColor}
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          pathLength={1}
                          strokeDasharray="1"
                          strokeDashoffset={1 - traceProgress}
                        />
                        {dotPos && (
                          <g>
                            <circle
                              cx={dotPos.x}
                              cy={dotPos.y}
                              r="13"
                              fill="#FFFFFF"
                              stroke={activeColor}
                              strokeWidth="4.5"
                            />
                            <circle
                              cx={dotPos.x}
                              cy={dotPos.y}
                              r="5.5"
                              fill={activeColor}
                            />
                          </g>
                        )}
                      </g>
                    );
                  })()}
              </svg>
            )}
          </div>

          {/* Bottom Outcomes Row */}
          <div
            className="grid gap-2 mt-2"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            }}
          >
            {results.map((res, endIdx) => {
              // Find which participant lands on endIdx
              const matchedStartCol = tracedPaths.findIndex(
                (p) => p.endCol === endIdx
              );
              const isMatchedRevealed =
                matchedStartCol !== -1 && revealedCols.has(matchedStartCol);
              const palette =
                matchedStartCol !== -1
                  ? PASTEL_PALETTES[matchedStartCol % PASTEL_PALETTES.length]
                  : PASTEL_PALETTES[endIdx % PASTEL_PALETTES.length];
              const isHighlighted =
                activeCol !== null &&
                tracedPaths[activeCol]?.endCol === endIdx &&
                revealedCols.has(activeCol);

              return (
                <div key={`bot-${endIdx}`} className="flex flex-col gap-1.5">
                  <input
                    type="text"
                    value={res}
                    onChange={(e) => {
                      const next = [...results];
                      next[endIdx] = e.target.value;
                      setResults(next);
                    }}
                    aria-label={`결과 ${endIdx + 1} 입력`}
                    className="w-full px-2 py-1 text-xs text-center bg-slate-50 border border-slate-200/80 rounded-lg text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <div
                    style={
                      isMatchedRevealed
                        ? {
                            backgroundColor: palette.cardBg,
                            color: palette.inkText,
                            boxShadow: isHighlighted
                              ? `0 0 0 2px ${palette.swatchColor}`
                              : undefined,
                          }
                        : undefined
                    }
                    className={`rounded-xl px-2 py-3 text-center transition-all ${
                      isMatchedRevealed
                        ? ''
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="text-sm font-bold truncate">{res}</div>
                    {isMatchedRevealed && (
                      <div className="text-[11px] font-semibold mt-0.5 truncate opacity-85">
                        → {participants[matchedStartCol]}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Result Summary Table when all or some revealed */}
      {revealedCols.size > 0 && (
        <section className="bg-white border border-slate-200/90 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              확인된 매칭 결과 ({revealedCols.size}/{cols})
            </h2>
            <button
              type="button"
              onClick={handleResetProgress}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>결과 지우기</span>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {participants.map((name, idx) => {
              if (!revealedCols.has(idx)) return null;
              const palette = PASTEL_PALETTES[idx % PASTEL_PALETTES.length];
              const outcome = results[tracedPaths[idx].endCol];
              return (
                <div
                  key={`summary-${idx}`}
                  style={{
                    backgroundColor: palette.cardBg,
                    color: palette.inkText,
                  }}
                  className="rounded-xl px-3.5 py-2.5"
                >
                  <div className="text-xs font-medium opacity-75 truncate">
                    {name}
                  </div>
                  <div className="text-sm font-bold truncate mt-0.5">
                    {outcome}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
