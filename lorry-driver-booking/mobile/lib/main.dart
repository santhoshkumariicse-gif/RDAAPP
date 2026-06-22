import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/providers/theme_provider.dart';
import 'core/router/app_router.dart';
import 'core/services/push_service.dart';
import 'core/theme/app_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ProviderScope(child: LoadMatchApp()));
}

class LoadMatchApp extends ConsumerStatefulWidget {
  const LoadMatchApp({super.key});

  @override
  ConsumerState<LoadMatchApp> createState() => _LoadMatchAppState();
}

class _LoadMatchAppState extends ConsumerState<LoadMatchApp> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(pushServiceProvider).init());
  }

  @override
  Widget build(BuildContext context) {
    final router = ref.watch(routerProvider);
    final themeMode = ref.watch(themeModeProvider);

    return MaterialApp.router(
      title: 'LoadMatch',
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: themeMode,
      routerConfig: router,
    );
  }
}
