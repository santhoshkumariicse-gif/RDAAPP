import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../config/app_config.dart';
import '../storage/token_storage.dart';
import '../../features/auth/providers/auth_provider.dart';

final tokenStorageProvider = Provider((ref) => TokenStorage());

final dioProvider = Provider<Dio>((ref) {
  final dio = Dio(
    BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 15),
      headers: {'Content-Type': 'application/json'},
    ),
  );

  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await ref.read(tokenStorageProvider).getAccessToken();
        if (token != null) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
      onError: (error, handler) async {
        if (error.response?.statusCode == 401) {
          final refresh = await ref.read(tokenStorageProvider).getRefreshToken();
          if (refresh != null) {
            try {
              final res = await Dio(BaseOptions(baseUrl: AppConfig.apiBaseUrl))
                  .post('/auth/refresh', data: {'refreshToken': refresh});
              final newAccess = res.data['data']['accessToken'] as String;
              final storage = ref.read(tokenStorageProvider);
              final role = await storage.getRole();
              await storage.saveTokens(newAccess, refresh, role ?? 'driver');
              error.requestOptions.headers['Authorization'] = 'Bearer $newAccess';
              final clone = await dio.fetch(error.requestOptions);
              return handler.resolve(clone);
            } catch (_) {
              await ref.read(authProvider.notifier).logout();
            }
          }
        }
        handler.next(error);
      },
    ),
  );

  return dio;
});
