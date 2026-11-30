import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { useState } from 'react';
import { Check, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { authorizationRedirect, oauth } from '@/lib/oauth-consent';

export const Route = createFileRoute('/.lovable/oauth/consent')({
  ssr: false,
  head: () => ({meta: [
    {title: 'Autorizar conexão | Prospector de I.A'},
    {name: 'description', content: 'Autorize um agente a consultar suas empresas e ofertas com segurança.'},
    {property: 'og:title', content: 'Autorizar conexão | Prospector de I.A'},
    {property: 'og:description', content: 'Escolha se deseja conectar um agente à sua conta privada.'},
    {property: 'og:type', content: 'website'},
    {name: 'twitter:card', content: 'summary_large_image'},
  ]}),
  validateSearch: (search: Record<string, unknown>) => ({authorization_id: typeof search['authorization_id'] === 'string' ? search['authorization_id'] : ''}),
  beforeLoad: async ({search, location}) => {
    if (!search.authorization_id) throw new Error('Solicitação de conexão inválida. Inicie novamente pelo agente.');
    const {data, error} = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({to: '/auth', search: {next: location.pathname + location.searchStr + location.hash}});
  },
  loader: async ({location}) => {
    const id = new URLSearchParams(location.searchStr).get('authorization_id');
    if (!id) throw new Error('Solicitação de conexão inválida. Inicie novamente pelo agente.');
    const {data, error} = await oauth.getAuthorizationDetails(id);
    if (error) throw new Error('Esta solicitação expirou, é inválida ou está indisponível. Inicie a conexão novamente pelo agente.');
    const immediate = authorizationRedirect(data);
    if (immediate && !data?.client) throw redirect({href: immediate});
    if (!data?.client) throw new Error('Não foi possível identificar o agente. Inicie a conexão novamente.');
    const {data: userData} = await supabase.auth.getUser();
    return {details: data, email: userData.user?.email ?? ''};
  },
  pendingComponent: () => <main className="auth-layout"><div className="auth-panel"><h1>Carregando conexão…</h1></div></main>,
  errorComponent: ({error}) => <main className="auth-layout"><div className="auth-panel"><ShieldCheck className="text-primary mb-5"/><h1>Não foi possível conectar</h1><p role="alert" className="text-muted-foreground mt-4">{error instanceof Error ? error.message : 'Não foi possível carregar a solicitação.'}</p><Button asChild className="mt-6" variant="outline"><Link to="/hoje">Voltar à minha conta</Link></Button></div></main>,
  component: Consent,
});

function Consent() {
  const {details, email} = Route.useLoaderData();
  const {authorization_id} = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const clientName = details.client?.name ?? details.client?.client_name ?? 'este agente';
  const scopes = (details.scope ?? details.scopes ?? '').split(/\s+/).filter(Boolean);
  const scopeLabels: Record<string, string> = {openid: 'Identificar sua conta', email: 'Compartilhar seu e-mail', profile: 'Compartilhar seu perfil básico'};
  async function decide(approve: boolean) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = approve ? await oauth.approveAuthorization(authorization_id) : await oauth.denyAuthorization(authorization_id);
      if (result.error) throw new Error(approve ? 'Não foi possível autorizar. Tente novamente.' : 'Não foi possível cancelar. Tente novamente.');
      const target = authorizationRedirect(result.data);
      if (!target) throw new Error('O agente não informou um destino válido. Inicie a conexão novamente.');
      window.location.assign(target);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível concluir. Tente novamente.');
      setBusy(false);
    }
  }
  return <main className="auth-layout"><div className="auth-panel">
    <ShieldCheck size={32} className="text-primary mb-6"/>
    <h1>Conectar {clientName} ao Prospector de I.A</h1>
    <p className="text-sm text-muted-foreground mt-4">{clientName} poderá consultar suas empresas e ofertas como você, sem alterar dados nem enviar mensagens.</p>
    <div className="border-y py-5 my-6 space-y-3 text-sm">
      <p><strong>Conta:</strong> {email}</p>
      {details.redirect_uri && <p className="break-all"><strong>Destino do agente:</strong> {details.redirect_uri}</p>}
      {scopes.map(scope => <p key={scope}>{scopeLabels[scope] ?? `Permissão adicional solicitada: ${scope}`}</p>)}
    </div>
    <p className="text-xs text-muted-foreground mb-5">As permissões da sua conta continuam valendo. Dados de outras contas não ficam acessíveis.</p>
    {error && <p role="alert" className="text-sm text-destructive mb-4">{error}</p>}
    <div className="flex flex-wrap gap-3"><Button disabled={busy} onClick={() => decide(true)}><Check/>{busy ? 'Aguarde…' : 'Autorizar conexão'}</Button><Button variant="outline" disabled={busy} onClick={() => decide(false)}><X/>Cancelar conexão</Button></div>
    <Button variant="link" disabled={busy} className="mt-4" onClick={async () => {await supabase.auth.signOut(); window.location.reload();}}>Entrar com outra conta</Button>
  </div></main>;
}