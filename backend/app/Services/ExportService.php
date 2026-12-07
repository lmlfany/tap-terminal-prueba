<?php

namespace App\Services;

use App\Exports\TableExport;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\Response;

/** Descarga de listados en PDF o Excel. */
class ExportService
{
    /** Formatos soportados */
    public const FORMATS = ['pdf', 'excel'];

    /** @param array<string, callable> $columns encabezado => fn ($modelo) => valor */
    public function download(string $format, string $title, array $columns, iterable $items): Response
    {
        $headings = array_keys($columns);
        $rows = collect($items)
            ->map(fn ($item) => array_map(fn (callable $value) => $value($item), array_values($columns)))
            ->all();

        $filename = Str::slug($title).'-'.now()->format('Ymd-His');

        return match ($format) {
            'pdf' => Pdf::loadView('exports.table', compact('title', 'headings', 'rows'))
                ->download("{$filename}.pdf"),
            'excel' => Excel::download(new TableExport($headings, $rows), "{$filename}.xlsx"),
            default => throw new InvalidArgumentException("Formato no soportado: {$format}"),
        };
    }
}
