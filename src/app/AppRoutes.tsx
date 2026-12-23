import React from 'react';
import type {
  PageId,
  RouteId,
  UserSession,
} from '../types/loanguard';
import type { AuthBackend } from '../hooks/useAuth';
import type { Workspace } from '../hooks/useWorkspace';
import { AnalyzerPage } from '../pages/AnalyzerPage';
import { AssistantPage } from '../pages/AssistantPage';
import { ComplaintWizardPage } from '../pages/ComplaintWizardPage';
import { DashboardPage } from '../pages/DashboardPage';
import { FaqPage } from '../pages/FaqPage';
import { HomePage } from '../pages/HomePage';
import { InsightsPage } from '../pages/InsightsPage';
import { MethodPage } from '../pages/MethodPage';
import { PermissionsPage } from '../pages/PermissionsPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RegistryPage } from '../pages/RegistryPage';
import { SettingsPage } from '../pages/SettingsPage';
import type { ProfilePatch } from '../lib/supabase/db';

interface AppRoutesProps {
  page: PageId;
  session: UserSession;
  backend: AuthBackend;
  workspace: Workspace;
  onSignOut: () => Promise<void>;
  onUpdateProfile: (patch: ProfilePatch) => Promise<void>;
  onNavigate: (page: RouteId) => void;
}

/** Maps a product page to its screen. App has already checked the session. */
export const AppRoutes: React.FC<AppRoutesProps> = ({
  page,
  session,
  backend,
  workspace,
  onSignOut,
  onUpdateProfile,
  onNavigate,
}) => {
  switch (page) {
    case 'home':
      return <HomePage onNavigate={onNavigate} />;

    case 'profile':
      return (
        <ProfilePage
          session={session}
          backend={backend}
          auditRecords={workspace.auditRecords}
          onUpdateProfile={onUpdateProfile}
          onSignOut={onSignOut}
          onNavigate={onNavigate}
        />
      );

    case 'settings':
      return (
        <SettingsPage
          session={session}
          privacy={workspace.privacy}
          auditRecords={workspace.auditRecords}
          jurisdiction={workspace.defaultJurisdiction}
          dialect={workspace.defaultDialect}
          onChangeJurisdiction={workspace.changeJurisdiction}
          onChangeDialect={workspace.changeDialect}
          onSignOut={onSignOut}
          onUpdatePrivacy={workspace.updatePrivacy}
          onClearHistory={workspace.clearHistory}
          onNavigate={onNavigate}
        />
      );

    case 'analyzer':
      return (
        <AnalyzerPage
          initialRecord={workspace.analyzerPrefill}
          defaultJurisdiction={workspace.defaultJurisdiction}
          defaultDialect={workspace.defaultDialect}
          onSaveAudit={workspace.saveAudit}
          onStartComplaint={workspace.setComplaintPrefill}
          onNavigate={onNavigate}
        />
      );

    case 'permissions':
      return <PermissionsPage onNavigate={onNavigate} />;

    case 'dashboard':
      return (
        <DashboardPage
          records={workspace.auditRecords}
          onInspectInAnalyzer={workspace.inspectInAnalyzer}
          onNavigate={onNavigate}
        />
      );

    case 'registry':
      return (
        <RegistryPage
          onRescanLender={(payload) => {
            workspace.setAnalyzerPrefill(workspace.rescanLender(payload));
            onNavigate('analyzer');
          }}
          signals={workspace.signals}
          onVoteSignal={workspace.voteSignal}
          onAddSignal={workspace.addSignal}
        />
      );

    case 'insights':
      return <InsightsPage />;

    case 'assistant':
      return (
        <AssistantPage
          defaultDialect={workspace.defaultDialect}
          onNavigate={onNavigate}
        />
      );

    case 'complaint':
      return (
        <ComplaintWizardPage
          initialDraft={workspace.complaintPrefill}
          accountEmail={session.email}
        />
      );

    case 'faq':
      return <FaqPage />;

    case 'method':
      return <MethodPage onNavigate={onNavigate} />;

    default:
      return <HomePage onNavigate={onNavigate} />;
  }
};
