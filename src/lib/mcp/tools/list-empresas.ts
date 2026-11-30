import { defineTool, ToolError } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { supabaseForUser } from '../supabase';

export default defineTool({
  name: 'listar_empresas',
  title: 'Consultar empresas',
  description: 'Consulta até 50 empresas ativas da conta autorizada, sem alterar contatos ou enviar mensagens.',
  inputSchema: { busca: z.string().max(100).optional().describe('Parte do nome da empresa; omita para consultar as mais recentes.') },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ busca }, ctx) => {
    const client = supabaseForUser(ctx);
    let query = client.from('empresas').select('id,nome,telefone,categoria,cidade,bairro,nota_google,avaliacoes_google,origem,contatos(status,follow_up_em)')
      .eq('saiu', false).order('created_at', { ascending: false }).limit(50).abortSignal(ctx.signal);
    if (busca) query = query.ilike('nome', `%${busca}%`);
    const { data, error } = await query;
    if (error) throw new ToolError('Não foi possível consultar suas empresas. Tente novamente.');
    const empresas = (data ?? []).map(empresa => ({
      id: empresa.id, nome: empresa.nome, telefone: empresa.telefone, categoria: empresa.categoria,
      cidade: empresa.cidade, bairro: empresa.bairro, nota_google: empresa.nota_google,
      avaliacoes_google: empresa.avaliacoes_google, origem: empresa.origem,
      contatos: Array.isArray(empresa.contatos) ? empresa.contatos.map(contato => ({status: contato.status, follow_up_em: contato.follow_up_em})) : empresa.contatos ? [{status: empresa.contatos.status, follow_up_em: empresa.contatos.follow_up_em}] : [],
    }));
    return {
      content: [{ type: 'text', text: empresas.length ? empresas.map(e => `${e.id} · ${e.nome} · ${e.categoria} · ${e.cidade} · ${e.telefone}`).join('\n') : 'Nenhuma empresa encontrada.' }],
      structuredContent: { empresas },
    };
  },
});