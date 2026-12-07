<?php

namespace App\Http\Requests\Account;

use App\Http\Requests\User\StoreUserRequest;
use Illuminate\Support\Arr;

/** Edición de la propia cuenta: solo nombre y teléfono (nunca correo ni perfiles). */
class UpdateAccountRequest extends StoreUserRequest
{
    public function rules(): array
    {
        return array_map(
            fn (array $rules) => ['sometimes', ...$rules],
            Arr::only(parent::rules(), ['name', 'phone']),
        );
    }
}
