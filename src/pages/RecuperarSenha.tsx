import { AuthForm } from '@/components/AuthForm';
import { RotaPublica } from '@/components/RouteGuards';

export default function RecuperarSenha() {
  return (
    <RotaPublica>
      <AuthForm modo="recuperar" />
    </RotaPublica>
  );
}
