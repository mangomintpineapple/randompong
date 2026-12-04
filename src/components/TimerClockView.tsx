import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Clock,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Timer as TimerIcon,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  playClockTickCue,
  playClockTopOfHourChime,
  playTimerFinishChime,
} from '../utils/sound';

interface TimerClockViewProps {
  soundEffects: boolean;
}

const TIMER_PRESETS = [
  { label: '1분', seconds: 60 },
  { label: '3분', seconds: 180 },
  { label: '5분', seconds: 300 },
  { label: '10분', seconds: 600 },
  { label: '15분', seconds: 900 },
  { label: '30분', seconds: 1800 },
];

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDurationMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
  }
  return `${pad2(mins)}:${pad2(secs)}`;
}

interface HourglassSvgProps {
  progress: number; // 1 (full top) -> 0 (full bottom)
  isRunning: boolean;
  isFinished: boolean;
  isUrgent: boolean;
  size?: number;
}

const HourglassSvg: React.FC<HourglassSvgProps> = ({
  progress,
  isRunning,
  isFinished,
  isUrgent,
  size = 188,
}) => {
  const uid = useId();
  const topClipId = `hg-top-${uid}`;
  const botClipId = `hg-bot-${uid}`;

  const clamped = Math.max(0, Math.min(1, progress));
  const sandColor = isFinished
    ? '#F43F5E'
    : isUrgent
      ? '#F59E0B'
      : '#EAB308';
  const sandHighlight = isFinished
    ? '#FDA4AF'
    : isUrgent
      ? '#FCD34D'
      : '#FDE047';

  // Top bulb y: 26..108 (height 82), Bottom bulb y: 112..194 (height 82)
  const topHeight = 82 * clamped;
  const topY = 108 - topHeight;

  const bottomFilled = 1 - clamped;
  const bottomHeight = 82 * bottomFilled;
  const bottomY = 194 - bottomHeight;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 220"
      fill="none"
      aria-hidden="true"
      className="select-none"
    >
      <defs>
        {/* Top glass chamber */}
        <clipPath id={topClipId}>
          <path d="M44 26 H136 C136 66 108 92 94 108 H86 C72 92 44 66 44 26 Z" />
        </clipPath>
        {/* Bottom glass chamber */}
        <clipPath id={botClipId}>
          <path d="M86 112 H94 C108 128 136 154 136 194 H44 C44 154 72 128 86 112 Z" />
        </clipPath>
      </defs>

      {/* Glass background fill */}
      <path
        d="M44 26 H136 C136 66 108 92 94 108 H86 C72 92 44 66 44 26 Z"
        fill="#F8FAFC"
      />
      <path
        d="M86 112 H94 C108 128 136 154 136 194 H44 C44 154 72 128 86 112 Z"
        fill="#F8FAFC"
      />

      {/* Top chamber sand */}
      <g clipPath={`url(#${topClipId})`}>
        <rect
          x="36"
          y={topY}
          width="108"
          height={topHeight + 4}
          fill={sandColor}
          className="transition-all duration-150 ease-linear"
        />
        {clamped > 0.04 && (
          <ellipse
            cx="90"
            cy={topY}
            rx="46"
            ry="4"
            fill={sandHighlight}
            className="transition-all duration-150 ease-linear"
          />
        )}
      </g>

      {/* Falling sand stream when running */}
      {isRunning && clamped > 0 && (
        <motion.line
          x1="90"
          y1="106"
          x2="90"
          y2="192"
          stroke={sandColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="4 4"
          animate={{ strokeDashoffset: [0, -16] }}
          transition={{ repeat: Infinity, duration: 0.45, ease: 'linear' }}
        />
      )}

      {/* Bottom chamber sand */}
      <g clipPath={`url(#${botClipId})`}>
        <rect
          x="36"
          y={bottomY}
          width="108"
          height={bottomHeight + 4}
          fill={sandColor}
          className="transition-all duration-150 ease-linear"
        />
        {bottomFilled > 0.02 && (
          <path
            d={`M38 ${bottomY + 2} Q90 ${Math.max(114, bottomY - 12)} 142 ${bottomY + 2} L142 198 L38 198 Z`}
            fill={sandColor}
            className="transition-all duration-150 ease-linear"
          />
        )}
        {bottomFilled > 0.04 && (
          <path
            d={`M46 ${bottomY + 2} Q90 ${Math.max(116, bottomY - 10)} 134 ${bottomY + 2}`}
            stroke={sandHighlight}
            strokeWidth="2.5"
            fill="none"
            className="transition-all duration-150 ease-linear"
          />
        )}
      </g>

      {/* Glass outline */}
      <path
        d="M44 26 H136 C136 66 108 92 94 108 H86 C72 92 44 66 44 26 Z"
        stroke="#CBD5E1"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M86 112 H94 C108 128 136 154 136 194 H44 C44 154 72 128 86 112 Z"
        stroke="#CBD5E1"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Subtle glass reflection */}
      <path
        d="M54 36 C56 58 68 76 78 90"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M54 182 C56 160 68 142 78 128"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Frame pillars */}
      <line
        x1="34"
        y1="22"
        x2="34"
        y2="198"
        stroke="#94A3B8"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <line
        x1="146"
        y1="22"
        x2="146"
        y2="198"
        stroke="#94A3B8"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Top & bottom caps */}
      <rect x="24" y="12" width="132" height="14" rx="7" fill="#1E293B" />
      <rect x="24" y="194" width="132" height="14" rx="7" fill="#1E293B" />
    </svg>
  );
};

export const TimerClockView: React.FC<TimerClockViewProps> = ({
  soundEffects,
}) => {
  // === Classroom Countdown Timer State ===
  const [totalSeconds, setTotalSeconds] = useState(300); // 5 min default
  const [remainingMs, setRemainingMs] = useState(300 * 1000);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [timerVisual, setTimerVisual] = useState<'hourglass' | 'ring'>(
    'hourglass'
  );
  const [customMin, setCustomMin] = useState('5');
  const [customSec, setCustomSec] = useState('0');
  const endTimeRef = useRef<number | null>(null);

  // === Naver-Clock-Style Precision Clock State ===
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [use24Hour, setUse24Hour] = useState(false); // AM/PM (오전/오후) default

  // Target time alarm (e.g. exact top-of-hour / custom HH:MM:SS)
  const [targetTimeStr, setTargetTimeStr] = useState<string>(() => {
    const nextHour = new Date();
    nextHour.setHours(nextHour.getHours() + 1, 0, 0, 0);
    return `${pad2(nextHour.getHours())}:00:00`;
  });
  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const [targetTriggered, setTargetTriggered] = useState(false);
  const lastCountdownBeepRef = useRef<number | null>(null);

  // Fullscreen projection mode ('timer' | 'clock' | null)
  const [fullscreenMode, setFullscreenMode] = useState<
    'timer' | 'clock' | null
  >(null);

  // Clean 200ms clock ticker (no milliseconds needed)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 200);
    return () => window.clearInterval(interval);
  }, []);

  // Drift-free timer loop using target timestamp (100ms for smooth hourglass sand flow)
  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      if (endTimeRef.current === null) return;
      const diffMs = Math.max(0, endTimeRef.current - Date.now());
      setRemainingMs(diffMs);

      if (diffMs <= 0) {
        setIsRunning(false);
        setIsFinished(true);
        endTimeRef.current = null;
        if (soundEffects) {
          playTimerFinishChime();
        }
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [isRunning, soundEffects]);

  useEffect(() => {
    if (!fullscreenMode) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenMode(null);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [fullscreenMode]);

  const remainingSeconds = Math.ceil(remainingMs / 1000);

  const handleSelectPreset = (sec: number) => {
    setIsRunning(false);
    setIsFinished(false);
    endTimeRef.current = null;
    setTotalSeconds(sec);
    setRemainingMs(sec * 1000);
    setCustomMin(String(Math.floor(sec / 60)));
    setCustomSec(String(sec % 60));
  };

  const handleApplyCustom = () => {
    const m = Math.max(0, Math.min(180, parseInt(customMin || '0', 10) || 0));
    const s = Math.max(0, Math.min(59, parseInt(customSec || '0', 10) || 0));
    const total = Math.max(5, m * 60 + s);
    setIsRunning(false);
    setIsFinished(false);
    endTimeRef.current = null;
    setTotalSeconds(total);
    setRemainingMs(total * 1000);
  };

  const handleToggleStart = () => {
    if (isRunning) {
      setIsRunning(false);
      endTimeRef.current = null;
    } else {
      const startMs = remainingMs <= 0 ? totalSeconds * 1000 : remainingMs;
      if (remainingMs <= 0) {
        setRemainingMs(totalSeconds * 1000);
      }
      setIsFinished(false);
      endTimeRef.current = Date.now() + startMs;
      setIsRunning(true);
    }
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setIsFinished(false);
    endTimeRef.current = null;
    setRemainingMs(totalSeconds * 1000);
  };

  const handleAddTime = (deltaSec: number) => {
    const nextRemMs = Math.max(0, remainingMs + deltaSec * 1000);
    const nextTotalSec = Math.max(totalSeconds, Math.ceil(nextRemMs / 1000));
    setTotalSeconds(nextTotalSec);
    setRemainingMs(nextRemMs);
    setIsFinished(false);
    if (isRunning) {
      endTimeRef.current = Date.now() + nextRemMs;
    }
  };

  // Clock calculations
  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const hours24 = nowDate.getHours();
  const isPM = hours24 >= 12;
  const displayHour = use24Hour
    ? hours24
    : hours24 % 12 === 0
      ? 12
      : hours24 % 12;
  const mins = nowDate.getMinutes();
  const secs = nowDate.getSeconds();

  const dateLabel = `${nowDate.getFullYear()}년 ${nowDate.getMonth() + 1}월 ${nowDate.getDate()}일 (${WEEKDAYS_KO[nowDate.getDay()]})`;

  const targetCountdown = useMemo(() => {
    const parts = targetTimeStr.split(':').map((p) => parseInt(p, 10));
    if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) {
      return null;
    }
    const [th, tm, ts = 0] = parts;
    const target = new Date(nowMs);
    target.setHours(th, tm, ts, 0);
    if (target.getTime() <= nowMs - 1000) {
      target.setDate(target.getDate() + 1);
    }
    const diffMs = Math.max(0, target.getTime() - nowMs);
    return {
      diffMs,
      diffSec: Math.ceil(diffMs / 1000),
      target,
    };
  }, [nowMs, targetTimeStr]);

  // 3-2-1 crystal pip & top-of-hour chime
  useEffect(() => {
    if (!alarmEnabled || !targetCountdown) return;
    const { diffMs } = targetCountdown;

    if (diffMs > 0 && diffMs <= 3100) {
      const secLeft = Math.ceil(diffMs / 1000);
      if (
        secLeft >= 1 &&
        secLeft <= 3 &&
        lastCountdownBeepRef.current !== secLeft
      ) {
        lastCountdownBeepRef.current = secLeft;
        setTargetTriggered(false);
        if (soundEffects) {
          playClockTickCue();
        }
      }
    } else if (diffMs <= 200 && !targetTriggered) {
      setTargetTriggered(true);
      lastCountdownBeepRef.current = 0;
      if (soundEffects) {
        playClockTopOfHourChime();
      }
    } else if (diffMs > 5000 && targetTriggered) {
      setTargetTriggered(false);
      lastCountdownBeepRef.current = null;
    }
  }, [alarmEnabled, targetCountdown, soundEffects, targetTriggered]);

  const setQuickTargetTopOfHour = () => {
    const next = new Date();
    next.setHours(next.getHours() + 1, 0, 0, 0);
    setTargetTimeStr(`${pad2(next.getHours())}:00:00`);
    setTargetTriggered(false);
    lastCountdownBeepRef.current = null;
  };

  const setQuickTargetNextMinute = () => {
    const next = new Date(Date.now() + 60 * 1000);
    next.setSeconds(0, 0);
    setTargetTimeStr(`${pad2(next.getHours())}:${pad2(next.getMinutes())}:00`);
    setTargetTriggered(false);
    lastCountdownBeepRef.current = null;
  };

  const progressRatio =
    totalSeconds > 0
      ? Math.max(0, Math.min(1, remainingMs / (totalSeconds * 1000)))
      : 0;
  const ringRadius = 88;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - progressRatio);
  const isUrgent = remainingSeconds <= 10 && isRunning;

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* 1. Classroom Activity Timer (Hourglass & Ring) */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 inline-flex items-center justify-center">
                <TimerIcon className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  모둠 활동 타이머
                </h2>
                <p className="text-xs text-slate-500">
                  모래시계·원형 모드로 남은 시간을 확인하고 종료 시 벨이 울립니다
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex p-0.5 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setTimerVisual('hourglass')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    timerVisual === 'hourglass'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  모래시계
                </button>
                <button
                  type="button"
                  onClick={() => setTimerVisual('ring')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    timerVisual === 'ring'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  원형 링
                </button>
              </div>

              <button
                type="button"
                onClick={() => setFullscreenMode('timer')}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>큰 화면</span>
              </button>
            </div>
          </div>

          {/* Visual Stage: Hourglass or Ring */}
          <div className="flex flex-col items-center justify-center py-2">
            {timerVisual === 'hourglass' ? (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
                <HourglassSvg
                  progress={progressRatio}
                  isRunning={isRunning}
                  isFinished={isFinished}
                  isUrgent={isUrgent}
                  size={172}
                />
                <div className="text-center sm:text-left">
                  <div
                    className={`font-mono-num text-5xl font-bold tracking-tight tabular-nums ${
                      isFinished
                        ? 'text-rose-600'
                        : isUrgent
                          ? 'text-amber-600'
                          : 'text-slate-900'
                    }`}
                  >
                    {formatDurationMMSS(remainingSeconds)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1.5 tabular-nums">
                    {isFinished
                      ? '시간이 종료되었습니다!'
                      : isRunning
                        ? '모래가 흐르는 중...'
                        : `설정 시간 ${formatDurationMMSS(totalSeconds)}`}
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative w-52 h-52 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 208 208">
                  <circle
                    cx="104"
                    cy="104"
                    r={ringRadius}
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="12"
                  />
                  <circle
                    cx="104"
                    cy="104"
                    r={ringRadius}
                    fill="none"
                    stroke={
                      isFinished
                        ? '#EF4444'
                        : isUrgent
                          ? '#F59E0B'
                          : '#0F172A'
                    }
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-[stroke-dashoffset] duration-150 ease-linear"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span
                    className={`font-mono-num text-4xl font-bold tracking-tight tabular-nums ${
                      isFinished ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    {formatDurationMMSS(remainingSeconds)}
                  </span>
                  <span className="text-xs text-slate-400 mt-1 tabular-nums">
                    {isFinished
                      ? '시간 종료!'
                      : isRunning
                        ? '진행 중'
                        : `설정 ${formatDurationMMSS(totalSeconds)}`}
                  </span>
                </div>
              </div>
            )}

            {isFinished && (
              <div className="mt-3 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                설정한 모둠 활동 시간이 끝났습니다!
              </div>
            )}
          </div>

          {/* Controls & Presets */}
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleStart}
                className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>일시정지</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>{remainingSeconds === 0 ? '다시 시작' : '시작'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleAddTime(30)}
                className="px-3 py-2.5 min-h-[42px] text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors cursor-pointer tabular-nums"
              >
                +30초
              </button>

              <button
                type="button"
                onClick={() => handleAddTime(60)}
                className="px-3 py-2.5 min-h-[42px] text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors cursor-pointer tabular-nums"
              >
                +1분
              </button>

              <button
                type="button"
                onClick={handleResetTimer}
                aria-label="타이머 초기화"
                className="w-10 h-[42px] inline-flex items-center justify-center text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {TIMER_PRESETS.map((p) => (
                  <button
                    key={p.seconds}
                    type="button"
                    onClick={() => handleSelectPreset(p.seconds)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer tabular-nums ${
                      totalSeconds === p.seconds
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={customMin}
                  onChange={(e) => setCustomMin(e.target.value)}
                  aria-label="직접 분 입력"
                  className="w-14 px-2 py-1 text-xs text-center font-mono-num bg-slate-50 border border-slate-200 rounded-lg"
                />
                <span className="text-xs text-slate-500">분</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={customSec}
                  onChange={(e) => setCustomSec(e.target.value)}
                  aria-label="직접 초 입력"
                  className="w-14 px-2 py-1 text-xs text-center font-mono-num bg-slate-50 border border-slate-200 rounded-lg"
                />
                <span className="text-xs text-slate-500">초</span>
                <button
                  type="button"
                  onClick={handleApplyCustom}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  적용
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Naver-Clock-Style Precision Clock (오전/오후 default, no milliseconds) */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-800 inline-flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  초단위 정밀 시계
                </h2>
                <p className="text-xs text-slate-500">
                  정각·목표 시각까지 남은 시간을 초 단위로 정확히 확인합니다
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFullscreenMode('clock')}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>큰 화면</span>
            </button>
          </div>

          {/* Live Clock Readout */}
          <div className="py-7 px-4 rounded-2xl bg-[#F7F8FA] border border-slate-200/60 text-center">
            <div className="text-xs font-medium text-slate-500 mb-2">
              {dateLabel}
            </div>

            <div className="flex items-baseline justify-center gap-2.5 flex-wrap">
              {!use24Hour && (
                <span className="text-lg font-bold text-slate-700">
                  {isPM ? '오후' : '오전'}
                </span>
              )}
              <span className="font-mono-num text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 tabular-nums">
                {pad2(displayHour)}:{pad2(mins)}:{pad2(secs)}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setUse24Hour((prev) => !prev)}
                className="px-3 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                {use24Hour ? '오전/오후(12시간)로 보기' : '24시간제로 보기'}
              </button>
            </div>
          </div>

          {/* Target Time Alarm / Countdown */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  목표 시각 정각 알림 (수업 시작 · 티켓팅)
                </h3>
                <p className="text-xs text-slate-500">
                  목표 시각 3초 전 시보 신호 후 정각에 맑은 알림음이 울립니다
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlarmEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  alarmEnabled
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                {alarmEnabled ? (
                  <Bell className="w-3.5 h-3.5" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" />
                )}
                <span>{alarmEnabled ? '정각 알림 켜짐' : '알림 꺼짐'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="time"
                step={1}
                value={targetTimeStr}
                onChange={(e) => {
                  setTargetTimeStr(e.target.value);
                  setTargetTriggered(false);
                  lastCountdownBeepRef.current = null;
                }}
                aria-label="목표 시각 선택"
                className="h-9 px-3 text-sm font-mono-num bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="button"
                onClick={setQuickTargetNextMinute}
                className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl cursor-pointer"
              >
                다음 정분(00초)
              </button>
              <button
                type="button"
                onClick={setQuickTargetTopOfHour}
                className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl cursor-pointer"
              >
                다음 정각(00분)
              </button>
            </div>

            {targetCountdown && (
              <div className="px-4 py-3 rounded-xl bg-sky-50/70 border border-sky-200/80 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-sky-900">
                  {targetTriggered
                    ? '목표 시각에 도달했습니다!'
                    : '목표 시각까지 남은 시간'}
                </span>
                <span className="font-mono-num text-lg font-bold text-sky-950 tabular-nums">
                  {formatDurationMMSS(targetCountdown.diffSec)}
                </span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Fullscreen Projection Overlay for Timer or Precision Clock */}
      {fullscreenMode && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A] text-white flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="전체 화면 시계 및 타이머"
        >
          <div className="px-6 sm:px-10 py-5 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFullscreenMode('timer')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                  fullscreenMode === 'timer'
                    ? 'bg-white text-slate-900'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                활동 타이머
              </button>
              <button
                type="button"
                onClick={() => setFullscreenMode('clock')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                  fullscreenMode === 'clock'
                    ? 'bg-white text-slate-900'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                초단위 시계
              </button>
            </div>

            <button
              type="button"
              onClick={() => setFullscreenMode(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>닫기</span>
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            {fullscreenMode === 'timer' ? (
              <>
                <div className="text-sm font-medium text-slate-400 mb-4">
                  모둠 활동 남은 시간
                </div>

                {timerVisual === 'hourglass' && (
                  <div className="mb-4">
                    <HourglassSvg
                      progress={progressRatio}
                      isRunning={isRunning}
                      isFinished={isFinished}
                      isUrgent={isUrgent}
                      size={210}
                    />
                  </div>
                )}

                <div
                  className={`font-mono-num text-7xl sm:text-8xl font-bold tracking-tight tabular-nums ${
                    isFinished ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  {formatDurationMMSS(remainingSeconds)}
                </div>
                <div className="mt-8 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleStart}
                    className="inline-flex items-center gap-2 px-7 py-3.5 text-base font-semibold bg-white text-slate-900 hover:bg-slate-100 rounded-2xl cursor-pointer"
                  >
                    {isRunning ? (
                      <>
                        <Pause className="w-5 h-5" />
                        <span>일시정지</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5" />
                        <span>시작</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetTimer}
                    className="inline-flex items-center gap-2 px-5 py-3.5 text-base font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 rounded-2xl cursor-pointer"
                  >
                    <RotateCcw className="w-5 h-5" />
                    <span>초기화</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-base sm:text-lg font-medium text-slate-400 mb-3">
                  {dateLabel}
                </div>
                <div className="flex items-baseline justify-center gap-4 flex-wrap">
                  {!use24Hour && (
                    <span className="text-3xl sm:text-4xl font-bold text-slate-300">
                      {isPM ? '오후' : '오전'}
                    </span>
                  )}
                  <span className="font-mono-num text-6xl sm:text-8xl font-bold tracking-tight tabular-nums text-white">
                    {pad2(displayHour)}:{pad2(mins)}:{pad2(secs)}
                  </span>
                </div>
                {targetCountdown && (
                  <div className="mt-8 text-base sm:text-lg text-sky-300 font-medium tabular-nums">
                    목표 시각({targetTimeStr})까지 남은 시간:{' '}
                    <span className="font-mono-num font-bold text-white">
                      {formatDurationMMSS(targetCountdown.diffSec)}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
