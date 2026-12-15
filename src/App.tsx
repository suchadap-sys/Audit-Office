import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthScreen } from './components/auth/AuthScreen';
import { CategorySubmissionForm } from './components/CategorySubmissionForm';
import { Dashboard } from './components/Dashboard';
import { TopicOverviewSection } from './components/dashboard/TopicOverviewSection';
import { DocumentRepository } from './components/DocumentRepository';
import { AppShell } from './components/layout/AppShell';
import { AdminUsersSection } from './components/sections/AdminUsersSection';
import { EmptyPreviewSection } from './components/sections/EmptyPreviewSection';
import { WorkflowAndRolesSection } from './components/sections/WorkflowAndRolesSection';
import { PageHeader } from './components/ui/PageHeader';
import { useAuth } from './context/AuthContext';
import { mapEnumToRoleString } from './services/authService';
import {
  initializeDefaultSubmissionsIfNeeded,
  listAuditLogs,
  listAuditSubmissions,
  subscribeAuditSubmissions,
} from './services/firestoreService';
import {
  AuditCategoryId,
  AuditLogRecord,
  AuditSubmissionRecord,
  NavSectionId,
  UserRole,
} from './types/audit';

export default function App() {
  const { gateState, authorizedProfile, signOut } = useAuth();
  const [activeSection, setActiveSection] = useState<NavSectionId>(
    NavSectionId.Dashboard,
  );
  const [selectedCategoryId, setSelectedCategoryId] =
    useState<AuditCategoryId | null>(null);

  const [submissions, setSubmissions] = useState<AuditSubmissionRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const loadPortalData = useCallback(async () => {
    if (gateState !== 'authorized' || !authorizedProfile) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [submissionRows, logRows] = await Promise.all([
        listAuditSubmissions(),
        listAuditLogs({
          role: mapEnumToRoleString(authorizedProfile.role),
          userEmail: authorizedProfile.email,
        }).catch(() => [] as AuditLogRecord[]),
      ]);
      setSubmissions(submissionRows);
      setAuditLogs(logRows);
    } catch (err) {
      setDataError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถโหลดข้อมูลจาก Cloud Firestore ได้',
      );
    } finally {
      setDataLoading(false);
    }
  }, [gateState, authorizedProfile]);

  useEffect(() => {
    if (gateState !== 'authorized' || !authorizedProfile) {
      setActiveSection(NavSectionId.Dashboard);
      setSelectedCategoryId(null);
      setSubmissions([]);
      setAuditLogs([]);
      return;
    }

    if (
      activeSection === NavSectionId.AdminUsers &&
      authorizedProfile.role !== UserRole.Admin
    ) {
      setActiveSection(NavSectionId.Dashboard);
    }
  }, [gateState, authorizedProfile, activeSection]);

  useEffect(() => {
    if (gateState !== 'authorized' || !authorizedProfile) return;

    void loadPortalData();

    const unsubscribe = subscribeAuditSubmissions(
      (liveSubmissions) => {
        setSubmissions(liveSubmissions);
        setDataLoading(false);
        setDataError(null);
      },
      (err) => {
        setDataError(err.message);
        setDataLoading(false);
      },
    );

    return () => {
      unsubscribe();
    };
  }, [gateState, authorizedProfile, loadPortalData]);

  const handleSelectSection = (section: NavSectionId) => {
    setSelectedCategoryId(null);
    setActiveSection(section);
  };

  const handleOpenCategory = (categoryId: AuditCategoryId) => {
    setSelectedCategoryId(categoryId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInitializeDefaults = async () => {
    if (!authorizedProfile) return;
    setSeeding(true);
    setDataError(null);
    try {
      await initializeDefaultSubmissionsIfNeeded(
        submissions,
        authorizedProfile.email,
      );
      await loadPortalData();
    } catch (err) {
      setDataError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถสร้างหัวข้อเริ่มต้นในฐานข้อมูลได้',
      );
    } finally {
      setSeeding(false);
    }
  };

  const selectedSubmission = useMemo(
    () =>
      submissions.find((item) => item.categoryId === selectedCategoryId) ??
      null,
    [submissions, selectedCategoryId],
  );

  if (gateState !== 'authorized' || !authorizedProfile) {
    return <AuthScreen />;
  }

  const renderSection = () => {
    if (
      selectedSubmission &&
      (activeSection === NavSectionId.Dashboard ||
        activeSection === NavSectionId.Topics ||
        activeSection === NavSectionId.Documents)
    ) {
      return (
        <CategorySubmissionForm
          submission={selectedSubmission}
          currentRole={authorizedProfile.role}
          userEmail={authorizedProfile.email}
          onBack={() => setSelectedCategoryId(null)}
          onSaved={loadPortalData}
        />
      );
    }

    switch (activeSection) {
      case NavSectionId.Topics:
        return (
          <div className="space-y-8">
            <PageHeader
              eyebrow="หมวดหมู่เอกสารตรวจสอบภายใน · Cloud Firestore"
              title="หัวข้อเอกสารตั้งต้นทั้ง 5 รายการ"
              description="รายการหัวข้อสำหรับเตรียมและจัดส่งเอกสารประกอบการตรวจสอบภายใน ข้อมูลทั้งหมดเชื่อมต่อกับ Cloud Firestore (asia-southeast1)"
              metaNote={`บทบาทของคุณ: ${authorizedProfile.role} · วันที่แสดงผลแบบปี พ.ศ.`}
            />
            <TopicOverviewSection
              submissions={submissions}
              loading={dataLoading}
              error={dataError}
              sectionId="topics-only"
              currentRole={authorizedProfile.role}
              seeding={seeding}
              onInitializeDefaults={handleInitializeDefaults}
              onRefresh={loadPortalData}
              onOpenCategory={handleOpenCategory}
            />
          </div>
        );

      case NavSectionId.Documents:
        return (
          <DocumentRepository
            submissions={submissions}
            auditLogs={auditLogs}
            loading={dataLoading}
            error={dataError}
            currentRole={authorizedProfile.role}
            onRefresh={loadPortalData}
            onOpenCategory={handleOpenCategory}
          />
        );

      case NavSectionId.Workflow:
        return <WorkflowAndRolesSection />;

      case NavSectionId.AdminUsers:
        if (authorizedProfile.role !== UserRole.Admin) {
          return null;
        }
        return <AdminUsersSection />;

      case NavSectionId.EmptyPreview:
        return (
          <EmptyPreviewSection onReturnToDashboard={handleSelectSection} />
        );

      case NavSectionId.Dashboard:
      default:
        return (
          <Dashboard
            authorizedProfile={authorizedProfile}
            submissions={submissions}
            auditLogs={auditLogs}
            loading={dataLoading}
            error={dataError}
            seeding={seeding}
            onInitializeDefaults={handleInitializeDefaults}
            onRefresh={loadPortalData}
            onOpenCategory={handleOpenCategory}
            onNavigateSection={handleSelectSection}
          />
        );
    }
  };

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      authorizedProfile={authorizedProfile}
      onSignOut={() => void signOut()}
      isSigningOut={false}
    >
      {renderSection()}
    </AppShell>
  );
}
