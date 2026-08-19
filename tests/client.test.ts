import { describe, expect, it, vi } from 'vitest';
import { CnpjClient, InvalidCnpjError, ProviderType, type CnpjProvider } from '../src/index.js';
import { emptyCnpjData } from '../src/utils.js';

const validCnpj = '03.312.791/0001-83';

describe('CnpjClient', () => {
  it('valida o CNPJ antes de acessar a rede', async () => {
    const httpClient = vi.fn();
    const client = new CnpjClient({ httpClient });
    await expect(client.get('11.111.111/1111-11')).rejects.toBeInstanceOf(InvalidCnpjError);
    expect(httpClient).not.toHaveBeenCalled();
  });

  it('normaliza a resposta do CNPJ.WS', async () => {
    const httpClient = vi.fn(async () => new Response(JSON.stringify({
      razao_social: 'EMPRESA TESTE LTDA', capital_social: '1234.56', atualizado_em: '2026-08-18T10:00:00Z',
      porte: { descricao: 'MICRO EMPRESA' }, natureza_juridica: { id: '2062', descricao: 'Sociedade Empresária Limitada' },
      estabelecimento: { cnpj: '03312791000183', nome_fantasia: 'TESTE', data_inicio_atividade: '1999-08-11',
        situacao_cadastral: 'Ativa', tipo: 'Matriz', cep: '17012000', tipo_logradouro: 'Rua', logradouro: 'Exemplo',
        numero: '10', bairro: 'Centro', cidade: { nome: 'Bauru' }, estado: { sigla: 'SP' }, ddd1: '14', telefone1: '32062096',
        atividade_principal: { subclasse: '6201501', descricao: 'Desenvolvimento de programas' } },
    }), { status: 200 }));
    const client = new CnpjClient({ httpClient, enableReceitaWs: false, enableBrasilApi: false, enableCnpja: false });
    const result = await client.get(validCnpj);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toMatchObject({ cnpj: '03.312.791/0001-83', razaoSocial: 'EMPRESA TESTE LTDA', provedor: 'CNPJWS' });
    expect(result.data.endereco?.enderecoCompleto).toContain('Bauru/SP');
    expect(result.data.dataAbertura).toBeInstanceOf(Date);
  });

  it('faz fallback seguindo a prioridade dos provedores', async () => {
    const calls: string[] = [];
    const provider = (name: string, priority: number, succeeds: boolean): CnpjProvider => ({
      name, priority, isAvailable: async () => true,
      getCnpjData: async () => { calls.push(name); if (!succeeds) throw new Error('indisponível'); return { ...emptyCnpjData(), cnpj: validCnpj, provedor: name }; },
    });
    const client = new CnpjClient({ providers: [provider('segundo', 2, true), provider('primeiro', 1, false)] });
    const result = await client.get(validCnpj);
    expect(calls).toEqual(['primeiro', 'segundo']);
    expect(result.success).toBe(true);
  });

  it('consulta um provedor específico sem chamar os demais', async () => {
    const first = { name: ProviderType.CnpjWs, priority: 1, isAvailable: async () => true, getCnpjData: vi.fn(async () => emptyCnpjData()) } satisfies CnpjProvider;
    const second = { name: ProviderType.BrasilApi, priority: 2, isAvailable: async () => true, getCnpjData: vi.fn(async () => emptyCnpjData()) } satisfies CnpjProvider;
    const result = await new CnpjClient({ providers: [first, second] }).getFromProvider(validCnpj, ProviderType.BrasilApi);
    expect(result.success).toBe(true);
    expect(first.getCnpjData).not.toHaveBeenCalled();
    expect(second.getCnpjData).toHaveBeenCalledOnce();
  });
});
