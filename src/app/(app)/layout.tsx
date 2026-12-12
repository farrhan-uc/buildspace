import { AuthShell } from '@/components/auth-shell';
import '../home.css';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
