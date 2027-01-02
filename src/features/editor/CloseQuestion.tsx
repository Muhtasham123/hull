import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { useEditorStore } from './editor-store';

export interface CloseQuestionProps {
  name: string;
  path: string;
}

/** Asks before typed text goes away. */
export function CloseQuestion({ name, path }: CloseQuestionProps) {
  const { keepOpen, closeFile, saveAndClose } = useEditorStore();
  const keepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    keepRef.current?.focus();
  }, []);
  return (
    <div
      role="group"
      aria-label="Close file"
      className="flex flex-wrap items-center gap-2 border-t border-line py-1 pr-2 pl-4"
    >
      <p className="min-w-0 flex-1 text-small">{name} has text that is not saved.</p>
      <Button buttonRef={keepRef} label="Keep editing" onPress={keepOpen} />
      <Button
        label="Save and close"
        onPress={() => {
          saveAndClose(path);
        }}
      />
      <Button
        label="Close without saving"
        onPress={() => {
          closeFile(path);
        }}
      />
    </div>
  );
}
