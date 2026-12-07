<?php

namespace Tests\Unit;

use App\Models\Profile;
use PHPUnit\Framework\TestCase;

/** Comparación de secciones de un perfil (sin base de datos). */
class ProfileModelTest extends TestCase
{
    private function profile(array $sections): Profile
    {
        return new Profile(['sections' => $sections]);
    }

    public function test_mismas_secciones_en_otro_orden_son_iguales(): void
    {
        $profile = $this->profile(['productos', 'usuarios']);

        $this->assertTrue($profile->hasSameSections(['usuarios', 'productos']));
    }

    public function test_detecta_una_seccion_de_mas(): void
    {
        $profile = $this->profile(['productos']);

        $this->assertFalse($profile->hasSameSections(['productos', 'bitacora']));
    }

    public function test_detecta_una_seccion_de_menos(): void
    {
        $profile = $this->profile(['productos', 'bitacora']);

        $this->assertFalse($profile->hasSameSections(['productos']));
    }

    public function test_perfil_sin_secciones_solo_es_igual_a_vacio(): void
    {
        $profile = new Profile;

        $this->assertTrue($profile->hasSameSections([]));
        $this->assertFalse($profile->hasSameSections(['productos']));
    }
}
