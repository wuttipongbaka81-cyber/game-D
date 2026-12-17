import React from 'react';
import { DishId } from '../types/game';

interface DishIconProps {
  dishId: DishId;
  size?: number;
  className?: string;
}

export const DishIcon: React.FC<DishIconProps> = ({ dishId, size = 36, className = '' }) => {
  if (dishId === 'noodles') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        <ellipse cx="24" cy="30" rx="18" ry="11" fill="#78350F" />
        <ellipse cx="24" cy="27" rx="17" ry="9.5" fill="#92400E" stroke="#FDE68A" strokeWidth="1.5" />
        <path d="M12 25C15 21 20 28 24 23C28 19 32 27 36 24" stroke="#FEF3C7" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M14 28C18 25 22 30 27 27C31 24 34 29 36 27" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
        <circle cx="19" cy="23" r="3" fill="#B91C1C" />
        <circle cx="29" cy="25" r="2.8" fill="#D97706" />
        <path d="M23 20C24 18 27 18 28 20" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="31" y1="12" x2="21" y2="23" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        <line x1="35" y1="14" x2="24" y2="24" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (dishId === 'padthai') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        <ellipse cx="24" cy="29" rx="18" ry="11" fill="#15803D" stroke="#BBFDE0" strokeWidth="1.5" />
        <path d="M13 26C16 22 22 29 26 24C30 20 33 27 36 25" stroke="#FDBA74" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M15 30C19 27 25 32 30 28" stroke="#FB923C" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M28 21C32 20 35 23 32 26C30 28 27 26 28 23Z" fill="#EF4444" stroke="#FCA5A5" strokeWidth="1" />
        <circle cx="17" cy="24" r="2.5" fill="#FACC15" />
        <circle cx="21" cy="31" r="1.4" fill="#A16207" />
        <circle cx="24" cy="30" r="1.4" fill="#A16207" />
        <path d="M14 20L18 22" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (dishId === 'mango') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        <ellipse cx="24" cy="30" rx="18" ry="10.5" fill="#166534" stroke="#DCFCE7" strokeWidth="1.5" />
        <ellipse cx="18" cy="28" rx="7.5" ry="5.5" fill="#FAFAF9" />
        <path d="M14 25C17 23 21 24 23 26" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        <path d="M24 24C28 19 35 20 36 25C37 30 31 33 25 31C23 29 23 26 24 24Z" fill="#FBBF24" stroke="#FDE047" strokeWidth="1" />
        <circle cx="17" cy="26" r="1" fill="#F59E0B" />
        <circle cx="20" cy="27" r="1" fill="#F59E0B" />
        <path d="M25 26L33 26" stroke="#D97706" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="2 2" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M16 17H32L29.5 39H18.5L16 17Z" fill="#EA580C" stroke="#FFEDD5" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M17 21H31L30 26H18L17 21Z" fill="#FFF7ED" opacity="0.88" />
      <rect x="19" y="18" width="4" height="4" rx="1" fill="#FFFFFF" opacity="0.9" />
      <rect x="25" y="19" width="4" height="4" rx="1" fill="#FFFFFF" opacity="0.85" />
      <line x1="25" y1="8" x2="23" y2="23" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
};
