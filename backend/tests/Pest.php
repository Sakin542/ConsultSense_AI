<?php

use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| All tests boot the Laravel application (Tests\TestCase). Unit tests
| use the plain PHPUnit test case as well, since they rely on Laravel helpers.
|
*/

pest()->extend(TestCase::class)->in('Feature', 'Unit');
