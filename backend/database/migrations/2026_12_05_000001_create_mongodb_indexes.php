<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $c) {
            $c->unique('email');
            $c->unique('code');
        });
        Schema::create('profiles', fn (Blueprint $c) => $c->unique('code'));
        Schema::create('products', fn (Blueprint $c) => $c->unique('code'));
        Schema::create('sections', fn (Blueprint $c) => $c->unique('key'));
        Schema::create('personal_access_tokens', function (Blueprint $c) {
            $c->unique('token');
            $c->index('tokenable_id');
        });
    }

    public function down(): void
    {
        foreach (['users', 'profiles', 'products', 'sections', 'personal_access_tokens'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
