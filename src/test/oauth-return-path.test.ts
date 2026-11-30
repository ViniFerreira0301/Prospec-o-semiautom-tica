import { describe, expect, it } from 'vitest';
import { oauthReturnPath } from '@/lib/oauth-return-path';
import { authorizationRedirect } from '@/lib/oauth-consent';

describe('Retorno seguro de autorização', () => {
  it('preserva a solicitação de consentimento, consulta e fragmento', () => {
    expect(oauthReturnPath('/.lovable/oauth/consent?authorization_id=abc#decisao')).toBe('/.lovable/oauth/consent?authorization_id=abc#decisao');
  });
  it.each(['//outside.invalid', '/\\outside.invalid', 'https://outside.invalid', '/\u0000outside', '/\noutside', null])('recusa destino externo ou inválido %s', value => {
    expect(oauthReturnPath(value)).toBe('/');
  });
  it('não decodifica novamente o valor recebido', () => {
    expect(oauthReturnPath('/.lovable/oauth/consent?authorization_id=a%252Fb')).toBe('/.lovable/oauth/consent?authorization_id=a%252Fb');
  });
  it('recusa retorno do agente que execute código', () => {
    expect(authorizationRedirect({redirect_url: 'javascript:alert(1)'})).toBeNull();
  });
  it('aceita o retorno HTTPS informado pelo provedor', () => {
    expect(authorizationRedirect({redirect_url: 'https://agent.example/callback?code=test'})).toBe('https://agent.example/callback?code=test');
  });
});