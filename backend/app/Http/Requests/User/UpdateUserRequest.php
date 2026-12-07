<?php

namespace App\Http\Requests\User;

use Illuminate\Support\Arr;

/** Edición parcial: reglas del alta, todas opcionales y sin foto. */
class UpdateUserRequest extends StoreUserRequest
{
    public function rules(): array
    {
        return array_map(
            fn (array $rules) => ['sometimes', ...$rules],
            Arr::except(parent::rules(), 'photo'),
        );
    }
}
