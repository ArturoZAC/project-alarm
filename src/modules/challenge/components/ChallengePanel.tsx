import { useCallback, useEffect, useRef } from 'react';

import { useFocusEffect } from 'expo-router';
import { AppState, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { useChallenge } from '@/modules/challenge/hooks/useChallenge';

interface ChallengePanelProps {
  onSolved: () => void;
  onEscaped: () => void;
  onSoundChange: (enabled: boolean) => void;
}

export const ChallengePanel = ({ onSolved, onEscaped, onSoundChange }: ChallengePanelProps) => {
  const endedRef = useRef(false);

  const { problem, phase, secondsLeft, input, appendDigit, deleteDigit, submit } = useChallenge({
    onSolved: () => {
      endedRef.current = true;
      onSolved();
    },
  });

  useEffect(() => {
    onSoundChange(phase === 'burst');
  }, [phase, onSoundChange]);

  const handleEscape = useCallback(() => {
    if (endedRef.current) return;

    endedRef.current = true;
    onSoundChange(true);
    onEscaped();
  }, [onEscaped, onSoundChange]);

  // useFocusEffect cleanup also runs when the deps change; the ref keeps it blur-only.
  const escapeRef = useRef(handleEscape);
  useEffect(() => {
    escapeRef.current = handleEscape;
  }, [handleEscape]);

  useFocusEffect(useCallback(() => () => escapeRef.current(), []));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') handleEscape();
    });

    return () => subscription.remove();
  }, [handleEscape]);

  return (
    <View className="p-safe flex flex-1 items-center justify-center gap-6 bg-white">
      <Text className="text-2xl font-semibold">
        {phase === 'burst' ? '¡Incorrecto!' : `Quedan ${secondsLeft}s`}
      </Text>
      <Text className="text-5xl font-bold">{problem.text}</Text>
      <Text className="text-3xl font-bold text-indigo-600">{input || '—'}</Text>

      {phase === 'answering' ? (
        <View className="flex-row flex-wrap justify-center gap-3">
          <Button title="1" onPress={() => appendDigit('1')} className="w-20" />
          <Button title="2" onPress={() => appendDigit('2')} className="w-20" />
          <Button title="3" onPress={() => appendDigit('3')} className="w-20" />
          <Button title="4" onPress={() => appendDigit('4')} className="w-20" />
          <Button title="5" onPress={() => appendDigit('5')} className="w-20" />
          <Button title="6" onPress={() => appendDigit('6')} className="w-20" />
          <Button title="7" onPress={() => appendDigit('7')} className="w-20" />
          <Button title="8" onPress={() => appendDigit('8')} className="w-20" />
          <Button title="9" onPress={() => appendDigit('9')} className="w-20" />
          <Button title="0" onPress={() => appendDigit('0')} className="w-20" />
          <Button title="Borrar" onPress={deleteDigit} className="w-44" />
        </View>
      ) : null}

      {phase === 'answering' && input.length > 0 ? (
        <Button title="Enviar" onPress={submit} className="w-56" />
      ) : null}
    </View>
  );
};
