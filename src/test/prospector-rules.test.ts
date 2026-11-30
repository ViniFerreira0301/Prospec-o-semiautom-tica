import { describe, it, expect } from 'vitest';
import { phone, prepareImport, followDate, queue, validateMessage, ensureOptOut, optOut, type Lead } from '@/features/prospector/rules';
import { demoData } from '@/features/prospector/demo';

function demoLead(index: number): Lead {
  const lead = demoData.leads[index];
  if (!lead) throw new Error(`Empresa de demonstração ${index} ausente`);
  return lead;
}

describe('Regras de prospecção', () => {
  it('normaliza celular brasileiro com 55', () => expect(phone('(11) 99999-1234')).toEqual({ value: '5511999991234' }));
  it('descarta telefone claramente fixo', () => expect(phone('(11) 3333-1234').reason).toBe('Telefone claramente fixo'));
  it('remove duplicadas pelo telefone', () => {
    const result = prepareImport([{ nome: 'A', telefone: '11999991234' }, { title: 'B', phone: '+55 11 99999-1234' }], []);
    expect(result.accepted).toHaveLength(1);
    expect(result.rejected[0]?.reason).toBe('Telefone duplicado');
  });
  it('ignora maiúsculas, espaços e acentos nos cabeçalhos', () => {
    const result = prepareImport([{' N Ô M E ': 'Bar Central', ' TELE FONE ': '(11) 99999-1234', 'Categoria': 'Bar', 'Cidade': 'São Paulo', 'Bairro': 'Centro', 'Site': 'https://bar.example', 'Instagram': '@bar', 'Avaliação': '4,8', 'Quantidade de avaliações': 120}], []);
    expect(result.rejected).toEqual([]);
    expect(result.accepted[0]).toMatchObject({nome: 'Bar Central', telefone: '5511999991234', categoria: 'Bar', cidade: 'São Paulo', bairro: 'Centro', site: 'https://bar.example', instagram: '@bar', nota_google: 4.8, avaliacoes_google: 120});
  });
  it('aceita as colunas em inglês da lista de leads', () => {
    const result = prepareImport([{name: 'English Bar', phone: '11999991234', category: 'Bar', city: 'São Paulo', neighborhood: 'Centro', website: 'https://bar.example', rating: 4.7, reviews_count: 83}], []);
    expect(result.accepted[0]).toMatchObject({nome: 'English Bar', telefone: '5511999991234', categoria: 'Bar', cidade: 'São Paulo', bairro: 'Centro', site: 'https://bar.example', nota_google: 4.7, avaliacoes_google: 83});
    expect(result.rejected).toEqual([]);
  });
  it.each(['nome', 'Nome', 'name', 'empresa'])('aceita o sinônimo %s para nome', header => {
    expect(prepareImport([{[header]: 'Empresa A', telefone: '11999991234'}], []).accepted[0]?.nome).toBe('Empresa A');
  });
  it.each(['telefone', 'Telefone', 'phone', 'celular'])('aceita o sinônimo %s para telefone', header => {
    expect(prepareImport([{nome: 'Empresa A', [header]: '11999991234'}], []).accepted[0]?.telefone).toBe('5511999991234');
  });
  it('mantém compatibilidade com as colunas Apify', () => {
    expect(prepareImport([{title: 'Apify Bar', phone: '11999991234', categoryName: 'Bar', totalScore: 4.9, reviewsCount: 42}], []).accepted[0]).toMatchObject({nome: 'Apify Bar', categoria: 'Bar', nota_google: 4.9, avaliacoes_google: 42});
  });
  it('usa um sinônimo preenchido quando a coluna principal está vazia', () => {
    expect(prepareImport([{nome: '', name: 'Bar A', telefone: '', celular: '11999991234'}], []).accepted[0]?.nome).toBe('Bar A');
  });
  it('mantém descarte por nome realmente ausente e telefone duplicado com sinônimos', () => {
    const result = prepareImport([{Nome: '', Telefone: '11999990000'}, {empresa: 'Bar A', celular: '11999991234'}], ['5511999991234']);
    expect(result.accepted).toEqual([]);
    expect(result.rejected).toEqual([{nome: 'Sem nome', reason: 'Nome ausente'}, {nome: 'Bar A', reason: 'Telefone duplicado'}]);
  });
  it('agenda follow-up em três dias no fuso brasileiro', () => expect(followDate(new Date('2026-11-19T22:00:00Z'))).toBe('2026-11-22'));
  it('padrão limita a 20 primeiras mensagens', () => {
    const first = demoLead(2);
    const leads = Array.from({ length: 25 }, (_, index) => ({ ...first, id: String(index) }));
    expect(queue(leads, 20)).toHaveLength(20);
  });
  it('põe follow-ups vencidos antes da primeira abordagem', () => expect(queue(demoData.leads, 20)[0]?.contato.status).toBe('enviado'));
  it('nunca inclui empresa que pediu saída', () => {
    const lead = { ...demoLead(2), saiu: true };
    expect(queue([lead], 20)).toHaveLength(0);
  });
  it('prioriza nota alta e depois avaliações', () => expect(queue([demoLead(3), demoLead(2)], 20)[0]?.nome).toBe('Ótica Visão'));
  it('bloqueia primeira mensagem acima de quatro linhas', () => expect(() => validateMessage(`A\nB\nC\nD\n${optOut}`, 'A')).toThrow());
  it('exige saída na primeira mensagem', () => expect(() => validateMessage('Olá, A! Quer ver uma demonstração?', 'A')).toThrow());
  it('não permite link na primeira mensagem', () => expect(() => validateMessage(`A https://site.com\n${optOut}`, 'A')).toThrow());
  it('completa a instrução de saída sem ultrapassar quatro linhas', () => {
    const message = ensureOptOut('Olá, A!\nPosso mostrar uma demonstração?');
    expect(message).toBe(`Olá, A!\nPosso mostrar uma demonstração?\n${optOut}`);
    expect(() => validateMessage(message, 'A')).not.toThrow();
  });
  it('sem limite restante ainda permite follow-up vencido', () => {
    const result = queue(demoData.leads, 0);
    expect(result).toHaveLength(2);
    expect(result.every(lead => lead.contato.status === 'enviado')).toBe(true);
  });
});
