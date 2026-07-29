import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../bookings/providers/bookings_provider.dart';
import '../../drivers/providers/drivers_provider.dart';
import '../../../core/widgets/stat_card.dart';
import '../../../core/widgets/error_state_widget.dart';
import '../../bookings/screens/create_booking_screen.dart';

class OwnerHomeScreen extends ConsumerWidget {
  const OwnerHomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bookings = ref.watch(ownerBookingsProvider);
    final drivers = ref.watch(availableDriversProvider);

    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () async {
          await Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const CreateBookingScreen()),
          );
          ref.invalidate(ownerBookingsProvider);
        },
        icon: const Icon(Icons.add),
        label: const Text('Book Driver'),
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(ownerBookingsProvider);
          ref.invalidate(availableDriversProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('Owner Dashboard', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 16),
            bookings.when(
              data: (list) => Row(
                children: [
                  Expanded(
                    child: StatCard(
                      label: 'Total Bookings',
                      value: '${list.length}',
                      icon: Icons.book_online,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: StatCard(
                      label: 'Confirmed',
                      value: '${list.where((l) => l.status == 'confirmed').length}',
                      icon: Icons.check_circle,
                      color: Colors.green,
                    ),
                  ),
                ],
              ),
              loading: () => const LinearProgressIndicator(),
              error: (e, _) => ErrorStateWidget(
                message: e.toString(),
                onRetry: () => ref.invalidate(ownerBookingsProvider),
              ),
            ),
            const SizedBox(height: 24),
            Text('My Bookings', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 8),
            bookings.when(
              data: (list) => list.isEmpty
                  ? const Card(
                      child: Padding(
                        padding: EdgeInsets.all(24),
                        child: Text('No bookings yet. Tap "Book Driver" to start.'),
                      ),
                    )
                  : Column(
                      children: list
                          .map(
                            (b) => Card(
                              child: ListTile(
                                title: Text('Driver: ${b.driverId}'),
                                subtitle: Text('Rate: ${b.agreedRate} ${b.status}'),
                                trailing: Chip(label: Text(b.status.toUpperCase())),
                              ),
                            ),
                          )
                          .toList(),
                    ),
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => ErrorStateWidget(
                title: 'Unable to Load Bookings',
                message: e.toString(),
                onRetry: () => ref.invalidate(ownerBookingsProvider),
              ),
            ),
            const SizedBox(height: 24),
            Text('Available Drivers', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 8),
            drivers.when(
              data: (list) => list.isEmpty
                  ? const Card(
                      child: Padding(
                        padding: EdgeInsets.all(24),
                        child: Text('No drivers available currently.'),
                      ),
                    )
                  : Column(
                      children: list
                          .map(
                            (d) => Card(
                              child: ListTile(
                                leading: const CircleAvatar(child: Icon(Icons.person)),
                                title: Text(d.name),
                                subtitle: Text('${d.licenseType} | Rating: ${d.averageRating}'),
                                trailing: Text(d.isAvailable ? 'Available' : 'Busy', style: TextStyle(color: d.isAvailable ? Colors.green : Colors.red)),
                              ),
                            ),
                          )
                          .toList(),
                    ),
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => ErrorStateWidget(
                title: 'Unable to Load Drivers',
                message: e.toString(),
                onRetry: () => ref.invalidate(availableDriversProvider),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
