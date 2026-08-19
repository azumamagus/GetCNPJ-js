<p align="center">
  <img src="logo.png" alt="GetCNPJ" width="280">
</p>

# GetCNPJ para JavaScript e TypeScript

Cliente moderno e fortemente tipado para consultar dados públicos de empresas brasileiras. O pacote normaliza quatro APIs diferentes em um único contrato, aplica limite de requisições por provedor e tenta automaticamente a próxima fonte quando uma consulta falha.

> Este projeto não é afiliado à Receita Federal. Consulte os termos de uso de cada provedor e a legislação aplicável ao tratar dados pessoais.

## Recursos

- CNPJ.WS, ReceitaWS, BrasilAPI e CNPJA.
- Fallback automático na ordem acima.
- Consulta por provedor específico.
- Validação dos dígitos verificadores antes da chamada HTTP.
- Resposta normalizada e integralmente tipada.
- Rate limiting por janela deslizante, separado por provedor.
- Timeout com cancelamento via `AbortController`.
- `fetch`, provedores e rate limiter substituíveis para testes ou extensões.
- Zero dependências em produção.
- ESM e CommonJS, com declarações TypeScript e source maps.
- Node.js 18 ou superior.

## Instalação

Com npm:

```bash
npm install @azumamagus/get-cnpj
```

Com Yarn:

```bash
yarn add @azumamagus/get-cnpj
```

## Uso básico

```ts
import { CnpjClient } from '@azumamagus/get-cnpj';

const client = new CnpjClient();
const result = await client.get('03.312.791/0001-83');

if (result.success) {
  console.log(result.data.razaoSocial);
  console.log(result.data.endereco?.enderecoCompleto);
  console.log(result.data.provedor);
} else {
  console.error(result.errorMessage);
  console.table(result.errors);
}
```

`CnpjResult` é uma união discriminada. Ao testar `result.success`, o TypeScript sabe automaticamente se `data` ou `errors` estão disponíveis.

## Provedor específico

```ts
import { CnpjClient, ProviderType } from '@azumamagus/get-cnpj';

const client = new CnpjClient();
const result = await client.getFromProvider(
  '03312791000183',
  ProviderType.BrasilApi,
);
```

Valores disponíveis: `ProviderType.CnpjWs`, `ProviderType.ReceitaWs`, `ProviderType.BrasilApi` e `ProviderType.Cnpja`.

## Configuração

```ts
const client = new CnpjClient({
  timeout: 15_000, // milissegundos
  maxRequestsPerMinute: 5,
  enableCnpjWs: true,
  enableReceitaWs: true,
  enableBrasilApi: true,
  enableCnpja: false,
});
```

Todos os provedores vêm habilitados. Pelo menos um deles deve permanecer ativo. O limite padrão é de três chamadas por minuto para cada provedor e o timeout padrão é de 30 segundos.

## Estrutura da resposta

Uma consulta bem-sucedida disponibiliza:

```ts
interface CnpjData {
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
```

Campos ausentes no provedor são representados por `null` ou listas vazias. Datas válidas são convertidas para `Date`.

## Tratamento de erros

Um CNPJ inválido lança `InvalidCnpjError` imediatamente e não consome a cota dos provedores:

```ts
import { CnpjClient, InvalidCnpjError } from '@azumamagus/get-cnpj';

try {
  await new CnpjClient().get('11.111.111/1111-11');
} catch (error) {
  if (error instanceof InvalidCnpjError) {
    console.error(error.cnpj);
  }
}
```

Falhas externas não lançam ao usar o cliente: elas são registradas em `result.errors` e acionam o fallback. Se todas as tentativas falharem, `success` será `false` e `failedProviders` mostrará as fontes consultadas.

## Cliente HTTP customizado

O contrato `HttpClient` é compatível com `fetch`. Isso permite instrumentação, mocks ou adaptação ao ambiente da aplicação:

```ts
const client = new CnpjClient({
  httpClient: async (input, init) => {
    console.log('Consultando', input);
    return fetch(input, init);
  },
});
```

## Provedores customizados

Implemente `CnpjProvider` e substitua a lista padrão:

```ts
import { CnpjClient, type CnpjProvider } from '@azumamagus/get-cnpj';

const meuProvider: CnpjProvider = {
  name: 'Interno',
  priority: 1,
  async isAvailable() {
    return true;
  },
  async getCnpjData(cnpj) {
    // Retorne CnpjData ou null.
    return null;
  },
};

const client = new CnpjClient({ providers: [meuProvider] });
```

As classes dos quatro provedores e `CnpjProviderBase` também são exportadas para cenários avançados.

## Desenvolvimento

```bash
npm install
npm run check
```

O comando executa lint, verificação estrita de tipos, testes e build. Antes de publicar, confirme os arquivos do tarball:

```bash
npm pack --dry-run
npm publish --access public
```

## Licença

[MIT](LICENSE) © 2026 Bruno da Cunha Felipe.
