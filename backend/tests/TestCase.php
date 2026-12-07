<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Tests\Concerns\RefreshMongoDatabase;

abstract class TestCase extends BaseTestCase
{
    use RefreshMongoDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->refreshMongoDatabase();
    }

    protected function admin(): User
    {
        return User::where('email', 'admin@tapterminal.test')->firstOrFail();
    }
}
