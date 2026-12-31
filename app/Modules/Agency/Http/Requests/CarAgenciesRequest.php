<?php

declare(strict_types=1);

namespace App\Modules\Agency\Http\Requests;

use App\Http\Requests\Api\ApiBaseRequest;

final class CarAgenciesRequest extends ApiBaseRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'agencies' => ['present', 'array'],
            'agencies.*.id' => ['required', 'integer', 'distinct', 'exists:agencies,id'],
            'agencies.*.quantity' => ['required', 'integer', 'min:1', 'max:100000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'agencies.*.id.distinct' => 'لا يمكن تكرار نفس التوكيل أكثر من مرة',
            'agencies.*.id.*' => 'اختر التوكيل',
            'agencies.*.quantity.*' => 'العدد يجب أن يكون رقماً صحيحاً من 1 إلى 100000',
        ];
    }
}
