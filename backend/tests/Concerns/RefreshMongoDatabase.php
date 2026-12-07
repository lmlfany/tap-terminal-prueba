<?php

namespace Tests\Concerns;

use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Borra la base de pruebas y vuelve a sembrarla antes de cada test.
 * Solo funciona si la base termina en "_test", como protección.
 */
trait RefreshMongoDatabase
{
    protected function refreshMongoDatabase(): void
    {
        $database = DB::connection('mongodb')->getDatabaseName();

        if (! str_ends_with($database, '_test')) {
            throw new RuntimeException("Las pruebas solo corren sobre una base *_test (actual: {$database}).");
        }

        DB::connection('mongodb')->getDatabase()->drop();
        $this->artisan('migrate', ['--force' => true]);
        $this->seed();
    }
}
