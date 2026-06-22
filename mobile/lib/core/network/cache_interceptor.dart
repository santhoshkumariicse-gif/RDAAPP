import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';

class CacheInterceptor extends Interceptor {
  final SharedPreferences prefs;
  
  CacheInterceptor(this.prefs);

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    // Check if offline, and if it's a GET request, return cached data
    if (options.method == 'GET') {
      final cacheKey = options.uri.toString();
      // Tag options to indicate it's cacheable
      options.extra['cacheKey'] = cacheKey;
    }
    super.onRequest(options, handler);
  }

  @override
  void onResponse(Response response, ResponseInterceptorHandler handler) async {
    if (response.requestOptions.method == 'GET' && response.statusCode == 200) {
      final cacheKey = response.requestOptions.uri.toString();
      try {
        await prefs.setString(cacheKey, jsonEncode(response.data));
      } catch (e) {
        // Handle serialization errors
      }
    }
    super.onResponse(response, handler);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    // If network fails (e.g., connection timeout) and we have cache for GET request
    if (err.requestOptions.method == 'GET' && _isNetworkError(err)) {
      final cacheKey = err.requestOptions.uri.toString();
      final cachedData = prefs.getString(cacheKey);
      if (cachedData != null) {
        try {
          return handler.resolve(Response(
            requestOptions: err.requestOptions,
            data: jsonDecode(cachedData),
            statusCode: 200,
            statusMessage: 'Returned from cache (Offline Mode)',
          ));
        } catch (e) {
          // Fall through
        }
      }
    }
    super.onError(err, handler);
  }

  bool _isNetworkError(DioException err) {
    return err.type == DioExceptionType.connectionTimeout ||
           err.type == DioExceptionType.receiveTimeout ||
           err.type == DioExceptionType.sendTimeout ||
           err.type == DioExceptionType.connectionError ||
           err.type == DioExceptionType.unknown; // Sometimes offline shows as unknown
  }
}
