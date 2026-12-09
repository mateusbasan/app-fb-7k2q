// Teste de conexão com a NFS-e nacional (ambiente de testes). Não emite nota.
import forge from "npm:node-forge@1";

const URL_TESTE =
  "https://adn.producaorestrita.nfse.gov.br/parametrizacao/4202008/convenio";

function lerCertificado(base64: string, senha: string) {
  const der = forge.util.decode64(base64.replace(/\s/g, ""));
  const p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(der), senha);
  const bags = (tipo: string) => p12.getBags({ bagType: tipo })[tipo] ?? [];

  const chave = [
    ...bags(forge.pki.oids.pkcs8ShroudedKeyBag),
    ...bags(forge.pki.oids.keyBag),
  ][0]?.key;
  if (!chave) throw new Error("Chave privada não encontrada no arquivo");

  const certs = bags(forge.pki.oids.certBag).map((b: any) => b.cert);
  const principal = certs.find(
    (c: any) => c.publicKey.n.compareTo((chave as any).n) === 0,
  );
  if (!principal) throw new Error("Certificado da clínica não encontrado");
  const cadeia = [principal, ...certs.filter((c: any) => c !== principal)];

  return {
    cert: cadeia.map((c: any) => forge.pki.certificateToPem(c)).join(""),
    key: forge.pki.privateKeyToPem(chave),
    validade: principal.validity.notAfter as Date,
  };
}

Deno.serve(async () => {
  let etapa = "ler os segredos";
  try {
    const base64 = Deno.env.get("NFSE_CERT_BASE64");
    const senha = Deno.env.get("NFSE_CERT_SENHA");
    if (!base64 || !senha) throw new Error("Segredos não cadastrados");

    etapa = "abrir o certificado";
    const { cert, key, validade } = lerCertificado(base64, senha);

    etapa = "conectar ao governo";
    const client = Deno.createHttpClient({ cert, key });
    const resposta = await fetch(URL_TESTE, {
      client,
      signal: AbortSignal.timeout(20000),
    } as RequestInit);
    const corpo = (await resposta.text()).slice(0, 600);

    return Response.json({
      conectou: true,
      certificadoValidoAte: validade.toISOString().slice(0, 10),
      status: resposta.status,
      resposta: corpo,
    });
  } catch (erro) {
    return Response.json({ conectou: false, etapa, erro: String(erro) });
  }
});
