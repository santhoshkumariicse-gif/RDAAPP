import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/driver_model.dart';

final availableDriversProvider = FutureProvider<List<DriverModel>>((ref) async {
  final res = await ref.read(dioProvider).get('/drivers');
  final list = res.data['data'] as List;
  return list.map((e) => DriverModel.fromJson(e as Map<String, dynamic>)).toList();
});
