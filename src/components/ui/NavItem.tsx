import React from 'react';

interface NavItemProps {
  readonly label: string;
  readonly isActive: boolean;
  readonly onClick: () => void;
  readonly mobile?: boolean;
}

export function NavItem({
  label,
  isActive,
  onClick,
  mobile = false,
}: NavItemProps) {
  if (mobile) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-current={isActive ? 'page' : undefined}
        className={`flex min-h-[44px] w-full items-center justify-between border-b border-beige-200 px-3 py-2.5 text-left text-sm transition-colors duration-150 whitespace-nowrap ${
          isActive
            ? 'font-semibold text-olive-800 bg-cream-100'
            : 'font-medium text-ink-700 hover:bg-cream-100/70 hover:text-ink-900'
        }`}
      >
        <span>{label}</span>
        {isActive ? (
          <span className="text-xs text-olive-700" aria-hidden="true">
            กำลังแสดง
          </span>
        ) : null}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={`relative min-h-[40px] px-1 py-2 text-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
        isActive
          ? 'font-semibold text-olive-800'
          : 'font-medium text-ink-500 hover:text-ink-900'
      }`}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 h-[2px] transition-opacity duration-150 ${
          isActive ? 'bg-olive-700 opacity-100' : 'bg-olive-600/40 opacity-0'
        }`}
      />
    </button>
  );
}
