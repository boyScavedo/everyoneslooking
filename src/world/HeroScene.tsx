import { useEffect, useRef } from 'react';
import { CameraRig } from './CameraRig';
import { heroState, type ViewState } from './fakeState';
import { Person } from './Person';
import { Street } from './Street';

/** Task R2-2: the hero frame. Render inside a <Canvas flat>. */
export function HeroScene({ view = heroState }: { view?: ViewState }) {
  const state = useRef(view);
  // The camera rig reads the ref, so keep it current when the view changes.
  useEffect(() => {
    state.current = view;
  }, [view]);
  const { player, ghosts } = view;
  return (
    <>
      <CameraRig state={state} />
      <hemisphereLight args={['#DCEBF7', '#3A4450', 2.1]} />
      <directionalLight position={[-4, 8, 6]} intensity={0.9} color="#E4F0FF" />
      <Street />
      <Person model="character-male-a" look="shirt" clip="walk" time={0} {...player} />
      {ghosts.map((g) => (
        <Person key={g.strangerId} model="character-female-f" look="ghost" clip="holding-both" x={g.x} z={g.z} heading={g.heading} size={g.size} />
      ))}
    </>
  );
}
