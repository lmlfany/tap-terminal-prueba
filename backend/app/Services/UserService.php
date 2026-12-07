<?php

namespace App\Services;

use App\Mail\UserCredentialsMail;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

/** Lógica de usuarios: foto, contraseña y correo de credenciales. */
class UserService
{
    /** Fotos en storage/app/public/users. */
    private const PHOTO_DISK = 'public';

    private const PHOTO_DIR = 'users';

    /** Crea el usuario con contraseña aleatoria y se la envía por correo. */
    public function create(array $data, UploadedFile $photo): User
    {
        $password = Str::password(12);
        $path = $this->storePhoto($photo);

        try {
            $user = User::create([
                ...$data,
                'profile_ids' => $data['profile_ids'] ?? [],
                'photo' => $path,
                'password' => $password, // cast "hashed" -> bcrypt
            ]);
        } catch (Throwable $e) {
            $this->deletePhoto($path);
            throw $e;
        }

        try {
            $this->sendCredentials($user, $password);
        } catch (Throwable $e) {
            report($e); // el usuario ya existe; puede usar "recuperar contraseña"
        }

        return $user;
    }

    /** Actualiza solo los datos enviados. */
    public function update(User $user, array $data): User
    {
        $user->update($data);

        return $user;
    }

    /** Cambia la foto; la anterior se borra después de guardar. */
    public function updatePhoto(User $user, UploadedFile $photo): User
    {
        $oldPhoto = $user->photo;
        $path = $this->storePhoto($photo);

        try {
            $user->update(['photo' => $path]);
        } catch (Throwable $e) {
            $this->deletePhoto($path);
            throw $e;
        }

        $this->deletePhoto($oldPhoto);

        return $user;
    }

    /** Cambia la contraseña (cast "hashed") y revoca los demás tokens; la sesión actual sigue activa. */
    public function changePassword(User $user, string $password, mixed $keepTokenId = null): void
    {
        $user->update(['password' => $password]);

        $user->tokens()
            ->when($keepTokenId, fn ($query) => $query->where('_id', '!=', $keepTokenId))
            ->delete();
    }

    /** Elimina el usuario, sus tokens y su foto. */
    public function delete(User $user): void
    {
        $photo = $user->photo;

        $user->tokens()->delete();
        $user->delete();

        $this->deletePhoto($photo);
    }

    /** Envía una contraseña temporal al correo registrado; devuelve false si no se pudo enviar. */
    public function recoverPassword(string $email): bool
    {
        // el FormRequest ya validó que existe; si lo borraron entre medio, 404
        $user = User::where('email', $email)->firstOrFail();

        $password = Str::password(12);

        try {
            // primero el correo: si falla, no se cambia la contraseña
            $this->sendCredentials($user, $password, isReset: true);
        } catch (Throwable $e) {
            report($e);

            return false;
        }

        // en la bitácora: acción propia y el usuario como autor (la ruta es pública, no hay token)
        $user->auditAs('password_reset', actor: $user)->update(['password' => $password]);
        $user->tokens()->delete();

        Log::info('Recuperación de contraseña', ['user_id' => (string) $user->getKey()]);

        return true;
    }

    /** Envía el correo con usuario y contraseña. */
    public function sendCredentials(User $user, string $plainPassword, bool $isReset = false): void
    {
        Mail::to($user->email)->send(new UserCredentialsMail($user, $plainPassword, $isReset));
    }

    /** Guarda la foto y devuelve su ruta (users/xxxx.jpg). */
    private function storePhoto(UploadedFile $photo): string
    {
        return $photo->store(self::PHOTO_DIR, self::PHOTO_DISK);
    }

    /** Borra una foto del disco. */
    private function deletePhoto(?string $path): void
    {
        if ($path) {
            Storage::disk(self::PHOTO_DISK)->delete($path);
        }
    }
}
