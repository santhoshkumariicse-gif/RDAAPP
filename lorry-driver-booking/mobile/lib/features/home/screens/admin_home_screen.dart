import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/stat_card.dart';

final adminDashboardProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  final res = await ref.read(dioProvider).get('/admin/dashboard');
  return res.data['data'] as Map<String, dynamic>;
});

class AdminHomeScreen extends ConsumerWidget {
  const AdminHomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dash = ref.watch(adminDashboardProvider);

    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(adminDashboardProvider),
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Admin dashboard', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 16),
          dash.when(
            data: (d) {
              final users = d['users'] as List? ?? [];
              final loads = d['loads'] as List? ?? [];
              final revenue = d['revenueCaptured']?.toString() ?? '0';
              return Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: StatCard(
                          label: 'User roles',
                          value: '${users.length}',
                          icon: Icons.people,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: StatCard(
                          label: 'Load statuses',
                          value: '${loads.length}',
                          icon: Icons.analytics,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  StatCard(
                    label: 'Revenue captured',
                    value: revenue,
                    icon: Icons.payments,
                    color: Colors.teal,
                  ),
                ],
              );
            },
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Text('Admin API error: $e'),
          ),
        ],
      ),
    );
  }
}
