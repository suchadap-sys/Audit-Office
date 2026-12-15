import React, { useMemo, useState } from 'react';
import { LogOut, Menu, UserRound, X } from 'lucide-react';
import { STATIC_DESIGN_PORTAL_DATE_ISO } from '../../data/sampleTopics';
import { AuthorizedUserProfile } from '../../services/authService';
import { NavSectionId, UserRole } from '../../types/audit';
import { formatThaiDateBE } from '../../utils/thaiDate';
import { NavItem } from '../ui/NavItem';

interface AppShellProps {
  readonly activeSection: NavSectionId;
  readonly onSelectSection: (section: NavSectionId) => void;
  readonly authorizedProfile: AuthorizedUserProfile;
  readonly onSignOut: () => void;
  readonly isSigningOut: boolean;
  readonly children: React.ReactNode;
}

interface NavItemConfig {
  readonly id: NavSectionId;
  readonly label: string;
  readonly roles: readonly UserRole[];
}

const ALL_NAV_ITEMS: readonly NavItemConfig[] = [
  {
    id: NavSectionId.Dashboard,
    label: 'ภาพรวม',
    roles: [UserRole.Admin, UserRole.Auditor, UserRole.Auditee],
  },
  {
    id: NavSectionId.Topics,
    label: 'หัวข้อเอกสาร',
    roles: [UserRole.Admin, UserRole.Auditor, UserRole.Auditee],
  },
  {
    id: NavSectionId.Documents,
    label: 'คลังเอกสารทั้งหมด',
    roles: [UserRole.Admin, UserRole.Auditor, UserRole.Auditee],
  },
  {
    id: NavSectionId.Workflow,
    label: 'สถานะและสิทธิ์',
    roles: [UserRole.Admin, UserRole.Auditor, UserRole.Auditee],
  },
  {
    id: NavSectionId.AdminUsers,
    label: 'จัดการผู้ใช้งาน',
    roles: [UserRole.Admin],
  },
];

export function AppShell({
  activeSection,
  onSelectSection,
  authorizedProfile,
  onSignOut,
  isSigningOut,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleNavItems = useMemo(
    () =>
      ALL_NAV_ITEMS.filter((item) =>
        item.roles.includes(authorizedProfile.role),
      ),
    [authorizedProfile.role],
  );

  const handleMobileNavSelect = (section: NavSectionId) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-cream-50 text-ink-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-olive-800 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-cream-50"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {/* Top Bar: 3-Zone Editorial Shell */}
      <header className="border-b border-beige-300 bg-[#FCFBF8]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            onClick={(event) => {
              event.preventDefault();
              handleMobileNavSelect(NavSectionId.Dashboard);
            }}
            className="font-serif text-base font-semibold tracking-tight text-ink-900 whitespace-nowrap shrink-0 sm:text-lg"
          >
            BU Audit Document Portal
          </a>

          {/* Zone 2: Role-Aware Primary Thai Navigation */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden md:flex md:items-center md:gap-6"
          >
            {visibleNavItems.map((item) => (
              <NavItem
                key={item.id}
                label={item.label}
                isActive={activeSection === item.id}
                onClick={() => onSelectSection(item.id)}
              />
            ))}
          </nav>

          {/* Zone 3: Verified User Identity & Sign-Out Action */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden items-center gap-3 sm:flex">
              <div className="flex items-center gap-2 text-xs whitespace-nowrap">
                <UserRound
                  className="h-4 w-4 shrink-0 text-olive-700"
                  aria-hidden="true"
                />
                <span className="max-w-[140px] truncate font-medium text-ink-900">
                  {authorizedProfile.displayName}
                </span>
                <span aria-hidden="true" className="text-ink-500">
                  ·
                </span>
                <span className="font-mono text-umber-600">
                  {authorizedProfile.role}
                </span>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                disabled={isSigningOut}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-beige-300 bg-cream-50 px-3 py-1.5 text-xs font-medium text-ink-900 transition-colors duration-150 hover:border-olive-700 hover:text-olive-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ออกจากระบบ</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-panel"
              aria-label={mobileMenuOpen ? 'ปิดเมนูนำทาง' : 'เปิดเมนูนำทาง'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-beige-300 bg-cream-50 text-ink-900 transition-colors duration-150 hover:bg-cream-100 md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen ? (
          <div
            id="mobile-navigation-panel"
            className="border-t border-beige-200 bg-[#FCFBF8] px-4 pb-4 pt-2 md:hidden"
          >
            <nav aria-label="เมนูหลักสำหรับมือถือ" className="flex flex-col">
              {visibleNavItems.map((item) => (
                <NavItem
                  key={item.id}
                  label={item.label}
                  isActive={activeSection === item.id}
                  onClick={() => handleMobileNavSelect(item.id)}
                  mobile
                />
              ))}
            </nav>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-beige-300 bg-cream-100/70 px-3 py-2.5">
              <div className="min-w-0 text-xs leading-snug text-ink-700">
                <p className="truncate font-medium text-ink-900">
                  {authorizedProfile.displayName} · {authorizedProfile.role}
                </p>
                <p className="truncate text-ink-500">
                  {authorizedProfile.email}
                </p>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                disabled={isSigningOut}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-beige-300 bg-cream-50 px-3 py-1.5 text-xs font-medium text-ink-900"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </div>
        ) : null}
      </header>

      {/* Main Content Area */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12"
      >
        {children}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-beige-300 bg-cream-100/40">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            BU Audit Document Portal · บทบาทปัจจุบัน: {authorizedProfile.role} ({authorizedProfile.email})
          </p>
          <p className="tabular-nums">
            วันที่อ้างอิงตัวอย่าง:{' '}
            {formatThaiDateBE(STATIC_DESIGN_PORTAL_DATE_ISO, 'full')}
          </p>
        </div>
      </footer>
    </div>
  );
}
