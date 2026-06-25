import React from 'react';

export default function CapacityBar({ used, max }) {
  const percentage = Math.min(100, (used / max) * 100);
  
  let color = 'bg-emerald-500';
  if (percentage >= 100) color = 'bg-rose-500';
  else if (percentage >= 75) color = 'bg-yellow-500';

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-400">Capacity</span>
        <span className={`font-semibold ${percentage >= 100 ? 'text-rose-500' : 'text-slate-300'}`}>
          {used} / {max} hrs
        </span>
      </div>
      <div className="w-full bg-slate-700 rounded-full h-2">
        <div
          className={`${color} h-2 rounded-full transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
