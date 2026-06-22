import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:loadmatch_app/main.dart';

void main() {
  testWidgets('LoadMatch app smoke test', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: LoadMatchApp()));
    await tester.pump();
    expect(find.text('LoadMatch'), findsOneWidget);
  });
}
