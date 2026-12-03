<?php
// Proxy dos sensores: a chave do Firebase fica só aqui, no servidor.
// Responde {"principal": ..., "radiacao": ...} com o JSON bruto de cada ESP32.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function falhar(int $codigo, string $mensagem) {
    http_response_code($codigo);
    echo json_encode(['erro' => $mensagem]);
    exit;
}

function http(string $url, ?string $corpo = null, string $tipo = 'application/json') {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 8,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_FOLLOWLOCATION => false,
    ]);
    if ($corpo !== null) {
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $corpo);
        curl_setopt($ch, CURLOPT_HTTPHEADER, ["Content-Type: $tipo"]);
    }
    $resposta = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    return [$status, $resposta === false ? null : json_decode($resposta, true)];
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    falhar(405, 'Método não permitido.');
}
$arquivoConfig = __DIR__ . '/config.php';
if (!is_file($arquivoConfig)) falhar(500, 'api/config.php não encontrado.');
$cfg = require $arquivoConfig;

// Login anônimo reaproveitado entre chamadas: criar um usuário a cada 5 s esgotaria a cota do Firebase.
$arquivoToken = __DIR__ . '/cache/token.json';
function tokenValido(string $arquivo): ?string {
    $c = is_file($arquivo) ? json_decode((string) file_get_contents($arquivo), true) : null;
    return is_array($c) && ($c['expira'] ?? 0) > time() + 60 ? $c['token'] : null;
}
function novoToken(array $cfg, string $arquivo): string {
    $chave = urlencode($cfg['api_key']);
    $c = is_file($arquivo) ? json_decode((string) file_get_contents($arquivo), true) : null;
    if (is_array($c) && !empty($c['refresh'])) {
        [$st, $d] = http("https://securetoken.googleapis.com/v1/token?key=$chave",
            http_build_query(['grant_type' => 'refresh_token', 'refresh_token' => $c['refresh']]),
            'application/x-www-form-urlencoded');
        $token = $d['id_token'] ?? null; $refresh = $d['refresh_token'] ?? null; $dur = $d['expires_in'] ?? 3600;
    }
    if (empty($token)) {
        [$st, $d] = http("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=$chave",
            json_encode(['returnSecureToken' => true]));
        $token = $d['idToken'] ?? null; $refresh = $d['refreshToken'] ?? null; $dur = $d['expiresIn'] ?? 3600;
    }
    if (empty($token)) falhar(502, 'Falha no login do Firebase.');
    file_put_contents($arquivo, json_encode(['token' => $token, 'refresh' => $refresh, 'expira' => time() + (int) $dur]), LOCK_EX);
    return $token;
}

$token = tokenValido($arquivoToken) ?? novoToken($cfg, $arquivoToken);
$base = rtrim($cfg['database_url'], '/');
$ler = fn(string $caminho) => http("$base/$caminho.json?auth=" . urlencode($token));

[$st, $principal] = $ler($cfg['caminho_sensores']);
if ($st === 401) { // token revogado: renova uma vez
    @unlink($arquivoToken);
    $token = novoToken($cfg, $arquivoToken);
    [$st, $principal] = $ler($cfg['caminho_sensores']);
}
if ($st !== 200) falhar(502, 'Não foi possível consultar as medições do Firebase.');
[$stSolar, $radiacao] = $ler($cfg['caminho_radiacao']); // a radiação é opcional
echo json_encode(['principal' => $principal, 'radiacao' => $stSolar === 200 ? $radiacao : null]);
