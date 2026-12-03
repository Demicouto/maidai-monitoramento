# Maidai (site estático)

Junção do back-end (NestJS) e do front-end em um só projeto JavaScript puro, sem build e sem servidor Node. Roda em hospedagem estática como o InfinityFree.

O que era API virou `js/servico.js`, que roda no navegador: lê `data/dados.csv`, normaliza as 20 entradas, executa o modelo em `model/` com TensorFlow.js (`vendor/tf.min.js`) e consulta o Firebase por REST.

## Testar localmente
`python3 -m http.server 8080` e abra http://localhost:8080 (precisa de HTTP; `file://` bloqueia o `fetch`).

## Publicar no InfinityFree
Envie todo o conteúdo desta pasta para `htdocs/` (Gerenciador de arquivos ou FTP). Não envie `.git`.

## Limitações
- Não há senha nem autenticação de usuário. O painel entra no Firebase com login anônimo (habilite-o no console); a chave web está em `js/servico.js`.
- Chart.js, Papa Parse, jsPDF e fontes ainda vêm de CDN.
