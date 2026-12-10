<?php
// Proxy paginado do histórico: ?no=m|r&desde=<timestamp_ms>. Só repassa; os cálculos ficam em js/historico.js.
// Responde {"registros":[...],"fim":bool}.
require __DIR__ . '/firebase.php';

const PAGINA = 3000;
const NOS = [
    'm' => ['caminho_sensores', ['timestamp_ms', 'Potencia_CC_W', 'Potencia_CA_W', 'Energia_CA_kWh', 'ca_valida', 'cc_valida']],
    'r' => ['caminho_radiacao', ['timestamp_ms', 'Irradiancia_W_m2', 'qualidade']],
];

ini_set('serialize_precision', '-1');
[$cfg, $ler] = conectar();
$no = $_GET['no'] ?? '';
$desde = $_GET['desde'] ?? '';
if (!is_string($no) || !isset(NOS[$no]) || !is_string($desde) || !ctype_digit($desde) || strlen($desde) > 15) {
    falhar(400, 'Parâmetros inválidos.');
}
[$chave, $campos] = NOS[$no];

// Página cheia não muda mais: fica em cache para o Firebase não ser baixado de novo a cada visitante.
$cache = __DIR__ . "/cache/hist-$no-$desde";
if (is_file("$cache.json")) {
    readfile("$cache.json");
    exit;
}

[$st, $dados, $bruto] = $ler(dirname($cfg[$chave]) . '/historico', [
    'orderBy' => '"timestamp_ms"',
    // os limites descartam relógios errados dos ESP32 (1970 ou futuro)
    'startAt' => max((int) $desde + 1, 1500000000000),
    'endAt' => (time() + 86400) * 1000,
    'limitToFirst' => PAGINA,
]);
if ($st !== 200 || (!is_array($dados) && trim((string) $bruto) !== 'null')) {
    falhar(502, 'Não foi possível consultar o histórico do Firebase.');
}

$chaves = array_flip($campos);
$registros = array_map(fn($r) => array_intersect_key($r, $chaves), array_values($dados ?? []));
$fim = count($registros) < PAGINA;
$saida = json_encode(['registros' => $registros, 'fim' => $fim]);

// Só guarda páginas da sequência que começa em 0, para ninguém encher o disco com "desde" inventado.
if (!$fim && ($desde === '0' || is_file("$cache.seq"))) {
    if (file_put_contents("$cache.tmp", $saida) !== false) rename("$cache.tmp", "$cache.json");
    touch(__DIR__ . "/cache/hist-$no-" . max(array_column($registros, 'timestamp_ms')) . '.seq');
}
echo $saida;
