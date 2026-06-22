import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/providers/theme_provider.dart';
import '../../auth/providers/auth_provider.dart';
import 'admin_home_screen.dart';
import 'driver_home_screen.dart';
import 'owner_home_screen.dart';

class HomeShell extends ConsumerWidget {
  const HomeShell({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authProvider).user;
    final role = user?.role ?? 'driver';

    Widget body;
    switch (role) {
      case 'owner':
        body = const OwnerHomeScreen();
        break;
      case 'admin':
        body = const AdminHomeScreen();
        break;
      default:
        body = const DriverHomeScreen();
    }

    return Scaffold(
      appBar: AppBar(
        title: Text('LoadMatch · ${role.toUpperCase()}'),
        actions: [
          IconButton(
            icon: Icon(
              Theme.of(context).brightness == Brightness.dark
                  ? Icons.light_mode
                  : Icons.dark_mode,
            ),
            onPressed: () => ref.read(themeModeProvider.notifier).toggle(),
          ),
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await ref.read(authProvider.notifier).logout();
              if (context.mounted) context.go('/login');
            },
          ),
        ],
      ),
      body: body,
    );
  }
}
