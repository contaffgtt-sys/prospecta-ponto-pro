import { useEffect, useState } from 'react';
import { Search, Filter, Building2, MapPin, Plus, SlidersHorizontal, Loader2, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { criarNotificacao } from '@/lib/notificacoes';
import { registrarAtividade, registrarPesquisa } from '@/lib/atividades';

type Empresa = {
  id: string;
  nome: string;
  setor: string | null;
  cidade: string | null;
  estado: string | null;
  porte: string | null;
  score: number;
};

export default function PesquisarEmpresas() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [setor, setSetor] = useState('Todos');
  const [busca, setBusca] = useState('');
  const [adicionadas, setAdicionadas] = useState<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('empresas')
        .select('*')
        .order('criado_em', { ascending: false })
        .limit(200);
      if (error) {
        setErro('Não foi possível carregar as empresas.');
        setEmpresas([]);
      } else {
        setErro(null);
        setEmpresas(data ?? []);
      }
      setCarregando(false);
    })();
  }, []);

  const setoresDisponiveis = [
    'Todos',
    ...Array.from(new Set(empresas.map((e) => e.setor).filter((s): s is string => Boolean(s)))),
  ];

  const resultados = empresas.filter((r) => {
    const combinaSetor = setor === 'Todos' || r.setor === setor;
    const termo = busca.trim().toLowerCase();
    const combinaBusca =
      termo === '' ||
      r.nome.toLowerCase().includes(termo) ||
      (r.cidade ?? '').toLowerCase().includes(termo);
    return combinaSetor && combinaBusca;
  });

  async function adicionarAosLeads(empresa: Empresa) {
    const { error } = await supabase
      .from('leads')
      .insert({ nome: `Contato — ${empresa.nome}`, empresa_id: empresa.id });
    if (error) {
      setErro('Não foi possível adicionar aos leads. Tente novamente.');
      return;
    }
    await criarNotificacao(
      'Novo lead adicionado',
      `A empresa “${empresa.nome}” foi adicionada à sua lista de leads.`,
      'lead'
    );
    await registrarAtividade('lead', 'Lead criado a partir de pesquisa', empresa.nome);
    setAdicionadas((prev) => new Set(prev).add(empresa.id));
  }

  async function aplicarFiltros() {
    await registrarPesquisa(
      [busca.trim(), setor !== 'Todos' ? `setor: ${setor}` : null].filter(Boolean).join(' · ') || 'Todas as empresas',
      resultados.length
    );
  }

  return (
    <>
      <PageHeader
        title="Pesquisar empresas"
        subtitle="Encontre empresas salvas na sua conta por setor e localização."
      />

      {erro && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {erro}
        </div>
      )}

      <Panel title="Filtros" action={<Filter size={16} className="text-neon-400" />}>
        <div className="space-y-5">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  aplicarFiltros();
                }
              }}
              type="text"
              placeholder="Buscar por nome ou cidade... (Enter registra a pesquisa)"
              className="w-full rounded-lg border border-neon-500/20 bg-base-900/80 py-2.5 pl-10 pr-4 text-sm text-gray-200 placeholder:text-gray-500 outline-none transition-all duration-200 focus:border-neon-500/60 focus:shadow-glow-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {setoresDisponiveis.map((s) => (
              <button
                key={s}
                onClick={() => setSetor(s)}
                className={[
                  'rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 border',
                  setor === s
                    ? 'bg-neon-500/20 border-neon-500/50 text-neon-300 shadow-glow-sm'
                    : 'border-base-600 text-gray-400 hover:text-white hover:border-neon-500/40',
                ].join(' ')}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-500">
            <SlidersHorizontal size={13} />
            A integração com fontes externas de empresas (busca automática) chegará em breve.
          </div>
        </div>
      </Panel>

      <div className="mt-6">
        <Panel title={carregando ? 'Carregando...' : `${resultados.length} empresas encontradas`}>
          {carregando && (
            <div className="flex justify-center py-10">
              <Loader2 size={24} className="text-neon-400 animate-spin" />
            </div>
          )}

          {!carregando && resultados.length === 0 && (
            <div className="py-10 text-center">
              <CheckCircle2 size={28} className="mx-auto text-neon-500/50" />
              <p className="mt-3 text-sm text-gray-500">
                Nenhuma empresa encontrada. Cadastre empresas manualmente em uma próxima etapa.
              </p>
            </div>
          )}

          {!carregando && resultados.length > 0 && (
            <ul className="divide-y divide-neon-500/10">
              {resultados.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neon-500/10 border border-neon-500/25 text-neon-400">
                      <Building2 size={17} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{r.nome}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
                        {(r.cidade || r.estado) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={11} /> {[r.cidade, r.estado].filter(Boolean).join(', ')}
                          </span>
                        )}
                        {r.setor && <span>{r.setor}</span>}
                        {r.porte && <span>{r.porte}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 sm:justify-end">
                    {r.score > 0 && (
                      <span className="rounded-full border border-neon-500/30 bg-neon-500/10 px-2.5 py-1 font-mono text-xs text-neon-300">
                        score {r.score}
                      </span>
                    )}
                    <button
                      onClick={() => adicionarAosLeads(r)}
                      disabled={adicionadas.has(r.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neon-500/30 bg-neon-500/10 px-3 py-1.5 text-xs font-medium text-neon-300 transition-all duration-200 hover:bg-neon-500/20 hover:shadow-glow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {adicionadas.has(r.id) ? (
                        <>
                          <CheckCircle2 size={13} /> Adicionada
                        </>
                      ) : (
                        <>
                          <Plus size={13} /> Adicionar aos leads
                        </>
                      )}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
