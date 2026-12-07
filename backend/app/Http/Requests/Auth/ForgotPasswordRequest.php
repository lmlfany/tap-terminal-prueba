<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Validación de la recuperación de contraseña. */
class ForgotPasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['bail', 'required', 'string', 'email', 'max:150', Rule::exists('mongodb.users', 'email')],
        ];
    }

    public function messages(): array
    {
        return [
            'email.exists' => 'No existe un usuario registrado con ese correo.',
        ];
    }

    /** El correo se busca en minúsculas. */
    protected function prepareForValidation(): void
    {
        if (is_string($this->email)) {
            $this->merge(['email' => mb_strtolower(trim($this->email))]);
        }
    }
}
