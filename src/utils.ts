import { InvalidCnpjError } from './errors.js';
import type { CnpjData, Endereco } from './types.js';

export function validateAndNormalizeCnpj(cnpj: string): string {
  const normalized = cnpj.replace(/\D/g, '');
  if (normalized.length !== 14 || /^(\d)\1{13}$/.test(normalized)) {
    throw new InvalidCnpjError(cnpj);
  }

  const calculate = (multipliers: readonly number[]): number => {
    const sum = multipliers.reduce(
      (total, multiplier, index) => total + Number(normalized[index]) * multiplier,
      0,
    );
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };

  const first = calculate([5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const second = calculate([6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  if (Number(normalized[12]) !== first || Number(normalized[13]) !== second) {
    throw new InvalidCnpjError(cnpj);
  }
  return normalized;
}

export function formatCnpj(value: unknown): string | null {
  const text = asString(value);
  if (text === null) return null;
  const digits = text.replace(/\D/g, '');
  return digits.length === 14
    ? `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`
    : text;
}

export function formatCep(value: unknown): string | null {
  const text = asString(value);
  if (text === null) return null;
  const digits = text.replace(/\D/g, '');
  return digits.length === 8 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : text;
}

export function formatCnae(value: unknown): string | null {
  const text = asString(value);
  if (text === null || text === '') return text;
  const digits = text.replace(/\D/g, '').padStart(7, '0');
  return digits.length === 7
    ? `${digits.slice(0, 2)}.${digits.slice(2, 4)}-${digits.charAt(4)}-${digits.slice(5)}`
    : digits;
}

export function formatPhone(area: unknown, number?: unknown): string | null {
  const digits = `${asString(area) ?? ''}${asString(number) ?? ''}`.replace(/\D/g, '');
  if (digits.length === 0) return null;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  return number === undefined ? digits : `(${asString(area) ?? ''}) ${asString(number) ?? ''}`;
}

export function asString(value: unknown): string | null {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : null;
}

export function asNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const normalized = value.replace(/\./g, '').replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function asDate(value: unknown): Date | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  const normalized = br
    ? `${br[3] ?? ''}-${br[2] ?? ''}-${br[1] ?? ''}T00:00:00.000Z`
    : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function asRecords(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map(asRecord).filter((item) => Object.keys(item).length > 0) : [];
}

export function address(input: Omit<Endereco, 'enderecoCompleto'>): Endereco {
  const first = [input.logradouro, input.numero].filter(Boolean).join(', ');
  const withComplement = input.complemento ? `${first} - ${input.complemento}` : first;
  const location = [input.bairro, [input.municipio, input.uf].filter(Boolean).join('/')]
    .filter(Boolean)
    .join(', ');
  const complete = [withComplement, location, input.cep ? `CEP: ${input.cep}` : null]
    .filter(Boolean)
    .join(' - ');
  return { ...input, enderecoCompleto: complete };
}

export function emptyCnpjData(): CnpjData {
  return {
    cnpj: null, razaoSocial: null, nomeFantasia: null, dataAbertura: null,
    situacao: null, dataSituacao: null, tipo: null, porte: null,
    naturezaJuridica: null, capitalSocial: null, endereco: null,
    atividadePrincipal: null, atividadesSecundarias: [], quadroSocietario: [],
    telefones: [], email: null, inscricoesEstaduais: [], simples: null,
    ultimaAtualizacao: null, provedor: null,
  };
}
