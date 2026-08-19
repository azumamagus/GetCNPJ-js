import { InvalidCnpjError } from './errors.js';
import type { CnpjProvider, CnpjResult, ProviderError as ProviderErrorDetail } from './types.js';

export class CnpjService {
  readonly #providers: readonly CnpjProvider[];

  public constructor(providers: readonly CnpjProvider[]) {
    if (providers.length === 0) throw new RangeError('Pelo menos um provedor deve ser configurado.');
    this.#providers = [...providers].sort((a, b) => a.priority - b.priority);
  }

  public async getCnpj(cnpj: string): Promise<CnpjResult> {
    const errors: ProviderErrorDetail[] = [];
    for (const provider of this.#providers) {
      try {
        const data = await provider.getCnpjData(cnpj);
        if (data !== null) return success(data);
        errors.push(providerError(provider.name, 'CNPJ não encontrado.'));
      } catch (error) {
        if (error instanceof InvalidCnpjError) throw error;
        errors.push(providerError(provider.name, messageOf(error), error));
      }
    }
    return failure(`Não foi possível consultar o CNPJ. Tentativas: ${String(errors.length)}`, errors);
  }

  public async getCnpjFromProvider(cnpj: string, providerName: string): Promise<CnpjResult> {
    const provider = this.#providers.find((item) => item.name.toLowerCase() === providerName.toLowerCase());
    if (!provider) {
      return failure(`Provedor '${providerName}' não encontrado. Provedores disponíveis: ${this.#providers.map((item) => item.name).join(', ')}`);
    }
    try {
      const data = await provider.getCnpjData(cnpj);
      return data === null ? failure('CNPJ não encontrado.') : success(data);
    } catch (error) {
      if (error instanceof InvalidCnpjError) throw error;
      const detail = providerError(provider.name, messageOf(error), error);
      return failure(`Erro ao consultar CNPJ: ${messageOf(error)}`, [detail]);
    }
  }
}

function success(data: NonNullable<CnpjResult['data']>): CnpjResult {
  return { success: true, data, errorMessage: null, errors: [], failedProviders: [] };
}

function failure(errorMessage: string, errors: readonly ProviderErrorDetail[] = []): CnpjResult {
  return { success: false, data: null, errorMessage, errors, failedProviders: errors.map((error) => error.providerName) };
}

function providerError(providerName: string, errorMessage: string, cause?: unknown): ProviderErrorDetail {
  const base = { providerName, errorMessage, timestamp: new Date() };
  return cause === undefined ? base : { ...base, cause };
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
