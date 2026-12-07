<?php

namespace Tests\Feature;

use App\Models\Profile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    public function test_no_se_puede_eliminar_un_perfil_con_usuarios(): void
    {
        Sanctum::actingAs($this->admin());
        $admin = Profile::where('name', 'Administrador')->firstOrFail();

        $this->deleteJson("/api/profiles/{$admin->id}")->assertStatus(409);
    }

    public function test_no_acepta_secciones_inexistentes(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/profiles', [
            'name' => 'Inventado',
            'sections' => ['seccion-falsa'],
        ])->assertUnprocessable()->assertJsonValidationErrors('sections.0');
    }
}
