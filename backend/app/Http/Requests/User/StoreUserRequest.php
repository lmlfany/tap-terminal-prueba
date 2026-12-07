<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Validación del alta de usuarios. */
class StoreUserRequest extends FormRequest
{
    /** Teléfono E.164 (+ código de país). */
    protected const PHONE_REGEX = '/^\+[1-9]\d{7,14}$/';

    protected const PHOTO_RULES = ['image', 'mimes:jpg,jpeg,png,webp', 'max:2048'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $userId = $this->route('user')?->id;

        return [
            'name' => ['required', 'string', 'max:150'],
            'email' => [
                'required', 'string', 'email', 'max:150',
                Rule::unique('mongodb.users', 'email')->ignore($userId, '_id'),
            ],
            'phone' => ['nullable', 'string', 'regex:'.self::PHONE_REGEX],
            'photo' => ['required', ...self::PHOTO_RULES],
            'profile_ids' => ['sometimes', 'array'],
            'profile_ids.*' => ['string', 'distinct', Rule::exists('mongodb.profiles', '_id')],
        ];
    }

    public function messages(): array
    {
        return [
            'email.unique' => 'Este correo ya está registrado.',
            'phone.regex' => 'El teléfono debe incluir el código de país, por ejemplo +5215512345678.',
            'photo.required' => 'La foto de perfil es obligatoria.',
            'photo.image' => 'La foto debe ser una imagen JPG, JPEG, PNG o WEBP.',
            'photo.mimes' => 'La foto debe ser una imagen JPG, JPEG, PNG o WEBP.',
            'photo.max' => 'La foto no debe pesar más de 2 MB.',
            'profile_ids.*.exists' => 'El perfil seleccionado no existe.',
            'profile_ids.*.distinct' => 'El perfil está repetido.',
        ];
    }

    /** Nombres de campo en los mensajes. */
    public function attributes(): array
    {
        return ['profile_ids' => 'perfiles'];
    }

    /** Correo en minúsculas y teléfono sin espacios ni guiones. */
    protected function prepareForValidation(): void
    {
        if (is_string($this->email)) {
            $this->merge(['email' => mb_strtolower(trim($this->email))]);
        }

        if (is_string($this->phone)) {
            $this->merge(['phone' => preg_replace('/[\s-]/', '', $this->phone)]);
        }
    }
}
