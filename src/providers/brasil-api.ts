import type { CnpjData } from '../types.js';
import {
  address, asDate, asNumber, asRecords, asString, emptyCnpjData,
  formatCep, formatCnae, formatCnpj, formatPhone,
} from '../utils.js';
import { CnpjProviderBase } from './base.js';

export class BrasilApiProvider extends CnpjProviderBase {
  public readonly name = 'BrasilAPI';
  public readonly priority = 3;
  protected readonly baseUrl = 'https://brasilapi.com.br/api/cnpj/v1/';

  protected async fetchData(cnpj: string): Promise<CnpjData> {
    const response = await this.getJson(`${this.baseUrl}${cnpj}`);
    const data = emptyCnpjData();
    const street = [asString(response.descricao_tipo_logradouro), asString(response.logradouro)].filter(Boolean).join(' ');
    Object.assign(data, {
      cnpj: formatCnpj(response.cnpj), razaoSocial: asString(response.razao_social), nomeFantasia: asString(response.nome_fantasia),
      dataAbertura: asDate(response.data_inicio_atividade), situacao: asString(response.descricao_situacao_cadastral),
      dataSituacao: asDate(response.data_situacao_cadastral), tipo: asString(response.descricao_matriz_filial),
      porte: asString(response.descricao_porte), naturezaJuridica: asString(response.natureza_juridica), capitalSocial: asNumber(response.capital_social),
      endereco: address({ cep: formatCep(response.cep), logradouro: street || null, numero: asString(response.numero),
        complemento: asString(response.complemento), bairro: asString(response.bairro), municipio: asString(response.municipio), uf: asString(response.uf) }),
      simples: { optante: Boolean(response.opcao_pelo_simples), dataOpcao: asDate(response.data_opcao_pelo_simples),
        dataExclusao: asDate(response.data_exclusao_do_simples), optanteSimei: Boolean(response.opcao_pelo_mei) },
    });
    for (const key of ['ddd_telefone_1', 'ddd_telefone_2'] as const) {
      const phone = formatPhone(response[key]);
      if (phone) data.telefones.push(phone);
    }
    if (response.cnae_fiscal !== undefined) data.atividadePrincipal = { codigo: formatCnae(response.cnae_fiscal), descricao: asString(response.cnae_fiscal_descricao) };
    data.atividadesSecundarias = asRecords(response.cnaes_secundarios).map((item) => ({ codigo: formatCnae(item.codigo), descricao: asString(item.descricao) }));
    data.quadroSocietario = asRecords(response.qsa).map((item) => ({ nome: asString(item.nome_socio), qualificacao: asString(item.qualificacao_socio) }));
    return data;
  }
}
