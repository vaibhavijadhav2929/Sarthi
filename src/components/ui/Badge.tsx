import React from 'react';

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'default';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-green-100 text-green-800',
  danger: 'bg-red-100 text-red-800',
  warning: 'bg-yellow-100 text-yellow-800',
  info: 'bg-blue-100 text-blue-800',
  default: 'bg-gray-100 text-gray-800',
};

export function getStatusVariant(status: string): BadgeVariant {
  const map: Record<string, BadgeVariant> = {
    ACTIVE: 'success', INACTIVE: 'danger',
    COMPLETED: 'success', CANCELLED: 'danger',
    PENDING: 'warning', CONFIRMED: 'info',
    IN_PROGRESS: 'info', SUCCESS: 'success',
    FAILED: 'danger',
  };
  return map[status] ?? 'default';
}

const Badge: React.FC<BadgeProps> = ({ label, variant = 'default' }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variantClasses[variant]}`}>
    {label}
  </span>
);

export default Badge;
