import { MAX_OPERAND, MIN_OPERAND } from '@/modules/challenge/constants/challenge.constants';
import type { ChallengeProblem } from '@/modules/challenge/interfaces/challenge.interface';

const randomInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

export const createProblem = (): ChallengeProblem => {
  const first = randomInt(MIN_OPERAND, MAX_OPERAND);
  const second = randomInt(MIN_OPERAND, MAX_OPERAND);
  const high = Math.max(first, second);
  const low = Math.min(first, second);
  const isSum = Math.random() < 0.5;

  return {
    id: `${Date.now().toString(36)}-${first}-${second}`,
    text: isSum ? `${first} + ${second}` : `${high} - ${low}`,
    answer: isSum ? first + second : high - low,
  };
};
