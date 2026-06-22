import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/user_model.dart';

class AuthState {
  final UserModel? user;
  final bool loading;
  final String? error;

  const AuthState({this.user, this.loading = false, this.error});

  AuthState copyWith({UserModel? user, bool? loading, String? error}) {
    return AuthState(
      user: user ?? this.user,
      loading: loading ?? this.loading,
      error: error,
    );
  }
}

class AuthNotifier extends StateNotifier<AuthState> {
  AuthNotifier(this.ref) : super(const AuthState()) {
    _bootstrap();
  }

  final Ref ref;

  Future<void> _bootstrap() async {
    final token = await ref.read(tokenStorageProvider).getAccessToken();
    if (token == null) return;
    try {
      final res = await ref.read(dioProvider).get('/auth/me');
      state = AuthState(user: UserModel.fromJson(res.data['data']));
    } catch (_) {
      await ref.read(tokenStorageProvider).clear();
    }
  }

  Future<bool> login(String email, String password) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await ref.read(dioProvider).post('/auth/login', data: {
        'email': email,
        'password': password,
      });
      final data = res.data['data'];
      final user = UserModel.fromJson(data['user']);
      await ref.read(tokenStorageProvider).saveTokens(
            data['accessToken'],
            data['refreshToken'],
            user.role,
          );
      state = AuthState(user: user);
      return true;
    } catch (e) {
      state = state.copyWith(loading: false, error: 'Login failed');
      return false;
    }
  }

  Future<bool> register({
    required String email,
    required String password,
    required String fullName,
    required String role,
    String? companyName,
    String? licenseNumber,
  }) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final Map<String, dynamic> dataPayload = {
        'email': email,
        'password': password,
        'fullName': fullName,
        'role': role,
      };
      if (companyName != null) dataPayload['companyName'] = companyName;
      if (licenseNumber != null) dataPayload['licenseNumber'] = licenseNumber;

      final res = await ref.read(dioProvider).post('/auth/register', data: dataPayload);
      final data = res.data['data'];
      final user = UserModel.fromJson(data['user']);
      await ref.read(tokenStorageProvider).saveTokens(
            data['accessToken'],
            data['refreshToken'],
            user.role,
          );
      state = AuthState(user: user);
      return true;
    } catch (_) {
      state = state.copyWith(loading: false, error: 'Registration failed');
      return false;
    }
  }

  Future<void> logout() async {
    await ref.read(tokenStorageProvider).clear();
    state = const AuthState();
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>(
  (ref) => AuthNotifier(ref),
);
