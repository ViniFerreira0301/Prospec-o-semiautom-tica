import type { Tables, TablesInsert } from '@/integrations/supabase/types';
export type Lead = Tables<'empresas'> & { contato: Tables<'contatos'> };
export const statuses: Record<string,string> = {a_mandar:'A mandar',enviado:'Enviado',respondeu:'Respondeu',reuniao:'Reunião marcada',fechou:'Fechou',sem_interesse:'Sem interesse'};
export const optOut = 'Se não fizer sentido, é só me falar que eu não mando mais.';
export function ensureOptOut(message:string){const trimmed=message.trim();if(trimmed.toLowerCase().includes('se não fizer sentido')||trimmed.split('\n').length>=4)return trimmed;return `${trimmed}\n${optOut}`;}
export function phone(value: unknown): {value:string;reason?:string} {
 let digits=String(value??'').replace(/\D/g,''); if(digits.startsWith('00')) digits=digits.slice(2); if(digits.length===10||digits.length===11) digits='55'+digits;
 if(!/^55\d{10,11}$/.test(digits)) return {value:digits,reason:'Telefone inválido ou ausente'};
 if(digits.length===12&&/[2-5]/.test(digits.charAt(4))) return {value:digits,reason:'Telefone claramente fixo'};
 return {value:digits};
}
export function today(date=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(date);}
export function followDate(date=new Date()){const result=new Date(`${today(date)}T12:00:00Z`);result.setUTCDate(result.getUTCDate()+3);return result.toISOString().slice(0,10);}
export function queue(leads:Lead[],remaining:number,date=today()){const active=leads.filter(l=>!l.saiu);const follow=active.filter(l=>l.contato.status==='enviado'&&l.contato.follow_up_em&&l.contato.follow_up_em<=date).sort((a,b)=>(a.contato.follow_up_em??'').localeCompare(b.contato.follow_up_em??''));const first=active.filter(l=>l.contato.status==='a_mandar').sort((a,b)=>(b.nota_google??0)-(a.nota_google??0)||(b.avaliacoes_google??0)-(a.avaliacoes_google??0)).slice(0,Math.max(0,remaining));return [...follow,...first];}
function normalizeHeader(header: string) {
 return header.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s_-]+/g, '');
}
const importAliases = {
 nome: ['nome', 'title', 'name', 'empresa', 'nome da empresa', 'company', 'company name', 'business name'],
 telefone: ['telefone', 'phone', 'celular', 'whatsapp', 'telefone celular', 'phone number', 'mobile', 'mobile phone', 'tel'],
 categoria: ['categoria', 'categoryName', 'category', 'segmento'],
 cidade: ['cidade', 'city'],
 bairro: ['bairro', 'neighborhood', 'neighbourhood'],
 site: ['site', 'website', 'url', 'web site'],
 instagram: ['instagram', 'instagram url'],
 nota_google: ['nota_google', 'totalScore', 'avaliação', 'rating', 'nota', 'google rating'],
 avaliacoes_google: ['avaliacoes_google', 'reviewsCount', 'reviews_count', 'quantidade de avaliações', 'número de avaliações', 'total de avaliações', 'reviews'],
} as const;
function importValue(row: Record<string, unknown>, field: keyof typeof importAliases): unknown {
 for (const alias of importAliases[field]) {
  const value = row[normalizeHeader(alias)];
  if (value !== undefined && value !== null && String(value).trim() !== '') return value;
 }
 return '';
}
export function prepareImport(rows: Record<string, unknown>[], existing: string[]) {
 const seen = new Set(existing);
 const accepted: TablesInsert<'empresas'>[] = [];
 const rejected: {nome: string; reason: string}[] = [];
 for (const original of rows) {
  const row: Record<string, unknown> = {};
  for (const [header, value] of Object.entries(original)) {
   const key = normalizeHeader(header);
   if (row[key] === undefined || row[key] === null || String(row[key]).trim() === '') row[key] = value;
  }
  const nome = String(importValue(row, 'nome')).trim();
  const p = phone(importValue(row, 'telefone'));
  const reason = !nome ? 'Nome ausente' : p.reason ?? (seen.has(p.value) ? 'Telefone duplicado' : undefined);
  if (reason) { rejected.push({nome: nome || 'Sem nome', reason}); continue; }
  seen.add(p.value);
  accepted.push({
   nome, telefone: p.value,
   categoria: String(importValue(row, 'categoria')),
   cidade: String(importValue(row, 'cidade')),
   bairro: String(importValue(row, 'bairro')),
   site: String(importValue(row, 'site')),
   instagram: String(importValue(row, 'instagram')),
   nota_google: Number(String(importValue(row, 'nota_google')).replace(',', '.')) || 0,
   avaliacoes_google: Number(importValue(row, 'avaliacoes_google')) || 0,
   origem: 'planilha',
  });
 }
 return {accepted, rejected};
}
export function validateMessage(message:string,name:string){if(message.trim().split('\n').length>4)throw new Error('A primeira mensagem deve ter até 4 linhas.');if(!message.includes(name))throw new Error('Inclua o nome da empresa.');if(!message.toLowerCase().includes('se não fizer sentido'))throw new Error('Inclua a instrução de saída.');if(/https?:\/\/|www\.|R\$/.test(message))throw new Error('Não inclua links ou preços na primeira mensagem.');}
