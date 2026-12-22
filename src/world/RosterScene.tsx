import { PerspectiveCamera } from '@react-three/drei';
import { Person } from './Person';
import { Street } from './Street';

const PEOPLE = ['female-a', 'female-b', 'female-c', 'male-b', 'male-c', 'male-d'];

/** Task R2-1 test scene: 6 people and the street pieces. */
export function RosterScene() {
  return (
    <>
      <PerspectiveCamera makeDefault fov={40} position={[60, 5, 11]} onUpdate={(c) => c.lookAt(60, 1.4, -2)} />
      <color attach="background" args={['#8FA0AE']} />
      <hemisphereLight args={['#DCEBF7', '#3A4450', 2.1]} />
      <Street />
      {PEOPLE.map((name, i) => (
        <Person key={name} model={`character-${name}`} x={55 + i * 2} z={0.5} heading={0} />
      ))}
    </>
  );
}
