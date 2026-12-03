# Maidai (site estático)

Junção do back-end (NestJS) e do front-end em um só projeto JavaScript puro, sem build e sem servidor Node. Roda em hospedagem estática como o InfinityFree.

O que era API virou `js/servico.js`, que roda no navegador: lê `data/dados.csv`, normaliza as 20 entradas, executa o modelo em `model/` com TensorFlow.js (`vendor/tf.min.js`) e consulta o Firebase por REST.

## Testar localmente
Precisa de PHP (o proxy dos sensores): `php -S localhost:8080` e abra http://localhost:8080.
Copie `api/config.example.php` para `api/config.php` e preencha a chave e a URL do Firebase. Esse arquivo fica fora do Git.

## Publicar no InfinityFree
Envie todo o conteúdo desta pasta para `htdocs/` (Gerenciador de arquivos ou FTP), inclusive `api/config.php`. Não envie `.git`. A pasta `api/cache/` precisa aceitar escrita (guarda o token anônimo).

## Limitações
- Não há senha nem autenticação de usuário. A chave e a URL do Firebase ficam em `api/config.php`, lido só pelo PHP (`api/sensores.php`); o navegador nunca as recebe. O endereço do proxy continua público.
- Chart.js, Papa Parse, jsPDF e fontes ainda vêm de CDN.
