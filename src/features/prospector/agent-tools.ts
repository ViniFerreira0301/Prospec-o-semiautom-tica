import { useWebMCP } from 'use-webmcp-tool';
import { runWebMCPTool } from '@/lib/webmcp-telemetry';
import { statuses, type Lead } from './rules';
import type { WorkspaceData } from './data';

const emptySchema = {type: 'object' as const, properties: {}, additionalProperties: false};
const readAnnotations = {readOnlyHint: true, untrustedContentHint: true};

export function useWorkspaceAgentTools({view, demo, visible, offers, sentToday, limit, remaining, due, waiting}: {
  view: string; demo: boolean; visible: Lead[]; offers: WorkspaceData['offers'];
  sentToday: number; limit: number; remaining: number; due: number; waiting: number;
}) {
  useWebMCP({
    name: 'ler_empresas_visiveis',
    description: 'Lê até 50 empresas da lista ou fila atualmente exibida, respeitando os filtros. Não altera a tela nem envia mensagens.',
    inputSchema: emptySchema,
    annotations: readAnnotations,
    enabled: !demo && ['hoje', 'empresas', 'funil'].includes(view),
    execute: () => runWebMCPTool('ler_empresas_visiveis', () => visible.length
      ? `${visible.length} empresas na tela${visible.length > 50 ? '; mostrando as primeiras 50' : ''}.\n${visible.slice(0, 50).map(l => `${l.id} · ${l.nome} · ${l.categoria} · ${l.bairro || l.cidade} · ${statuses[l.contato.status] ?? l.contato.status}${view === 'empresas' ? ` · ${l.telefone}` : ''}`).join('\n')}`
      : 'Nenhuma empresa nesta lista.'),
  });
  useWebMCP({
    name: 'ler_ofertas_visiveis',
    description: 'Lê até 50 ofertas exibidas na página Minhas ofertas, com público, dor e resultado, sem alterar registros.',
    inputSchema: emptySchema,
    annotations: readAnnotations,
    enabled: !demo && view === 'ofertas',
    execute: () => runWebMCPTool('ler_ofertas_visiveis', () => offers.length
      ? offers.slice(0, 50).map(o => `${o.id} · ${o.nome} · ${o.para_quem}\nDor: ${o.dor}\nResultado: ${o.resultado}`).join('\n\n')
      : 'Nenhuma oferta cadastrada.'),
  });
  useWebMCP({
    name: 'ler_resumo_hoje',
    description: 'Lê os contadores exibidos em Hoje: primeiras mensagens, limite, saldo, follow-ups e novas oportunidades.',
    inputSchema: emptySchema,
    annotations: {readOnlyHint: true},
    enabled: !demo && view === 'hoje',
    execute: () => runWebMCPTool('ler_resumo_hoje', () => `Primeiras mensagens: ${sentToday}/${limit}. Disponíveis hoje: ${remaining}. Follow-ups pendentes: ${due}. Novas oportunidades: ${waiting}.`),
  });
}