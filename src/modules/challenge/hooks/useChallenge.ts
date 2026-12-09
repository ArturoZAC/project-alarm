import { useCallback, useEffect, useRef, useState } from 'react';

import { createProblem } from '@/modules/challenge/challenge.generator';
import { BURST_SECONDS, TICK_MS } from '@/modules/challenge/constants/challenge.constants';
import type {
  ChallengePhase,
  ChallengeProblem,
  UseChallengeOptions,
  UseChallengeResult,
} from '@/modules/challenge/interfaces/challenge.interface';
import { useSettingsStore } from '@/modules/settings/store/settings.store';

const MAX_DIGITS = 3;

export const useChallenge = ({ onSolved }: UseChallengeOptions): UseChallengeResult => {
  const challengeSeconds = useSettingsStore((state) => state.challengeSeconds);
  const [problem, setProblem] = useState<ChallengeProblem>(createProblem);
  const [phase, setPhase] = useState<ChallengePhase>('answering');
  const [input, setInput] = useState('');
  const [deadline, setDeadline] = useState(() => Date.now() + challengeSeconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(challengeSeconds);
  const burstTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startProblem = useCallback(() => {
    setProblem(createProblem());
    setInput('');
    setDeadline(Date.now() + challengeSeconds * 1000);
    setSecondsLeft(challengeSeconds);
    setPhase('answering');
  }, [challengeSeconds]);

  const fail = useCallback(() => {
    if (burstTimer.current) return;

    setPhase('burst');
    setInput('');
    burstTimer.current = setTimeout(() => {
      burstTimer.current = null;
      startProblem();
    }, BURST_SECONDS * 1000);
  }, [startProblem]);

  useEffect(() => {
    if (phase !== 'answering') return;

    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));

      setSecondsLeft(remaining);
      if (remaining === 0) fail();
    }, TICK_MS);

    return () => clearInterval(timer);
  }, [phase, deadline, fail]);

  useEffect(() => {
    return () => {
      if (burstTimer.current) clearTimeout(burstTimer.current);
    };
  }, []);

  const appendDigit = (digit: string) =>
    setInput((current) => (current.length < MAX_DIGITS ? current + digit : current));

  const deleteDigit = () => setInput((current) => current.slice(0, -1));

  const submit = () => {
    if (phase !== 'answering' || input.length === 0) return;

    if (Number(input) === problem.answer) onSolved();
    else fail();
  };

  return { problem, phase, secondsLeft, input, appendDigit, deleteDigit, submit };
};
