import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/booking_model.dart';

final ownerBookingsProvider = FutureProvider<List<BookingModel>>((ref) async {
  final res = await ref.read(dioProvider).get('/owners/my-bookings');
  final list = res.data['data'] as List;
  return list.map((e) => BookingModel.fromJson(e as Map<String, dynamic>)).toList();
});

final driverBookingsProvider = FutureProvider<List<BookingModel>>((ref) async {
  final res = await ref.read(dioProvider).get('/drivers/my-bookings');
  final list = res.data['data'] as List;
  return list.map((e) => BookingModel.fromJson(e as Map<String, dynamic>)).toList();
});

class BookingController extends StateNotifier<AsyncValue<void>> {
  final Ref ref;
  BookingController(this.ref) : super(const AsyncData(null));

  Future<void> createBooking(Map<String, dynamic> payload) async {
    state = const AsyncLoading();
    try {
      await ref.read(dioProvider).post('/bookings', data: payload);
      ref.invalidate(ownerBookingsProvider);
      state = const AsyncData(null);
    } catch (e, st) {
      state = AsyncError(e, st);
    }
  }

  Future<void> updateBookingStatus(String bookingId, String action) async {
    state = const AsyncLoading();
    try {
      await ref.read(dioProvider).put('/bookings/$bookingId/$action');
      ref.invalidate(driverBookingsProvider);
      ref.invalidate(ownerBookingsProvider);
      state = const AsyncData(null);
    } catch (e, st) {
      state = AsyncError(e, st);
    }
  }
}

final bookingControllerProvider = StateNotifierProvider<BookingController, AsyncValue<void>>((ref) {
  return BookingController(ref);
});
