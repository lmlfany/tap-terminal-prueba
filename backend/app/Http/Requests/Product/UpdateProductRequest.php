<?php

namespace App\Http\Requests\Product;

/** Edición reglas del alta, todas opcionales. */
class UpdateProductRequest extends ProductRequest
{
    public function rules(): array
    {
        return array_map(fn (array $rules) => ['sometimes', ...$rules], parent::rules());
    }
}
