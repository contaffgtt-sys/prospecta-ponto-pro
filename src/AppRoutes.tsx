import { Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { RotaProtegida, RotaPublica } from '@/components/RouteGuards';
import { useAuth } from '@/contexts/AuthContext';
import Dashboard from '@/pages/Dashboard';
import PesquisarEmpresas from '@/pages/PesquisarEmpresas';
import MeusLeads from '@/pages/MeusLeads';
import CRM from '@/pages/CRM';
import Historico from '@/pages/Historico';
import Relatorios from '@/pages/Relatorios';
import Planos from '@/pages/Planos';
import MeuPerfil from '@/pages/MeuPerfil';
import Notificacoes from '@/pages/Notificacoes';
import Administracao from '@/pages/Administracao';
import Login from '@/pages/Login';
import Cadastro from '@/pages/Cadastro';
import RecuperarSenha from '@/pages/RecuperarSenha';
import RedefinirSenha from '@/pages/RedefinirSenha';
import { NaoEncontrado } from '@/pages/NaoEncontrado';

export default function AppRoutes() {
  const { isAdmin } = useAuth();

  return (
    <Routes>
      {/* Rotas públicas de autenticação */}
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/recuperar-senha" element={<RecuperarSenha />} />
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />

      {/* Área privada protegida */}
      <Route
        element={
          <RotaProtegida>
            <AppLayout />
          </RotaProtegida>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/pesquisar" element={<PesquisarEmpresas />} />
        <Route path="/leads" element={<MeusLeads />} />
        <Route path="/crm" element={<CRM />} />
        <Route path="/historico" element={<Historico />} />
        <Route path="/relatorios" element={<Relatorios />} />
        <Route path="/planos" element={<Planos />} />
        <Route path="/perfil" element={<MeuPerfil />} />
        <Route path="/notificacoes" element={<Notificacoes />} />
        <Route path="/admin" element={isAdmin ? <Administracao /> : <NaoEncontrado />} />
        <Route path="*" element={<NaoEncontrado />} />
      </Route>
    </Routes>
  );
}
