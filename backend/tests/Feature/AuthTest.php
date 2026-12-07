<?php

namespace Tests\Feature;

use Tests\TestCase;

class AuthTest extends TestCase
{
    public function test_login_devuelve_token_y_secciones(): void
    {
        $this->postJson('/api/auth/login', [
            'email' => 'admin@tapterminal.test',
            'password' => 'Admin123*',
        ])
            ->assertOk()
            ->assertJsonStructure(['token', 'user', 'sections'])
            ->assertJsonFragment(['sections' => ['productos', 'usuarios', 'perfiles', 'bitacora']]);
    }

    public function test_login_con_contrasena_incorrecta_devuelve_401(): void
    {
        $this->postJson('/api/auth/login', [
            'email' => 'admin@tapterminal.test',
            'password' => 'incorrecta',
        ])->assertUnauthorized();
    }

    public function test_rutas_protegidas_requieren_token(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/products')->assertUnauthorized();
    }

    public function test_logout_revoca_el_token(): void
    {
        $token = $this->postJson('/api/auth/login', [
            'email' => 'admin@tapterminal.test',
            'password' => 'Admin123*',
        ])->json('token');

        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }
}
