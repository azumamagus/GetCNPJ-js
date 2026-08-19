import type { CnpjData } from '../types.js';
import {
  address, asDate, asNumber, asRecord, asRecords, asString, emptyCnpjData,
  formatCep, formatCnae, formatCnpj, formatPhone,
} from '../utils.js';
import { CnpjProviderBase } from './base.js';

export class CnpjaProvider extends CnpjProviderBase {
  public readonly name = 'CNPJA';
  public readonly priority = 4;
  protected readonly baseUrl = 'https://open.cnpja.com/office/';

  protected async fetchData(cnpj: string): Promise<CnpjData> {
    const response = await this.getJson(`${this.baseUrl}${cnpj}`);
    const company = asRecord(response.company); const status = asRecord(response.status);
    const size = asRecord(company.size); const nature = asRecord(company.nature); const addr = asRecord(response.address);
    const data = emptyCnpjData();
    Object.assign(data, {
      cnpj: formatCnpj(response.taxId), razaoSocial: asString(company.name), nomeFantasia: asString(response.alias),
      dataAbertura: asDate(response.founded), situacao: asString(status.text), dataSituacao: asDate(response.statusDate),
      tipo: response.head ? 'MATRIZ' : 'FILIAL', porte: asString(size.text),
      naturezaJuridica: Object.keys(nature).length ? [asString(nature.id), asString(nature.text)].filter(Boolean).join(' - ') : null,
      capitalSocial: asNumber(company.equity), ultimaAtualizacao: asDate(response.updated),
      endereco: address({ cep: formatCep(addr.zip), logradouro: asString(addr.street), numero: asString(addr.number),
        complemento: asString(addr.details), bairro: asString(addr.district), municipio: asString(addr.city), uf: asString(addr.state) }),
    });
    data.email = asString(asRecords(response.emails)[0]?.address);
    data.telefones = asRecords(response.phones).map((item) => formatPhone(item.area, item.number)).filter((item): item is string => item !== null);
    const main = asRecord(response.mainActivity);
    if (Object.keys(main).length) data.atividadePrincipal = { codigo: formatCnae(main.id), descricao: asString(main.text) };
    data.atividadesSecundarias = asRecords(response.sideActivities).map((item) => ({ codigo: formatCnae(item.id), descricao: asString(item.text) }));
    data.quadroSocietario = asRecords(company.members).map((item) => {
      const person = asRecord(item.person); const role = asRecord(item.role);
      return { nome: asString(person.name), qualificacao: [asString(role.id), asString(role.text)].filter(Boolean).join('-') || null };
    });
    const simple = asRecord(company.simples); const simei = asRecord(company.simei);
    data.simples = { optante: Boolean(simple.optant), dataOpcao: asDate(simple.since), dataExclusao: null, optanteSimei: Boolean(simei.optant) };
    return data;
  }
}
