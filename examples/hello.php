<?php
// 由 @php-wasm 执行：访问 /examples/hello.php 查看
echo json_encode([
    'ok'   => true,
    'php'  => PHP_VERSION,
    'time' => time(),
]);
