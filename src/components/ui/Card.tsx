import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  action?: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ children, className = '', title, action }) => (
  <div className={`premium-card ${className}`}>
    {title && (
      <div className="px-6 py-5 border-b border-slate-50 flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-800 tracking-tight">{title}</h3>
        {action}
      </div>
    )}
    <div className="p-6">{children}</div>
  </div>
);

export default Card;
