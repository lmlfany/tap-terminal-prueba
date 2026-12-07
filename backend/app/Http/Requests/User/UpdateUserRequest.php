<?php

namespace App\Http\Requests\User;

/** Validación de la edición: igual que el alta, pero la foto es opcional. */
class UpdateUserRequest extends StoreUserRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'photo' => ['nullable', ...self::PHOTO_RULES],
        ];
    }
}
