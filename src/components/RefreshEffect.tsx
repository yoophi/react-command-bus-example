import { useEffect, useState } from 'react';
import { usePublishCommand } from '../context/command-bus';

export const RefreshEffect = () => {
  const [enabled, setEnabled] = useState(false);
  const publish = usePublishCommand();

  useEffect(() => {
    const t = setInterval(() => {
      if (enabled) {
        publish('REFRESH');
      }
    }, 1000);
    return () => clearInterval(t);
  }, [enabled, publish]);

  return (
    <div>
      <div>RefreshEffect</div>
      <input type="checkbox" checked={enabled} onChange={() => setEnabled(!enabled)} />
    </div>
  );
};
