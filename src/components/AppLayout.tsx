import React from 'react';
import TempoTimer from './TempoTimer';

const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen w-full bg-black text-zinc-100">
      <TempoTimer />
    </div>
  );
};

export default AppLayout;
