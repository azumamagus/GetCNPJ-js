import { CnpjClient } from '@azumamagus/get-cnpj';

const result = await new CnpjClient().get('03.312.791/0001-83');

if (result.success) {
  console.log(result.data.razaoSocial);
  console.log(result.data.endereco?.enderecoCompleto);
  console.log(`Fonte: ${result.data.provedor ?? 'não informada'}`);
} else {
  console.error(result.errorMessage);
  console.error(result.errors);
}
