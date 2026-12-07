<?php

namespace Tests\Unit;

use App\Models\User;
use PHPUnit\Framework\TestCase;

/** Perfiles asignados a un usuario (sin base de datos). */
class UserModelTest extends TestCase
{
    private const ADMIN = '6751f0c2a1b2c3d4e5f60001';

    private const VENTAS = '6751f0c2a1b2c3d4e5f60002';

    public function test_has_profile_reconoce_un_perfil_asignado(): void
    {
        $user = new User(['profile_ids' => [self::ADMIN]]);

        $this->assertTrue($user->hasProfile(self::ADMIN));
        $this->assertFalse($user->hasProfile(self::VENTAS));
    }

    public function test_usuario_sin_perfiles_no_tiene_ninguno(): void
    {
        $this->assertFalse((new User)->hasProfile(self::ADMIN));
    }

    public function test_mismos_perfiles_en_otro_orden_son_iguales(): void
    {
        $user = new User(['profile_ids' => [self::ADMIN, self::VENTAS]]);

        $this->assertTrue($user->hasSameProfiles([self::VENTAS, self::ADMIN]));
    }

    public function test_detecta_perfiles_distintos(): void
    {
        $user = new User(['profile_ids' => [self::ADMIN]]);

        $this->assertFalse($user->hasSameProfiles([self::ADMIN, self::VENTAS]));
        $this->assertFalse($user->hasSameProfiles([]));
    }
}
