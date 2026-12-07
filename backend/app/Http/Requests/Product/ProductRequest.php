<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;

/** Productos */
class ProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'brand' => ['required', 'string', 'max:100'],
            'price' => ['required', 'numeric', 'min:0', 'max:999.99', 'decimal:0,2'],
        ];
    }

    public function messages(): array
    {
        return [
            'price.max' => 'El precio debe tener máximo 3 dígitos.',
        ];
    }

    /** Nombres de campo en los mensajes. */
    public function attributes(): array
    {
        return ['brand' => 'marca'];
    }
}
