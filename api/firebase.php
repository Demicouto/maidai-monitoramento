<?php
// Acesso ao Firebase usado por sensores.php e historico.php. Só define funções.

function falhar(int $codigo, string $mensagem) {
    http_response_code($codigo);
    echo json_encode(['erro' => $mensagem]);
    exit;
}

// Retorna [status, JSON decodificado, corpo bruto (false se o curl falhou)].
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
    return [$status, $resposta === false ? null : json_decode($resposta, true), $resposta];
}

// Login anônimo reaproveitado entre chamadas: criar um usuário a cada 5 s esgotaria a cota do Firebase.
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

// Cabeçalhos, só GET, config e login. Retorna [$cfg, $ler]; $ler(caminho, query) lê um nó do banco.
function conectar(): array {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        header('Allow: GET');
        falhar(405, 'Método não permitido.');
    }
    $arquivoConfig = __DIR__ . '/config.php';
    if (!is_file($arquivoConfig)) falhar(500, 'api/config.php não encontrado.');
    $cfg = require $arquivoConfig;

    $arquivoToken = __DIR__ . '/cache/token.json';
    $token = tokenValido($arquivoToken) ?? novoToken($cfg, $arquivoToken);
    $base = rtrim($cfg['database_url'], '/');
    $ler = function (string $caminho, array $query = []) use ($cfg, $arquivoToken, $base, &$token) {
        $url = fn() => "$base/$caminho.json?" . http_build_query($query + ['auth' => $token]);
        $r = http($url());
        if ($r[0] === 401) { // token revogado: renova uma vez
            @unlink($arquivoToken);
            $token = novoToken($cfg, $arquivoToken);
            $r = http($url());
        }
        return $r;
    };
    return [$cfg, $ler];
}
