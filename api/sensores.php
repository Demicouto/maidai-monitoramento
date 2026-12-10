<?php
// Proxy dos sensores: a chave do Firebase fica só aqui, no servidor.
// Responde {"principal": ..., "radiacao": ...} com o JSON bruto de cada ESP32.
require __DIR__ . '/firebase.php';
[$cfg, $ler] = conectar();

[$st, $principal] = $ler($cfg['caminho_sensores']);
if ($st !== 200) falhar(502, 'Não foi possível consultar as medições do Firebase.');
[$stSolar, $radiacao] = $ler($cfg['caminho_radiacao']); // a radiação é opcional
echo json_encode(['principal' => $principal, 'radiacao' => $stSolar === 200 ? $radiacao : null]);
