export interface ChallengeProblem {
  id: string;
  text: string; // "47 + 28"
  answer: number;
}

export type ChallengePhase = 'answering' | 'burst';

export interface UseChallengeOptions {
  onSolved: () => void;
}

export interface UseChallengeResult {
  problem: ChallengeProblem;
  phase: ChallengePhase;
  secondsLeft: number;
  input: string;
  appendDigit: (digit: string) => void;
  deleteDigit: () => void;
  submit: () => void;
}
