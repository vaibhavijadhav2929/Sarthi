import React from 'react';

const Spinner: React.FC<{ text?: string }> = ({ text = 'Loading...' }) => (
  <div className="flex items-center justify-center gap-3 py-12 text-gray-400">
    <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    <span className="text-sm">{text}</span>
  </div>
);

export default Spinner;
