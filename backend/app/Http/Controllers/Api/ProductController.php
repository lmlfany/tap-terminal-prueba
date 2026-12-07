<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Product\ProductRequest;
use App\Http\Requests\Product\UpdateProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Services\ExportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

/** CRUD de productos*/
class ProductController extends Controller
{
    /** Lista los productos, del más reciente al más antiguo. */
    public function index(): AnonymousResourceCollection
    {
        return ProductResource::collection(Product::orderByDesc('created_at')->get());
    }

    /** Crea un producto con código y fecha automáticos. */
    public function store(ProductRequest $request): JsonResponse
    {
        $product = Product::create($request->validated());

        return (new ProductResource($product))->response()->setStatusCode(201);
    }

    /** Muestra el detalle de un producto. */
    public function show(Product $product): ProductResource
    {
        return new ProductResource($product);
    }

    /** Actualiza nombre, marca y precio. */
    public function update(UpdateProductRequest $request, Product $product): ProductResource
    {
        $product->update($request->validated());

        return new ProductResource($product);
    }

    /** Elimina un producto. */
    public function destroy(Product $product): JsonResponse
    {
        $product->delete();

        return response()->json(['message' => 'Producto eliminado.']);
    }

    /** Descarga el listado de productos en PDF o Excel. */
    public function export(string $format, ExportService $exports): Response
    {
        return $exports->download($format, 'Productos', [
            'Código' => fn (Product $p) => $p->code,
            'Nombre' => fn (Product $p) => $p->name,
            'Marca' => fn (Product $p) => $p->brand,
            'Precio' => fn (Product $p) => $p->price,
            'Fecha de creación' => fn (Product $p) => $p->created_at?->format('d/m/Y H:i'),
        ], Product::orderByDesc('created_at')->get());
    }
}
