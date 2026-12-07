<?php

namespace Tests\Unit;

use App\Http\Requests\Product\ProductRequest;
use App\Http\Requests\User\StoreUserRequest;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Validator;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * Reglas del PDF (precio y teléfono) tomadas de los FormRequest reales.
 * Carga Laravel para el Validator, pero no toca la base de datos.
 */
class ValidationRulesTest extends TestCase
{
    private function passes(string $field, array $rules, mixed $value): bool
    {
        return Validator::make([$field => $value], [$field => $rules[$field]])->passes();
    }

    public static function prices(): array
    {
        return [
            'entero' => [25, true],
            'máximo permitido' => [999.99, true],
            'dos decimales' => [59.9, true],
            'más de 3 dígitos' => [1000, false],
            'más de 2 decimales' => [12.345, false],
            'negativo' => [-1, false],
            'texto' => ['abc', false],
        ];
    }

    #[DataProvider('prices')]
    public function test_precio_maximo_3_digitos(mixed $price, bool $valid): void
    {
        $this->assertSame($valid, $this->passes('price', (new ProductRequest)->rules(), $price));
    }

    /** Igual que la API: primero normaliza (quita espacios y guiones) y luego valida. */
    private function phonePasses(?string $phone): bool
    {
        $request = StoreUserRequest::create('/api/users', 'POST', ['phone' => $phone]);
        (fn () => $this->prepareForValidation())->call($request);

        return $this->passes('phone', $request->rules(), $request->input('phone'));
    }

    public static function phones(): array
    {
        return [
            'con código de méxico' => ['+5215512345678', true],
            'con código de estados unidos' => ['+12025550123', true],
            'con espacios y guiones' => ['+52 55 1234-5678', true],
            'sin código de país' => ['5512345678', false],
            'código que empieza en 0' => ['+0525512345678', false],
            'muy corto' => ['+521234', false],
            'con letras' => ['+52551234abcd', false],
        ];
    }

    #[DataProvider('phones')]
    public function test_telefono_con_codigo_de_pais(string $phone, bool $valid): void
    {
        $this->assertSame($valid, $this->phonePasses($phone));
    }

    public function test_telefono_es_opcional(): void
    {
        $this->assertTrue($this->phonePasses(null));
    }
}
