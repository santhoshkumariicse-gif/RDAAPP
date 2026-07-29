import 'dart:convert';
import 'package:hive_flutter/hive_flutter.dart';

/// Offline Cache Service for storing bookings and offline queue
class OfflineCacheService {
  static const String _bookingsBoxName = 'offline_bookings';
  static const String _queueBoxName = 'offline_sync_queue';

  static Future<void> init() async {
    await Hive.initFlutter();
    await Hive.openBox<String>(_bookingsBoxName);
    await Hive.openBox<String>(_queueBoxName);
  }

  /// Cache active booking data locally
  static Future<void> cacheBooking(String bookingId, Map<String, dynamic> bookingData) async {
    final box = Hive.box<String>(_bookingsBoxName);
    await box.put(bookingId, jsonEncode(bookingData));
  }

  /// Retrieve cached booking data
  static Map<String, dynamic>? getCachedBooking(String bookingId) {
    final box = Hive.box<String>(_bookingsBoxName);
    final rawJson = box.get(bookingId);
    if (rawJson != null) {
      return jsonDecode(rawJson) as Map<String, dynamic>;
    }
    return null;
  }

  /// Get all cached bookings
  static List<Map<String, dynamic>> getAllCachedBookings() {
    final box = Hive.box<String>(_bookingsBoxName);
    return box.values
        .map((e) => jsonDecode(e) as Map<String, dynamic>)
        .toList();
  }

  /// Queue offline action for background sync when connection recovers
  static Future<void> queueOfflineAction(Map<String, dynamic> actionData) async {
    final box = Hive.box<String>(_queueBoxName);
    final key = DateTime.now().millisecondsSinceEpoch.toString();
    await box.put(key, jsonEncode(actionData));
  }

  /// Drain offline action queue
  static List<Map<String, dynamic>> getPendingActions() {
    final box = Hive.box<String>(_queueBoxName);
    return box.values
        .map((e) => jsonDecode(e) as Map<String, dynamic>)
        .toList();
  }

  /// Clear synced action from queue
  static Future<void> clearPendingActions() async {
    final box = Hive.box<String>(_queueBoxName);
    await box.clear();
  }
}
