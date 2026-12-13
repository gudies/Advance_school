import { PageWrapper } from '../../../components/layout/PageWrapper';
import { ChangePasswordForm } from '../ChangePasswordForm';

export default function AccountPage() {
  return (
    <PageWrapper title="Change Password" subtitle="Use at least 8 characters, and do not share it.">
      <ChangePasswordForm />
    </PageWrapper>
  );
}
