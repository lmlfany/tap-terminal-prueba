<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\HasAutoCode;
use MongoDB\Laravel\Eloquent\Model;

/** Perfil con las secciones*/
class Profile extends Model
{
    use Auditable, HasAutoCode;

    public const CODE_PREFIX = 'PRF';

    protected $connection = 'mongodb';

    protected $table = 'profiles';

    protected $fillable = ['code', 'name', 'sections'];

    /** Compara las secciones sin importar el orden. */
    public function hasSameSections(array $sections): bool
    {
        $current = $this->sections ?? [];

        return empty(array_diff($sections, $current)) && empty(array_diff($current, $sections));
    }
}
