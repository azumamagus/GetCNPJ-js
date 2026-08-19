import { InvalidCnpjError, ProviderError } from '../errors.js';
import type { CnpjData, CnpjProvider, HttpClient, RateLimiter } from '../types.js';
import { validateAndNormalizeCnpj } from '../utils.js';

export abstract class CnpjProviderBase implements CnpjProvider {
  public abstract readonly name: string;
  public abstract readonly priority: number;
  protected abstract readonly baseUrl: string;

  public constructor(
    protected readonly httpClient: HttpClient,
    protected readonly rateLimiter: RateLimiter,
    protected readonly timeout: number,
  ) {}

  public async getCnpjData(cnpj: string): Promise<CnpjData | null> {
    try {
      const normalized = validateAndNormalizeCnpj(cnpj);
      await this.rateLimiter.waitIfNeeded(this.name);
      this.rateLimiter.recordRequest(this.name);
      const data = await this.fetchData(normalized);
      if (data !== null) data.provedor = this.name;
      return data;
    } catch (error) {
      if (error instanceof InvalidCnpjError || error instanceof ProviderError) throw error;
      throw new ProviderError(this.name, `Erro ao consultar CNPJ: ${errorMessage(error)}`, { cause: error });
    }
  }

  public async isAvailable(): Promise<boolean> {
    try {
      const response = await this.request(this.baseUrl);
      return response.status >= 200 && response.status < 400;
    } catch {
      return false;
    }
  }

  protected abstract fetchData(cnpj: string): Promise<CnpjData | null>;

  protected async getJson(url: string): Promise<Record<string, unknown>> {
    const response = await this.request(url);
    const body = await response.text();
    if (!response.ok) {
      throw new ProviderError(this.name, `Erro na requisição: HTTP ${String(response.status)}${body ? ` - ${body}` : ''}`);
    }
    try {
      const decoded: unknown = JSON.parse(body);
      if (typeof decoded !== 'object' || decoded === null || Array.isArray(decoded)) {
        throw new TypeError('Resposta JSON inesperada.');
      }
      return decoded as Record<string, unknown>;
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw new ProviderError(this.name, 'Resposta JSON inválida.', { cause: error });
    }
  }

  private async request(url: string): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    try {
      return await this.httpClient(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'GetCNPJ-JS/1.0' },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
