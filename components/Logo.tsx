import React from 'react';

export const Logo: React.FC<{ className?: string }> = ({ className = "h-8 w-auto" }) => {
  return (
    <svg className={className} viewBox="0 0 200 60" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g fill="#5b0b5d"> {/* Brand Purple */}
        {/* L */}
        <path d="M15 12 V48 H45 V38 H26 V12 H15Z" />
        
        {/* A - Stylized geometric */}
        <path d="M55 48 L70 12 L85 48 H74 L70 36 H69 L66 48 H55ZM70 24 L72 30 H68 L70 24Z" fill="#5b0b5d" fillRule="evenodd"/>

        {/* V */}
        <path d="M90 12 L102 48 L114 12 H103 L102 25 L101 12 H90Z" />

        {/* I - with Wifi */}
        <rect x="124" y="24" width="9" height="24" rx="1" /> {/* Stem */}
        <circle cx="128.5" cy="16" r="4.5" /> {/* Dot */}
        {/* Wifi Arcs */}
        <path d="M116 10 A 16 16 0 0 1 141 10" stroke="#5b0b5d" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M111 4 A 22 22 0 0 1 146 4" stroke="#5b0b5d" strokeWidth="3.5" strokeLinecap="round" />

        {/* N */}
        <path d="M155 48 V12 H166 L178 35 V12 H188 V48 H177 L165 25 V48 H155Z" />
      </g>
    </svg>
  );
};