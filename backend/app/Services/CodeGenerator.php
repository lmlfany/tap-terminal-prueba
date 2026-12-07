<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use MongoDB\Operation\FindOneAndUpdate;

/**
 * Genera códigos consecutivos legibles (ej. PRD-0001) con un contador atómico.
 */
class CodeGenerator
{
    public function next(string $key, string $prefix): string
    {
        $counter = DB::connection('mongodb')
            ->getDatabase()
            ->selectCollection('counters')
            ->findOneAndUpdate(
                ['_id' => $key],
                ['$inc' => ['seq' => 1]],
                ['upsert' => true, 'returnDocument' => FindOneAndUpdate::RETURN_DOCUMENT_AFTER]
            );

        return sprintf('%s-%04d', $prefix, $counter['seq']);
    }
}
