import 'package:flutter_riverpod/flutter_riverpod.dart';

// Note: To fully compile this for production, add `msal_mobile` or `flutter_appauth` to pubspec.yaml
// This acts as the Azure Entra ID integration skeleton for the mobile client.
class AzureAuthController extends StateNotifier<AsyncValue<void>> {
  AzureAuthController() : super(const AsyncData(null));

  Future<void> loginWithMicrosoft() async {
    state = const AsyncLoading();
    try {
      // 1. Initialize MSAL / AppAuth
      // 2. Perform interactive login popup
      // 3. Receive access token from Entra ID
      // 4. Save token to TokenStorage
      // 5. Update state
      state = const AsyncData(null);
    } catch (e, st) {
      state = AsyncError(e, st);
    }
  }
}

final azureAuthProvider = StateNotifierProvider<AzureAuthController, AsyncValue<void>>((ref) {
  return AzureAuthController();
});
