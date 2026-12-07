<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\HasAutoCode;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use MongoDB\Laravel\Auth\User as Authenticatable;

/** Usuarios */
class User extends Authenticatable
{
    use Auditable, HasApiTokens, HasAutoCode, HasFactory, Notifiable;

    public const CODE_PREFIX = 'USR';

    protected $connection = 'mongodb';

    protected $table = 'users';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'code', 'name', 'email', 'password', 'phone', 'photo', 'profile_ids',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /** Perfiles asignados al usuario (usa los precargados por withProfiles() si existen). */
    public function profiles(): Collection
    {
        if ($this->relationLoaded('profiles')) {
            return $this->getRelation('profiles');
        }

        return Profile::whereIn('_id', $this->profile_ids ?? [])->get();
    }

    /**
     * Precarga los perfiles de varios usuarios con una sola consulta (evita N+1 en listados).
     *
     * @param  Collection<int, User>  $users
     * @return Collection<int, User>
     */
    public static function withProfiles(Collection $users): Collection
    {
        $ids = $users->pluck('profile_ids')->flatten()->filter()->unique()->values()->all();
        $profiles = Profile::whereIn('_id', $ids)->get()->keyBy(fn (Profile $p) => (string) $p->id);

        return $users->each(fn (User $user) => $user->setRelation(
            'profiles',
            $profiles->only($user->profile_ids ?? [])->values(),
        ));
    }

    /** Claves de sección a las que el usuario tiene acceso. */
    public function sectionKeys(): array
    {
        return $this->profiles()->pluck('sections')->flatten()->unique()->values()->all();
    }

    /** Indica si el usuario tiene asignado el perfil. */
    public function hasProfile(string $profileId): bool
    {
        return in_array($profileId, $this->profile_ids ?? [], true);
    }

    /** Compara los perfiles sin importar el orden. */
    public function hasSameProfiles(array $profileIds): bool
    {
        $current = $this->profile_ids ?? [];

        return empty(array_diff($profileIds, $current)) && empty(array_diff($current, $profileIds));
    }
}
