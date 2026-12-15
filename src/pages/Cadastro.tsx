import { AuthForm } from '@/components/AuthForm';
import { RotaPublica } from '@/components/RouteGuards';

export default function Cadastro() {
  return (
    <RotaPublica>
      <AuthForm modo="cadastro" />
    </RotaPublica>
  );
}
