import type { CnpjData } from '../types.js';
import {
  address, asDate, asNumber, asRecord, asRecords, asString, emptyCnpjData,
  formatCep, formatCnae, formatCnpj, formatPhone,
} from '../utils.js';
import { CnpjProviderBase } from './base.js';

export class CnpjWsProvider extends CnpjProviderBase {
  public readonly name = 'CNPJWS';
  public readonly priority = 1;
  protected readonly baseUrl = 'https://publica.cnpj.ws/cnpj/';

  protected async fetchData(cnpj: string): Promise<CnpjData | null> {
    const response = await this.getJson(`${this.baseUrl}${cnpj}`);
    const establishment = asRecord(response.estabelecimento);
    if (Object.keys(establishment).length === 0) return null;
    const city = asRecord(establishment.cidade);
    const state = asRecord(establishment.estado);
    const size = asRecord(response.porte);
    const nature = asRecord(response.natureza_juridica);
    const data = emptyCnpjData();
    const street = [asString(establishment.tipo_logradouro), asString(establishment.logradouro)].filter(Boolean).join(' ');

    Object.assign(data, {
      cnpj: formatCnpj(establishment.cnpj), razaoSocial: asString(response.razao_social),
      nomeFantasia: asString(establishment.nome_fantasia), dataAbertura: asDate(establishment.data_inicio_atividade),
      situacao: asString(establishment.situacao_cadastral), dataSituacao: asDate(establishment.data_situacao_cadastral),
      tipo: asString(establishment.tipo), porte: asString(size.descricao),
      naturezaJuridica: Object.keys(nature).length ? [asString(nature.id), asString(nature.descricao)].filter(Boolean).join(' - ') : null,
      capitalSocial: asNumber(response.capital_social), email: asString(establishment.email),
      ultimaAtualizacao: asDate(response.atualizado_em),
      endereco: address({ cep: formatCep(establishment.cep), logradouro: street || null,
        numero: asString(establishment.numero), complemento: asString(establishment.complemento),
        bairro: asString(establishment.bairro), municipio: asString(city.nome), uf: asString(state.sigla) }),
    });
    for (const [areaKey, phoneKey] of [['ddd1', 'telefone1'], ['ddd2', 'telefone2']] as const) {
      const phone = formatPhone(establishment[areaKey], establishment[phoneKey]);
      if (phone) data.telefones.push(phone);
    }
    const main = asRecord(establishment.atividade_principal);
    if (Object.keys(main).length) data.atividadePrincipal = { codigo: formatCnae(main.subclasse), descricao: asString(main.descricao) };
    data.atividadesSecundarias = asRecords(establishment.atividades_secundarias).map((item) => ({ codigo: formatCnae(item.subclasse), descricao: asString(item.descricao) }));
    data.quadroSocietario = asRecords(response.socios).map((member) => ({ nome: asString(member.nome), qualificacao: asString(asRecord(member.qualificacao_socio).descricao) }));
    data.inscricoesEstaduais = asRecords(establishment.inscricoes_estaduais).map((item) => ({
      inscricao: asString(item.inscricao_estadual), estado: asString(asRecord(item.estado).sigla),
      ativo: Boolean(item.ativo), dataAtualizacao: asDate(item.atualizado_em),
    }));
    const simple = asRecord(response.simples);
    if (Object.keys(simple).length) data.simples = {
      optante: asString(simple.simples)?.toLowerCase() === 'sim', dataOpcao: asDate(simple.data_opcao_simples),
      dataExclusao: asDate(simple.data_exclusao_simples), optanteSimei: asString(simple.mei)?.toLowerCase() === 'sim',
    };
    return data;
  }
}
