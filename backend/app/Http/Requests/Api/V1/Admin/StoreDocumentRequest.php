<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Http\Requests\Api\ApiFormRequest;

class StoreDocumentRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            // Checked against the file's content, not only its name.
            'file' => ['required', 'file', 'max:10240', 'mimes:pdf,doc,docx,xls,xlsx,csv,txt,png,jpg,jpeg', 'extensions:pdf,doc,docx,xls,xlsx,csv,txt,png,jpg,jpeg'],
            'name' => ['nullable', 'string', 'max:255'],
        ];
    }
}
