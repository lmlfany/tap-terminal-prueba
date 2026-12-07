<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

/** Índices de la bitácora (filtros y orden) y nombre único de perfil. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('audit_logs', function (Blueprint $c) {
            // ?model=&model_id= ordenado del más reciente al más antiguo
            $c->index(['model' => 1, 'model_id' => 1, 'created_at' => -1]);
            // listado sin filtros
            $c->index(['created_at' => -1]);
        });

        Schema::table('profiles', fn (Blueprint $c) => $c->unique('name'));
    }

    public function down(): void
    {
        Schema::table('audit_logs', function (Blueprint $c) {
            $c->dropIndex(['model' => 1, 'model_id' => 1, 'created_at' => -1]);
            $c->dropIndex(['created_at' => -1]);
        });

        Schema::table('profiles', fn (Blueprint $c) => $c->dropIndex(['name' => 1]));
    }
};
