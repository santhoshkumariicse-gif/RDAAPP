import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../network/api_client.dart';

@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  await Firebase.initializeApp();
}

class PushService {
  PushService(this.ref);
  final Ref ref;
  FirebaseMessaging? _messaging;

  Future<void> init() async {
    try {
      await Firebase.initializeApp();
      _messaging = FirebaseMessaging.instance;
    } catch (e) {
      debugPrint('Firebase init skipped: $e');
      return;
    }

    FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);
    final messaging = _messaging!;
    await messaging.requestPermission();
    final token = await messaging.getToken();
    if (token != null) {
      await _registerToken(token);
    }
    messaging.onTokenRefresh.listen(_registerToken);
    FirebaseMessaging.onMessage.listen((msg) {
      debugPrint('Foreground push: ${msg.notification?.title}');
    });
  }

  Future<void> _registerToken(String token) async {
    try {
      await ref.read(dioProvider).post('/notifications/devices', data: {
        'fcmToken': token,
        'platform': defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android',
      });
    } catch (e) {
      debugPrint('FCM register failed: $e');
    }
  }
}

final pushServiceProvider = Provider((ref) => PushService(ref));
