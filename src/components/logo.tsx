
import React from 'react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  textClassName?: string;
  iconOnly?: boolean;
}

export function Logo({ className, textClassName, iconOnly = false }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 42 42"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M21 0C11.61 0 4 7.23 4 15.75C4 24.6 21 42 21 42C21 42 38 24.6 38 15.75C38 7.23 30.39 0 21 0Z"
          fill="#4CAF50"
        />
        <path
          d="M21 0C21 0 38 24.6 38 15.75C38 7.23 30.39 0 21 0Z"
          fill="#81C784"
        />
        <path
          d="M21 10C24.866 10 28 13.134 28 17C28 20.866 24.866 24 21 24C17.134 24 14 20.866 14 17C14 13.134 17.134 10 21 10Z"
          stroke="#4CAF50"
          strokeWidth="2"
        />
        <path
          d="M21 13.5C22.933 13.5 24.5 15.067 24.5 17C24.5 18.933 22.933 20.5 21 20.5C19.067 20.5 17.5 18.933 17.5 17C17.5 15.067 19.067 13.5 21 13.5Z"
          fill="white"
        />
        <circle cx="16" cy="12" r="1" fill="white" />
        <circle cx="26" cy="12" r="1" fill="white" />
        <circle cx="16" cy="22" r="1" fill="white" />
        <circle cx="26" cy="22" r="1" fill="white" />
        <path d="M16 12L21 17L16 22" stroke="white" strokeWidth="1" strokeLinecap="round" />
        <path d="M26 12L21 17L26 22" stroke="white" strokeWidth="1" strokeLinecap="round" />
      </svg>
      {!iconOnly && (
        <h1 className={cn("text-2xl font-bold font-headline text-primary tracking-tight", textClassName)}>
          Namma Raitha
        </h1>
      )}
    </div>
  );
}
