import type { CnpjData } from '../types.js';
import { address, asDate, asNumber, asRecord, asRecords, asString, emptyCnpjData } from '../utils.js';
import { CnpjProviderBase } from './base.js';

export class ReceitaWsProvider extends CnpjProviderBase {
  public readonly name = 'ReceitaWS';
  public readonly priority = 2;
  protected readonly baseUrl = 'https://receitaws.com.br/v1/cnpj/';

  protected async fetchData(cnpj: string): Promise<CnpjData | null> {
    const response = await this.getJson(`${this.baseUrl}${cnpj}`);
    if (asString(response.status)?.toUpperCase() === 'ERROR') return null;
    const data = emptyCnpjData();
    Object.assign(data, {
      cnpj: asString(response.cnpj), razaoSocial: asString(response.nome), nomeFantasia: asString(response.fantasia),
      dataAbertura: asDate(response.abertura), situacao: asString(response.situacao), dataSituacao: asDate(response.data_situacao),
      tipo: asString(response.tipo), porte: asString(response.porte), naturezaJuridica: asString(response.natureza_juridica),
      capitalSocial: asNumber(response.capital_social), email: asString(response.email), ultimaAtualizacao: asDate(response.ultima_atualizacao),
      endereco: address({ cep: asString(response.cep), logradouro: asString(response.logradouro), numero: asString(response.numero),
        complemento: asString(response.complemento), bairro: asString(response.bairro), municipio: asString(response.municipio), uf: asString(response.uf) }),
    });
    data.telefones = (asString(response.telefone) ?? '').split(/[/,]/).map((item) => item.trim()).filter(Boolean);
    const main = asRecords(response.atividade_principal)[0];
    if (main) data.atividadePrincipal = { codigo: asString(main.code), descricao: asString(main.text) };
    data.atividadesSecundarias = asRecords(response.atividades_secundarias).map((item) => ({ codigo: asString(item.code), descricao: asString(item.text) }));
    data.quadroSocietario = asRecords(response.qsa).map((item) => ({ nome: asString(item.nome), qualificacao: asString(item.qual) }));
    const simple = asRecord(response.simples);
    if (Object.keys(simple).length) {
      const simei = asRecord(response.simei);
      data.simples = { optante: Boolean(simple.optante), dataOpcao: asDate(simple.data_opcao),
        dataExclusao: asDate(simple.data_exclusao), optanteSimei: Boolean(simei.optante) };
    }
    return data;
  }
}
