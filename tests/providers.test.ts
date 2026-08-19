import { describe, expect, it, vi } from 'vitest';
import { CnpjClient, ProviderType, type HttpClient } from '../src/index.js';

const cnpj = '03.312.791/0001-83';

function jsonResponse(body: Record<string, unknown>): HttpClient {
  return vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
}

describe('normalização dos provedores', () => {
  it('normaliza ReceitaWS', async () => {
    const client = new CnpjClient({
      httpClient: jsonResponse({ cnpj, nome: 'Empresa Receita', abertura: '11/08/1999', telefone: '(14) 1111-2222 / (14) 3333-4444',
        atividade_principal: [{ code: '62.01-5-01', text: 'Software' }], qsa: [{ nome: 'Pessoa', qual: 'Sócio' }] }),
      enableCnpjWs: false, enableBrasilApi: false, enableCnpja: false,
    });
    const result = await client.getFromProvider(cnpj, ProviderType.ReceitaWs);
    expect(result.success && result.data).toMatchObject({ razaoSocial: 'Empresa Receita', provedor: 'ReceitaWS', telefones: ['(14) 1111-2222', '(14) 3333-4444'] });
  });

  it('normaliza BrasilAPI', async () => {
    const client = new CnpjClient({
      httpClient: jsonResponse({ cnpj: '03312791000183', razao_social: 'Empresa BrasilAPI', cep: '17012000',
        cnae_fiscal: 6201501, cnae_fiscal_descricao: 'Software', opcao_pelo_simples: true }),
      enableCnpjWs: false, enableReceitaWs: false, enableCnpja: false,
    });
    const result = await client.getFromProvider(cnpj, ProviderType.BrasilApi);
    expect(result.success && result.data).toMatchObject({ cnpj, razaoSocial: 'Empresa BrasilAPI', provedor: 'BrasilAPI',
      atividadePrincipal: { codigo: '62.01-5-01' }, simples: { optante: true } });
  });

  it('normaliza CNPJA', async () => {
    const client = new CnpjClient({
      httpClient: jsonResponse({ taxId: '03312791000183', alias: 'Fantasia', head: true, company: { name: 'Empresa CNPJA', equity: 1000,
        nature: { id: 2062, text: 'Limitada' }, simples: { optant: true }, simei: { optant: false },
        members: [{ person: { name: 'Pessoa' }, role: { id: 49, text: 'Sócio-Administrador' } }] },
        status: { text: 'Ativa' }, address: { zip: '17012000', city: 'Bauru', state: 'SP' },
        emails: [{ address: 'contato@example.com' }], phones: [{ area: '14', number: '999999999' }] }),
      enableCnpjWs: false, enableReceitaWs: false, enableBrasilApi: false,
    });
    const result = await client.getFromProvider(cnpj, ProviderType.Cnpja);
    expect(result.success && result.data).toMatchObject({ cnpj, razaoSocial: 'Empresa CNPJA', tipo: 'MATRIZ', provedor: 'CNPJA',
      email: 'contato@example.com', telefones: ['(14) 99999-9999'] });
  });
});
