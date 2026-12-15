import { AuthForm } from '@/components/AuthForm';
import { RotaPublica } from '@/components/RouteGuards';

export default function Login() {
  return (
    <RotaPublica>
      <AuthForm modo="login" />
    </RotaPublica>
  );
}
