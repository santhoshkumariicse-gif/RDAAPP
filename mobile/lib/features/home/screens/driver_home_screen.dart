import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import '../../../core/network/api_client.dart';
import '../../bookings/providers/bookings_provider.dart';
import '../../../core/widgets/stat_card.dart';
import '../../../core/widgets/error_state_widget.dart';

class DriverHomeScreen extends ConsumerStatefulWidget {
  const DriverHomeScreen({super.key});

  @override
  ConsumerState<DriverHomeScreen> createState() => _DriverHomeScreenState();
}

class _DriverHomeScreenState extends ConsumerState<DriverHomeScreen> {
  Position? _position;

  @override
  void initState() {
    super.initState();
    _updateLocation();
  }

  Future<void> _updateLocation() async {
    final perm = await Geolocator.requestPermission();
    if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) return;
    final pos = await Geolocator.getCurrentPosition();
    setState(() => _position = pos);
    try {
      await ref.read(dioProvider).put('/drivers/live-location', data: {
        'lat': pos.latitude,
        'lng': pos.longitude,
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final bookingsAsync = ref.watch(driverBookingsProvider);
    final bookingController = ref.watch(bookingControllerProvider);

    return RefreshIndicator(
      onRefresh: () async {
        await _updateLocation();
        ref.invalidate(driverBookingsProvider);
      },
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Driver Dashboard', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 16),
          bookingsAsync.when(
            data: (list) => Row(
              children: [
                Expanded(
                  child: StatCard(
                    label: 'Active Bookings',
                    value: '${list.where((x) => x.status != 'completed').length}',
                    icon: Icons.route,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: StatCard(
                    label: 'Completed',
                    value: '${list.where((x) => x.status == 'completed').length}',
                    icon: Icons.check_circle,
                    color: Colors.green,
                  ),
                ),
              ],
            ),
            loading: () => const LinearProgressIndicator(),
            error: (error, stack) => ErrorStateWidget(
              message: error.toString(),
              onRetry: () => ref.invalidate(driverBookingsProvider),
            ),
          ),
          const SizedBox(height: 24),
          Text('My Assigned Bookings', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          bookingsAsync.when(
            data: (bookings) => bookings.isEmpty
                ? const Card(
                    child: Padding(
                      padding: EdgeInsets.all(24),
                      child: Text('No bookings assigned to you yet.'),
                    ),
                  )
                : Column(
                    children: bookings
                        .map(
                          (booking) => Card(
                            child: ListTile(
                              title: Text('Rate: ${booking.agreedRate} ${booking.currency ?? "INR"}'),
                              subtitle: Text('Status: ${booking.status.toUpperCase()}'),
                              trailing: _buildActionButtons(booking.id, booking.status),
                            ),
                          ),
                        )
                        .toList(),
                  ),
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => ErrorStateWidget(
              title: 'Unable to Load Bookings',
              message: e.toString(),
              onRetry: () => ref.invalidate(driverBookingsProvider),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionButtons(String bookingId, String status) {
    if (status == 'pending') {
      return TextButton(
        onPressed: () => ref.read(bookingControllerProvider.notifier).updateBookingStatus(bookingId, 'confirm'),
        child: const Text('CONFIRM'),
      );
    } else if (status == 'confirmed') {
      return TextButton(
        onPressed: () => ref.read(bookingControllerProvider.notifier).updateBookingStatus(bookingId, 'start'),
        child: const Text('START'),
      );
    } else if (status == 'in_progress') {
      return TextButton(
        onPressed: () => ref.read(bookingControllerProvider.notifier).updateBookingStatus(bookingId, 'complete'),
        child: const Text('COMPLETE'),
      );
    }
    return Chip(label: Text(status.toUpperCase()));
  }
}
