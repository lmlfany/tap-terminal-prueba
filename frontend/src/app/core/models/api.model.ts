/** Laravel API Resources envuelven la respuesta en "data". */
export interface ApiResponse<T> {
  data: T;
}
