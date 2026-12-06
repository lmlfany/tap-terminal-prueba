<?php

namespace App\Http\Requests\Profile;

use App\Models\Section;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $profileId = $this->route('profile')?->id;

        return [
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('mongodb.profiles', 'name')->ignore($profileId, '_id'),
            ],
            'sections' => ['required', 'array', 'min:1'],
            'sections.*' => ['string', Rule::in(Section::pluck('key')->all())],
        ];
    }
}
