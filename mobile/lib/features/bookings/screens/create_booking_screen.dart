import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/bookings_provider.dart';

class CreateBookingScreen extends ConsumerStatefulWidget {
  const CreateBookingScreen({super.key});

  @override
  ConsumerState<CreateBookingScreen> createState() => _CreateBookingScreenState();
}

class _CreateBookingScreenState extends ConsumerState<CreateBookingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _driverIdController = TextEditingController();
  final _lorryIdController = TextEditingController();
  final _rateController = TextEditingController();

  @override
  Widget build(BuildContext context) {
    final bookingController = ref.watch(bookingControllerProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Book Driver')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextFormField(
              controller: _driverIdController,
              decoration: const InputDecoration(labelText: 'Driver ID'),
              validator: (v) => v!.isEmpty ? 'Required' : null,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _lorryIdController,
              decoration: const InputDecoration(labelText: 'Lorry ID'),
              validator: (v) => v!.isEmpty ? 'Required' : null,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _rateController,
              decoration: const InputDecoration(labelText: 'Agreed Rate'),
              keyboardType: TextInputType.number,
              validator: (v) => v!.isEmpty ? 'Required' : null,
            ),
            const SizedBox(height: 32),
            bookingController.isLoading
                ? const Center(child: CircularProgressIndicator())
                : FilledButton(
                    onPressed: _submit,
                    child: const Text('Create Booking'),
                  ),
          ],
        ),
      ),
    );
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    await ref.read(bookingControllerProvider.notifier).createBooking({
      'driverId': _driverIdController.text,
      'lorryId': _lorryIdController.text,
      'agreedRate': double.parse(_rateController.text),
      'startDate': DateTime.now().add(const Duration(days: 1)).toIso8601String(),
      'endDate': DateTime.now().add(const Duration(days: 3)).toIso8601String(),
      'pickupLocation': {'lat': 0.0, 'lng': 0.0},
      'dropoffLocation': {'lat': 0.0, 'lng': 0.0},
    });
    if (mounted) {
      Navigator.pop(context);
    }
  }
}
