import { defineTool, ToolError } from '@lovable.dev/mcp-js';
import { supabaseForUser } from '../supabase';

export default defineTool({
  name: 'listar_ofertas',
  title: 'Consultar ofertas',
  description: 'Consulta até 50 ofertas da conta autorizada, incluindo público, dor e resultado, sem alterar dados.',
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    const { data, error } = await supabaseForUser(ctx).from('ofertas').select('id,nome,para_quem,dor,resultado').order('created_at', {ascending: false}).limit(50).abortSignal(ctx.signal);
    if (error) throw new ToolError('Não foi possível consultar suas ofertas. Tente novamente.');
    const ofertas = (data ?? []).map(o => ({id: o.id, nome: o.nome, para_quem: o.para_quem, dor: o.dor, resultado: o.resultado}));
    return {
      content: [{type: 'text', text: ofertas.length ? ofertas.map(o => `${o.id} · ${o.nome} · ${o.para_quem}\nDor: ${o.dor}\nResultado: ${o.resultado}`).join('\n\n') : 'Nenhuma oferta cadastrada.'}],
      structuredContent: { ofertas },
    };
  },
});