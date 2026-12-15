# Project memory

## Product intent & audience

- **Prospecta Ponto Pro**: SaaS profissional de prospecção de empresas (B2B lead prospecting platform), em Vite + React.
- Toda a interface e mensagens de erro em português brasileiro.
- Etapas concluídas: 1 (estrutura/design), 2 (banco de dados + autenticação real), 3 (dashboard e estatísticas). Pagamentos ainda não implementados.

## Brand personality & voice

- Hacker/cyberpunk premium, organizado e profissional (não infantil/lotado).
- Tom profissional e tecnológico em PT-BR.

## Visual design & UX direction

- Fundo preto/cinza muito escuro; roxo neon como cor principal; brilhos violetas discretos.
- Grade de fundo sutil, animações suaves, micro-interações em botões e cartões.
- Layout: sidebar de navegação + barra superior fixa com busca rápida e sino de notificações; sidebar vira gaveta com overlay no mobile; totalmente responsivo (incluindo iPhone).
- Gráficos construídos em SVG puro, sem bibliotecas externas, seguindo o estilo do projeto.
- Mensagens amigáveis para estado vazio, incluindo estado inicial convidando à primeira prospecção.
- Pages: dashboard, busca de empresas, lista de leads, CRM em quadro, histórico, relatórios, planos, perfil, notificações, 404, além de /login, /cadastro e redefinição de senha.
- Preservar visual/páginas/sidebar existentes: não recriar projeto nem substituir design.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind + lucide-react; react-router com rotas aninhadas sob `AppLayout` com `<Outlet>`; módulos via alias `@/`.
- **Backend: Supabase** (PostgreSQL + Auth e-mail/senha), já provisionado; apenas chaves públicas no frontend, segredos nunca expostos.
- Schema com RLS ativa em todas as tabelas: perfis (1:1 com usuário auth), empresas, leads, notificações, configurações por usuário, permissões; isolamento por dono via RLS; papel `admin` só nos metadados protegidos no servidor.
- Auth completa: cadastro, login, logout, recuperação de senha, sessão persistente, rotas privadas, erros em PT-BR.
- Migração aditiva da etapa 3: campos de favoritos em leads, registro de pesquisas realizadas e tabela de atividades; otimização de políticas RLS para corrigir avisos do linter do Supabase. Nada removido ou alterado na estrutura anterior.
- Dashboard: cards reais (empresas, leads, favoritos, em negociação, clientes fechados, pesquisas — o card de pesquisas só aparece se houver histórico); gráficos de evolução temporal (30/90 dias por dia, 12 meses por mês), distribuição por status (rosca), funil de vendas e comparação entre metades do período (quando há dados); atividades recentes geradas pelas ações reais nas páginas existentes (PesquisarEmpresas registra empresa adicionada e pesquisa realizada).
- Filtros de período (30 dias, 90 dias, 12 meses), botão de atualização manual, carregamento visual com animação, saudação com nome do usuário.
- Sem dados fictícios: nenhuma estatística ou gráfico é preenchido no frontend; todas as consultas respeitam as políticas existentes (dados exclusivos do usuário autenticado).
- Não apagar arquivos/dados existentes; projeto deve compilar após cada etapa; solicitar credenciais ao usuário, nunca inventar.

## Open questions & assumptions

- Envio real de e-mails (recuperação/confirmação) depende do Supabase; em desenvolvimento os links podem não chegar — produção exigirá domínio/SMTP próprio.
- Promover usuário a admin exige definir o papel nos metadados protegidos via painel do Supabase — fluxo de gestão de admins ainda indefinido.
- Pesquisa de empresas ainda sem fonte externa: "pesquisas realizadas" conta buscas internas na plataforma.
- Próximas etapas prováveis: pagamentos/planos, permissões por plano, exportação de relatórios, integrações reais de dados para busca de empresas.