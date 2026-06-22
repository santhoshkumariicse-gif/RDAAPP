class BookingModel {
  final String id;
  final String ownerId;
  final String driverId;
  final String lorryId;
  final DateTime startDate;
  final DateTime endDate;
  final Map<String, dynamic> pickupLocation;
  final Map<String, dynamic> dropoffLocation;
  final Map<String, dynamic>? cargo;
  final double agreedRate;
  final String status;
  final DateTime createdAt;

  BookingModel({
    required this.id,
    required this.ownerId,
    required this.driverId,
    required this.lorryId,
    required this.startDate,
    required this.endDate,
    required this.pickupLocation,
    required this.dropoffLocation,
    this.cargo,
    required this.agreedRate,
    required this.status,
    required this.createdAt,
  });

  factory BookingModel.fromJson(Map<String, dynamic> json) {
    return BookingModel(
      id: json['id'],
      ownerId: json['ownerId'],
      driverId: json['driverId'],
      lorryId: json['lorryId'],
      startDate: DateTime.parse(json['startDate']),
      endDate: DateTime.parse(json['endDate']),
      pickupLocation: json['pickupLocation'] ?? {},
      dropoffLocation: json['dropoffLocation'] ?? {},
      cargo: json['cargo'],
      agreedRate: (json['agreedRate'] as num).toDouble(),
      status: json['status'] ?? 'pending',
      createdAt: DateTime.parse(json['createdAt']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'ownerId': ownerId,
      'driverId': driverId,
      'lorryId': lorryId,
      'startDate': startDate.toIso8601String(),
      'endDate': endDate.toIso8601String(),
      'pickupLocation': pickupLocation,
      'dropoffLocation': dropoffLocation,
      'cargo': cargo,
      'agreedRate': agreedRate,
      'status': status,
      'createdAt': createdAt.toIso8601String(),
    };
  }
}
