<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Product\ProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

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
    public function update(ProductRequest $request, Product $product): ProductResource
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
}
