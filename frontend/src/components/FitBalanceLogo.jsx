import React from 'react';

export function FitBalanceLogo({ size = 'md', showSubtext = false, subtext = '' }) {
  const boxClasses =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
      ? 'w-12 h-12 rounded-2xl'
      : 'w-10 h-10 rounded-xl';

  const iconClasses =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6';

  const titleClasses =
    size === 'lg' ? 'text-xl font-black' : 'text-lg sm:text-xl font-black';

  return (
    <div className="flex items-center space-x-3 select-none">
      <div
        className={`${boxClasses} bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/25 shrink-0`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={iconClasses}
          aria-hidden="true"
        >
          <rect x="3" y="8" width="2.5" height="8" rx="1" fill="currentColor" />
          <rect x="18.5" y="8" width="2.5" height="8" rx="1" fill="currentColor" />
          <rect x="1" y="9.5" width="2" height="5" rx="0.8" fill="currentColor" opacity="0.85" />
          <rect x="21" y="9.5" width="2" height="5" rx="0.8" fill="currentColor" opacity="0.85" />
          <path
            d="M5.5 12H9l1.5-3 3 6 1.5-3h3.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div>
        <span
          className={`${titleClasses} bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 bg-clip-text text-transparent block leading-none tracking-tight`}
        >
          FitBalance
        </span>
        {showSubtext && subtext && (
          <span className="block text-[11px] text-slate-400 font-semibold mt-0.5">
            {subtext}
          </span>
        )}
      </div>
    </div>
  );
}