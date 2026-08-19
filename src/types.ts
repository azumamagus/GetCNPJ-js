export const ProviderType = {
  CnpjWs: 'CNPJWS',
  ReceitaWs: 'ReceitaWS',
  BrasilApi: 'BrasilAPI',
  Cnpja: 'CNPJA',
} as const;

export type ProviderType = (typeof ProviderType)[keyof typeof ProviderType];

export interface AtividadeEconomica {
  codigo: string | null;
  descricao: string | null;
}

export interface Endereco {
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  municipio: string | null;
  uf: string | null;
  enderecoCompleto: string;
}

export interface Socio {
  nome: string | null;
  qualificacao: string | null;
}

export interface SimplesNacional {
  optante: boolean;
  dataOpcao: Date | null;
  dataExclusao: Date | null;
  optanteSimei: boolean;
}

export interface InscricaoEstadual {
  inscricao: string | null;
  estado: string | null;
  ativo: boolean;
  dataAtualizacao: Date | null;
}

export interface CnpjData {
  cnpj: string | null;
  razaoSocial: string | null;
  nomeFantasia: string | null;
  dataAbertura: Date | null;
  situacao: string | null;
  dataSituacao: Date | null;
  tipo: string | null;
  porte: string | null;
  naturezaJuridica: string | null;
  capitalSocial: number | null;
  endereco: Endereco | null;
  atividadePrincipal: AtividadeEconomica | null;
  atividadesSecundarias: AtividadeEconomica[];
  quadroSocietario: Socio[];
  telefones: string[];
  email: string | null;
  inscricoesEstaduais: InscricaoEstadual[];
  simples: SimplesNacional | null;
  ultimaAtualizacao: Date | null;
  provedor: string | null;
}

export interface ProviderError {
  providerName: string;
  errorMessage: string;
  timestamp: Date;
  cause?: unknown;
}

export interface CnpjSuccessResult {
  success: true;
  data: CnpjData;
  errorMessage: null;
  errors: readonly [];
  failedProviders: readonly [];
}

export interface CnpjErrorResult {
  success: false;
  data: null;
  errorMessage: string;
  errors: readonly ProviderError[];
  failedProviders: readonly string[];
}

export type CnpjResult = CnpjSuccessResult | CnpjErrorResult;

export type HttpClient = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export interface RateLimiter {
  waitIfNeeded(providerName: string): Promise<void>;
  recordRequest(providerName: string): void;
  reset(providerName: string): void;
  getAvailableRequests(providerName: string): number;
}

export interface CnpjProvider {
  readonly name: string;
  readonly priority: number;
  getCnpjData(cnpj: string): Promise<CnpjData | null>;
  isAvailable(): Promise<boolean>;
}

export interface CnpjClientOptions {
  /** Tempo máximo de cada requisição HTTP, em milissegundos. */
  timeout?: number;
  maxRequestsPerMinute?: number;
  enableCnpjWs?: boolean;
  enableReceitaWs?: boolean;
  enableBrasilApi?: boolean;
  enableCnpja?: boolean;
  /** Implementação compatível com fetch. O fetch global é usado por padrão. */
  httpClient?: HttpClient;
  rateLimiter?: RateLimiter;
  /** Substitui a lista padrão; útil para extensões e testes. */
  providers?: readonly CnpjProvider[];
}
