<?php

namespace App\Http\Requests\User;

use Illuminate\Support\Arr;

/** Cambio de foto: solo la regla de foto del alta. */
class UpdateUserPhotoRequest extends StoreUserRequest
{
    public function rules(): array
    {
        return Arr::only(parent::rules(), 'photo');
    }
}
