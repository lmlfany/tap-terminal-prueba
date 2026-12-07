<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Product;
use App\Models\Profile;
use App\Models\User;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductTest extends TestCase
{
    public function test_crea_producto_con_codigo_y_fecha_automaticos(): void
    {
        Sanctum::actingAs($this->admin());

        $response = $this->postJson('/api/products', [
            'name' => 'Libreta de bocetos',
            'brand' => 'Canson',
            'price' => 150.5,
        ])->assertCreated();

        $this->assertMatchesRegularExpression('/^PRD-\d{4}$/', $response->json('data.code'));
        $this->assertMatchesRegularExpression('/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/', $response->json('data.created_at'));
    }

    public function test_precio_de_mas_de_3_digitos_es_rechazado(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/products', [
            'name' => 'Producto caro',
            'brand' => 'Marca',
            'price' => 1000,
        ])->assertUnprocessable()->assertJsonValidationErrors('price');
    }

    public function test_usuario_sin_la_seccion_recibe_403(): void
    {
        $profile = Profile::create(['name' => 'Solo usuarios', 'sections' => ['usuarios']]);
        $user = User::create([
            'name' => 'Sin productos',
            'email' => 'sinproductos@tapterminal.test',
            'password' => 'Secreta123*',
            'profile_ids' => [$profile->id],
        ]);

        Sanctum::actingAs($user);

        $this->getJson('/api/products')->assertForbidden();
    }

    public function test_editar_guarda_en_bitacora_el_antes_y_despues(): void
    {
        Sanctum::actingAs($this->admin());
        $product = Product::create(['name' => 'Peluche', 'brand' => 'Kawaii', 'price' => 100]);

        $this->patchJson("/api/products/{$product->id}", [
            'name' => 'Peluche',
            'brand' => 'Kawaii',
            'price' => 200,
        ])->assertOk();

        $log = AuditLog::where('model', 'Product')
            ->where('model_id', (string) $product->id)
            ->where('action', 'updated')
            ->first();

        $this->assertNotNull($log);
        $this->assertEquals(100, $log->before['price']);
        $this->assertEquals(200, $log->after['price']);
        $this->assertContains('price', $log->changed_fields);
    }
}
