import { useState } from 'react';
import { useCommand } from '../context/command-bus';

export const RerenderMe = () => {
  const [rand, setRand] = useState(0);
  useCommand('REFRESH', () => void setRand(Math.random()));

  return (
    <div>RerenderMe: {rand}</div>
  )
}
