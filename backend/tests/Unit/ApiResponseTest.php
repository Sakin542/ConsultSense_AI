<?php

use App\Support\ApiResponse;

it('builds the success envelope', function () {
    $response = ApiResponse::success(['id' => 1], 'Done.', 201);

    expect($response->getStatusCode())->toBe(201)
        ->and($response->getData(true))->toBe(['success' => true, 'message' => 'Done.', 'data' => ['id' => 1]]);
});

it('builds the error envelope', function () {
    $response = ApiResponse::error('Nope.', 409);

    expect($response->getStatusCode())->toBe(409)
        ->and($response->getData(true))->toBe(['success' => false, 'message' => 'Nope.', 'data' => null]);
});
