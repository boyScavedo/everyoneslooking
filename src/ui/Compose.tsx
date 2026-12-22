import { useEffect, useRef, useState } from 'react';
import { UNSENT } from '../content/story';

/** He can write anything to the group. His thumb never makes it to Send, and the words go away again. */
export function Compose({ open }: { open: boolean }) {
  const [draft, setDraft] = useState('');
  const [thought, setThought] = useState('');
  const [stuck, setStuck] = useState(false);
  const tries = useRef(0);
  const box = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!stuck) return;
    const id = setTimeout(() => {
      if (!thought) setThought(UNSENT[tries.current++ % UNSENT.length]);
      else if (draft) setDraft(draft.slice(0, -1));
      else setStuck(false);
    }, !thought ? 650 : draft ? Math.min(45, 900 / draft.length) : 500);
    return () => clearTimeout(id);
  }, [stuck, thought, draft]);
  useEffect(() => {
    if (stuck || !thought) return;
    const id = setTimeout(() => setThought(''), 2200);
    return () => clearTimeout(id);
  }, [stuck, thought]);
  useEffect(() => { if (!open) box.current?.blur(); }, [open]);

  return (
    <form
      className={'ph-write' + (stuck ? ' ph-stuck' : '')}
      onSubmit={(e) => { e.preventDefault(); if (draft.trim() && !stuck) { setThought(''); setStuck(true); } }}
      onKeyDown={(e) => {
        // Letters belong to the message, not to his legs. Tab still puts the phone away.
        if (e.code === 'Escape') box.current?.blur();
        if (e.code !== 'Tab') e.stopPropagation();
      }}
    >
      <p className="ph-thought" role="status">{thought}</p>
      <input ref={box} value={draft} readOnly={stuck} disabled={!open} maxLength={80} placeholder="Message" aria-label="Message to the class group" autoComplete="off" onChange={(e) => setDraft(e.target.value)} />
      <button type="submit" disabled={!open || stuck || !draft.trim()}>Send</button>
    </form>
  );
}
