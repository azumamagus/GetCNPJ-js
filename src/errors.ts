export class CnpjException extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class InvalidCnpjError extends CnpjException {
  public readonly cnpj: string;

  public constructor(cnpj: string) {
    super(`CNPJ inválido: ${cnpj}`);
    this.cnpj = cnpj;
  }
}

export class ProviderError extends CnpjException {
  public readonly providerName: string;

  public constructor(providerName: string, message: string, options?: ErrorOptions) {
    super(`[${providerName}] ${message}`, options);
    this.providerName = providerName;
  }
}

export class RateLimitError extends CnpjException {}
