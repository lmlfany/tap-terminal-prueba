<?php

namespace App\Http\Requests\Profile;

/** Edición  reglas del alta, todas opcionales. */
class UpdateProfileRequest extends ProfileRequest
{
    public function rules(): array
    {
        return array_map(fn (array $rules) => ['sometimes', ...$rules], parent::rules());
    }
}
