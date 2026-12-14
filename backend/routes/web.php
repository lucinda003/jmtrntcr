<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'name' => 'JMT Car Rental API',
        'version' => '1.0',
        'status' => 'running',
        'endpoints' => [
            'api' => url('/api'),
            'health' => url('/up'),
        ]
    ]);
});
