import { useMemo } from 'react';
import { FC100V } from './engine/FC100V';
import { CalculatorFrame } from './ui/CalculatorFrame';

function App() {
  // Instantiate the globally persistent engine inside useMemo so it survives re-renders
  // but doesn't get recreated
  const engine = useMemo(() => new FC100V(), []);

  return (
    <>
      <CalculatorFrame engine={engine} />
    </>
  );
}

export default App;
