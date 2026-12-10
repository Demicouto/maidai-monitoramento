# Maidai (site estático)

Junção do back-end (NestJS) e do front-end em um só projeto JavaScript puro, sem build e sem servidor Node. Roda em hospedagem estática como o InfinityFree.

O que era API virou `js/servico.js`, que roda no navegador: lê `data/dados.csv`, normaliza as 20 entradas, executa o modelo em `model/` com TensorFlow.js (`vendor/tf.min.js`) e consulta o Firebase por REST.

## Testar localmente
Precisa de PHP (o proxy dos sensores): `php -S localhost:8080` e abra http://localhost:8080.
Copie `api/config.example.php` para `api/config.php` e preencha a chave e a URL do Firebase. Esse arquivo fica fora do Git.

## Histórico dos sensores
`api/historico.php` é só um proxy paginado do histórico no Firebase (as páginas já completas ficam em `api/cache/`). Os cálculos (médias de 5 min, energia e sol por dia) ficam em `js/historico.js`, que guarda o resultado no navegador e depois só busca o que é novo. Registros que chegam atrasados são ignorados.

## Limitações
- Não há senha nem autenticação de usuário. A chave e a URL do Firebase ficam em `api/config.php`, lido só pelo PHP (`api/sensores.php` e `api/historico.php`); o navegador nunca as recebe. O endereço do proxy continua público.
- Chart.js, Papa Parse, jsPDF e fontes ainda vêm de CDN.
